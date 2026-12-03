import hmac
import logging

from fastapi import APIRouter, Header, Request

from app.core.config import settings
from app.core.errors import Forbidden
from app.modules.telegram import bot
from app.shared.deps import DbSession

log = logging.getLogger("app.telegram")

router = APIRouter(prefix="/telegram", tags=["Telegram"], include_in_schema=False)


@router.post("/webhook")
async def webhook(request: Request, db: DbSession,
                  secret: str | None = Header(None, alias="X-Telegram-Bot-Api-Secret-Token")):
    """Telegram Bot API webhook. Sir `TELEGRAM_WEBHOOK_SECRET` bilan tekshiriladi (production'da majburiy)."""
    expected = settings.TELEGRAM_WEBHOOK_SECRET
    if expected and not hmac.compare_digest(secret or "", expected):
        raise Forbidden()
    if not expected and settings.is_production:
        raise Forbidden()
    update = await request.json()
    try:
        await bot.handle_update(db, update)
    except Exception:
        # Telegram xato javobda yangilanishni qayta-qayta yuboradi — xatoni logga yozib 200 qaytaramiz
        await db.rollback()
        log.exception("Telegram yangilanishini qayta ishlashda xato: %s", update.get("update_id"))
    return {"ok": True}
