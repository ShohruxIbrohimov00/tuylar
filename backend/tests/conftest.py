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
    "SMS_ENABLED": "false",
    "ESKIZ_EMAIL": "",
    "ESKIZ_PASSWORD": "",
    "API_PUBLIC_URL": "http://test",
})

import httpx  # noqa: E402

from app.core.db import engine  # noqa: E402
from app.integrations import sms  # noqa: E402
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


def last_code(phone: str) -> str:
    for p, text in reversed(sms.sent_messages):
        if p == phone:
            return next(w for w in text.replace(".", " ").split() if w.isdigit() and len(w) == 6)
    raise AssertionError("SMS topilmadi")


async def login(client: httpx.AsyncClient, phone: str | None = None) -> dict:
    phone = phone or random_phone()
    r = await client.post("/api/v1/auth/otp/send", json={"phone": phone})
    assert r.status_code == 200, r.text
    r = await client.post("/api/v1/auth/otp/verify", json={"phone": phone, "code": last_code(phone)})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['accessToken']}", "_phone": phone,
            "_user_id": r.json()["user"]["id"]}


def auth(h: dict) -> dict:
    return {"Authorization": h["Authorization"]}


async def create_wedding(client: httpx.AsyncClient, h: dict, **extra) -> dict:
    body = {"brideName": "Zuhra", "groomName": "Shohrux", "eventDate": "2027-09-20", "eventTime": "18:00",
            "venueName": "Oqsaroy", "budgetTotal": 100_000_000, **extra}
    r = await client.post("/api/v1/weddings", json=body, headers=auth(h))
    assert r.status_code == 201, r.text
    return r.json()
