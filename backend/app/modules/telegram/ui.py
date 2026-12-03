"""Tugmalar va havolalar."""

from __future__ import annotations

from app.core.config import settings
from app.modules.telegram.texts import t
from app.modules.users.models import User, UserRole

STAFF = {UserRole.moderator, UserRole.admin}


def site_url(path: str = "/") -> str:
    return settings.PUBLIC_SITE_URL.rstrip("/") + path


def open_btn(text: str, path: str = "/") -> dict:
    """Ilovani ochadigan tugma: HTTPS bo'lsa Telegram ichida Mini App, aks holda oddiy havola."""
    url = site_url(path)
    if url.startswith("https://"):
        return {"text": text, "web_app": {"url": url}}
    return {"text": text, "url": url}


def cb(text: str, data: str) -> dict:
    assert len(data.encode()) <= 64, data
    return {"text": text, "callback_data": data}


def inline(*rows: list[dict] | None) -> dict:
    return {"inline_keyboard": [r for r in rows if r]}


def main_menu(user: User) -> dict:
    loc = user.locale
    if not user.phone:
        return phone_keyboard(user)
    b = lambda key: {"text": t(loc, f"btn.{key}")}  # noqa: E731
    rows: list[list[dict]] = []
    if user.role in STAFF:
        rows.append([b("moderation")])
    if user.role == UserRole.vendor:
        rows += [[b("inquiries"), b("busy")], [b("stats"), b("cabinet")], [b("wedding"), b("settings")]]
    else:
        rows += [[b("wedding"), b("tasks")], [b("catalog"), b("deals")], [b("settings")]]
    return {"keyboard": rows, "resize_keyboard": True, "is_persistent": True}


def phone_keyboard(user: User) -> dict:
    return {"keyboard": [[{"text": t(user.locale, "btn.share_phone"), "request_contact": True}]],
            "resize_keyboard": True, "one_time_keyboard": True}


def force_reply(placeholder: str | None = None) -> dict:
    d: dict = {"force_reply": True}
    if placeholder:
        d["input_field_placeholder"] = placeholder[:64]
    return d
