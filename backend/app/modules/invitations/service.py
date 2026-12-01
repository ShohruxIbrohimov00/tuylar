import re
import secrets
import uuid

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import ratelimit
from app.core.config import settings
from app.core.errors import AppError, Conflict, NotFound
from app.core.kv import get_store
from app.core.schemas import LocalizedName
from app.core.security import hash_ip, utcnow
from app.core.types import local_today
from app.modules.audit import service as audit
from app.modules.guests import service as guests_service
from app.modules.guests.models import Guest, InviteStatus, RsvpResponse, RsvpSource, RsvpStatus
from app.modules.guests.schemas import RsvpOut
from app.modules.invitations import blocks as B
from app.modules.invitations.models import InvitationSite, InvitationTemplate, InvitationView, SiteStatus
from app.modules.invitations.schemas import (
    PublicCouple,
    PublicEvent,
    PublicGuest,
    PublicInvitationOut,
    PublicMedia,
    PublicRsvpIn,
    PublicRsvpState,
    RecentView,
    SiteCreate,
    SiteOut,
    SiteUpdate,
    TemplateOut,
    ViewsOut,
)
from app.modules.media import service as media_service
from app.modules.media.models import MediaKind
from app.modules.notifications import service as notifications
from app.modules.weddings.access import WeddingAccess, member_user_ids
from app.modules.weddings.models import Wedding, WeddingRole

SLUG_RE = re.compile(r"^[a-z0-9](?:[a-z0-9-]{1,48})[a-z0-9]$")
RESERVED = {"admin", "api", "app", "new", "edit", "preview", "www", "join", "login", "i", "help", "tuylar"}
VIEW_DEDUP_SECONDS = 30 * 60

_CYR = dict(zip("абвгдеёжзийклмнопрстуфхцчшщъыьэюяўқғҳ",
                ["a", "b", "v", "g", "d", "e", "yo", "j", "z", "i", "y", "k", "l", "m", "n", "o", "p", "r", "s",
                 "t", "u", "f", "x", "ts", "ch", "sh", "sh", "", "i", "", "e", "yu", "ya", "o", "q", "g", "h"],
                strict=True))


# ─── Yordamchilar ─────────────────────────────

def slugify(text: str) -> str:
    out = "".join(_CYR.get(ch, ch) for ch in text.lower())
    out = re.sub(r"[ʻʼ'`’‘]", "", out)  # o', g' ning barcha yozilish shakllari
    out = re.sub(r"[^a-z0-9]+", "-", out).strip("-")
    return out[:40].strip("-")


def validate_slug(slug: str) -> str:
    slug = slug.strip().lower()
    if not SLUG_RE.match(slug) or "--" in slug or slug in RESERVED:
        raise AppError("SLUG_INVALID", status_code=422)
    return slug


async def _slug_taken(db: AsyncSession, slug: str, exclude_id: uuid.UUID | None = None) -> bool:
    stmt = select(InvitationSite.id).where(InvitationSite.slug == slug)
    if exclude_id:
        stmt = stmt.where(InvitationSite.id != exclude_id)
    return await db.scalar(stmt) is not None


async def _generate_slug(db: AsyncSession, wedding: Wedding) -> str:
    base = slugify(f"{wedding.bride_name} {wedding.groom_name}") or "toy"
    if len(base) < 3:
        base = f"toy-{base}"
    candidate = base
    while candidate in RESERVED or await _slug_taken(db, candidate):
        candidate = f"{base[:34]}-{secrets.token_hex(2)}"
    return candidate


def public_url(slug: str) -> str:
    return f"{settings.PUBLIC_SITE_URL}/i/{slug}"


def merged_theme(template: InvitationTemplate, overrides: dict) -> dict:
    return {**(template.theme or {}), **{k: v for k, v in (overrides or {}).items() if v is not None}}


def _texts(locale: str) -> dict[str, str]:
    if locale == "ru":
        return {"cover": "Приглашаем на нашу свадьбу", "countdown": "До свадьбы осталось",
                "schedule": "Программа дня", "location": "Место проведения", "gallery": "Наши фото",
                "story": "Наша история", "dress": "Дресс-код", "rsvp": "Подтвердите присутствие",
                "rsvp_text": "Пожалуйста, ответьте до указанной даты", "gifts": "Пожелания по подаркам",
                "contacts": "Контакты", "banquet": "Банкет"}
    return {"cover": "To'yimizga taklif qilamiz", "countdown": "To'ygacha qoldi",
            "schedule": "Kun dasturi", "location": "To'y manzili", "gallery": "Suratlarimiz",
            "story": "Bizning tariximiz", "dress": "Dress-kod", "rsvp": "Kelishingizni tasdiqlang",
            "rsvp_text": "Iltimos, belgilangan sanagacha javob bering", "gifts": "Sovg'alar bo'yicha",
            "contacts": "Bog'lanish", "banquet": "Ziyofat"}


