import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import ratelimit
from app.core.config import settings
from app.core.errors import AppError, Conflict, Forbidden, NotFound
from app.core.phone import normalize_phone
from app.core.security import hash_token, new_token, utcnow
from app.core.types import local_today
from app.modules.audit import service as audit
from app.modules.budget import service as budget_service
from app.modules.notifications import service as notifications
from app.modules.reference.models import Region
from app.modules.tasks import service as tasks_service
from app.modules.users.models import User
from app.modules.weddings.access import WeddingAccess, member_user_ids
from app.modules.weddings.models import Wedding, WeddingMember, WeddingMemberInvite, WeddingRole
from app.modules.weddings.schemas import (
    InviteCreate,
    InviteOut,
    InvitePreviewOut,
    MemberOut,
    WeddingCreate,
    WeddingOut,
    WeddingUpdate,
)
from app.shared.permissions import has_permission

INVITE_TTL = timedelta(days=7)


def display_title(w: Wedding) -> str:
    return w.title or f"{w.bride_name} & {w.groom_name}"


def days_left(w: Wedding) -> int | None:
    return (w.event_date - local_today()).days if w.event_date else None


def wedding_out(w: Wedding, role: WeddingRole) -> WeddingOut:
    data = {c: getattr(w, c) for c in WeddingOut.model_fields if hasattr(w, c)}
    return WeddingOut(**data, my_role=role, days_left=days_left(w))


async def _check_region(db: AsyncSession, region_id: int | None) -> None:
    if region_id is not None and await db.get(Region, region_id) is None:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "regionId", "message": "not found"}])


async def list_for_user(db: AsyncSession, user: User) -> list[WeddingOut]:
    rows = await db.execute(
        select(Wedding, WeddingMember.role)
        .join(WeddingMember, WeddingMember.wedding_id == Wedding.id)
        .where(WeddingMember.user_id == user.id)
        .order_by(Wedding.event_date.asc().nulls_last(), Wedding.created_at.desc())
    )
    return [wedding_out(w, role) for w, role in rows]


async def create(db: AsyncSession, user: User, data: WeddingCreate, ip: str | None) -> Wedding:
    if not has_permission(user.role, "weddings:create"):
        raise Forbidden()
    await ratelimit.hit(f"wedding:create:{user.id}", 20, 86400)
    await _check_region(db, data.region_id)
    wedding = Wedding(**data.model_dump(), locale=user.locale, created_by=user.id)
    db.add(wedding)
    await db.flush()
    db.add(WeddingMember(wedding_id=wedding.id, user_id=user.id, role=WeddingRole.owner))
    budget_service.seed_defaults(db, wedding)
    await tasks_service.seed_from_templates(db, wedding)
    audit.record(db, user.id, "wedding.create", "wedding", wedding.id, ip=ip)
    await db.commit()
    return wedding


async def update(db: AsyncSession, access: WeddingAccess, data: WeddingUpdate) -> Wedding:
    w = access.wedding
    changes = data.model_dump(exclude_unset=True)
    for required in ("bride_name", "groom_name"):
        if required in changes and changes[required] is None:
            changes.pop(required)
    if "region_id" in changes:
        await _check_region(db, changes["region_id"])
    date_changed = "event_date" in changes and changes["event_date"] != w.event_date
    for k, v in changes.items():
        setattr(w, k, v)
    if date_changed:
        await tasks_service.recompute_due_dates(db, w)
    await db.commit()
    return w


async def delete(db: AsyncSession, access: WeddingAccess, ip: str | None) -> None:
    audit.record(db, access.user.id, "wedding.delete", "wedding", access.wedding.id,
                 changes={"title": display_title(access.wedding)}, ip=ip)
    await db.delete(access.wedding)
    await db.commit()


# ─── A'zolar ──────────────────────────────────

async def list_members(db: AsyncSession, wedding_id: uuid.UUID) -> list[MemberOut]:
    rows = await db.execute(
        select(WeddingMember, User).join(User, User.id == WeddingMember.user_id)
        .where(WeddingMember.wedding_id == wedding_id).order_by(WeddingMember.joined_at))
    return [MemberOut(user_id=u.id, name=u.name, phone=u.phone, role=m.role, joined_at=m.joined_at)
            for m, u in rows]


async def _owner_count(db: AsyncSession, wedding_id: uuid.UUID) -> int:
    return await db.scalar(select(func.count()).select_from(WeddingMember).where(
        WeddingMember.wedding_id == wedding_id, WeddingMember.role == WeddingRole.owner)) or 0


