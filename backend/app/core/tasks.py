"""Fon vazifalari.

TASKS_MODE=arq — vazifa Redis navbatiga qo'yiladi va `arq app.worker.WorkerSettings` bajaradi.
TASKS_MODE=inline — vazifa shu jarayonda darhol bajariladi (lokal ishlash va testlar).
"""

import logging
from collections.abc import Awaitable, Callable
from typing import Any

from app.core.config import settings

log = logging.getLogger("app.tasks")

TaskFn = Callable[..., Awaitable[Any]]
registry: dict[str, TaskFn] = {}
_pool = None


def task(fn: TaskFn) -> TaskFn:
    registry[fn.__name__] = fn
    return fn


async def init_tasks() -> None:
    global _pool
    if settings.TASKS_MODE == "arq":
        from arq import create_pool
        from arq.connections import RedisSettings

        _pool = await create_pool(RedisSettings.from_dsn(settings.REDIS_URL))


async def close_tasks() -> None:
    if _pool is not None:
        await _pool.aclose()


async def enqueue(name: str, **kwargs: Any) -> None:
    if name not in registry:
        raise KeyError(f"Noma'lum vazifa: {name}")
    if _pool is not None:
        await _pool.enqueue_job(name, **kwargs)
        return
    try:
        await registry[name]({}, **kwargs)
    except Exception:
        log.exception("Inline vazifa xatosi: %s", name)