def build_default_blocks(types: list[str], wedding: Wedding) -> list:
    t = _texts(wedding.locale)
    raw: list[dict] = []
    for kind in types:
        if kind == "cover":
            raw.append({"type": "cover", "data": {"title": f"{wedding.bride_name} & {wedding.groom_name}",
                                                  "subtitle": t["cover"]}})
        elif kind == "countdown":
            raw.append({"type": "countdown", "data": {"title": t["countdown"]}})
        elif kind == "schedule":
            start = wedding.event_time.strftime("%H:%M") if wedding.event_time else "18:00"
            raw.append({"type": "schedule", "data": {"title": t["schedule"], "items": [
                {"time": start, "title": t["banquet"], "location": wedding.venue_name}]}})
        elif kind == "location":
            raw.append({"type": "location", "data": {
                "title": t["location"], "venue_name": wedding.venue_name, "address": wedding.venue_address,
                "lat": wedding.venue_lat, "lng": wedding.venue_lng}})
        elif kind == "rsvp":
            raw.append({"type": "rsvp", "data": {"title": t["rsvp"], "text": t["rsvp_text"]}})
        elif kind == "gallery":
            raw.append({"type": "gallery", "data": {"title": t["gallery"]}})
        elif kind == "story":
            raw.append({"type": "story", "data": {"title": t["story"]}})
        elif kind == "dress_code":
            raw.append({"type": "dress_code", "data": {"title": t["dress"]}})
        elif kind == "gifts":
            raw.append({"type": "gifts", "data": {"title": t["gifts"]}})
        elif kind == "contacts":
            raw.append({"type": "contacts", "data": {"title": t["contacts"]}})
    return B.load(raw)


def template_out(t: InvitationTemplate) -> TemplateOut:
    return TemplateOut(id=t.id, slug=t.slug, name=LocalizedName(uz=t.name_uz, ru=t.name_ru),
                       preview_image_url=t.preview_image_url, theme=t.theme, default_blocks=t.default_blocks,
                       is_premium=t.is_premium)


async def list_templates(db: AsyncSession) -> list[TemplateOut]:
    rows = await db.scalars(select(InvitationTemplate).where(InvitationTemplate.is_active)
                            .order_by(InvitationTemplate.sort, InvitationTemplate.id))
    return [template_out(t) for t in rows]


async def _template(db: AsyncSession, template_id: int) -> InvitationTemplate:
    t = await db.get(InvitationTemplate, template_id)
    if t is None or not t.is_active:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "templateId", "message": "not found"}])
    return t


async def site_out(db: AsyncSession, site: InvitationSite) -> SiteOut:
    template = await db.get(InvitationTemplate, site.template_id)
    blocks = B.load(site.blocks)
    block_ids = B.media_ids(blocks)
    media = await media_service.get_many(
        db, block_ids | {i for i in (site.cover_media_id, site.music_media_id) if i})
    cover = media.get(site.cover_media_id) if site.cover_media_id else None
    music = media.get(site.music_media_id) if site.music_media_id else None
    return SiteOut(
        id=site.id, wedding_id=site.wedding_id, template_id=site.template_id, slug=site.slug,
        url=public_url(site.slug), theme=merged_theme(template, site.theme_overrides),
        theme_overrides=site.theme_overrides or {}, blocks=blocks,
        cover_media=media_service.media_out(cover) if cover else None,
        music_media=media_service.media_out(music) if music else None,
        media={str(mid): media_service.media_out(m) for mid, m in media.items() if mid in block_ids},
        rsvp_enabled=site.rsvp_enabled, rsvp_deadline=site.rsvp_deadline, status=site.status,
        published_at=site.published_at, view_count=site.view_count, updated_at=site.updated_at,
    )


# ─── Egasi uchun ──────────────────────────────

async def get_site(db: AsyncSession, wedding_id: uuid.UUID) -> InvitationSite:
    site = await db.scalar(select(InvitationSite).where(InvitationSite.wedding_id == wedding_id))
    if site is None:
        raise NotFound()
    return site


