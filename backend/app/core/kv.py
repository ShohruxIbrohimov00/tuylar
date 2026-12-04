"""Kalit-qiymat saqlash: production'da Redis, lokal ishlashda xotira.

Rate limit, dublikat ko'rishlarni filtrlash va kesh uchun ishlatiladi.
"""

import logging
import time
from typing import Protocol

from app.core.config import settings

log = logging.getLogger("app.kv")


class KeyValueStore(Protocol):
    async def incr(self, key: str, ttl_seconds: int) -> tuple[int, int]:
        """Hisoblagichni oshiradi. (yangi qiymat, qolgan soniyalar) qaytaradi."""

    async def set_once(self, key: str, ttl_seconds: int) -> bool:
        """Kalit yo'q bo'lsa o'rnatadi va True qaytaradi."""

    async def delete(self, key: str) -> None: ...

    async def set_value(self, key: str, value: str, ttl_seconds: int) -> None: ...

    async def get_value(self, key: str) -> str | None: ...

    async def close(self) -> None: ...


class MemoryStore:
    def __init__(self) -> None:
        self._data: dict[str, tuple[int, float]] = {}
        self._values: dict[str, tuple[str, float]] = {}

    def _alive(self, key: str) -> tuple[int, float] | None:
        item = self._data.get(key)
        if item and item[1] > time.monotonic():
            return item
        self._data.pop(key, None)
        return None

    async def incr(self, key: str, ttl_seconds: int) -> tuple[int, int]:
        item = self._alive(key)
        now = time.monotonic()
        if item:
            value, exp = item[0] + 1, item[1]
        else:
            value, exp = 1, now + ttl_seconds
        self._data[key] = (value, exp)
        return value, max(1, int(exp - now))

    async def set_once(self, key: str, ttl_seconds: int) -> bool:
        if self._alive(key):
            return False
        self._data[key] = (1, time.monotonic() + ttl_seconds)
        return True

    async def delete(self, key: str) -> None:
        self._data.pop(key, None)
        self._values.pop(key, None)

    async def set_value(self, key: str, value: str, ttl_seconds: int) -> None:
        self._values[key] = (value, time.monotonic() + ttl_seconds)

    async def get_value(self, key: str) -> str | None:
        item = self._values.get(key)
        if item and item[1] > time.monotonic():
            return item[0]
        self._values.pop(key, None)
        return None

    async def close(self) -> None:
        self._data.clear()
        self._values.clear()


class RedisStore:
    def __init__(self, client) -> None:
        self._r = client

    async def incr(self, key: str, ttl_seconds: int) -> tuple[int, int]:
        pipe = self._r.pipeline()
        pipe.incr(key)
        pipe.expire(key, ttl_seconds, nx=True)
        pipe.ttl(key)
        value, _, ttl = await pipe.execute()
        return int(value), max(1, int(ttl))

    async def set_once(self, key: str, ttl_seconds: int) -> bool:
        return bool(await self._r.set(key, 1, ex=ttl_seconds, nx=True))

    async def delete(self, key: str) -> None:
        await self._r.delete(key)

    async def set_value(self, key: str, value: str, ttl_seconds: int) -> None:
        await self._r.set(key, value, ex=ttl_seconds)

    async def get_value(self, key: str) -> str | None:
        return await self._r.get(key)

    async def close(self) -> None:
        await self._r.aclose()


_store: KeyValueStore = MemoryStore()


async def init_store() -> None:
    global _store
    if not settings.REDIS_URL:
        log.warning("REDIS_URL berilmagan: xotiradagi saqlash ishlatiladi (faqat bitta jarayon uchun)")
        return
    from redis.asyncio import Redis

    client = Redis.from_url(settings.REDIS_URL, decode_responses=True)
    try:
        await client.ping()
    except Exception:
        await client.aclose()
        if settings.is_production:
            raise
        log.warning("Redis'ga ulanib bo'lmadi (%s): xotiradagi saqlash ishlatiladi", settings.REDIS_URL)
        return
    _store = RedisStore(client)


async def close_store() -> None:
    await _store.close()


def get_store() -> KeyValueStore:
    return _store
