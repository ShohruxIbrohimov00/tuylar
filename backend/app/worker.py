"""Fon vazifalari va ARQ worker sozlamalari.

Ishga tushirish (production): `arq app.worker.WorkerSettings`
"""

import logging
import uuid

from app.core.config import settings
from app.core.db import SessionLocal
from app.core.tasks import task
from app.integrations import sms

log = logging.getLogger("app.worker")


@task
async def send_sms_task(ctx: dict, phone: str, text: str) -> None:
    await sms.send_sms(phone, text)


@task
async def process_media_task(ctx: dict, media_id: str) -> None:
    from app.modules.media.service import process_media

    async with SessionLocal() as db:
        await process_media(db, uuid.UUID(media_id))


class WorkerSettings:
    functions = [send_sms_task, process_media_task]
    max_tries = 3

    @staticmethod
    def redis_settings():
        from arq.connections import RedisSettings

        return RedisSettings.from_dsn(settings.REDIS_URL or "redis://localhost:6379")


WorkerSettings.redis_settings = WorkerSettings.redis_settings()  # type: ignore[assignment]
