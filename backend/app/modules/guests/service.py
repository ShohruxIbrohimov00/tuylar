import base64
import csv
import io
import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.errors import AppError, NotFound
from app.core.phone import normalize_phone
from app.core.security import new_token, utcnow
from app.modules.guests.models import (
    Guest,
    GuestGroup,
    GuestSide,
    InviteStatus,
    RsvpResponse,
    RsvpSource,
    RsvpStatus,
)
from app.modules.guests.schemas import (
    GroupIn,
    GroupOut,
    GroupUpdate,
    GuestIn,
    GuestOut,
    GuestStatsOut,
    GuestUpdate,
    ImportResultOut,
    ManualRsvpIn,
    RsvpOut,
)

MAX_IMPORT_ROWS = 2000
MAX_GUESTS_PER_WEDDING = 3000


# ─── Guruhlar ─────────────────────────────────

async def list_groups(db: AsyncSession, wedding_id: uuid.UUID) -> list[GroupOut]:
    counts = dict((await db.execute(
        select(Guest.group_id, func.count()).where(Guest.wedding_id == wedding_id).group_by(Guest.group_id)
    )).all())
    groups = await db.scalars(select(GuestGroup).where(GuestGroup.wedding_id == wedding_id)
                              .order_by(GuestGroup.sort, GuestGroup.name))
    return [GroupOut(id=g.id, name=g.name, side=g.side, sort=g.sort, guest_count=counts.get(g.id, 0))
            for g in groups]


async def _group(db: AsyncSession, wedding_id: uuid.UUID, group_id: uuid.UUID) -> GuestGroup:
    g = await db.get(GuestGroup, group_id)
    if g is None or g.wedding_id != wedding_id:
        raise NotFound()
    return g


async def create_group(db: AsyncSession, wedding_id: uuid.UUID, data: GroupIn) -> GroupOut:
    g = GuestGroup(wedding_id=wedding_id, name=data.name, side=data.side, sort=data.sort or 0)
    db.add(g)
    await db.commit()
    return GroupOut(id=g.id, name=g.name, side=g.side, sort=g.sort)


