from app.core.config import settings
from tests.conftest import auth, last_code, login, random_phone

COOKIE = settings.REFRESH_COOKIE_NAME


async def test_full_auth_flow(client):
    phone = random_phone()
    r = await client.post("/api/v1/auth/otp/send", json={"phone": phone})
    assert r.status_code == 200
    assert r.json() == {"expiresIn": settings.OTP_TTL_SECONDS, "resendIn": 60}
    assert "devCode" not in r.text and "code" not in r.json()

    wrong = "000000" if last_code(phone) != "000000" else "111111"
    r = await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": wrong})
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "OTP_INVALID"
    assert r.json()["error"]["details"]["attemptsLeft"] == settings.OTP_MAX_ATTEMPTS - 1

    r = await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": last_code(phone)})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["isNewUser"] is True
    assert body["user"]["phone"] == phone and body["user"]["role"] == "couple"
    first_refresh = r.cookies.get(COOKIE)
    assert first_refresh
    assert "httponly" in r.headers["set-cookie"].lower()

    # Kod ikkinchi marta ishlamaydi
    r = await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": last_code(phone)})
    assert r.json()["error"]["code"] == "OTP_EXPIRED"

    headers = {"Authorization": f"Bearer {body['accessToken']}"}
    r = await client.get("/api/v1/me", headers=headers)
    assert r.status_code == 200 and r.json()["phone"] == phone

    r = await client.patch("/api/v1/me", json={"name": "Shohrux", "locale": "ru"}, headers=headers)
    assert r.json()["name"] == "Shohrux" and r.json()["locale"] == "ru"

    # Refresh rotatsiyasi
    r = await client.post("/api/v1/auth/refresh", cookies={COOKIE: first_refresh})
    assert r.status_code == 200 and r.json()["accessToken"]
    second_refresh = r.cookies.get(COOKIE)
    assert second_refresh and second_refresh != first_refresh

    # Eski token qayta ishlatilsa — butun oila bekor qilinadi
    client.cookies.clear()
    r = await client.post("/api/v1/auth/refresh", cookies={COOKIE: first_refresh})
    assert r.status_code == 401
    r = await client.post("/api/v1/auth/refresh", cookies={COOKIE: second_refresh})
    assert r.status_code == 401


async def test_logout_revokes_refresh(client):
    phone = random_phone()
    await client.post("/api/v1/auth/otp/send", json={"phone": phone})
    r = await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": last_code(phone)})
    token = r.cookies.get(COOKIE)
    client.cookies.clear()
    assert (await client.post("/api/v1/auth/logout", cookies={COOKIE: token})).status_code == 200
    assert (await client.post("/api/v1/auth/refresh", cookies={COOKIE: token})).status_code == 401


async def test_otp_rate_limit(client):
    phone = random_phone()
    assert (await client.post("/api/v1/auth/otp/send", json={"phone": phone})).status_code == 200
    r = await client.post("/api/v1/auth/otp/send", json={"phone": phone})
    assert r.status_code == 429
    assert r.json()["error"]["code"] == "RATE_LIMITED"
    assert int(r.headers["retry-after"]) > 0


async def test_otp_attempts_exhausted(client):
    phone = random_phone()
    await client.post("/api/v1/auth/otp/send", json={"phone": phone})
    wrong = "000000" if last_code(phone) != "000000" else "111111"
    for _ in range(settings.OTP_MAX_ATTEMPTS):
        await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": wrong})
    r = await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": last_code(phone)})
    assert r.json()["error"]["code"] == "OTP_TOO_MANY_ATTEMPTS"


async def test_invalid_phone_and_localized_error(client):
    r = await client.post("/api/v1/auth/otp/send", json={"phone": "12345"}, headers={"Accept-Language": "ru"})
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "PHONE_INVALID"
    assert "формате" in r.json()["error"]["message"]


async def test_protected_routes_require_token(client):
    assert (await client.get("/api/v1/me")).status_code == 401
    r = await client.get("/api/v1/me", headers={"Authorization": "Bearer garbage"})
    assert r.status_code == 401 and r.json()["error"]["code"] == "TOKEN_INVALID"


async def test_existing_user_login_is_not_new(client):
    h = await login(client)
    await client.patch("/api/v1/me", json={"name": "Ali"}, headers=auth(h))
    import tests.conftest as c

    c_phone = h["_phone"]
    # Daqiqalik limitni chetlab o'tish uchun kv ni tozalaymiz
    from app.core.kv import get_store
    await get_store().delete(f"rl:otp:phone:min:{c_phone}")
    await client.post("/api/v1/auth/otp/send", json={"phone": c_phone})
    r = await client.post("/api/v1/auth/otp/verify", json={"phone": c_phone, "code": c.last_code(c_phone)})
    assert r.json()["isNewUser"] is False and r.json()["user"]["name"] == "Ali"


async def test_reference_data(client):
    regions = (await client.get("/api/v1/regions")).json()
    assert len(regions) == 14
    tashkent = next(r for r in regions if r["slug"] == "toshkent-shahri")
    assert len(tashkent["districts"]) == 12
    assert tashkent["name"] == {"uz": "Toshkent shahri", "ru": "г. Ташкент"}
    cats = (await client.get("/api/v1/categories")).json()
    assert any(c["kind"] == "venue" for c in cats)
    assert len((await client.get("/api/v1/invitation-templates")).json()) == 4
