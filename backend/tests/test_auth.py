import time

from app.core.config import settings
from app.integrations import telegram
from tests.conftest import (
    init_data,
    login,
    random_phone,
    random_tg_id,
    send_update,
    sent_to,
    share_phone,
    tg_callback,
    tg_message,
)

COOKIE = settings.REFRESH_COOKIE_NAME


async def test_webapp_login_phone_and_refresh(client):
    tg = random_tg_id()
    r = await client.post("/api/v1/auth/telegram/webapp",
                          json={"initData": init_data(tg, first_name="Shohrux", last_name="I", username="sh_i")})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["isNewUser"] is True
    user = body["user"]
    assert user["phone"] is None and user["name"] == "Shohrux I" and user["telegramUsername"] == "sh_i"
    assert user["hasTelegram"] and user["role"] == "couple"
    first_refresh = r.cookies.get(COOKIE)
    assert first_refresh and "httponly" in r.headers["set-cookie"].lower()
    headers = {"Authorization": f"Bearer {body['accessToken']}"}

    # Raqam faqat Telegram'dagi kontakt orqali (Telegram tasdiqlagan) — boshqa odamning kontakti qabul qilinmaydi
    phone = random_phone()
    await send_update(client, tg_message(tg, contact={"phone_number": phone[1:], "user_id": tg + 1}))
    assert (await client.get("/api/v1/me", headers=headers)).json()["phone"] is None
    await share_phone(client, tg, phone)
    assert (await client.get("/api/v1/me", headers=headers)).json()["phone"] == phone
    # Bu raqam boshqa akkauntga ulana olmaydi
    other = random_tg_id()
    await client.post("/api/v1/auth/telegram/webapp", json={"initData": init_data(other)})
    await share_phone(client, other, phone)
    assert "boshqa akkaunt" in sent_to(other)[-1]["text"]

    r = await client.patch("/api/v1/me", json={"name": "Shohrux", "locale": "ru", "telegramNotify": False},
                           headers=headers)
    assert r.json()["name"] == "Shohrux" and r.json()["locale"] == "ru" and r.json()["telegramNotify"] is False

    # Qayta kirish — yangi foydalanuvchi emas, ism saqlanadi
    r = await client.post("/api/v1/auth/telegram/webapp", json={"initData": init_data(tg, first_name="Boshqa")})
    assert r.json()["isNewUser"] is False and r.json()["user"]["name"] == "Shohrux"

    # Refresh rotatsiyasi; eski token qayta ishlatilsa — butun oila bekor
    client.cookies.clear()
    r = await client.post("/api/v1/auth/refresh", cookies={COOKIE: first_refresh})
    assert r.status_code == 200 and r.json()["accessToken"]
    second_refresh = r.cookies.get(COOKIE)
    client.cookies.clear()
    assert (await client.post("/api/v1/auth/refresh", cookies={COOKIE: first_refresh})).status_code == 401
    assert (await client.post("/api/v1/auth/refresh", cookies={COOKIE: second_refresh})).status_code == 401


async def test_webapp_rejects_forged_or_old_data(client):
    tg = random_tg_id()
    good = init_data(tg)
    forged = good.replace("Test", "Hack")
    r = await client.post("/api/v1/auth/telegram/webapp", json={"initData": forged})
    assert r.status_code == 401 and r.json()["error"]["code"] == "TELEGRAM_AUTH_INVALID"
    other_bot = telegram.sign_init_data({"auth_date": str(int(time.time())), "user": f'{{"id":{tg}}}'},
                                        token="999:OTHER")
    assert (await client.post("/api/v1/auth/telegram/webapp", json={"initData": other_bot})).status_code == 401
    old = telegram.sign_init_data({"auth_date": str(int(time.time()) - 3 * 86400), "user": f'{{"id":{tg}}}'})
    assert (await client.post("/api/v1/auth/telegram/webapp", json={"initData": old})).status_code == 401


