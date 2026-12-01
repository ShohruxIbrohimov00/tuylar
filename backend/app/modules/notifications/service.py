import uuid
from collections.abc import Iterable

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import utcnow
from app.modules.notifications.models import Notification


def notify(db: AsyncSession, user_ids: Iterable[uuid.UUID], type_: str, payload: dict) -> None:
    for uid in set(user_ids):
        db.add(Notification(user_id=uid, type=type_, payload=payload))


async def list_for_user(db: AsyncSession, user_id: uuid.UUID, offset: int, limit: int,
                        unread_only: bool) -> tuple[list[Notification], int]:
    cond = [Notification.user_id == user_id]
    if unread_only:
        cond.append(Notification.read_at.is_(None))
    total = await db.scalar(select(func.count()).select_from(Notification).where(*cond))
    rows = await db.scalars(select(Notification).where(*cond)
                            .order_by(Notification.created_at.desc()).offset(offset).limit(limit))
    return list(rows), total or 0


async def unread_count(db: AsyncSession, user_id: uuid.UUID) -> int:
    return await db.scalar(select(func.count()).select_from(Notification)
                           .where(Notification.user_id == user_id, Notification.read_at.is_(None))) or 0


async def mark_read(db: AsyncSession, user_id: uuid.UUID, ids: list[uuid.UUID] | None) -> None:
    stmt = update(Notification).where(Notification.user_id == user_id, Notification.read_at.is_(None))
    if ids:
        stmt = stmt.where(Notification.id.in_(ids))
    await db.execute(stmt.values(read_at=utcnow()))
    await db.commit()
