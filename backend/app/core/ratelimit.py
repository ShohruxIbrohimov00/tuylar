from app.core.errors import RateLimited
from app.core.kv import get_store


async def hit(key: str, limit: int, window_seconds: int) -> None:
    """Oyna ichida `limit` dan ko'p chaqiruv bo'lsa 429 qaytaradi."""
    count, ttl = await get_store().incr(f"rl:{key}", window_seconds)
    if count > limit:
        raise RateLimited(details={"retryAfter": ttl})