async def create_site(db: AsyncSession, access: WeddingAccess, data: SiteCreate) -> InvitationSite:
    wedding = access.wedding
    if await db.scalar(select(InvitationSite.id).where(InvitationSite.wedding_id == wedding.id)):
        raise Conflict("INVITATION_EXISTS")
    template = await _template(db, data.template_id)
    if data.slug:
        slug = validate_slug(data.slug)
        if await _slug_taken(db, slug):
            raise Conflict("SLUG_TAKEN")
    else:
        slug = await _generate_slug(db, wedding)
    site = InvitationSite(
        wedding_id=wedding.id, template_id=template.id, slug=slug, theme_overrides={},
        blocks=B.dump(build_default_blocks(template.default_blocks, wedding)),
    )
    db.add(site)
    audit.record(db, access.user.id, "invitation.create", "wedding", wedding.id)
    await db.commit()
    return site


async def update_site(db: AsyncSession, access: WeddingAccess, data: SiteUpdate) -> InvitationSite:
    site = await get_site(db, access.wedding.id)
    changes = data.model_dump(exclude_unset=True)
    owners = set(await member_user_ids(db, access.wedding.id))

    if changes.get("template_id") is not None:
        site.template_id = (await _template(db, changes["template_id"])).id
    if changes.get("slug") is not None:
        slug = validate_slug(changes["slug"])
        if await _slug_taken(db, slug, exclude_id=site.id):
            raise Conflict("SLUG_TAKEN")
        site.slug = slug
    if data.theme_overrides is not None:
        site.theme_overrides = data.theme_overrides.model_dump(exclude_none=True, by_alias=True)
    if data.blocks is not None:
        await media_service.ensure_usable(db, B.media_ids(data.blocks), owners, MediaKind.image)
        site.blocks = B.dump(data.blocks)
    if "cover_media_id" in changes:
        await media_service.ensure_usable(db, [changes["cover_media_id"]], owners, MediaKind.image)
        site.cover_media_id = changes["cover_media_id"]
    if "music_media_id" in changes:
        await media_service.ensure_usable(db, [changes["music_media_id"]], owners, MediaKind.audio)
        site.music_media_id = changes["music_media_id"]
    if changes.get("rsvp_enabled") is not None:
        site.rsvp_enabled = changes["rsvp_enabled"]
    if "rsvp_deadline" in changes:
        site.rsvp_deadline = changes["rsvp_deadline"]
    await db.commit()
    return site


async def set_status(db: AsyncSession, access: WeddingAccess, status: SiteStatus) -> InvitationSite:
    site = await get_site(db, access.wedding.id)
    site.status = status
    if status == SiteStatus.published:
        site.published_at = site.published_at or utcnow()
    audit.record(db, access.user.id, f"invitation.{status.value}", "wedding", access.wedding.id)
    await db.commit()
    return site


async def delete_site(db: AsyncSession, access: WeddingAccess) -> None:
    site = await get_site(db, access.wedding.id)
    audit.record(db, access.user.id, "invitation.delete", "wedding", access.wedding.id)
    await db.delete(site)
    await db.commit()


async def views(db: AsyncSession, wedding_id: uuid.UUID) -> ViewsOut:
    site = await get_site(db, wedding_id)
    opened = await db.scalar(select(func.count()).select_from(Guest).where(
        Guest.wedding_id == wedding_id, Guest.first_opened_at.is_not(None))) or 0
    rows = await db.execute(
        select(InvitationView.guest_id, Guest.full_name, InvitationView.viewed_at)
        .outerjoin(Guest, Guest.id == InvitationView.guest_id)
        .where(InvitationView.site_id == site.id)
        .order_by(InvitationView.viewed_at.desc()).limit(50))
    return ViewsOut(view_count=site.view_count, unique_guests_opened=opened,
                    recent=[RecentView(guest_id=g, guest_name=n, viewed_at=v) for g, n, v in rows])


# ─── Ommaviy sahifa ───────────────────────────

def _public_media(m) -> PublicMedia:
    out = media_service.media_out(m)
    return PublicMedia(url=out.url, thumb_url=out.thumb_url, medium_url=out.medium_url,
                       width=out.width, height=out.height)


def rsvp_open(site: InvitationSite) -> bool:
    return site.rsvp_enabled and (site.rsvp_deadline is None or local_today() <= site.rsvp_deadline)


