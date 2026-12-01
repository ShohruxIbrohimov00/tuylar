"""Eskiz.uz SMS shlyuzi.

Diqqat: Eskiz SMS matnini oldindan tasdiqlangan shablon bo'yicha qabul qiladi.
`OTP_TEMPLATE` matnini Eskiz kabinetida shablon sifatida tasdiqlatish kerak.
"""

import logging

import httpx

from app.core.config import settings

log = logging.getLogger("app.sms")

BASE_URL = "https://notify.eskiz.uz/api"
OTP_TEMPLATE = "Tuylar.uz: tasdiqlash kodi {code}. Hech kimga bermang."

# ESKIZ sozlanmaganda (development/test) yuborilgan xabarlar shu yerda qoladi
sent_messages: list[tuple[str, str]] = []
_token: str | None = None


def is_configured() -> bool:
    return bool(settings.SMS_ENABLED and settings.ESKIZ_EMAIL and settings.ESKIZ_PASSWORD)


async def _login(client: httpx.AsyncClient) -> str:
    resp = await client.post(f"{BASE_URL}/auth/login",
                             data={"email": settings.ESKIZ_EMAIL, "password": settings.ESKIZ_PASSWORD})
    resp.raise_for_status()
    return resp.json()["data"]["token"]


async def send_sms(phone: str, text: str) -> None:
    global _token
    if not is_configured():
        if settings.is_production:
            raise RuntimeError("Eskiz sozlanmagan")
        sent_messages.append((phone, text))
        log.warning("SMS (yuborilmadi, Eskiz sozlanmagan) %s: %s", phone, text)
        return

    async with httpx.AsyncClient(timeout=15) as client:
        for attempt in range(2):
            if _token is None:
                _token = await _login(client)
            resp = await client.post(
                f"{BASE_URL}/message/sms/send",
                headers={"Authorization": f"Bearer {_token}"},
                data={"mobile_phone": phone.lstrip("+"), "message": text, "from": settings.ESKIZ_FROM},
            )
            if resp.status_code == 401 and attempt == 0:
                _token = None  # token muddati tugagan — qayta login
                continue
            resp.raise_for_status()
            return
