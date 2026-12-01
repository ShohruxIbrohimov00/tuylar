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
- `SMS_ENABLED=false` bo'lsa SMS yuborilmaydi, tasdiqlash kodi server logida `DEV OTP` qatorida chiqadi.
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
`.env` da `ENVIRONMENT=production`, kuchli `SECRET_KEY`, `SMS_ENABLED=true` va Eskiz, `STORAGE_BACKEND=s3`
va S3 sozlamalari bo'lishi shart — aks holda ilova ishga tushmaydi.
