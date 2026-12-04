# Tuylar.uz — Backend

FastAPI + PostgreSQL. Arxitektura: [../docs/architecture.md](../docs/architecture.md)

## Lokal ishga tushirish (Windows)

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\python -m pip install -r requirements-dev.txt
copy .env.example .env        # DATABASE_URL va SECRET_KEY ni to'ldiring
.venv\Scripts\alembic upgrade head
.venv\Scripts\python -m app.seed
$env:PYTHONUTF8=1; .venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

- API hujjati: http://localhost:8000/docs
- OpenAPI sxema (frontend tiplari uchun): http://localhost:8000/api/v1/openapi.json
- Kirish faqat Telegram orqali (SMS yo'q). Lokal sinov uchun BotFather'dan alohida test bot oling,
  `.env` ga `TELEGRAM_BOT_TOKEN` va `TELEGRAM_BOT_USERNAME` yozing va botni webhook'siz ishga tushiring:
  `.venv\Scripts\python -m app.cli telegram-poll` (alohida oynada). Saytda "Telegram orqali kirish" → bot → "Tasdiqlash".
- Birinchi admin: botga `/start` yozib, raqamni ulashing, so'ng `python -m app.cli set-role +998XXXXXXXXX admin`.
- Redis bo'lmasa limitlar xotirada saqlanadi, fon vazifalari shu jarayonda bajariladi.

## Testlar

```powershell
.venv\Scripts\python -m pytest
```

Testlar `<baza>_test` nomli alohida bazani avtomatik yaratadi va har safar jadvallarni qayta quradi.

## Migratsiyalar

```powershell
.venv\Scripts\alembic revision --autogenerate -m "o'zgarish tavsifi"
.venv\Scripts\alembic upgrade head
.venv\Scripts\alembic check   # modellar va migratsiyalar mosligini tekshiradi
```

## Production (VPS)

Loyiha ildizidagi `docker-compose.yml`: postgres, redis, api, worker (ARQ), caddy (HTTPS).
`.env` da `ENVIRONMENT=production`, kuchli `SECRET_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`,
`TELEGRAM_WEBHOOK_SECRET`, `STORAGE_BACKEND=s3` va S3 sozlamalari bo'lishi shart — aks holda ilova ishga tushmaydi.
Deploy'dan keyin bir marta: `python -m app.cli telegram-setup` (webhook, bot buyruqlari, Mini App menyu tugmasi).
BotFather'da: `/setdomain` (sayt domeni) va Mini App uchun `/newapp` yoki menyu tugmasi `telegram-setup` orqali.
Kunlik eslatma ARQ worker'ida har kuni 09:00 (Toshkent) yuboriladi.
