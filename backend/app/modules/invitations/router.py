from fastapi import APIRouter, Query, Request, Response

from app.modules.invitations import service
from app.modules.invitations.models import SiteStatus
from app.modules.invitations.schemas import (
    PublicGuest,
    PublicInvitationOut,
    PublicRsvpIn,
    SiteCreate,
    SiteOut,
    SiteUpdate,
    TemplateOut,
    ViewsOut,
)
from app.modules.weddings.access import EditAccess, ManageAccess, ViewAccess
from app.shared.deps import DbSession, client_ip

router = APIRouter(tags=["Invitations"])
public_router = APIRouter(prefix="/public", tags=["Public"])


@router.get("/invitation-templates", response_model=list[TemplateOut])
async def list_templates(db: DbSession):
    return await service.list_templates(db)


@router.get("/weddings/{wedding_id}/invitation", response_model=SiteOut)
async def get_invitation(access: ViewAccess, db: DbSession):
    return await service.site_out(db, await service.get_site(db, access.wedding.id))


@router.post("/weddings/{wedding_id}/invitation", response_model=SiteOut, status_code=201)
async def create_invitation(body: SiteCreate, access: EditAccess, db: DbSession):
    """Shablondan taklifnoma yaratadi: bloklar to'y ma'lumotlari bilan oldindan to'ldiriladi."""
    return await service.site_out(db, await service.create_site(db, access, body))


@router.patch("/weddings/{wedding_id}/invitation", response_model=SiteOut)
async def update_invitation(body: SiteUpdate, access: EditAccess, db: DbSession):
    return await service.site_out(db, await service.update_site(db, access, body))


@router.delete("/weddings/{wedding_id}/invitation", status_code=204)
async def delete_invitation(access: ManageAccess, db: DbSession):
    await service.delete_site(db, access)
    return Response(status_code=204)


@router.post("/weddings/{wedding_id}/invitation/publish", response_model=SiteOut)
async def publish(access: EditAccess, db: DbSession):
    return await service.site_out(db, await service.set_status(db, access, SiteStatus.published))


@router.post("/weddings/{wedding_id}/invitation/unpublish", response_model=SiteOut)
async def unpublish(access: EditAccess, db: DbSession):
    return await service.site_out(db, await service.set_status(db, access, SiteStatus.draft))


@router.get("/weddings/{wedding_id}/invitation/preview", response_model=PublicInvitationOut)
async def preview(access: ViewAccess, db: DbSession):
    """Nashr qilinmagan taklifnomani egasi ko'rishi uchun (ko'rishlar hisoblanmaydi)."""
    return await service.preview(db, access.wedding.id)


@router.get("/weddings/{wedding_id}/invitation/views", response_model=ViewsOut)
async def invitation_views(access: ViewAccess, db: DbSession):
    return await service.views(db, access.wedding.id)


@public_router.get("/invitations/{slug}", response_model=PublicInvitationOut)
async def public_invitation(slug: str, request: Request, db: DbSession,
                            g: str | None = Query(None, max_length=64, description="Mehmonning shaxsiy tokeni")):
    return await service.public_view(db, slug, g, client_ip(request), request.headers.get("user-agent"))


@public_router.post("/invitations/{slug}/rsvp", response_model=PublicGuest)
async def public_rsvp(slug: str, body: PublicRsvpIn, request: Request, db: DbSession):
    return await service.public_rsvp(db, slug, body, client_ip(request))
