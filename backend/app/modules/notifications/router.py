import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query

from app.core.schemas import CamelModel, Message, Page, PageParams
from app.modules.notifications import service
from app.shared.deps import CurrentUser, DbSession

router = APIRouter(prefix="/me/notifications", tags=["Notifications"])


class NotificationOut(CamelModel):
    id: uuid.UUID
    type: str
    payload: dict
    read_at: datetime | None
    created_at: datetime


class UnreadCountOut(CamelModel):
    count: int


class MarkReadIn(CamelModel):
    ids: list[uuid.UUID] | None = None


@router.get("", response_model=Page[NotificationOut])
async def list_notifications(user: CurrentUser, db: DbSession, pages: Annotated[PageParams, Depends()],
                             unread_only: bool = Query(False, alias="unreadOnly")):
    rows, total = await service.list_for_user(db, user.id, pages.offset, pages.page_size, unread_only)
    return Page(items=[NotificationOut.model_validate(r) for r in rows], total=total,
                page=pages.page, page_size=pages.page_size)


@router.get("/unread-count", response_model=UnreadCountOut)
async def unread_count(user: CurrentUser, db: DbSession):
    return UnreadCountOut(count=await service.unread_count(db, user.id))


@router.post("/read", response_model=Message)
async def mark_read(body: MarkReadIn, user: CurrentUser, db: DbSession):
    await service.mark_read(db, user.id, body.ids)
    return Message(message="ok")
