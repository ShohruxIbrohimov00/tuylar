"""Fon vazifalari va ARQ worker sozlamalari.

Ishga tushirish (production): `arq app.worker.WorkerSettings`
"""

import logging
import uuid

from app.core.config import settings
from app.core.db import SessionLocal
from app.core.tasks import task

log = logging.getLogger("app.worker")


@task
async def telegram_push_task(ctx: dict, user_id: str, type_: str, payload: dict) -> None:
    from app.modules.telegram.push import push

    async with SessionLocal() as db:
        await push(db, uuid.UUID(user_id), type_, payload)


@task
async def telegram_avatar_task(ctx: dict, user_id: str) -> None:
    """Telegram profil rasmi avatar sifatida saqlanadi (faqat avatar hali yo'q bo'lsa)."""
    from app.integrations import telegram
    from app.integrations.storage import get_storage
    from app.modules.media.models import Media, MediaKind, MediaStatus
    from app.modules.media.service import process_media
    from app.modules.users.models import User

    async with SessionLocal() as db:
        user = await db.get(User, uuid.UUID(user_id))
        if user is None or user.telegram_id is None or user.avatar_media_id is not None:
            return
        data = await telegram.download_profile_photo(user.telegram_id)
        if not data or len(data) > settings.MEDIA_MAX_IMAGE_MB * 1024 * 1024:
            return
        media = Media(id=uuid.uuid4(), owner_user_id=user.id, kind=MediaKind.image, mime="image/jpeg",
                      original_name="telegram.jpg", size_bytes=len(data))
        media.storage_key = f"u/{user.id.hex}/{media.id.hex}.jpg"
        db.add(media)
        await db.commit()
        await get_storage().write(media.storage_key, data, "image/jpeg")
        await process_media(db, media.id)
        await db.refresh(media)
        if media.status == MediaStatus.ready:
            await db.refresh(user)
            if user.avatar_media_id is None:
                user.avatar_media_id = media.id
                await db.commit()


@task
async def process_media_task(ctx: dict, media_id: str) -> None:
    from app.modules.media.service import process_media

    async with SessionLocal() as db:
        await process_media(db, uuid.UUID(media_id))


async def telegram_daily_task(ctx: dict) -> None:
    from app.modules.telegram.bot import daily_digest

    async with SessionLocal() as db:
        sent = await daily_digest(db)
    log.info("Kunlik eslatma: %s ta xabar", sent)


def _cron_jobs() -> list:
    from arq.cron import cron

    # 04:00 UTC = 09:00 Toshkent
    return [cron(telegram_daily_task, hour={4}, minute={0})]


class WorkerSettings:
    functions = [telegram_push_task, telegram_avatar_task, process_media_task]
    cron_jobs = _cron_jobs()
    max_tries = 3

    @staticmethod
    def redis_settings():
        from arq.connections import RedisSettings

        return RedisSettings.from_dsn(settings.REDIS_URL or "redis://localhost:6379")


WorkerSettings.redis_settings = WorkerSettings.redis_settings()  # type: ignore[assignment]
