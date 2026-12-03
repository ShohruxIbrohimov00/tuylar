import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.core.schemas import Page, PageParams
from app.modules.guests import service
from app.modules.guests.models import GuestSide
from app.modules.guests.schemas import (
    GroupIn,
    GroupOut,
    GroupUpdate,
    GuestIn,
    GuestOut,
    GuestStatsOut,
    GuestUpdate,
    ImportResultOut,
    InviteLinkOut,
    ManualRsvpIn,
)
from app.modules.invitations.models import InvitationSite, SiteStatus
from app.modules.weddings.access import EditAccess, ViewAccess
from app.shared.deps import DbSession

router = APIRouter(prefix="/weddings/{wedding_id}", tags=["Guests"])

MAX_IMPORT_BYTES = 1024 * 1024


async def _site(db: AsyncSession, wedding_id: uuid.UUID) -> InvitationSite | None:
    return await db.scalar(select(InvitationSite).where(InvitationSite.wedding_id == wedding_id))


# ─── Guruhlar ─────────────────────────────────

@router.get("/guest-groups", response_model=list[GroupOut])
async def list_groups(access: ViewAccess, db: DbSession):
    return await service.list_groups(db, access.wedding.id)


@router.post("/guest-groups", response_model=GroupOut, status_code=201)
async def create_group(body: GroupIn, access: EditAccess, db: DbSession):
    return await service.create_group(db, access.wedding.id, body)


@router.patch("/guest-groups/{group_id}", response_model=GroupOut)
async def update_group(group_id: uuid.UUID, body: GroupUpdate, access: EditAccess, db: DbSession):
    return await service.update_group(db, access.wedding.id, group_id, body)


@router.delete("/guest-groups/{group_id}", status_code=204)
async def delete_group(group_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete_group(db, access.wedding.id, group_id)
    return Response(status_code=204)


# ─── Mehmonlar ────────────────────────────────

@router.get("/guests", response_model=Page[GuestOut])
async def list_guests(
    access: ViewAccess, db: DbSession, pages: Annotated[PageParams, Depends()],
    group_id: uuid.UUID | None = Query(None, alias="groupId"),
    side: GuestSide | None = None,
    rsvp: Literal["attending", "declined", "maybe", "none"] | None = None,
    invite: Literal["not_sent", "sent", "opened"] | None = None,
    q: str | None = Query(None, max_length=100),
):
    items, total = await service.list_guests(db, access.wedding.id, group_id=group_id, side=side, rsvp=rsvp,
                                             invite=invite, q=q, offset=pages.offset, limit=pages.page_size)
    return Page(items=items, total=total, page=pages.page, page_size=pages.page_size)


@router.post("/guests", response_model=GuestOut, status_code=201)
async def create_guest(body: GuestIn, access: EditAccess, db: DbSession):
    return await service.guest_with_rsvp(db, await service.create_guest(db, access.wedding.id, body))


@router.get("/guests/stats", response_model=GuestStatsOut)
async def guest_stats(access: ViewAccess, db: DbSession):
    return await service.stats(db, access.wedding.id)


@router.get("/guests/export")
async def export_guests(access: ViewAccess, db: DbSession):
    site = await _site(db, access.wedding.id)
    content = await service.export_csv(db, access.wedding.id, site.slug if site else None)
    return Response(content, media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": 'attachment; filename="guests.csv"'})


@router.post("/guests/import", response_model=ImportResultOut)
async def import_guests(access: EditAccess, db: DbSession, file: UploadFile = File(...)):
    """CSV: ustunlar full_name (yoki ism/имя), phone, group, side (kelin/kuyov), max_party_size."""
    content = await file.read(MAX_IMPORT_BYTES + 1)
    if len(content) > MAX_IMPORT_BYTES:
        raise AppError("IMPORT_INVALID", details={"maxBytes": MAX_IMPORT_BYTES})
    return await service.import_csv(db, access.wedding.id, content)


@router.get("/guests/{guest_id}", response_model=GuestOut)
async def get_guest(guest_id: uuid.UUID, access: ViewAccess, db: DbSession):
    return await service.guest_with_rsvp(db, await service.get_guest(db, access.wedding.id, guest_id))


@router.patch("/guests/{guest_id}", response_model=GuestOut)
async def update_guest(guest_id: uuid.UUID, body: GuestUpdate, access: EditAccess, db: DbSession):
    return await service.guest_with_rsvp(db, await service.update_guest(db, access.wedding.id, guest_id, body))


@router.delete("/guests/{guest_id}", status_code=204)
async def delete_guest(guest_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete_guest(db, access.wedding.id, guest_id)
    return Response(status_code=204)


@router.get("/guests/{guest_id}/invite-link", response_model=InviteLinkOut)
async def invite_link(guest_id: uuid.UUID, access: ViewAccess, db: DbSession):
    guest = await service.get_guest(db, access.wedding.id, guest_id)
    site = await _site(db, access.wedding.id)
    url = service.invite_url(site.slug if site else None, guest.invite_token)
    return InviteLinkOut(url=url, qr_code=service.qr_data_url(url),
                         invitation_published=bool(site and site.status == SiteStatus.published))


@router.post("/guests/{guest_id}/regenerate-link", response_model=GuestOut)
async def regenerate_link(guest_id: uuid.UUID, access: EditAccess, db: DbSession):
    return await service.guest_with_rsvp(db, await service.regenerate_token(db, access.wedding.id, guest_id))


@router.post("/guests/{guest_id}/mark-sent", response_model=GuestOut)
async def mark_sent(guest_id: uuid.UUID, access: EditAccess, db: DbSession):
    return await service.guest_with_rsvp(db, await service.mark_sent(db, access.wedding.id, guest_id))


@router.put("/guests/{guest_id}/rsvp", response_model=GuestOut)
async def set_rsvp(guest_id: uuid.UUID, body: ManualRsvpIn, access: EditAccess, db: DbSession):
    """Mehmon telefon orqali javob bergan bo'lsa — qo'lda belgilash."""
    return await service.guest_with_rsvp(db, await service.manual_rsvp(db, access.wedding.id, guest_id, body))


@router.delete("/guests/{guest_id}/rsvp", response_model=GuestOut)
async def clear_rsvp(guest_id: uuid.UUID, access: EditAccess, db: DbSession):
    return await service.guest_with_rsvp(db, await service.clear_rsvp(db, access.wedding.id, guest_id))
