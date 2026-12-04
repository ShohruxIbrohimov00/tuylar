import uuid

from fastapi import APIRouter, Request, Response
from sqlalchemy import select

from app.core.schemas import CamelModel
from app.modules.budget import service as budget_service
from app.modules.budget.schemas import BudgetSummaryOut
from app.modules.guests import service as guests_service
from app.modules.guests.schemas import GuestStatsOut
from app.modules.invitations.models import InvitationSite, SiteStatus
from app.modules.invitations.service import public_url
from app.modules.tasks import service as tasks_service
from app.modules.tasks.schemas import TaskOut
from app.modules.weddings import service
from app.modules.weddings.access import EditAccess, ManageAccess, ViewAccess
from app.modules.weddings.schemas import (
    InviteCreate,
    InviteOut,
    InvitePreviewOut,
    MemberOut,
    MemberRoleUpdate,
    WeddingCreate,
    WeddingOut,
    WeddingUpdate,
)
from app.shared.deps import CurrentUser, DbSession, client_ip

router = APIRouter(tags=["Weddings"])


@router.get("/weddings", response_model=list[WeddingOut])
async def list_weddings(user: CurrentUser, db: DbSession):
    return await service.list_for_user(db, user)


@router.post("/weddings", response_model=WeddingOut, status_code=201)
async def create_wedding(body: WeddingCreate, request: Request, user: CurrentUser, db: DbSession):
    """To'y loyihasini yaratadi: standart budjet kategoriyalari va vazifalar ro'yxati qo'shiladi."""
    wedding = await service.create(db, user, body, client_ip(request))
    return service.wedding_out(wedding, "owner")


@router.get("/weddings/{wedding_id}", response_model=WeddingOut)
async def get_wedding(access: ViewAccess):
    return service.wedding_out(access.wedding, access.role)


@router.patch("/weddings/{wedding_id}", response_model=WeddingOut)
async def update_wedding(body: WeddingUpdate, access: EditAccess, db: DbSession):
    return service.wedding_out(await service.update(db, access, body), access.role)


@router.delete("/weddings/{wedding_id}", status_code=204)
async def delete_wedding(request: Request, access: ManageAccess, db: DbSession):
    await service.delete(db, access, client_ip(request))
    return Response(status_code=204)


# ─── Dashboard ────────────────────────────────

class TasksSummary(CamelModel):
    total: int
    done: int
    overdue: int
    upcoming: list[TaskOut]


class InvitationSummary(CamelModel):
    slug: str
    url: str
    status: SiteStatus
    view_count: int


class DashboardOut(CamelModel):
    wedding: WeddingOut
    days_left: int | None
    budget: BudgetSummaryOut
    tasks: TasksSummary
    guests: GuestStatsOut
    invitation: InvitationSummary | None


@router.get("/weddings/{wedding_id}/dashboard", response_model=DashboardOut)
async def dashboard(access: ViewAccess, db: DbSession):
    w = access.wedding
    states = await tasks_service.sync_wedding(db, w.id)
    total, done, overdue = await tasks_service.task_stats(db, w.id)
    site = await db.scalar(select(InvitationSite).where(InvitationSite.wedding_id == w.id))
    return DashboardOut(
        wedding=service.wedding_out(w, access.role),
        days_left=service.days_left(w),
        budget=await budget_service.summary(db, w),
        tasks=TasksSummary(total=total, done=done, overdue=overdue,
                           upcoming=await tasks_service.upcoming(db, w.id, states=states)),
        guests=await guests_service.stats(db, w.id),
        invitation=InvitationSummary(slug=site.slug, url=public_url(site.slug), status=site.status,
                                     view_count=site.view_count) if site else None,
    )


# ─── A'zolar va takliflar ─────────────────────

@router.get("/weddings/{wedding_id}/members", response_model=list[MemberOut])
async def list_members(access: ViewAccess, db: DbSession):
    return await service.list_members(db, access.wedding.id)


@router.patch("/weddings/{wedding_id}/members/{user_id}", response_model=MemberOut)
async def change_member_role(user_id: uuid.UUID, body: MemberRoleUpdate, request: Request,
                             access: ManageAccess, db: DbSession):
    return await service.change_member_role(db, access, user_id, body.role, client_ip(request))


@router.delete("/weddings/{wedding_id}/members/{user_id}", status_code=204)
async def remove_member(user_id: uuid.UUID, request: Request, access: ViewAccess, db: DbSession):
    """Egasi istalgan a'zoni chiqaradi; har bir a'zo o'zini chiqarishi mumkin."""
    await service.remove_member(db, access, user_id, client_ip(request))
    return Response(status_code=204)


@router.get("/weddings/{wedding_id}/member-invites", response_model=list[InviteOut])
async def list_invites(access: ManageAccess, db: DbSession):
    return await service.list_invites(db, access.wedding.id)


@router.post("/weddings/{wedding_id}/member-invites", response_model=InviteOut, status_code=201)
async def create_invite(body: InviteCreate, access: ManageAccess, db: DbSession):
    """Sherik yoki tashkilotchini taklif qilish havolasini yaratadi (7 kun amal qiladi)."""
    return await service.create_invite(db, access, body)


@router.delete("/weddings/{wedding_id}/member-invites/{invite_id}", status_code=204)
async def revoke_invite(invite_id: uuid.UUID, access: ManageAccess, db: DbSession):
    await service.revoke_invite(db, access.wedding.id, invite_id)
    return Response(status_code=204)


@router.get("/wedding-invites/{token}", response_model=InvitePreviewOut)
async def preview_invite(token: str, db: DbSession):
    return await service.preview_invite(db, token)


@router.post("/wedding-invites/{token}/accept", response_model=WeddingOut)
async def accept_invite(token: str, request: Request, user: CurrentUser, db: DbSession):
    return await service.accept_invite(db, user, token, client_ip(request))