async def render_public(db: AsyncSession, site: InvitationSite, guest: Guest | None,
                        is_preview: bool) -> PublicInvitationOut:
    wedding = await db.get(Wedding, site.wedding_id)
    template = await db.get(InvitationTemplate, site.template_id)
    blocks = [b for b in B.load(site.blocks) if b.enabled]
    media = await media_service.get_many(
        db, B.media_ids(blocks) | {i for i in (site.cover_media_id, site.music_media_id) if i})
    ready = {mid: m for mid, m in media.items() if m.status.value == "ready"}
    cover = ready.get(site.cover_media_id) if site.cover_media_id else None
    music = ready.get(site.music_media_id) if site.music_media_id else None

    guest_out = None
    if guest:
        rsvp = await db.get(RsvpResponse, guest.id)
        guest_out = PublicGuest(full_name=guest.full_name, max_party_size=guest.max_party_size,
                                rsvp=RsvpOut.model_validate(rsvp) if rsvp else None)
    return PublicInvitationOut(
        slug=site.slug, is_preview=is_preview, locale=wedding.locale,
        theme=merged_theme(template, site.theme_overrides),
        blocks=blocks,
        media={str(mid): _public_media(m) for mid, m in ready.items() if m.kind == MediaKind.image},
        cover=_public_media(cover) if cover else None,
        music_url=media_service.media_out(music).url if music else None,
        couple=PublicCouple(bride_name=wedding.bride_name, groom_name=wedding.groom_name),
        event=PublicEvent(date=wedding.event_date, time=wedding.event_time, venue_name=wedding.venue_name,
                          venue_address=wedding.venue_address, lat=wedding.venue_lat, lng=wedding.venue_lng),
        rsvp=PublicRsvpState(enabled=site.rsvp_enabled, deadline=site.rsvp_deadline, is_open=rsvp_open(site)),
        guest=guest_out,
    )


async def _published(db: AsyncSession, slug: str) -> InvitationSite:
    site = await db.scalar(select(InvitationSite).where(InvitationSite.slug == slug.lower()))
    if site is None or site.status != SiteStatus.published:
        raise NotFound("INVITATION_NOT_PUBLISHED")
    return site


async def _guest_by_token(db: AsyncSession, site: InvitationSite, token: str | None) -> Guest | None:
    if not token:
        return None
    guest = await db.scalar(select(Guest).where(Guest.invite_token == token))
    if guest is None or guest.wedding_id != site.wedding_id:
        return None
    return guest


async def public_view(db: AsyncSession, slug: str, token: str | None, ip: str | None,
                      user_agent: str | None) -> PublicInvitationOut:
    site = await _published(db, slug)
    guest = await _guest_by_token(db, site, token)
    viewer = str(guest.id) if guest else (hash_ip(ip) or "anon")
    if await get_store().set_once(f"view:{site.id}:{viewer}", VIEW_DEDUP_SECONDS):
        db.add(InvitationView(site_id=site.id, guest_id=guest.id if guest else None, ip_hash=hash_ip(ip),
                              user_agent=(user_agent or "")[:255] or None))
        await db.execute(update(InvitationSite).where(InvitationSite.id == site.id)
                         .values(view_count=InvitationSite.view_count + 1))
    if guest and guest.first_opened_at is None:
        guest.first_opened_at = utcnow()
        guest.invite_status = InviteStatus.opened
    await db.commit()
    return await render_public(db, site, guest, is_preview=False)


async def preview(db: AsyncSession, wedding_id: uuid.UUID) -> PublicInvitationOut:
    return await render_public(db, await get_site(db, wedding_id), None, is_preview=True)


async def public_rsvp(db: AsyncSession, slug: str, data: PublicRsvpIn, ip: str | None) -> PublicGuest:
    if ip:
        await ratelimit.hit(f"rsvp:ip:{ip}", 60, 3600)
    await ratelimit.hit(f"rsvp:token:{data.guest_token}", 10, 3600)
    site = await _published(db, slug)
    guest = await _guest_by_token(db, site, data.guest_token)
    if guest is None:
        raise NotFound()
    if not rsvp_open(site):
        raise AppError("RSVP_CLOSED")
    rsvp = await guests_service.set_rsvp(db, guest, RsvpStatus(data.status), data.party_size,
                                         data.dietary_note, data.message, RsvpSource.web)
    if guest.first_opened_at is None:
        guest.first_opened_at = utcnow()
    guest.invite_status = InviteStatus.opened
    editors = await member_user_ids(db, site.wedding_id,
                                    {WeddingRole.owner, WeddingRole.partner, WeddingRole.organizer})
    notifications.notify(db, editors, "rsvp_received", {
        "weddingId": str(site.wedding_id), "guestId": str(guest.id), "guestName": guest.full_name,
        "status": rsvp.status.value, "partySize": rsvp.party_size,
    })
    await db.commit()
    return PublicGuest(full_name=guest.full_name, max_party_size=guest.max_party_size,
                       rsvp=RsvpOut.model_validate(rsvp))
