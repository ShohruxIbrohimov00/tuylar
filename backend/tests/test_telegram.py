"""Telegram bot: xabarnomalar, tugmalar orqali amallar, menyu va kunlik eslatma."""

from datetime import timedelta

from app.core.db import SessionLocal
from app.core.types import local_today
from app.integrations import telegram
from app.modules.telegram.texts import T
from app.modules.users.models import UserRole
from app.modules.vendors.models import Vendor, VendorStatus
from tests.conftest import auth, create_wedding, login, send_update, sent_to, tg_callback, tg_message
from tests.test_admin import _with_role
from tests.test_vendors import _make_venue, _set_status

DATE = (local_today() + timedelta(days=200)).isoformat()


def _buttons(msg: dict) -> list[dict]:
    return [b for row in (msg.get("reply_markup") or {}).get("inline_keyboard", []) for b in row]


def _cb(msg: dict, prefix: str) -> str:
    return next(b["callback_data"] for b in _buttons(msg) if b.get("callback_data", "").startswith(prefix))


async def _venue_with_client(client):
    owner, vendor_id, _ = await _make_venue(client, "Telegram saroyi")
    await _set_status(vendor_id, VendorStatus.active)
    slug = (await client.get("/api/v1/me/vendor", headers=auth(owner))).json()["slug"]
    h = await login(client)
    wedding = await create_wedding(client, h, eventDate=DATE, guestEstimate=150)
    r = await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(h), json={
        "name": "Zuhra", "phone": "901112233", "eventDate": DATE, "guestCount": 150, "slot": "evening",
        "message": "Kechki to'y <b>uchun</b>"})
    assert r.status_code == 201, r.text
    from app.modules.notifications.service import drain

    await drain()
    return owner, h, wedding, r.json()["id"], vendor_id


async def test_inquiry_offer_accept_and_reply_from_bot(client):
    owner, h, wedding, iid, _ = await _venue_with_client(client)
    # Vendorga so'rov keldi: tafsilotlar (HTML xavfsiz), javob va taklif tugmalari
    note = next(m for m in sent_to(owner["_tg"]) if "Yangi soʻrov" in m["text"])
    assert "&lt;b&gt;uchun" in note["text"] and "150" in note["text"]
    assert _cb(note, "rp:") == f"rp:{iid}"

    # Vendor botdan javob yozadi: tugma → matn
    await send_update(client, tg_callback(owner["_tg"], f"rp:{iid}"))
    assert sent_to(owner["_tg"])[-1]["reply_markup"] == {"force_reply": True}
    await send_update(client, tg_message(owner["_tg"], "Assalomu alaykum, kechki vaqt bo'sh!"))
    thread = (await client.get(f"/api/v1/inquiries/{iid}", headers=auth(h))).json()
    assert any(m["text"] == "Assalomu alaykum, kechki vaqt bo'sh!" for m in thread["messages"])
    # Mijozga Telegram'da xabar keldi; unga "reply" qilib javob yozadi
    got = next(m for m in sent_to(h["_tg"]) if "kechki vaqt bo" in m["text"])
    assert got
    msg_id = await _last_message_id(h["_tg"])
    await send_update(client, tg_message(h["_tg"], "Rahmat, narxi qancha?",
                                         reply_to_message={"message_id": msg_id, "chat": {"id": h["_tg"]}}))
    thread = (await client.get(f"/api/v1/inquiries/{iid}", headers=auth(owner))).json()
    assert thread["messages"][-1]["text"] == "Rahmat, narxi qancha?"
    assert any("narxi qancha" in m["text"] for m in sent_to(owner["_tg"]))

    # Taklif → mijozga Qabul/Rad tugmalari bilan keladi; vendor o'z taklifini qabul qila olmaydi
    r = await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": DATE, "slot": "evening", "title": "Katta zal", "quantity": 150, "priceTotal": 25_000_000,
        "prepayment": 5_000_000})
    assert r.status_code == 201
    offer_id = r.json()["id"]
    from app.modules.notifications.service import drain

    await drain()
    offer_msg = next(m for m in sent_to(h["_tg"]) if "Yangi taklif" in m["text"])
    assert "25 000 000" in offer_msg["text"] and "kechki" in offer_msg["text"]
    accept = _cb(offer_msg, "of:ok:")
    assert accept == f"of:ok:{offer_id}"
    before = len(sent_to(owner["_tg"], "answerCallbackQuery"))
    await send_update(client, tg_callback(owner["_tg"], accept))
    alerts = [m for m, p in telegram.sent if m == "answerCallbackQuery" and p.get("show_alert")]
    assert alerts  # OFFER_OWN — ogohlantirish
    assert len(sent_to(owner["_tg"], "answerCallbackQuery")) == before

    await send_update(client, tg_callback(h["_tg"], accept))
    thread = (await client.get(f"/api/v1/inquiries/{iid}", headers=auth(h))).json()
    assert thread["status"] == "booked"
    edited = [p for m, p in telegram.sent if m == "editMessageText" and p["chat_id"] == h["_tg"]]
    assert "bron tasdiqlandi" in edited[-1]["text"]
    # To'yxona ishi o'zi bajarildi; ikkala tomonga "Bron tasdiqlandi"
    tasks = (await client.get(f"/api/v1/weddings/{wedding['id']}/tasks", headers=auth(h))).json()
    assert next(t for t in tasks if t["vendorCategories"] == ["venues"])["isDone"]
    assert any("Bron tasdiqlandi" in m["text"] for m in sent_to(owner["_tg"]))


