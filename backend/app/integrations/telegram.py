"""Telegram Bot API va Mini App (WebApp) imzosini tekshirish.

Token sozlanmagan bo'lsa (development/test) so'rovlar Telegram'ga ketmaydi: `sent` ro'yxatiga yoziladi
va soxta `message_id` qaytadi. Production'da token majburiy (config validator).
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
import time
from typing import Any
from urllib.parse import parse_qsl

import httpx

from app.core.config import settings

log = logging.getLogger("app.telegram")

# Sozlanmagan rejimda yuborilgan so'rovlar: (method, params)
sent: list[tuple[str, dict]] = []
_fake_message_id = 1000


class TelegramError(Exception):
    def __init__(self, status: int, description: str) -> None:
        super().__init__(f"{status}: {description}")
        self.status = status
        self.description = description

    @property
    def blocked(self) -> bool:
        """Foydalanuvchi botni bloklagan yoki chat yo'q — unga boshqa yozmaymiz."""
        d = self.description.lower()
        return self.status == 403 or "chat not found" in d or "user is deactivated" in d


# ─── Mini App imzosi ──────────────────────────

def _secret_key(token: str) -> bytes:
    return hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()


def sign_init_data(fields: dict[str, str], token: str | None = None) -> str:
    """initData yasash (testlar va lokal sinov uchun) — Telegram qanday imzolasa, shunday."""
    from urllib.parse import urlencode

    token = token or settings.TELEGRAM_BOT_TOKEN
    check = "\n".join(f"{k}={v}" for k, v in sorted(fields.items()))
    h = hmac.new(_secret_key(token), check.encode(), hashlib.sha256).hexdigest()
    return urlencode({**fields, "hash": h})


def verify_init_data(init_data: str, max_age: int | None = None) -> dict:
    """Telegram.WebApp.initData ni tekshiradi va `user` lug'atini qaytaradi.

    https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
    """
    from app.core.errors import AppError

    token = settings.TELEGRAM_BOT_TOKEN
    if not token:
        raise AppError("TELEGRAM_NOT_CONFIGURED", status_code=503)
    try:
        pairs = dict(parse_qsl(init_data, keep_blank_values=True, strict_parsing=True))
    except ValueError:
        raise AppError("TELEGRAM_AUTH_INVALID", status_code=401) from None
    received = pairs.pop("hash", "")
    # `signature` maydoni (bo'lsa) ham tekshiruv qatoriga kiradi — faqat `hash` olib tashlanadi
    check = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
    expected = hmac.new(_secret_key(token), check.encode(), hashlib.sha256).hexdigest()
    if not received or not hmac.compare_digest(expected, received):
        raise AppError("TELEGRAM_AUTH_INVALID", status_code=401)
    try:
        auth_date = int(pairs.get("auth_date", "0"))
        user = json.loads(pairs["user"])
        int(user["id"])
    except (KeyError, ValueError, TypeError):
        raise AppError("TELEGRAM_AUTH_INVALID", status_code=401) from None
    if time.time() - auth_date > (max_age or settings.TELEGRAM_AUTH_MAX_AGE):
        raise AppError("TELEGRAM_AUTH_INVALID", status_code=401)
    return user


# ─── Bot API ──────────────────────────────────

def bot_url(start: str | None = None) -> str | None:
    if not settings.TELEGRAM_BOT_USERNAME:
        return None
    base = f"https://t.me/{settings.TELEGRAM_BOT_USERNAME}"
    return f"{base}?start={start}" if start else base


async def call(method: str, **params: Any) -> Any:
    params = {k: v for k, v in params.items() if v is not None}
    if not settings.telegram_configured:
        global _fake_message_id
        sent.append((method, params))
        if settings.ENVIRONMENT == "development":
            log.warning("Telegram (token yo'q, yuborilmadi) %s: %s", method, str(params)[:500])
        _fake_message_id += 1
        return {"message_id": _fake_message_id} if method.startswith(("send", "edit")) else True
    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post(f"{settings.TELEGRAM_API_URL}/bot{settings.TELEGRAM_BOT_TOKEN}/{method}",
                                 json=params)
    try:
        data = resp.json()
    except ValueError:
        raise TelegramError(resp.status_code, resp.text[:200]) from None
    if not data.get("ok"):
        raise TelegramError(data.get("error_code", resp.status_code), data.get("description", ""))
    return data["result"]


async def send_message(chat_id: int, text: str, reply_markup: dict | None = None, **extra: Any) -> dict:
    return await call("sendMessage", chat_id=chat_id, text=text, parse_mode="HTML",
                      link_preview_options={"is_disabled": True}, reply_markup=reply_markup, **extra)


async def edit_message(chat_id: int, message_id: int, text: str, reply_markup: dict | None = None) -> Any:
    try:
        return await call("editMessageText", chat_id=chat_id, message_id=message_id, text=text,
                          parse_mode="HTML", link_preview_options={"is_disabled": True}, reply_markup=reply_markup)
    except TelegramError as e:
        if "not modified" in e.description:
            return None
        raise


async def answer_callback(callback_id: str, text: str | None = None, alert: bool = False) -> None:
    try:
        await call("answerCallbackQuery", callback_query_id=callback_id, text=text, show_alert=alert or None)
    except TelegramError as e:  # eski tugma (callback muddati o'tgan) — e'tiborsiz
        log.info("answerCallbackQuery: %s", e)


async def download_profile_photo(user_id: int) -> bytes | None:
    """Foydalanuvchining Telegram'dagi eng katta profil rasmi (yo'q yoki yashirin bo'lsa None)."""
    if not settings.telegram_configured:
        return None
    photos = await call("getUserProfilePhotos", user_id=user_id, limit=1)
    if not photos.get("total_count"):
        return None
    biggest = max(photos["photos"][0], key=lambda p: p.get("width", 0))
    file = await call("getFile", file_id=biggest["file_id"])
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(
            f"{settings.TELEGRAM_API_URL}/file/bot{settings.TELEGRAM_BOT_TOKEN}/{file['file_path']}")
        resp.raise_for_status()
        return resp.content