async def change_member_role(db: AsyncSession, access: WeddingAccess, user_id: uuid.UUID,
                             role: WeddingRole, ip: str | None) -> MemberOut:
    member = await db.get(WeddingMember, (access.wedding.id, user_id))
    if member is None:
        raise NotFound()
    if member.role == WeddingRole.owner and role != WeddingRole.owner \
            and await _owner_count(db, access.wedding.id) <= 1:
        raise Conflict("OWNER_REQUIRED")
    audit.record(db, access.user.id, "wedding.member.role", "wedding", access.wedding.id,
                 changes={"userId": str(user_id), "from": member.role.value, "to": role.value}, ip=ip)
    member.role = role
    await db.commit()
    return next(m for m in await list_members(db, access.wedding.id) if m.user_id == user_id)


async def remove_member(db: AsyncSession, access: WeddingAccess, user_id: uuid.UUID, ip: str | None) -> None:
    is_self = user_id == access.user.id
    if not is_self and not access.can("manage"):
        raise Forbidden()
    member = await db.get(WeddingMember, (access.wedding.id, user_id))
    if member is None:
        raise NotFound()
    if member.role == WeddingRole.owner and await _owner_count(db, access.wedding.id) <= 1:
        raise Conflict("OWNER_REQUIRED")
    audit.record(db, access.user.id, "wedding.member.remove", "wedding", access.wedding.id,
                 changes={"userId": str(user_id)}, ip=ip)
    await db.delete(member)
    await db.commit()


async def create_invite(db: AsyncSession, access: WeddingAccess, data: InviteCreate) -> InviteOut:
    await ratelimit.hit(f"wedding:invite:{access.wedding.id}", 30, 86400)
    token = new_token(24)
    invite = WeddingMemberInvite(
        wedding_id=access.wedding.id, role=WeddingRole(data.role),
        phone=normalize_phone(data.phone) if data.phone else None,
        token_hash=hash_token(token), created_by=access.user.id, expires_at=utcnow() + INVITE_TTL,
    )
    db.add(invite)
    await db.commit()
    out = InviteOut.model_validate(invite)
    out.url = f"{settings.PUBLIC_SITE_URL}/join/{token}"
    return out


async def list_invites(db: AsyncSession, wedding_id: uuid.UUID) -> list[InviteOut]:
    rows = await db.scalars(select(WeddingMemberInvite).where(
        WeddingMemberInvite.wedding_id == wedding_id, WeddingMemberInvite.revoked_at.is_(None))
        .order_by(WeddingMemberInvite.created_at.desc()))
    return [InviteOut.model_validate(i) for i in rows]


async def revoke_invite(db: AsyncSession, wedding_id: uuid.UUID, invite_id: uuid.UUID) -> None:
    invite = await db.get(WeddingMemberInvite, invite_id)
    if invite is None or invite.wedding_id != wedding_id:
        raise NotFound()
    invite.revoked_at = utcnow()
    await db.commit()


async def _valid_invite(db: AsyncSession, token: str) -> WeddingMemberInvite:
    invite = await db.scalar(select(WeddingMemberInvite).where(WeddingMemberInvite.token_hash == hash_token(token)))
    if (invite is None or invite.accepted_at or invite.revoked_at or invite.expires_at <= utcnow()):
        raise NotFound("INVITE_INVALID")
    return invite


async def preview_invite(db: AsyncSession, token: str) -> InvitePreviewOut:
    invite = await _valid_invite(db, token)
    wedding = await db.get(Wedding, invite.wedding_id)
    return InvitePreviewOut(wedding_title=display_title(wedding), role=invite.role, expires_at=invite.expires_at)


async def accept_invite(db: AsyncSession, user: User, token: str, ip: str | None) -> WeddingOut:
    await ratelimit.hit(f"invite:accept:{user.id}", 20, 3600)
    invite = await _valid_invite(db, token)
    if invite.phone and invite.phone != user.phone:
        raise NotFound("INVITE_INVALID")
    if await db.get(WeddingMember, (invite.wedding_id, user.id)) is not None:
        raise Conflict("ALREADY_MEMBER")
    owners = await member_user_ids(db, invite.wedding_id, {WeddingRole.owner})
    db.add(WeddingMember(wedding_id=invite.wedding_id, user_id=user.id, role=invite.role,
                         invited_by=invite.created_by))
    invite.accepted_at = utcnow()
    invite.accepted_by = user.id
    notifications.notify(db, owners, "member_joined",
                         {"weddingId": str(invite.wedding_id), "userId": str(user.id),
                          "name": user.name, "role": invite.role.value})
    audit.record(db, user.id, "wedding.member.join", "wedding", invite.wedding_id,
                 changes={"role": invite.role.value}, ip=ip)
    await db.commit()
    wedding = await db.get(Wedding, invite.wedding_id)
    return wedding_out(wedding, invite.role)
