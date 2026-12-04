import asyncio
import logging
import uuid
from collections.abc import Iterable

from sqlalchemy import event, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.core.security import utcnow
from app.modules.notifications.models import Notification

log = logging.getLogger("app.notifications")

# Telegram'ga yuboriladigan xabarlar tranzaksiya muvaffaqiyatli commit bo'lgandan keyingina navbatga qo'yiladi
_PUSH_KEY = "telegram_push"
_background: set[asyncio.Task] = set()


def notify(db: AsyncSession, user_ids: Iterable[uuid.UUID], type_: str, payload: dict,
           telegram: bool = True) -> None:
    """Ilovadagi xabarnoma + Telegram xabari (foydalanuvchida Telegram bo'lsa va o'chirmagan bo'lsa)."""
    ids = set(user_ids)
    for uid in ids:
        db.add(Notification(user_id=uid, type=type_, payload=payload))
    if telegram:
        push(db, ids, type_, payload)


async def staff_ids(db: AsyncSession) -> list[uuid.UUID]:
    """Moderatsiya xabarlari oluvchilar: moderatorlar va adminlar."""
    from app.modules.users.models import User, UserRole

    return list(await db.scalars(select(User.id).where(
        User.role.in_([UserRole.moderator, UserRole.admin]), User.is_active.is_(True))))


def push(db: AsyncSession, user_ids: Iterable[uuid.UUID], type_: str, payload: dict) -> None:
    """Faqat Telegram xabari (ilovadagi ro'yxatga yozilmaydi) — masalan, yozishmadagi har bir xabar."""
    db.sync_session.info.setdefault(_PUSH_KEY, []).extend((uid, type_, payload) for uid in set(user_ids))


@event.listens_for(Session, "after_commit")
def _after_commit(session: Session) -> None:
    items = session.info.pop(_PUSH_KEY, None)
    if not items:
        return
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        return
    t = loop.create_task(_dispatch(items))
    _background.add(t)
    t.add_done_callback(_background.discard)


@event.listens_for(Session, "after_rollback")
def _after_rollback(session: Session) -> None:
    session.info.pop(_PUSH_KEY, None)


async def _dispatch(items: list[tuple[uuid.UUID, str, dict]]) -> None:
    from app.core.tasks import enqueue

    for uid, type_, payload in items:
        try:
            await enqueue("telegram_push_task", user_id=str(uid), type_=type_, payload=payload)
        except Exception:
            log.exception("Telegram xabarini navbatga qo'yib bo'lmadi")


async def drain() -> None:
    """Navbatdagi Telegram xabarlari yuborilguncha kutish (testlar va CLI uchun)."""
    while _background:
        await asyncio.gather(*list(_background), return_exceptions=True)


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