async def update_group(db: AsyncSession, wedding_id: uuid.UUID, group_id: uuid.UUID, data: GroupUpdate) -> GroupOut:
    g = await _group(db, wedding_id, group_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        if k in ("name", "sort") and v is None:
            continue
        setattr(g, k, v)
    await db.commit()
    return next(x for x in await list_groups(db, wedding_id) if x.id == g.id)


async def delete_group(db: AsyncSession, wedding_id: uuid.UUID, group_id: uuid.UUID) -> None:
    # Mehmonlar o'chmaydi, guruhsiz qoladi
    await db.delete(await _group(db, wedding_id, group_id))
    await db.commit()


# ─── Mehmonlar ────────────────────────────────

def guest_out(g: Guest, rsvp: RsvpResponse | None) -> GuestOut:
    out = GuestOut.model_validate(g)
    out.rsvp = RsvpOut.model_validate(rsvp) if rsvp else None
    return out


async def _rsvps(db: AsyncSession, guest_ids: list[uuid.UUID]) -> dict[uuid.UUID, RsvpResponse]:
    if not guest_ids:
        return {}
    return {r.guest_id: r for r in await db.scalars(
        select(RsvpResponse).where(RsvpResponse.guest_id.in_(guest_ids)))}


async def list_guests(db: AsyncSession, wedding_id: uuid.UUID, *, group_id: uuid.UUID | None,
                      side: GuestSide | None, rsvp: str | None, q: str | None,
                      offset: int, limit: int, invite: str | None = None) -> tuple[list[GuestOut], int]:
    stmt = select(Guest).where(Guest.wedding_id == wedding_id)
    if invite:
        stmt = stmt.where(Guest.invite_status == InviteStatus(invite))
    if group_id:
        stmt = stmt.where(Guest.group_id == group_id)
    if side:
        stmt = stmt.where(Guest.side == side)
    if q:
        like = f"%{q.strip()}%"
        stmt = stmt.where(or_(Guest.full_name.ilike(like), Guest.phone.ilike(like)))
    if rsvp == "none":
        stmt = stmt.outerjoin(RsvpResponse, RsvpResponse.guest_id == Guest.id).where(RsvpResponse.guest_id.is_(None))
    elif rsvp:
        stmt = stmt.join(RsvpResponse, RsvpResponse.guest_id == Guest.id).where(RsvpResponse.status == RsvpStatus(rsvp))
    total = await db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    guests = list(await db.scalars(stmt.order_by(Guest.full_name).offset(offset).limit(limit)))
    rsvps = await _rsvps(db, [g.id for g in guests])
    return [guest_out(g, rsvps.get(g.id)) for g in guests], total


async def get_guest(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID) -> Guest:
    g = await db.get(Guest, guest_id)
    if g is None or g.wedding_id != wedding_id:
        raise NotFound()
    return g


async def guest_with_rsvp(db: AsyncSession, g: Guest) -> GuestOut:
    return guest_out(g, await db.get(RsvpResponse, g.id))


async def _validate(db: AsyncSession, wedding_id: uuid.UUID, changes: dict) -> dict:
    if changes.get("group_id") is not None:
        await _group(db, wedding_id, changes["group_id"])
    if changes.get("phone"):
        changes["phone"] = normalize_phone(changes["phone"])
    elif "phone" in changes:
        changes["phone"] = None
    return changes


async def _check_limit(db: AsyncSession, wedding_id: uuid.UUID, adding: int) -> None:
    count = await db.scalar(select(func.count()).select_from(Guest).where(Guest.wedding_id == wedding_id)) or 0
    if count + adding > MAX_GUESTS_PER_WEDDING:
        raise AppError("VALIDATION_ERROR", status_code=422,
                       details=[{"field": "guests", "message": f"max {MAX_GUESTS_PER_WEDDING}"}])


async def create_guest(db: AsyncSession, wedding_id: uuid.UUID, data: GuestIn) -> Guest:
    await _check_limit(db, wedding_id, 1)
    g = Guest(wedding_id=wedding_id, invite_token=new_token(24),
              **await _validate(db, wedding_id, data.model_dump()))
    db.add(g)
    await db.commit()
    return g


async def update_guest(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID, data: GuestUpdate) -> Guest:
    g = await get_guest(db, wedding_id, guest_id)
    changes = await _validate(db, wedding_id, data.model_dump(exclude_unset=True))
    for k, v in changes.items():
        if k in ("full_name", "max_party_size") and v is None:
            continue
        setattr(g, k, v)
    rsvp = await db.get(RsvpResponse, g.id)
    if rsvp and rsvp.party_size > g.max_party_size:
        rsvp.party_size = g.max_party_size
    await db.commit()
    return g


async def delete_guest(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID) -> None:
    await db.delete(await get_guest(db, wedding_id, guest_id))
    await db.commit()


async def regenerate_token(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID) -> Guest:
    """Havola noto'g'ri odamga ketib qolsa — eski havola ishlamay qoladi."""
    g = await get_guest(db, wedding_id, guest_id)
    g.invite_token = new_token(24)
    await db.commit()
    return g


async def mark_sent(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID) -> Guest:
    g = await get_guest(db, wedding_id, guest_id)
    if g.invite_status == InviteStatus.not_sent:
        g.invite_status = InviteStatus.sent
    g.sent_at = g.sent_at or utcnow()
    await db.commit()
    return g


async def set_rsvp(db: AsyncSession, guest: Guest, status: RsvpStatus, party_size: int,
                   dietary_note: str | None, message: str | None, source: RsvpSource) -> RsvpResponse:
    if status == RsvpStatus.declined:
        party_size = 0
    elif party_size < 1 or party_size > guest.max_party_size:
        raise AppError("PARTY_SIZE_INVALID", status_code=422, details={"max": guest.max_party_size})
    rsvp = await db.get(RsvpResponse, guest.id)
    if rsvp is None:
        rsvp = RsvpResponse(guest_id=guest.id)
        db.add(rsvp)
    rsvp.status, rsvp.party_size, rsvp.source = status, party_size, source
    rsvp.dietary_note = dietary_note
    rsvp.message = message
    rsvp.responded_at = utcnow()
    return rsvp


async def manual_rsvp(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID, data: ManualRsvpIn) -> Guest:
    g = await get_guest(db, wedding_id, guest_id)
    await set_rsvp(db, g, data.status, data.party_size, data.dietary_note, None, RsvpSource.manual)
    await db.commit()
    return g


async def clear_rsvp(db: AsyncSession, wedding_id: uuid.UUID, guest_id: uuid.UUID) -> Guest:
    g = await get_guest(db, wedding_id, guest_id)
    rsvp = await db.get(RsvpResponse, g.id)
    if rsvp:
        await db.delete(rsvp)
        await db.commit()
    return g


def invite_url(site_slug: str | None, token: str) -> str:
    slug = site_slug or "-"
    return f"{settings.PUBLIC_SITE_URL}/i/{slug}?g={token}"


def qr_data_url(url: str) -> str:
    import qrcode

    img = qrcode.make(url, box_size=8, border=2)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


async def stats(db: AsyncSession, wedding_id: uuid.UUID) -> GuestStatsOut:
    row = (await db.execute(
        select(
            func.count(Guest.id),
            func.coalesce(func.sum(Guest.max_party_size), 0),
            func.count().filter(Guest.invite_status != InviteStatus.not_sent),
            func.count().filter(Guest.invite_status == InviteStatus.opened),
            func.count().filter(RsvpResponse.status == RsvpStatus.attending),
            func.coalesce(func.sum(RsvpResponse.party_size).filter(RsvpResponse.status == RsvpStatus.attending), 0),
            func.count().filter(RsvpResponse.status == RsvpStatus.declined),
            func.count().filter(RsvpResponse.status == RsvpStatus.maybe),
            func.count().filter(RsvpResponse.guest_id.is_(None)),
        )
        .select_from(Guest)
        .outerjoin(RsvpResponse, RsvpResponse.guest_id == Guest.id)
        .where(Guest.wedding_id == wedding_id)
    )).one()
    return GuestStatsOut(
        total_guests=row[0], total_invited_people=row[1], sent=row[2], opened=row[3],
        attending_guests=row[4], attending_people=row[5], declined=row[6], maybe=row[7], no_response=row[8],
    )


# ─── CSV import / eksport ─────────────────────

COLUMNS = {
    "full_name": {"full_name", "name", "fullname", "ism", "ism familiya", "fio", "имя", "фио"},
    "phone": {"phone", "telefon", "tel", "телефон"},
    "group": {"group", "guruh", "группа"},
    "side": {"side", "tomon", "сторона"},
    "max_party_size": {"max_party_size", "kishi", "soni", "count", "количество"},
}
SIDE_ALIASES = {"kelin": "bride", "bride": "bride", "невеста": "bride",
                "kuyov": "groom", "groom": "groom", "жених": "groom",
                "both": "both", "umumiy": "both", "общие": "both"}


def _header_map(header: list[str]) -> dict[str, int]:
    result = {}
    for i, raw in enumerate(header):
        name = raw.strip().lower()
        for key, aliases in COLUMNS.items():
            if name in aliases and key not in result:
                result[key] = i
    return result


async def import_csv(db: AsyncSession, wedding_id: uuid.UUID, content: bytes) -> ImportResultOut:
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text = content.decode("cp1251")
        except UnicodeDecodeError:
            raise AppError("IMPORT_INVALID") from None
    sample = text[:2048]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",;\t")
    except csv.Error:
        dialect = csv.excel
    rows = list(csv.reader(io.StringIO(text), dialect))
    if not rows:
        raise AppError("IMPORT_INVALID")
    cols = _header_map(rows[0])
    if "full_name" not in cols:
        raise AppError("IMPORT_INVALID", details={"missing": "full_name"})
    data_rows = rows[1:MAX_IMPORT_ROWS + 1]
    await _check_limit(db, wedding_id, len(data_rows))

    groups = {g.name.lower(): g for g in await db.scalars(
        select(GuestGroup).where(GuestGroup.wedding_id == wedding_id))}

    def cell(row: list[str], key: str) -> str:
        i = cols.get(key)
        return row[i].strip() if i is not None and i < len(row) else ""

    created, skipped, errors = 0, 0, []
    for line, row in enumerate(data_rows, start=2):
        name = cell(row, "full_name")[:150]
        if not name:
            skipped += 1
            continue
        try:
            phone_raw = cell(row, "phone")
            phone = normalize_phone(phone_raw) if phone_raw else None
            size_raw = cell(row, "max_party_size")
            size = int(size_raw) if size_raw else 1
            if not 1 <= size <= 20:
                raise ValueError("max_party_size")
        except (AppError, ValueError) as exc:
            errors.append({"line": line, "error": getattr(exc, "code", str(exc))})
            continue
        group = None
        group_name = cell(row, "group")[:100]
        if group_name:
            group = groups.get(group_name.lower())
            if group is None:
                group = GuestGroup(wedding_id=wedding_id, name=group_name)
                db.add(group)
                await db.flush()
                groups[group_name.lower()] = group
        side = SIDE_ALIASES.get(cell(row, "side").lower())
        db.add(Guest(wedding_id=wedding_id, full_name=name, phone=phone, max_party_size=size,
                     group_id=group.id if group else None, side=GuestSide(side) if side else None,
                     invite_token=new_token(24)))
        created += 1
    await db.commit()
    return ImportResultOut(created=created, skipped=skipped, errors=errors[:100])


async def export_csv(db: AsyncSession, wedding_id: uuid.UUID, site_slug: str | None) -> str:
    groups = {g.id: g.name for g in await db.scalars(select(GuestGroup).where(GuestGroup.wedding_id == wedding_id))}
    guests = list(await db.scalars(select(Guest).where(Guest.wedding_id == wedding_id).order_by(Guest.full_name)))
    rsvps = await _rsvps(db, [g.id for g in guests])
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["full_name", "phone", "group", "side", "max_party_size", "invite_status",
                "rsvp_status", "party_size", "dietary_note", "message", "link"])
    for g in guests:
        r = rsvps.get(g.id)
        w.writerow([g.full_name, g.phone or "", groups.get(g.group_id, ""), g.side.value if g.side else "",
                    g.max_party_size, g.invite_status.value, r.status.value if r else "",
                    r.party_size if r else "", (r.dietary_note or "") if r else "", (r.message or "") if r else "",
                    invite_url(site_slug, g.invite_token)])
    return "﻿" + buf.getvalue()  # BOM — Excel kirillni to'g'ri ochishi uchun