async def _last_message_id(tg_id: int) -> int:
    """Soxta rejimda sendMessage natijasidagi message_id: yuborilgan so'rovlar tartibidan hisoblanadi."""
    from app.core.kv import get_store
    from app.modules.telegram.push import reply_key

    # reply_key orqali saqlangan id ni topamiz (oxirgi 50 ta id ichidan)
    for mid in range(telegram._fake_message_id, telegram._fake_message_id - 200, -1):  # noqa: SLF001
        if await get_store().get_value(reply_key(tg_id, mid)):
            return mid
    raise AssertionError("reply xaritasi topilmadi")


async def test_moderation_from_bot(client):
    admin = await _with_role(client, UserRole.admin)
    owner, vendor_id, _ = await _make_venue(client, "Moderatsiya zali")
    await client.patch("/api/v1/me/vendor", headers=auth(owner), json={"phone": "+998901234567"})
    r = await client.post("/api/v1/me/vendor/submit", headers=auth(owner))
    assert r.status_code == 200, r.text
    from app.modules.notifications.service import drain

    await drain()
    note = next(m for m in sent_to(admin["_tg"]) if "Moderatsiya zali" in m["text"])
    assert _cb(note, "vd:ok:") == f"vd:ok:{vendor_id}"
    # Oddiy foydalanuvchi bosa olmaydi
    await send_update(client, tg_callback(owner["_tg"], f"vd:ok:{vendor_id}"))
    async with SessionLocal() as db:
        assert (await db.get(Vendor, vendor_id)).status == VendorStatus.pending
    # Admin rad etadi — sabab so'raladi
    await send_update(client, tg_callback(admin["_tg"], f"vd:no:{vendor_id}"))
    await send_update(client, tg_message(admin["_tg"], "Rasmlar sifatsiz"))
    async with SessionLocal() as db:
        v = await db.get(Vendor, vendor_id)
        assert v.status == VendorStatus.rejected and v.reject_reason == "Rasmlar sifatsiz"
    assert any("rad etildi" in m["text"] and "Rasmlar sifatsiz" in m["text"] for m in sent_to(owner["_tg"]))


async def test_menu_buttons_and_settings(client):
    h = await login(client)
    wedding = await create_wedding(client, h, eventDate=DATE)
    tg = h["_tg"]
    for key in ("wedding", "tasks", "catalog", "deals", "settings"):
        n = len(sent_to(tg))
        await send_update(client, tg_message(tg, T[f"btn.{key}"]["uz"]))
        assert len(sent_to(tg)) > n, key
    card = next(m for m in sent_to(tg) if "Shohrux" in m["text"] and "Budjet" in m["text"])
    assert "Zuhra" in card["text"]
    tasks = next(m for m in sent_to(tg) if "Navbatdagi ishlar" in m["text"])
    urls = [b.get("url") or b.get("web_app", {}).get("url") for b in _buttons(tasks)]
    assert any(f"/toylar/{wedding['id']}/mehmonlar" in u for u in urls)
    assert any("/katalog?category=venues" in u for u in urls)
    # Xabarnomalarni o'chirish va tilni almashtirish
    await send_update(client, tg_callback(tg, "st:ntf"))
    assert (await client.get("/api/v1/me", headers=auth(h))).json()["telegramNotify"] is False
    await send_update(client, tg_callback(tg, "st:lang:ru"))
    assert (await client.get("/api/v1/me", headers=auth(h))).json()["locale"] == "ru"
    menu = sent_to(tg)[-1]["reply_markup"]["keyboard"]
    assert menu[0][0]["text"] == T["btn.wedding"]["ru"]
    # Ruscha tugma ham taniladi
    n = len(sent_to(tg))
    await send_update(client, tg_message(tg, T["btn.tasks"]["ru"]))
    assert "Ближайшие задачи" in sent_to(tg)[n]["text"]


async def test_vendor_menu(client):
    owner, _h, _w, _iid, _vid = await _venue_with_client(client)
    tg = owner["_tg"]
    await send_update(client, tg_message(tg, "/menu"))
    kb = sent_to(tg)[-1]["reply_markup"]["keyboard"]
    assert kb[0][0]["text"] == T["btn.inquiries"]["uz"]
    for key in ("inquiries", "busy", "stats", "cabinet"):
        n = len(sent_to(tg))
        await send_update(client, tg_message(tg, T[f"btn.{key}"]["uz"]))
        assert len(sent_to(tg)) > n, key
    assert any("Zuhra" in m["text"] and "Ochiq soʻrovlar" in m["text"] for m in sent_to(tg))
    assert any("Koʻrishlar" in m["text"] for m in sent_to(tg))


async def test_start_without_phone_asks_contact(client):
    from tests.conftest import random_tg_id

    tg = random_tg_id()
    await send_update(client, tg_message(tg, "/start"))
    msgs = sent_to(tg)
    assert "Assalomu alaykum" in msgs[0]["text"]
    assert msgs[-1]["reply_markup"]["keyboard"][0][0]["request_contact"] is True
    # Raqamsiz menyu tugmalari ishlamaydi — yana raqam so'raladi
    await send_update(client, tg_message(tg, T["btn.wedding"]["uz"]))
    assert sent_to(tg)[-1]["reply_markup"]["keyboard"][0][0]["request_contact"] is True


async def test_daily_digest(client):
    from app.modules.telegram.bot import daily_digest

    h = await login(client)
    soon = (local_today() + timedelta(days=7)).isoformat()
    await create_wedding(client, h, eventDate=soon)
    async with SessionLocal() as db:
        await daily_digest(db)
    digest = next(m for m in sent_to(h["_tg"]) if "Xayrli tong" in m["text"])
    assert "7 kun" in digest["text"]