async def test_browser_login_confirmed_in_bot(client):
    cfg = (await client.get("/api/v1/auth/telegram/config")).json()
    assert cfg == {"botUsername": "tuylar_test_bot", "botUrl": "https://t.me/tuylar_test_bot"}
    ua = "Mozilla/5.0 (Windows NT 10.0) Chrome/120"
    r = await client.post("/api/v1/auth/telegram/start", headers={"User-Agent": ua})
    assert r.status_code == 200
    req = r.json()
    assert req["botUrl"].startswith("https://t.me/tuylar_test_bot?start=login_")
    start = req["botUrl"].split("start=")[1]
    poll = {"requestId": req["requestId"], "pollSecret": req["pollSecret"]}
    assert (await client.post("/api/v1/auth/telegram/poll", json=poll)).json() == {"status": "pending", "login": None}
    bad = await client.post("/api/v1/auth/telegram/poll", json={**poll, "pollSecret": "wrong"})
    assert bad.status_code == 404

    tg = random_tg_id()
    await send_update(client, tg_message(tg, f"/start {start}"))
    confirm = next(m for m in sent_to(tg) if "Saytga kirish" in m["text"])
    assert "Chrome" in confirm["text"] and "Windows" in confirm["text"]
    yes = confirm["reply_markup"]["inline_keyboard"][0][0]["callback_data"]
    assert yes == f"lg:ok:{req['requestId']}"
    # Telefoni yo'q — kontakt so'raladi
    assert any(m["reply_markup"].get("keyboard", [[{}]])[0][0].get("request_contact") for m in sent_to(tg)
               if m.get("reply_markup"))
    # Havolani boshqa odam ochsa ham tasdiqlay olmaydi
    intruder = random_tg_id()
    await send_update(client, tg_message(intruder, f"/start {start}"))
    assert "eskirgan" in sent_to(intruder)[-1]["text"]
    await send_update(client, tg_callback(intruder, yes))
    assert (await client.post("/api/v1/auth/telegram/poll", json=poll)).json()["status"] == "pending"

    await send_update(client, tg_callback(tg, yes))
    r = await client.post("/api/v1/auth/telegram/poll", json=poll)
    body = r.json()
    assert body["status"] == "confirmed" and body["login"]["accessToken"] and r.cookies.get(COOKIE)
    me = (await client.get("/api/v1/me", headers={"Authorization": f"Bearer {body['login']['accessToken']}"})).json()
    assert me["hasTelegram"]
    # Bir martalik
    assert (await client.post("/api/v1/auth/telegram/poll", json=poll)).status_code == 404


async def test_browser_login_rejected(client):
    req = (await client.post("/api/v1/auth/telegram/start")).json()
    tg = random_tg_id()
    await send_update(client, tg_message(tg, f"/start {req['botUrl'].split('start=')[1]}"))
    await send_update(client, tg_callback(tg, f"lg:no:{req['requestId']}"))
    r = await client.post("/api/v1/auth/telegram/poll",
                          json={"requestId": req["requestId"], "pollSecret": req["pollSecret"]})
    assert r.json() == {"status": "rejected", "login": None}


async def test_logout_revokes_refresh(client):
    r = await client.post("/api/v1/auth/telegram/webapp", json={"initData": init_data(random_tg_id())})
    token = r.cookies.get(COOKIE)
    client.cookies.clear()
    assert (await client.post("/api/v1/auth/logout", cookies={COOKIE: token})).status_code == 200
    assert (await client.post("/api/v1/auth/refresh", cookies={COOKIE: token})).status_code == 401


async def test_blocked_user_cannot_login(client):
    from app.core.db import SessionLocal
    from app.modules.users.models import User

    h = await login(client)
    async with SessionLocal() as db:
        u = await db.get(User, __import__("uuid").UUID(h["_user_id"]))
        u.is_active = False
        await db.commit()
    r = await client.post("/api/v1/auth/telegram/webapp", json={"initData": init_data(h["_tg"])})
    assert r.status_code == 403 and r.json()["error"]["code"] == "USER_BLOCKED"


async def test_protected_routes_require_token(client):
    assert (await client.get("/api/v1/me")).status_code == 401
    r = await client.get("/api/v1/me", headers={"Authorization": "Bearer garbage"})
    assert r.status_code == 401 and r.json()["error"]["code"] == "TOKEN_INVALID"


async def test_reference_data(client):
    regions = (await client.get("/api/v1/regions")).json()
    assert len(regions) == 14
    tashkent = next(r for r in regions if r["slug"] == "toshkent-shahri")
    assert len(tashkent["districts"]) == 12
    assert tashkent["name"] == {"uz": "Toshkent shahri", "ru": "г. Ташкент"}
    cats = (await client.get("/api/v1/categories")).json()
    assert any(c["kind"] == "venue" for c in cats)
    assert len((await client.get("/api/v1/invitation-templates")).json()) == 4
