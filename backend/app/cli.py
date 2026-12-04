"""Buyruqlar qatori.

    python -m app.cli set-role +998901234567 admin     # yoki Telegram ID: set-role tg:123456789 admin
    python -m app.cli telegram-setup                    # webhook, buyruqlar va menyu tugmasini o'rnatish
    python -m app.cli telegram-poll                     # lokal ishlash: webhook'siz (getUpdates) bot
    python -m app.cli telegram-daily                    # kunlik eslatmani hozir yuborish

Foydalanuvchi avval botga /start yozgan (yoki saytga kirgan) bo'lishi kerak.
"""

import argparse
import asyncio
import logging

from sqlalchemy import select

import app.models  # noqa: F401  (barcha jadvallar metadata'ga yuklansin)
from app.core.config import settings
from app.core.db import SessionLocal, engine
from app.modules.users.models import User, UserRole

log = logging.getLogger("app.cli")


async def set_role(who: str, role: str) -> None:
    async with SessionLocal() as db:
        if who.startswith("tg:"):
            user = await db.scalar(select(User).where(User.telegram_id == int(who[3:])))
        else:
            phone = "+" + "".join(c for c in who if c.isdigit())
            user = await db.scalar(select(User).where(User.phone == phone))
        if user is None:
            raise SystemExit("Foydalanuvchi topilmadi: avval botga /start yozing va raqamingizni ulashing")
        user.role = UserRole(role)
        await db.commit()
        print(f"{user.phone or user.telegram_id}: rol = {user.role.value}")
    await engine.dispose()


async def telegram_setup() -> None:
    from app.integrations import telegram

    if not settings.telegram_configured:
        raise SystemExit("TELEGRAM_BOT_TOKEN berilmagan (yoki TELEGRAM_DRY_RUN=true)")
    url = settings.API_PUBLIC_URL.rstrip("/") + "/api/v1/telegram/webhook"
    await telegram.call("setWebhook", url=url, secret_token=settings.TELEGRAM_WEBHOOK_SECRET or None,
                        allowed_updates=["message", "callback_query"], drop_pending_updates=True)
    print("Webhook:", url)
    for lang, items in {
        "uz": [("start", "Boshlash"), ("menu", "Menyu"), ("cancel", "Bekor qilish")],
        "ru": [("start", "Начать"), ("menu", "Меню"), ("cancel", "Отмена")],
    }.items():
        await telegram.call("setMyCommands", commands=[{"command": c, "description": d} for c, d in items],
                            language_code=lang if lang == "ru" else None)
    site = settings.PUBLIC_SITE_URL.rstrip("/")
    if site.startswith("https://"):
        await telegram.call("setChatMenuButton", menu_button={
            "type": "web_app", "text": "Tuylar.uz", "web_app": {"url": site + "/kabinet"}})
        print("Menyu tugmasi (Mini App):", site)
    else:
        print("PUBLIC_SITE_URL HTTPS emas — Mini App tugmasi o'rnatilmadi")
    await telegram.call("setMyDescription", description=(
        "Tuylar.uz — to'yni bir joyda rejalashtirish: to'yxona va mutaxassislar, kelishuvlar, budjet, mehmonlar."))


async def telegram_poll() -> None:
    """Lokal kompyuterda webhook'siz ishlatish (ommaviy HTTPS manzil kerak emas)."""
    from app.core.kv import init_store
    from app.core.tasks import init_tasks
    from app.integrations import telegram
    from app.modules.notifications.service import drain
    from app.modules.telegram.bot import handle_update

    if not settings.telegram_configured:
        raise SystemExit("TELEGRAM_BOT_TOKEN berilmagan (yoki TELEGRAM_DRY_RUN=true)")
    await init_store()
    await init_tasks()
    await telegram.call("deleteWebhook")
    print("Bot ishga tushdi (polling). To'xtatish: Ctrl+C")
    offset = None
    while True:
        try:
            updates = await telegram.call("getUpdates", offset=offset, timeout=30,
                                          allowed_updates=["message", "callback_query"])
        except Exception as e:  # tarmoq uzilishi — qayta urinamiz
            log.warning("getUpdates: %s", e)
            await asyncio.sleep(3)
            continue
        for upd in updates:
            offset = upd["update_id"] + 1
            async with SessionLocal() as db:
                try:
                    await handle_update(db, upd)
                except Exception:
                    await db.rollback()
                    log.exception("Yangilanish xatosi")
            await drain()


async def telegram_daily() -> None:
    from app.modules.telegram.bot import daily_digest

    async with SessionLocal() as db:
        print("Yuborildi:", await daily_digest(db))
    await engine.dispose()


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    parser = argparse.ArgumentParser(prog="python -m app.cli", description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("set-role")
    p.add_argument("who")
    p.add_argument("role", choices=[r.value for r in UserRole])
    sub.add_parser("telegram-setup")
    sub.add_parser("telegram-poll")
    sub.add_parser("telegram-daily")
    args = parser.parse_args()
    match args.cmd:
        case "set-role":
            asyncio.run(set_role(args.who, args.role))
        case "telegram-setup":
            asyncio.run(telegram_setup())
        case "telegram-poll":
            asyncio.run(telegram_poll())
        case "telegram-daily":
            asyncio.run(telegram_daily())


if __name__ == "__main__":
    main()
