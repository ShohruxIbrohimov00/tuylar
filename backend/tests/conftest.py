"""Integratsiya testlari haqiqiy PostgreSQL bilan ishlaydi.

Test bazasi: TEST_DATABASE_URL yoki .env dagi DATABASE_URL + "_test" nomli baza.
Har bir ishga tushirishda jadvallar qaytadan yaratiladi.
"""

import asyncio
import os
import random
import tempfile
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]


def _env_file_value(key: str) -> str | None:
    env = BACKEND / ".env"
    if not env.exists():
        return None
    for line in env.read_text(encoding="utf-8").splitlines():
        if line.strip().startswith(f"{key}="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    return None


def _test_db_url() -> str:
    from sqlalchemy.engine import make_url

    if os.environ.get("TEST_DATABASE_URL"):
        return os.environ["TEST_DATABASE_URL"]
    base = os.environ.get("DATABASE_URL") or _env_file_value("DATABASE_URL")
    if not base:
        raise RuntimeError("TEST_DATABASE_URL yoki DATABASE_URL kerak")
    url = make_url(base)
    return url.set(database=f"{url.database}_test").render_as_string(hide_password=False)


os.environ.update({
    "ENVIRONMENT": "test",
    "DATABASE_URL": _test_db_url(),
    "SECRET_KEY": "test-secret-key-0123456789-abcdefghijklmnop",
    "REDIS_URL": "",
    "TASKS_MODE": "inline",
    "STORAGE_BACKEND": "local",
    "STORAGE_LOCAL_DIR": tempfile.mkdtemp(prefix="tuylar-test-"),
    "TELEGRAM_BOT_TOKEN": "123456:TEST-token",
    "TELEGRAM_BOT_USERNAME": "tuylar_test_bot",
    "TELEGRAM_WEBHOOK_SECRET": "",
    "TELEGRAM_DRY_RUN": "true",
    "API_PUBLIC_URL": "http://test",
})

import httpx  # noqa: E402

from app.core.db import engine  # noqa: E402
from app.integrations import telegram  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base  # noqa: E402
from app.seed import seed  # noqa: E402


async def _create_database() -> None:
    import asyncpg
    from sqlalchemy.engine import make_url

    url = make_url(os.environ["DATABASE_URL"])
    conn = await asyncpg.connect(user=url.username, password=url.password, host=url.host,
                                 port=url.port or 5432, database="postgres")
    try:
        exists = await conn.fetchval("SELECT 1 FROM pg_database WHERE datname = $1", url.database)
        if not exists:
            await conn.execute(f'CREATE DATABASE "{url.database}"')
    finally:
        await conn.close()


async def _prepare() -> None:
    from app.core.db import SessionLocal

    await _create_database()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    async with SessionLocal() as db:
        await seed(db)
    await engine.dispose()


@pytest.fixture(scope="session")
def database():
    asyncio.run(_prepare())
    yield


@pytest.fixture
async def client(database):
    # Har bir test o'z IP manzilidan keladi — IP bo'yicha limitlar testlar orasida yig'ilmasin
    ip = f"10.{random.randint(0, 255)}.{random.randint(0, 255)}.{random.randint(1, 254)}"
    transport = httpx.ASGITransport(app=app, client=(ip, 50000))
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


def random_phone() -> str:
    return "+99890" + "".join(random.choices("0123456789", k=7))


def random_tg_id() -> int:
    return random.randint(10_000_000, 9_000_000_000)


def init_data(tg_id: int, **user) -> str:
    import json
    import time

    data = {"id": tg_id, "first_name": user.pop("first_name", "Test"), "language_code": "uz", **user}
    return telegram.sign_init_data({"auth_date": str(int(time.time())), "query_id": "AAH",
                                    "user": json.dumps(data, separators=(",", ":"))})


async def send_update(client: httpx.AsyncClient, update: dict) -> None:
    from app.modules.notifications.service import drain

    r = await client.post("/api/v1/telegram/webhook", json={"update_id": random.randint(1, 10**9), **update})
    assert r.status_code == 200, r.text
    await drain()


def tg_message(tg_id: int, text: str | None = None, **extra) -> dict:
    msg = {"message_id": random.randint(1, 10**6), "date": 0, "chat": {"id": tg_id, "type": "private"},
           "from": {"id": tg_id, "is_bot": False, "first_name": "Test", "language_code": "uz"}, **extra}
    if text is not None:
        msg["text"] = text
    return {"message": msg}


def tg_callback(tg_id: int, data: str, message_id: int = 1) -> dict:
    return {"callback_query": {"id": str(random.randint(1, 10**9)), "data": data,
                               "from": {"id": tg_id, "is_bot": False, "first_name": "Test"},
                               "message": {"message_id": message_id, "chat": {"id": tg_id, "type": "private"},
                                           "text": "..."}}}


async def share_phone(client: httpx.AsyncClient, tg_id: int, phone: str) -> None:
    await send_update(client, tg_message(tg_id, contact={"phone_number": phone.lstrip("+"), "user_id": tg_id,
                                                          "first_name": "Test"}))


def sent_to(tg_id: int, method: str = "sendMessage") -> list[dict]:
    return [p for m, p in telegram.sent if m == method and p.get("chat_id") == tg_id]


async def login(client: httpx.AsyncClient, phone: str | None = None) -> dict:
    """Mini App orqali kirish + Telegram'da raqam ulashish (haqiqiy oqim kabi)."""
    phone = phone or random_phone()
    tg_id = random_tg_id()
    r = await client.post("/api/v1/auth/telegram/webapp", json={"initData": init_data(tg_id)})
    assert r.status_code == 200, r.text
    await share_phone(client, tg_id, phone)
    return {"Authorization": f"Bearer {r.json()['accessToken']}", "_phone": phone,
            "_user_id": r.json()["user"]["id"], "_tg": tg_id}


def auth(h: dict) -> dict:
    return {"Authorization": h["Authorization"]}


async def create_wedding(client: httpx.AsyncClient, h: dict, **extra) -> dict:
    body = {"brideName": "Zuhra", "groomName": "Shohrux", "eventDate": "2027-09-20", "eventTime": "18:00",
            "venueName": "Oqsaroy", "budgetTotal": 100_000_000, **extra}
    r = await client.post("/api/v1/weddings", json=body, headers=auth(h))
    assert r.status_code == 201, r.text
    return r.json()
