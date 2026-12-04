# Tuylar.uz — loyiha holati (Claude Code uchun)

> O'zbekiston bozori uchun to'yni rejalashtirish platformasi (wedwed.ru'dan ilhomlangan).
> Bu fayl yangi sessiya ishni uzluksiz davom ettirishi uchun. **Hujjatdagi har bir "✅ tekshirilgan" belgisi
> 2026-12-01 holatida haqiqiy buyruq bilan tekshirilgan.** "⚠️ tekshirilmagan" — kod bor, lekin ishlatib ko'rilmagan.

Foydalanuvchi o'zbek tilida yozadi — javoblar o'zbek tilida bo'lsin.

---

## 1. Umumiy holat

| Qism | Holat |
|---|---|
| Arxitektura hujjati | [docs/architecture.md](docs/architecture.md) — foydalanuvchi tasdiqlagan |
| Backend (MVP: bosqich A + B) + marketplace (E1–E3) | ✅ Yozilgan, bazaga ulangan, 50/50 test o'tadi |
| Frontend | ✅ MVP (0–11-bosqichlar) yozilgan; asosiy va tahrirlash/o'chirish oqimlari brauzerda haqiqiy backend bilan tekshirilgan (8-bo'lim) |
| Marketplace (katalog, vendor kabineti, so'rov/sharh/sevimlilar), admin panel | ✅ Backend (E1–E3) va frontend (E4–E5) yozilgan, brauzerda tekshirilgan |
| To'yga mutaxassis biriktirish (`wedding_vendors`, `/toylar/[id]/mutaxassislar`) | ✅ Backend + frontend, brauzerda tekshirilgan |
| Telegram: kirish (SMS o'rniga), Mini App, bot (menyular, xabarnomalar, javob/tasdiqlash tugmalari) | ✅ 2026-12-03 (11-bo'lim) |
| Avtomatik ishlar (qo'lda belgilanmaydi), solishtirish "eng mosi" | ✅ 2026-12-03 |
| To'lovlar (Click/Payme) | ❌ Yo'q |
| Git | ✅ GitHub: `ShohruxIbrohimov00/tuylar` (`main`). Eski frontend prototipi birinchi commit'da saqlangan |

### Boshqa qurilmadan (uydan, telefondan) davom etish
- Foydalanuvchi ba'zan uydan telefon orqali buyruq beradi. Ish oxirida u so'rasa, o'zgarishlar GitHub'ga yuklanadi.
  Sessiya boshida `git pull` qiling: kompyuterdagi va GitHub'dagi versiya ajralib qolmasin.
- Bulutli (yangi) muhitda `.env`, `.venv`, `node_modules` va baza **yo'q** (git'ga kirmaydi). Frontend: `cd frontend; npm install`,
  so'ng `npm run lint`, `npm run typecheck`, `npm run build` — bular backend'siz ishlaydi. Backend va brauzer sinovi uchun
  PostgreSQL kerak, `backend/.env` esa `.env.example` asosida yaratiladi. Sinab bo'lmagan narsani "tekshirilgan" demang.
- Bulutli muhitda to'liq sinash mumkin (✅ 2026-12-01 qilingan): PostgreSQL 16 va Chromium bor. `service postgresql start`, `tuylar`/`tuylar_test`
  bazalari, `python3 -m venv` + `pip install -r requirements-dev.txt`, `DATABASE_URL`/`SECRET_KEY` ni muhit o'zgaruvchisi qilib `alembic upgrade head`,
  `python -m app.seed`, `python dev.py` (8100), `npm run dev` (3100, `NEXT_PUBLIC_API_URL=http://localhost:8100`), Playwright (`require('playwright')`).
  Kirish Telegram orqali: haqiqiy bot yo'q — `TELEGRAM_BOT_TOKEN=123456:DEV-token`, `TELEGRAM_BOT_USERNAME=tuylar_dev_bot`, `TELEGRAM_DRY_RUN=true`;
  bot yangilanishlari `POST /api/v1/telegram/webhook` ga qo'lda yuboriladi (11-bo'lim, 2-band). `telegram.org` skripti proxy'da bloklanadi — konsol xatosi normal.
- 3-bo'limdagi portlar, yo'llar va `.env` holati faqat foydalanuvchining ofis kompyuteriga tegishli.

### Tasdiqlangan qarorlar (foydalanuvchi bilan kelishilgan)
- Backend noldan qayta yozildi; eski prototip o'chirildi, lokal baza toza boshlandi.
- To'yxona = vendor (`category.kind='venue'` + qo'shimcha jadvallar) — marketplace bosqichida amalga oshiriladi.
- Fon vazifalari: **ARQ** (Celery emas). API JSON: **camelCase**.
- Kirish faqat Telegram orqali (2026-12-03 qarori; SMS/Eskiz butunlay olib tashlandi). Brauzerda — bot orqali tasdiqlash, telefon raqami majburiy (bot kontakt tugmasi).
- Deploy: foydalanuvchining VPS'i (Docker Compose).
- Dizayn: foydalanuvchi bergan mobil namuna uslubi, **rasmdagi ko'k-oq palitra** (tilla variant rad etilgan). Telefonda namunadagidek
  (suzuvchi ko'k menyu), planshet va kompyuterda admin panel kabi chap menyu. Urbanist shrifti, Lucide ikonkalar, shadcn/ui keng.
  Talab: sodda, O'zbekiston sharoitida tushunarli, chiroyli.
- Eski frontend yangisi bilan almashtirildi. Lokal portlar: backend 8100, frontend 3100.
- Backendga ikkita qo'shimcha javob maydoni qo'shildi (✅ 40/40 test): `PublicInvitationOut.locale` va `SiteOut.media`.

---

## 2. Papkalar

```
toyxona/
├── CLAUDE.md                 # shu fayl
├── docs/architecture.md      # tasdiqlangan arxitektura (rejalashtirilgan; kod bilan farqlari 9-bo'limda)
├── docs/frontend/            # eski dizayn eslatmalari (ziddiyatli, 9-bo'lim)
├── .env.example              # SERVER sozlamalari namunasi (/opt/tuylar/.env); backend/.env — faqat lokal
├── docker-compose.yml        # VPS: caddy, web, api, worker, postgres, redis, s3 (SeaweedFS), s3-init
├── deploy/                   # Caddyfile, deploy.sh, backup.sh, README.md (VPS'ga joylash qo'llanmasi)
├── .github/workflows/deploy.yml  # main ga push → testlar → rsync + deploy.sh (SSH secrets)
├── .claude/launch.json       # backend (8100) va frontend (3100)
├── backend/                  # YANGI backend (2-7 bo'limlar)
└── frontend/                 # YANGI frontend: Next.js 16 (8-bo'lim)
```

Backend ichki tuzilmasi (modulli monolit):

```
backend/
├── app/
│   ├── main.py               # create_app(), routerlar, CORS, /files (lokal storage), /health, /ready
│   ├── models.py             # barcha modellar ro'yxati (Alembic shu yerdan oladi)
│   ├── seed.py               # spravochniklar (python -m app.seed), idempotent
│   ├── worker.py             # ARQ: telegram_push_task, telegram_avatar_task, process_media_task, telegram_daily (cron)
│   ├── core/                 # config, db, errors, schemas (CamelModel, Page), security, kv, ratelimit,
│   │                         # tasks (enqueue), phone, types (str_enum, Asia/Tashkent)
│   ├── shared/               # deps.py (CurrentUser, DbSession, client_ip), permissions.py
│   ├── integrations/         # telegram.py (Bot API, initData tekshiruvi), storage.py (Local/S3)
│   └── modules/<modul>/      # models.py, schemas.py, service.py, router.py
│       auth, users, reference, media, weddings (+access.py), budget, tasks,
│       guests, invitations (+blocks.py), notifications, audit
├── migrations/versions/20261201_288c224bd607_initial_schema.py
├── tests/                    # conftest.py, test_unit.py, test_auth.py, test_weddings.py, test_invitations.py
├── requirements.txt, requirements-dev.txt, pyproject.toml (ruff, pytest)
├── Dockerfile, .dockerignore, .env.example, README.md
└── .venv/                    # Python 3.12 muhit (ishlaydi). backend/venv — ESKI, buzilgan, ishlatmang
```

Qatlam qoidasi: `router` (HTTP, validatsiya, ruxsat) → `service` (biznes mantiq, commit) → SQLAlchemy.
Alohida `repository.py` qatlami **yo'q** (arxitektura hujjatida bor edi) — so'rovlar service ichida.

---

## 3. Ishga tushirish

Shu kompyuterda (Windows): PostgreSQL 17 servis sifatida ishlaydi (5432). **Redis va Docker yo'q.**
**8000 va 3000-portlarni boshqa loyiha (`vagonvision`) band qilgan** — backendni boshqa portda ishga tushiring (masalan 8100).

```powershell
cd backend
.venv\Scripts\python -m pip install -r requirements-dev.txt   # allaqachon o'rnatilgan
.venv\Scripts\alembic upgrade head
.venv\Scripts\python -m app.seed
.venv\Scripts\python dev.py      # 8100-port; CORS va havolalar 3100 ga moslanadi
```

Frontend: `cd frontend; npm run dev` (http://localhost:3100). Tekshiruv: `npm run lint`, `npm run typecheck`, `npm run build`.

- `PYTHONUTF8=1` Windows'da kerak (konsol cp1251; log/emoji muammosi bo'lgan).
- Swagger: `http://localhost:8100/docs`, OpenAPI: `http://localhost:8100/api/v1/openapi.json`.
- `TELEGRAM_DRY_RUN=true` bo'lsa bot xabarlari yuborilmaydi (`integrations/telegram.sent` ro'yxatiga yoziladi). Haqiqiy bot: `python -m app.cli telegram-poll` (webhook'siz lokal) yoki `telegram-setup` (webhook o'rnatish).
- Testlar: `.venv\Scripts\python -m pytest` (✅ 50 passed, ~30 s). Lint: `.venv\Scripts\python -m ruff check app tests` (✅ toza).
- Migratsiya: `alembic revision --autogenerate -m "..."`, `alembic upgrade head`, `alembic check`.

### Environment o'zgaruvchilari (`backend/.env`, namuna: `backend/.env.example`)
Qiymatlar hujjatga yozilmaydi. To'liq ro'yxat va standart qiymatlar: [backend/app/core/config.py](backend/app/core/config.py).

| O'zgaruvchi | Vazifasi |
|---|---|
| `ENVIRONMENT` | `development` / `test` / `production` |
| `DATABASE_URL` | `postgresql+asyncpg://...` (majburiy) |
| `SECRET_KEY` | JWT, token hash, imzolar (majburiy; production'da ≥32 belgi) |
| `ACCESS_TOKEN_TTL_MINUTES`=15, `REFRESH_TOKEN_TTL_DAYS`=30, `COOKIE_SECURE`=false | Token va cookie |
| `REDIS_URL` | Bo'sh yoki ulanib bo'lmasa (dev/test) — xotiradagi saqlash, ogohlantirish bilan |
| `TASKS_MODE` | `inline` (shu jarayonda) / `arq` (worker orqali) |
| `CORS_ORIGINS` (JSON ro'yxat), `PUBLIC_SITE_URL`, `API_PUBLIC_URL` | Frontend manzili; havolalar `PUBLIC_SITE_URL` bilan yasaladi |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Bot (token — faqat `.env`/sir sozlamasida, chatga yozilmaydi) |
| `TELEGRAM_DRY_RUN`, `TELEGRAM_AUTH_MAX_AGE`=86400, `TELEGRAM_LOGIN_TTL_SECONDS`=300, `TELEGRAM_API_URL` | Sinov rejimi, initData va brauzer kirish so'rovi muddati |
| `STORAGE_BACKEND` (`local`/`s3`), `STORAGE_LOCAL_DIR`, `S3_*` | Fayllar |
| `MEDIA_MAX_IMAGE_MB`=10, `MEDIA_MAX_AUDIO_MB`=15, `TIMEZONE`=Asia/Tashkent | |

Hozirgi `backend/.env` holati (✅ tekshirilgan, qiymatlarsiz): `ENVIRONMENT=development`, `REDIS_URL` berilgan, lekin Redis ishlamaydi
(xotira ishlatiladi), Telegram kalitlari hali yo'q (foydalanuvchi bot tokenini o'zi qo'shadi), storage `local`, tasks `inline`. Faylda eski, ishlatilmaydigan kalitlar bor:
`ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `CLOUDINARY_*` (e'tiborsiz qoldiriladi). Eski `ESKIZ_*`, `SMS_ENABLED`, `OTP_*` kalitlari endi e'tiborsiz qoldiriladi.

Production'da (`ENVIRONMENT=production`) ilova quyidagilarsiz **ishga tushmaydi**: kuchli `SECRET_KEY`, `REDIS_URL`,
`TELEGRAM_BOT_TOKEN` + `TELEGRAM_BOT_USERNAME` + `TELEGRAM_WEBHOOK_SECRET` (dry-run taqiqlangan), `STORAGE_BACKEND=s3`.

---

## 4. Ma'lumotlar bazasi

✅ `tuylar` bazasi: Alembic head `90a8b6798810` (2026-12-03; quyidagi ro'yxat 2026-12-01 holati) (initial → marketplace vendors → marketplace engagement → wedding vendors), `alembic check` → farq yo'q.
27 jadval (26 + `alembic_version`). Foydalanuvchi va to'ylar yo'q (0), faqat seed ma'lumotlari:
regions 14, districts 202 (barcha viloyatlar: tumanlar `X-tumani` va shaharlar `X-shahri`, `app/seed.py: REGION_PLACES`), categories 15, venue_types 8, features 11, task_templates 17, invitation_templates 4.
✅ `tuylar_test` — testlar uchun, conftest har safar `drop_all/create_all` qiladi (Alembic ishlatilmaydi).

Konvensiyalar:
- PK: UUID (`uuid4`, Python tomonida); spravochniklar — integer PK.
- Enum'lar PostgreSQL ENUM emas: `VARCHAR + CHECK` (`core/types.py: str_enum`).
- Vaqt: `timestamptz` (UTC). To'y sanasi/vaqti — `date` + `time` (mahalliy, vaqt zonasiz).
- Pul: `BIGINT`, butun so'm. CHECK: summalar ≥ 0.
- `Base.__mapper_args__ = {"eager_defaults": True}` — async'da `created_at` va h.k. darhol yuklanadi (lazy-load xatosi bo'lmasligi uchun).
- `users.avatar_media_id → media.id` aylana bog'liqlik: migratsiyada FK alohida `op.create_foreign_key` bilan qo'shilgan (qo'lda tuzatilgan).

| Modul | Jadvallar |
|---|---|
| users/auth | `users`, `telegram_login_requests` (brauzer kirishi: start/poll tokenlari faqat hash), `refresh_tokens` (sha256 hash, `family_id`) |
| reference | `regions`, `districts`, `categories`, `venue_types`, `features` |
| media | `media` (storage_key, status pending/ready/failed, variants JSONB) |
| weddings | `weddings`, `wedding_members` (PK wedding_id+user_id, role), `wedding_member_invites` (token hash) |
| budget | `budget_categories`, `expenses`, `expense_payments` |
| tasks | `task_templates`, `tasks` (`due_date_locked`, `source_template_id`), `timeline_events` |
| guests | `guest_groups`, `guests` (`invite_token` unique, `max_party_size` 1–20, `invite_status`), `rsvp_responses` (PK guest_id) |
| invitations | `invitation_templates` (theme, default_blocks JSONB), `invitation_sites` (wedding_id unique, slug unique, blocks JSONB), `invitation_views` |
| notifications, audit | `notifications` (type, payload JSONB, read_at), `audit_logs` |

Marketplace jadvallari (migratsiyalar `fcbf215ea739`, `4887f8170892`): `vendors` (status draft/pending/active/rejected/suspended, `owner_user_id` unique —
bitta foydalanuvchi bitta profil), `venue_details` (1:1, faqat `category.kind='venue'`), `venue_halls`, `vendor_features`, `vendor_services`
(paketlar), `vendor_portfolio`, `vendor_busy_dates` (PK vendor+date+**slot**: `morning` nahorgi osh / `afternoon` abet / `evening` kechki; butun kun band = 3 qator, migratsiya `c807fdf892e7`), `reviews` (unique vendor+author, status pending/published/rejected), `favorites`, `inquiries`.
`wedding_vendors` (migratsiya `3467d8775dc2`; unique wedding+vendor; status considering/booked/paid; katalogdagi vendor yoki qo'lda kontakt).
Hali **yo'q**: `review_media` (sharhga rasm).

---

## 5. API (prefiks `/api/v1`; marketplace, admin va to'y mutaxassislari bilan ~150 endpoint)

✅ Ro'yxat `app.routes` dan olingan. Ruxsat ustuni: `public` — tokensiz; `user` — Bearer token; `wedding:view|edit|manage` — loyiha a'zoligi.

| Endpoint | Ruxsat |
|---|---|
| `GET /auth/telegram/config`, `POST /auth/telegram/webapp {initData}`, `POST /auth/telegram/start`, `POST /auth/telegram/poll {requestId, pollSecret}`, `POST /auth/refresh`, `POST /auth/logout` | public (refresh/logout — cookie) |
| `POST /telegram/webhook` (OpenAPI'da yashirin; `X-Telegram-Bot-Api-Secret-Token`) | Telegram |
| `GET/PATCH /me`; `GET /me/notifications` (sahifali, `unreadOnly`), `GET /me/notifications/unread-count`, `POST /me/notifications/read` | user |
| `GET /regions` (tumanlar bilan), `/categories`, `/venue-types`, `/features`, `/invitation-templates` | public |
| `POST /media/uploads`, `POST /media/{id}/complete`, `GET/DELETE /media/{id}` | user (faqat egasi) |
| `PUT /media/{id}/content?exp&sig` | imzo bilan; faqat `STORAGE_BACKEND=local`; OpenAPI'da yashirin |
| `GET/POST /weddings` | user |
| `GET /weddings/{id}`, `GET .../dashboard`, `GET .../members` | wedding:view |
| `PATCH /weddings/{id}` | wedding:edit |
| `DELETE /weddings/{id}`, `PATCH .../members/{userId}`, `GET/POST .../member-invites`, `DELETE .../member-invites/{inviteId}` | wedding:manage |
| `DELETE .../members/{userId}` | wedding:view (o'zini chiqarish) yoki manage |
| `GET /wedding-invites/{token}` (public), `POST /wedding-invites/{token}/accept` (user) | |
| `GET .../budget/summary`, `GET .../budget/categories`, `GET .../expenses?categoryId` | wedding:view |
| `POST/PATCH/DELETE .../budget/categories[/{id}]`, `POST/PATCH/DELETE .../expenses[/{id}]`, `POST .../expenses/{id}/payments`, `DELETE .../payments/{paymentId}` | wedding:edit |
| `GET .../tasks?done&category`, `GET .../timeline` | wedding:view |
| `POST/PATCH/DELETE .../tasks[/{id}]`, `.../timeline[/{id}]` | wedding:edit |
| `GET .../guest-groups`, `GET .../guests?groupId&side&rsvp(attending/declined/maybe/none)&q&page&pageSize`, `GET .../guests/stats`, `GET .../guests/export` (CSV), `GET .../guests/{id}`, `GET .../guests/{id}/invite-link` (url + QR data-URL) | wedding:view |
| `POST/PATCH/DELETE .../guest-groups[/{id}]`, `POST/PATCH/DELETE .../guests[/{id}]`, `POST .../guests/import` (CSV, ≤1 MB), `POST .../guests/{id}/regenerate-link`, `POST .../mark-sent`, `PUT/DELETE .../guests/{id}/rsvp` (qo'lda) | wedding:edit |
| `GET .../invitation`, `GET .../invitation/preview`, `GET .../invitation/views` | wedding:view |
| `POST .../invitation` (shablondan yaratish), `PATCH .../invitation`, `POST .../invitation/publish`, `POST .../invitation/unpublish` | wedding:edit |
| `DELETE .../invitation` | wedding:manage |
| `GET /public/invitations/{slug}?g={token}`, `POST /public/invitations/{slug}/rsvp` | public |
| `GET /health`, `GET /ready` (prefikssiz) | public |

`...` = `/weddings/{weddingId}`. Aniq sxemalar — OpenAPI (`/api/v1/openapi.json`).

**Marketplace API** (E1–E3):

| Endpoint | Ruxsat |
|---|---|
| `GET /vendors` (filtrlar: `category` slug, `regionId`, `districtId`, `priceMax`, `capacity`, `venueTypeId`, `featureIds` (takroriy), `homeVisit`, `date`, `q`, `minRating`, `sort=rating/price_asc/price_desc/new/popular`, `page`, `pageSize`), `GET /vendors/{slug}`, `GET /vendors/{slug}/availability?month=YYYY-MM`, `GET /vendors/{slug}/reviews` | public (faqat `active`) |
| `POST /vendors/{slug}/inquiries` (telefon 3/kun, IP 20/kun) | public (token bo'lsa foydalanuvchiga bog'lanadi) |
| `POST /vendors/{slug}/reviews`, `GET /vendors/{slug}/reviews/mine`, `GET/PUT/DELETE /me/favorites[...]`, `GET /me/favorites/ids`, `GET /me/inquiries` | user |
| `POST/GET/PATCH /me/vendor`, `POST /me/vendor/submit`, `PUT /me/vendor/features`, `PUT /me/vendor/venue`, `POST/PUT/DELETE /me/vendor/halls[/{id}]`, `POST/PATCH/DELETE /me/vendor/services[/{id}]`, `POST/DELETE /me/vendor/portfolio[/{id}]`, `PUT /me/vendor/busy-dates`, `GET /me/vendor/inquiries`, `PATCH /me/vendor/inquiries/{id}`, `GET /me/vendor/reviews`, `POST /me/vendor/reviews/{id}/reply`, `GET /me/vendor/stats` | user (o'z profili) |
| `GET /admin/stats`, `GET /admin/users` | `audit:read` / `users:read` (moderator, admin) |
| `PATCH /admin/users/{id}` (rol, `isActive`) | `users:manage` (faqat admin; o'zini o'zgartirib bo'lmaydi) |
| `GET /admin/vendors[/{id}]`, `POST .../approve`, `.../reject {reason}`, `.../suspend {reason}`, `PATCH .../flags` | `vendors:moderate` |
| `GET /admin/reviews?status`, `POST /admin/reviews/{id}/approve|reject`, `GET /admin/audit-logs` | `reviews:moderate` / `audit:read` |

Biznes qoidalari: vendor profili yaratilganda foydalanuvchi roli `couple` → `vendor`. Yuborish (`submit`) uchun majburiy: tavsif, telefon, viloyat,
kamida 1 rasm (to'yxona uchun joy turi va maksimal sig'im ham); aks holda 422 `VENDOR_INCOMPLETE` (`details=[{field}]`). Faqat `active` ommaviy;
moderatsiyadan keyin tahrirlar darhol saqlanadi (qayta moderatsiya yo'q). Reyting faqat `published` sharhlardan; sharh tasdiqlanganda qayta
hisoblanadi. Xabarnomalar: `inquiry_received`, `vendor_approved/rejected/suspended`, `review_published`. Birinchi admin: `python -m app.cli set-role +998... admin`.
Admin: spravochniklar (kategoriya, hudud, shablon) CRUD **yo'q** — hali faqat `seed.py`.

**To'y mutaxassislari**: `GET/POST /weddings/{id}/vendors`, `PATCH/DELETE .../vendors/{itemId}` (view / edit). `vendorId` berilsa nom va telefon katalogdan
(faqat `active` vendor, takroriy qo'shish 409 `VENDOR_ALREADY_ADDED`); aks holda `name` majburiy.

### Frontend uchun shartnoma qoidalari (✅ kodda tekshirilgan)
- **JSON kalitlari camelCase**, query parametrlar ham camelCase (`pageSize`, `groupId`, `unreadOnly`). Backend kirishda snake_case'ni ham qabul qiladi (`populate_by_name`), lekin **query parametrlarda faqat camelCase alias ishlaydi**.
- Sahifali ro'yxat: `{ items, total, page, pageSize }`, `pageSize` ≤ 100. Ko'p ro'yxatlar (budjet, vazifalar, guruhlar) sahifasiz massiv qaytaradi.
- Xato: `{ "error": { "code", "message", "details" } }`. `message` `Accept-Language` (`uz`/`ru`) bo'yicha. Kodlar: [core/errors.py](backend/app/core/errors.py) `MESSAGES`. 422 validatsiyada `details = [{field, message, type}]` (`field` camelCase). 429 da `Retry-After` header va `details.retryAfter`.
- Sana `"2027-09-20"`, vaqt **`"18:00:00"`** (soniya bilan qaytadi; kirishda `"18:00"` ham qabul qilinadi). Pul — butun son (so'm).
- Mahalliylashtirilgan nomlar: `name: { uz, ru }`.
- Backend yasaydigan frontend havolalari (`PUBLIC_SITE_URL` asosida) — frontendda shu route'lar bo'lishi shart:
  - mehmon taklifnomasi: `/i/{slug}?g={token}` (umumiy: `/i/{slug}`)
  - sherikni taklif: `/join/{token}`
- Taklifnoma bloklari: discriminated union `type` bo'yicha, 12 tur: `cover, countdown, story, schedule, location, gallery, dress_code, rsvp, gifts, contacts, video, custom_text` ([invitations/blocks.py](backend/app/modules/invitations/blocks.py)). Har blok `{id, type, enabled, data}`. Maks. 30 blok; `schedule.items[].time` `HH:MM`; `video/map_url` faqat `https://`.
- Tema: shablon `theme` + `themeOverrides` (`primary/background/text/accent` hex, `headingFont/bodyFont` ruxsat etilgan ro'yxatdan: Playfair Display, Cormorant Garamond, Lora, Marck Script, Montserrat, Inter, Nunito, Manrope).
- Fayl yuklash oqimi: `POST /media/uploads {kind, mime, sizeBytes, filename}` → javobdagi `upload.url` ga `upload.method` (PUT) + `upload.headers` bilan fayl → `POST /media/{id}/complete` → `status: ready|failed`. Rasm: jpeg/png/webp ≤10 MB; audio: mp3/m4a/aac/ogg ≤15 MB. `thumbUrl`/`mediumUrl` — webp nusxalar.
- Ommaviy sahifa javobida `media` — `{ [mediaId]: {url, thumbUrl, mediumUrl, width, height} }` lug'ati; bloklardagi `mediaId` shu orqali topiladi. Faqat `enabled` bloklar qaytadi.

---

## 6. Autentifikatsiya, rollar, ruxsatlar

**Kirish oqimi** ([auth/service.py](backend/app/modules/auth/service.py)):
1. **Mini App**: `telegram/webapp {initData}` — HMAC tekshiruvi (`integrations/telegram.verify_init_data`, muddati `TELEGRAM_AUTH_MAX_AGE`), foydalanuvchi `telegram_id` bo'yicha topiladi/yaratiladi (rol `couple`), Telegram rasmi `telegram_avatar_task` bilan avatarga yuklanadi.
2. **Brauzer**: `telegram/start` → `{requestId, pollSecret, botUrl}` (deep link `?start=login_<token>`, QR) → botda `/start login_...` → "Ha, men kiryapman" (`lg:ok:<id>`) → frontend `telegram/poll` ni 2 s da so'raydi; `confirmed` bo'lsa token beriladi va cookie qo'yiladi (bir martalik, 5 daqiqa).
   Javob: `accessToken` (JWT HS256, 15 daqiqa, `sub`, `role`, `type=access`), `user`, `isNewUser`. **Refresh token** — httpOnly cookie `refresh_token`, `path=/api/v1/auth`, `SameSite=Lax`, `Secure`=`COOKIE_SECURE`.
   **Telefon majburiy**: `user.phone` bo'lmasa `RequireAuth` `/kirish` ga qaytaradi; raqam faqat bot kontakt tugmasidan (`contact.user_id == from.id`). Raqam boshqa akkauntda bo'lsa bot rad etadi (birlashtirilmaydi).
3. `refresh` — cookie'dan; har safar rotatsiya. Bekor qilingan token qayta ishlatilsa butun `family_id` bekor qilinadi.
4. `logout` — refresh tokenni bekor qiladi, cookie o'chadi.

Frontend: access tokenni xotirada saqlash, `Authorization: Bearer`; refresh/logout so'rovlari `credentials: "include"` bilan. CORS `allow_credentials=True`, ruxsat etilgan headerlar: `Authorization, Content-Type, Accept-Language`.

**Platforma rollari** (`users.role`): `couple`, `vendor`, `moderator`, `admin` ([shared/permissions.py](backend/app/shared/permissions.py)).
Huquqlar: `weddings:create` (couple, vendor, admin); moderator — `vendors:moderate`, `reviews:moderate`, `audit:read`, `users:read`; admin — hammasi (`users:manage` faqat admin).
Admin har qanday to'yga `owner` sifatida kiradi. Rol berish: admin panel (`PATCH /admin/users/{id}`); birinchi adminni `python -m app.cli set-role +998... admin` bilan tayinlang.

**Loyiha rollari** (`wedding_members.role`, [weddings/access.py](backend/app/modules/weddings/access.py)):
`view` — barcha a'zolar; `edit` — owner, partner, organizer; `manage` — faqat owner. `viewer` — faqat ko'rish.
A'zo bo'lmagan foydalanuvchi **404** oladi (loyiha borligi oshkor qilinmaydi), a'zo-lekin-huquqsiz **403**.
Oxirgi `owner` ni olib tashlash yoki pasaytirish — 409 `OWNER_REQUIRED`.
Sherik taklifi: 7 kunlik bir martalik havola; `phone` berilsa faqat shu raqamli foydalanuvchi qabul qila oladi.

Boshqa himoyalar: to'y yaratish 20/kun, a'zo taklifi 30/kun, RSVP IP'ga 60/soat va tokenga 10/soat, upload 200/soat.
Taklifnoma ko'rishlari bir mehmon/IP uchun 30 daqiqada bir marta sanaladi. Audit log: to'y yaratish/o'chirish, a'zo o'zgarishlari,
taklifnoma yaratish/nashr/o'chirish.

---

## 7. Modullar biznes mantig'i (qisqa)

- **weddings**: yaratilganda bitta tranzaksiyada `owner` a'zo + 10 budjet kategoriyasi (foydalanuvchi tilida) + shablon vazifalari (avtomatik, 11-bo'lim; shablondan, muddat = to'y sanasi − N hafta, o'tib ketgan bo'lsa bugun). `eventDate` o'zgarsa — bajarilmagan va qo'lda o'zgartirilmagan (`due_date_locked=false`) vazifalar qayta hisoblanadi. Dashboard: qolgan kunlar, budjet xulosasi, vazifalar (jami/bajarilgan/kechikkan + 5 ta yaqin), mehmon statistikasi, taklifnoma.
- **budget**: kategoriya `plannedAmount` = ajratilgan limit. Xarajat: reja, haqiqiy, to'lovlar. `remainingAmount = max(0, (actual ?? planned) − paid)`, `isOverpaid`. Xulosa: `expectedTotal` (har xarajat uchun actual ?? planned), `isOverBudget = expectedTotal > budgetTotal`, kategoriyasiz xarajatlar `categoryId: null` qatorida. Kategoriya o'chirilsa xarajatlar qoladi.
- **guests**: guruhlar, tomon (`bride/groom/both`), `maxPartySize`. Har mehmonga tasodifiy `inviteToken`; havola qayta yaratilsa eskisi ishlamaydi. CSV import (UTF-8/CP1251, `,;\t`, o'zbek/rus sarlavhalari, maks. 2000 qator, to'yga maks. 3000 mehmon), eksport (BOM bilan). Qo'lda RSVP (`source=manual`).
- **invitations**: to'y uchun bitta sayt. Shablondan yaratiladi, bloklar to'y ma'lumotlari bilan to'ldiriladi; slug ism-familiyadan (kirill/o'zbek apostroflari transliteratsiya). Slug qoidasi: 3–50 belgi, `a-z0-9-`, rezerv so'zlar taqiqlangan. Faqat `published` sayt ommaviy; egasi `preview` orqali qoralamani ko'radi. Mehmon tokeni boshqa to'yga tegishli bo'lsa `guest: null`. RSVP faqat shaxsiy token bilan (umumiy havolada mehmon formasi yo'q); `rsvpDeadline` (Toshkent sanasi, inclusive) dan keyin `RSVP_CLOSED`; `declined` da `partySize=0`. RSVP kelganda owner/partner/organizer'ga `rsvp_received` xabarnomasi.
- **media**: rasm Pillow bilan tekshiriladi, qayta kodlanadi (EXIF/GPS o'chadi), `medium` (1600px) va `thumb` (480px) webp. Buzilgan fayl → `failed`. Blok/muqovada faqat to'y a'zolariga tegishli, `failed` bo'lmagan fayllar ishlatiladi.
- **notifications**: `member_joined`, `rsvp_received`, `inquiry_received`, `vendor_approved/rejected/suspended`, `review_published`.

---

## 8. Frontend

`frontend/`: Next.js 16 (App Router, `src/`), React 19, Tailwind 4, shadcn/ui (radix, `components.json`). Next 16 API'lari farqli:
kod yozishdan oldin `node_modules/next/dist/docs/` ga qarang. Foydalanuvchi talabi: ko'proq shadcn/ui, tez va aniq, uz (asosiy) va ru, mobil-first.

### Dizayn tizimi qoidalari
- Tokenlar: `src/app/globals.css`. Faqat yorug' mavzu. Ranglar namunadan o'lchangan: `primary` #02a2fe, `sky` #dbf2ff,
  `primary-soft` #dff2fe, fon #f4f8fb, kartalar oq. Kichik ko'k matn va havolalar uchun `primary-ink` #0668ad.
  Ma'lum murosa: #02a2fe ustidagi oq matn kontrasti ~2.8:1 (foydalanuvchi palitrasi saqlanadi; tugma matni yirik va qalin).
- Shrift: Urbanist; unda kirill yo'q, shuning uchun CSS stekida nomlar to'g'ridan-to'g'ri `"Urbanist", "Manrope"`.
- Shakl: tugma va maydonlar to'liq yumaloq, kartalar `rounded-3xl` + `shadow-soft`.
- Sodda til: "Bosh sahifa, Xarajatlar, Mehmonlar, To'yim"; "RSVP" o'rniga "Keladi / Kelmaydi / Aniq emas / Javob yo'q". `oʻ gʻ` — U+02BB.
- Layout (`components/layout/`): `<768px` — `mobile-nav.tsx` (suzuvchi menyu, "Yana" — Drawer); `>=768px` — `app-sidebar.tsx`
  (shadcn Sidebar, ikonkagacha yig'iladi) + yuqori panel. Ro'yxatlar telefonda karta, katta ekranda shadcn `Table`.
  Formalar `responsive-sheet.tsx` (telefonda pastdan, katta ekranda o'ngdan). Kirish ekranlari `hero-layout.tsx`.
- Rasmlar: litsenziyali foto yo'q, `components/art/` da o'zimiz chizgan SVG. `art/cover.tsx` ga `src` berilsa haqiqiy foto chiqadi.
- Eslatma: Windows'da shell orqali (sed) o'zgartirilgan CSS'ni dev server sezmasligi mumkin — serverni qayta ishga tushiring, kerak bo'lsa `.next` ni o'chiring.
- `/dizayn` namuna sahifalari o'chirilgan (11-bosqich).

### Bosqichlar
- [x] 0. Skelet, portlar, `launch.json`; CORS va refresh cookie brauzerda tekshirilgan.
- [x] 1. Dizayn tizimi va namuna ekranlar (ko'k-oq uslubda; foydalanuvchi tasdiqlagan).
- [x] 2. API va i18n (brauzerda haqiqiy backend bilan tekshirilgan).
- [x] 3. Kirish (`/kirish`) va profil (`/profil`). Avatar yuklash hali yo'q.
- [x] 4. To'ylar va bosh sahifa — **kod yozilgan, lint/typecheck/build o'tgan.** Yo'llar: `/kabinet` (yo'naltiruvchi), `/toylar`,
  `/toylar/yangi`, `/toylar/[id]` (bosh sahifa), `/toy`, `/sozlamalar`. Menyuda yangi bo'limni yoqish: `wedding-shell.tsx` dagi `READY`.
  - Brauzerda haqiqiy backend bilan tekshirilgan (telefon o'lchami, o'zbekcha): kirishdan yaratish sahifasiga o'tish, forma
    xatolari, to'y yaratish, bosh sahifa, ishni bajarildi qilish va bekor qilish, "Yana" menyusi, tahrirlab saqlash, "To'yim".
  - ✅ Keyinroq tekshirilgan (2026-12-01): to'yni o'chirish va yo'q to'y uchun 404 ekrani, `viewer` roli, kompyuter o'lchami, rus tili.
  - ⚠️ Tekshirilmagan: planshet o'lchami, `/toylar` ro'yxati ko'p to'y bilan.
- [x] 5. Budjet (`/toylar/[id]/xarajatlar`) va 6. Ishlar (`/ishlar`), toʻy kuni rejasi (`/reja`).
  Fayllar: `lib/api/budget.ts`, `lib/api/plan.ts`; matnlar `budget.*`, `plan.*` (uz/ru).
  ✅ 2026-12-01 brauzerda (Playwright, haqiqiy backend, telefon o'lchami, uz) tekshirilgan: xarajat yaratish, to'lov qo'shish,
  bo'lim qo'shish, ishlar ro'yxati/belgilash/yangi ish, reja tadbiri. Kompyuter o'lchami va rus tilida ekran rasmlari ko'rilgan.
  ⚠️ Tekshirilmagan: tahrirlash/o'chirish tugmalari (xarajat, to'lov, bo'lim, ish, tadbir), `PATCH` da `null` yuborish.
- [x] 7. Mehmonlar (`/toylar/[id]/mehmonlar`). Fayllar: `lib/api/guests.ts`, `mehmonlar/{guests-view,guest-sheet,group-sheet,import-sheet}.tsx`;
  matnlar `guests.*`, `rsvp.*` (uz/ru); `rsvp-badge.tsx` endi tarjimali.
  Bor: statistika, qidiruv (300 ms debounce), RSVP va guruh filtri, sahifalash (20), qo'shish/tahrirlash/o'chirish, guruhlar,
  qo'lda RSVP, taklif havolasi + QR + nusxa, "yuborildi", havolani qayta yaratish, CSV import/eksport.
  Taklifnoma yaratilmagan bo'lsa backend `/i/-?g=...` beradi — frontend buni aniqlab havolani yopadi.
  ✅ Brauzerda tekshirilgan (2026-12-01): qo'shish, qo'lda RSVP, qidiruv, havola (taklifnomadan oldin va keyin), CSV import (2 ta) va eksport.
  ⚠️ Tekshirilmagan: tahrirlash/o'chirish, `regenerate-link`, `mark-sent`, sahifalash (>20 mehmon). `ImportResultOut.errors` tipsiz — xato qatorlar ko'rsatilmaydi.
- [x] 10. `/join/[token]`, yordamchilar (`/yordamchilar`), xabarlar (`/xabarlar`). Fayllar: `lib/api/team.ts`, `(hisob)/join/[token]/`;
  matnlar `team.*`, `join.*`, `notifications.*`, `shell.bell*`. Qo'ng'iroqcha faqat >=768px yuqori panelda (60 s da yangilanadi); telefonda "Yana" menyusi.
  ✅ Brauzerda tekshirilgan: taklif yaratish, kirmagan odam → `/kirish?next=/join/..` → qabul qilish, egaga `member_joined` xabari va mehmon
  javobi xabari, rol o'zgartirish (owner), `viewer` faqat ko'radi (qo'shish tugmasi yo'q), a'zoni chiqarish → chiqarilgan odamga 404 ekrani.
  ⚠️ Tekshirilmagan: telefon bilan cheklangan taklif (boshqa raqam qabul qilsa), taklifni bekor qilish, o'zini chiqarish.
- [x] 8. Konstruktor (`/toylar/[id]/taklifnoma`) va 9. Ommaviy sahifa (`/i/[slug]`).
  Backendga qo'shildi (+test, 40/40): `SiteOut.media` (blok rasmlari lug'ati, holati bilan) va `PublicInvitationOut.locale`.
  Fayllar: `components/invitation/{invitation-view,rsvp-form,fonts,texts}.tsx` (ommaviy sahifa va konstruktor ko'rinishi umumiy),
  `app/i/[slug]/`, `taklifnoma/{builder,editor,block-form,media-field}.tsx`, `lib/api/invitation.ts`; matnlar `invitation.*`.
  Ommaviy sahifa matnlari taklifnoma tilida (`locale`), `components/invitation/texts.ts` da (next-intl emas); 8 ta shrift `next/font` bilan
  (parametrlar literal bo'lishi shart). Ma'lumot faqat brauzerdan olinadi; sessiya tiklanmaydi. Mazmuni yo'q bloklar mehmonga ko'rsatilmaydi.
  Konstruktor: shablon tanlash → bo'limlar (tartib, yashirish, qo'shish/o'chirish, 12 tur formalari, rasm yuklash) / dizayn (4 rang, 2 shrift,
  shablonni almashtirish) / sozlamalar (slug, RSVP, muddat, o'chirish); jonli ko'rib chiqish (saqlamasdan); e'lon qilish/olib tashlash.
  ✅ Brauzerda tekshirilgan: shablon → yaratish, bo'lim qo'shish/tahrirlash/saqlash, ko'rib chiqish, e'lon, ommaviy sahifa (mehmon tokeni bilan
  salomlashish, RSVP yuborish va o'zgartirish, umumiy havolada forma yo'q, yo'q slug → "topilmadi"), muqova rasmini yuklash va ommaviy sahifada ko'rish.
  ⚠️ Tekshirilmagan: musiqa (audio) yuklash (UI yo'q), galereya ko'p rasm, hikoya rasmi, slug o'zgartirish/band slug xatosi,
  taklifnomani o'chirish, RSVP muddati o'tgan holat, rus tilidagi ommaviy sahifa, kompyuterda konstruktor tahrirlash.
- [x] 11. Yakuniy sayqal (2026-12-01): `/dizayn` namunasi o'chirildi; musiqa yuklash qo'shildi (konstruktor → Dizayn → Fon musiqasi;
  mp3/m4a/aac/ogg, `lib/api/invitation.ts: uploadMedia`); haqiqiy xato topilib tuzatildi: mehmon va xarajat oynalari ochilgan paytdagi eski
  nusxani ko'rsatardi (to'lov/"yuborildi"/javob yangilanmasdi) — endi ro'yxatdagi joriy nusxa olinadi.
  ✅ Brauzerda tekshirilgan (haqiqiy backend): xarajat/to'lov/bo'lim/ish/tadbir/mehmon tahrirlash va o'chirish, mehmonlar sahifalash (25 ta, 2 sahifa),
  `mark-sent`, `regenerate-link` (havola o'zgaradi), slug o'zgartirish va band slug xatosi, shrift o'zgartirish, taklifnomani o'chirish,
  to'yni o'chirish → 404 ekrani, musiqa yuklash va ommaviy sahifada ko'rinishi, rus tilidagi to'y: ommaviy sahifa + RSVP, RSVP muddati o'tgan holat.
  ⚠️ Tekshirilmagan: ekran o'qigich/klaviatura bilan to'liq sinov (a11y avtomatik tekshiruvi qilinmagan), planshet o'lchami, taklifni telefon
  bilan cheklash, taklifni bekor qilish, o'zini to'ydan chiqarish, galereya ko'p rasm va hikoya rasmi, `PATCH` da `null` bilan maydon tozalash
  (guruh/tomon bo'shatish), S3 saqlash. Audio fayl mazmuni backendda tekshirilmaydi (faqat MIME va hajm).

- [x] E4. Katalog (`/katalog`, `/katalog/[slug]`, `/sevimlilar`, `/sorovlarim`): fayllar `app/(hisob)/(sayt)/…`, `components/market/*`, `components/layout/site-header.tsx`,
  `lib/api/market.ts`; matnlar `site.*`, `catalog.*`, `vendor.*`, `personal.*`. Katalog ochiq (sessiya tiklanadi, lekin kirish talab qilinmaydi); filtrlar sheet'da,
  kategoriya URL'da (`?category=`). Vendor sahifasi: galereya, qulayliklar, zallar, paketlar, bandlik kalendari (band kun rang + "band" belgisi), sharhlar, so'rov formasi, sevimli yurakcha.
- [x] E5. Vendor kabineti (`/biznes`) va admin (`/admin`): `(shaxsiy)/biznes/*` (profil, zal, paketlar, rasmlar, band kunlar, so'rovlar, sharhlar, holat banneri),
  `(shaxsiy)/admin/*` (umumiy, vendorlar, sharhlar, foydalanuvchilar, tarix); `lib/api/business.ts`, `lib/api/admin.ts`; matnlar `biz.*`, `admin.*`.
  ✅ Brauzerda haqiqiy backend bilan tekshirilgan (2026-12-01, telefon o'lchami + admin 1100px): katalog (filtr: kategoriya, qidiruv, sig'im, band sana), vendor sahifasi,
  bandlik kalendari, so'rov (mehmon), sevimli (kirmagan → kirish → qo'shish), sharh yozish, vendor profil yaratish/to'ldirish/rasm/paket/band kun/yuborish, admin ruxsati
  (oddiy foydalanuvchi ko'rmaydi), tasdiqlash, belgi (verified), rad etish (sabab majburiy, vendor ko'radi), sharh moderatsiyasi → vendor javobi, foydalanuvchilar ro'yxati, audit tarixi.
  ⚠️ Tekshirilmagan: ruscha katalog/kabinet/admin ekranlari, planshet o'lchami, zal qo'shish/tahrirlash (to'yxona vendori kabineti), vendor sahifasida zallar ko'rinishi (ma'lumot bilan skript orqali tekshirilgan, UI emas),
  admin: to'xtatish va foydalanuvchi rolini/blokini UI orqali o'zgartirish, moderator roli ko'rinishi, sevimlilar sahifalash, katalogda 12 dan ortiq natija (sahifalash).
- [x] F1. To'yga mutaxassis biriktirish: `/toylar/[id]/mutaxassislar` (ro'yxat, holat tanlash, qo'lda qo'shish/tahrirlash/o'chirish, qo'ng'iroq), katalogdagi vendor sahifasida
  "To'yimga qo'shish" (to'y bitta bo'lsa darhol, bir nechta bo'lsa tanlab; kirmagan → kirish; to'y yo'q → yaratishga yo'naltiradi). Fayllar: `lib/api/wedding-vendors.ts`,
  `mutaxassislar/vendors-view.tsx`, `katalog/[slug]/add-to-wedding.tsx`; matnlar `mv.*`, `addToWedding.*`.
  ✅ Brauzerda tekshirilgan: kirmagan, to'y yo'q, qo'shish, takroriy qo'shish, holat o'zgartirish, qo'lda qo'shish/tahrirlash/o'chirish. ⚠️ Tekshirilmagan: bir nechta to'y tanlash oynasi, `viewer` ko'rinishi, ruscha.
  Ma'lum cheklov: vendor sahifasining `<title>` umumiy (SSR'da fetch qilinmaydi); xarita tanlagich yo'q (koordinata qo'lda); sharhga rasm yo'q; vendorni to'y budjetiga biriktirish yo'q.

### API va i18n qanday ishlaydi
- Tiplar: `npm run api:types` (backend 8100 da ishlab tursin) → `src/lib/api/schema.d.ts` (qo'lda tahrirlanmaydi).
- `lib/api/client.ts` — `api` (openapi-fetch) + `unwrap()`; xato doim `ApiError` (`errors.ts`). Ekranda matn: `useErrorText()`.
- `lib/api/session.ts` — access token faqat xotirada. **Cookie'ni o'zgartiradigan har qanday so'rov (refresh, telegram/webapp, telegram/poll, logout)
  faqat shu fayl orqali** (Web Locks + bitta promise); to'g'ridan-to'g'ri `api.POST("/api/v1/auth/refresh")` qilmang.
- `lib/api/hooks.ts` — React Query hooklari. Sessiya faqat `app/(hisob)/` guruhida tiklanadi; ommaviy `/i/...` bu guruhga kirmasin.
- Kirishdan keyingi yo'l: `lib/safe-next.ts` (`DEFAULT_AFTER_LOGIN` = `/kabinet`). Shaxsiy sahifalar `app/(hisob)/(kabinet)/` da, `RequireAuth` bilan.
- Matnlar: `messages/uz.json`, `ru.json` (yangi kalit ikkalasiga; yetishmasa typecheck xato beradi). Til `NEXT_LOCALE` cookie'da.
  `nav-items.ts`, `rsvp-badge.tsx`, `money-field.tsx`, "Yopish" tarjimali.
- `NEXT_PUBLIC_API_URL` — backend manzili (`/api/v1` siz), production build paytida majburiy.
- Katta formalar React Hook Form + Zod (namuna: `components/wedding/`); kichiklari oddiy React state.

### Backend bilan nozik joylar (koddan aniqlangan)
- `/i/[slug]`: ma'lumotni `?g=` token bilan faqat brauzerdan oling. SSR'da barcha mehmonlar bitta IP bo'ladi, messenjer preview'i esa
  mehmonni "ochdi" deb belgilaydi.
- `POST /me/notifications/read` ga `ids: []` yuborilsa ham hammasi o'qilgan bo'ladi.
- `themeOverrides` to'liq almashtiriladi. Taklifnoma yo'q bo'lsa mehmon havolasi `/i/-?g=...` — ulashishni yoping.
- OpenAPI'da haqiqiy xato formati yo'q; `theme`, `themeOverrides`, `payload`, import `errors` tipsiz — qo'lda yoziladi.

---

## 9. Muammolar va tekshirilmagan qismlar

### ⚠️ Tekshirilmagan (kod bor, ishlatib ko'rilmagan)
- Docker Compose to'plami (caddy, web, api, worker/ARQ, redis, SeaweedFS S3, presigned yuklash, rasm qayta ishlash, kirish, `backup.sh`, `deploy.sh`) ✅ 2026-12-04 bulutli muhitda Docker bilan lokal domenlarda sinalgan. ⚠️ Haqiqiy HTTPS (Let's Encrypt), GitHub Actions ishga tushishi va VPS'da qurish hali sinalmagan.
- Haqiqiy Telegram bot bilan ishlash (token hali berilmagan): webhook, Mini App ichida initData, `request_contact`, rasm yuklash. Hammasi dry-run + qo'lda webhook bilan sinalgan.
- Bir nechta API jarayoni (gunicorn `-w 4`) bilan ishlash — Redis'siz limitlar jarayonlar orasida bo'linmaydi.
- `mypy` ishlatilmagan; yuklama testi yo'q.

### Ma'lum cheklovlar / kamchiliklar
- Hudud (viloyat/tuman) va shablon spravochniklari uchun admin CRUD yo'q — faqat `app/seed.py` (kategoriyalar uchun CRUD bor). Tuman nomlari xotiradan yozilgan: foydalanuvchi tekshirib chiqishi kerak.
- To'lovlar (Click/Payme) — yo'q; o'tirish rejasi kerak emas (foydalanuvchi qarori).
- Ommaviy taklifnoma javobi keshlanmaydi (arxitekturada kesh rejalashtirilgan edi).
- RSVP umumiy havola orqali (tokensiz) qabul qilinmaydi.
- Sherik taklifi avtomatik yuborilmaydi — havola qaytariladi, egasi o'zi (Telegram orqali) yuboradi.
- Lokal upload (`PUT /media/{id}/content`) faylni to'liq xotiraga o'qiydi (faqat development uchun).
- Shaffof (alpha) JPEG kelib qolsa PNG baytlari `.jpg` kalitda saqlanadi (`media/service.py:_process_image`) — chekka holat.
- Caddy `request_body max_size 2MB` — production'da fayllar S3 ga to'g'ridan-to'g'ri ketgani uchun muammo emas, lokal upload rejimi production'da ishlatilmasligi kerak.

### Hujjatlar va kod o'rtasidagi farqlar
- `docs/architecture.md`: taklifnoma uchun `GET/PUT`; kodda `GET`, `POST` (yaratish), `PATCH` (tahrir). Kodga ishoning.
- `docs/architecture.md` da `repository` qatlami bor — kodda yo'q. Marketplace, admin va `wedding_vendors` kodda bor (hujjatdagi nomlar bilan, `review_media` va spravochnik CRUD bundan mustasno).
- `docs/frontend/*` eski va ziddiyatli eslatmalar (`global-rules.md` boshida AI suhbatidan qolgan matn bor); amaldagi dizayn qoidalari 8-bo'limda. Ildizdagi `README.md` eski prototipni tasvirlaydi.

### Muhit
- `backend/venv` — eski, mavjud bo'lmagan Python 3.13 ga bog'langan; ishlatilmaydi (foydalanuvchi o'chirishi mumkin). Ishlaydigan muhit — `backend/.venv` (Python 3.12).
- 8000 va 3000-portlar boshqa loyiha tomonidan band.
- `backend/storage/` — lokal fayllar papkasi (ilova ishga tushganda yaratiladi).

---

## 10. Muhim texnik qarorlar va sabablari

| Qaror | Sabab |
|---|---|
| Modulli monolit | Bitta jamoa/baza, oson deploy; modul chegaralari aniq — keyin ajratish mumkin |
| FastAPI + SQLAlchemy 2 async + asyncpg | Tashqi API (Telegram, S3) kutishda bloklanmaslik |
| camelCase API (`CamelModel`, Pydantic alias generator) | Frontend bilan nom nomuvofiqligi (oldingi prototipdagi muammo) takrorlanmasin; tiplar OpenAPI'dan generatsiya qilinadi |
| `VARCHAR + CHECK` enum | Migratsiyada qiymat qo'shish oson |
| `date` + `time` to'y uchun, qolgani `timestamptz` | "18:00" vaqt zonasi o'zgarsa ham siljimasligi; muddatlar Asia/Tashkent bo'yicha |
| Pul `BIGINT` so'm | Float xatolari yo'q; UZS'da tiyin amalda ishlatilmaydi |
| Refresh token httpOnly cookie + rotatsiya + oila bekor qilish | XSS'da token o'g'irlanmasin; o'g'irlangan token qayta ishlatilsa aniqlanadi |
| Kirish/refresh tokenlari faqat hash ko'rinishida | Baza sizib chiqsa ham token tiklanmaydi |
| A'zo bo'lmaganga 404 | IDOR va loyiha borligini oshkor qilishdan himoya |
| Redis'siz xotira fallback (faqat dev/test) | Bu kompyuterda Redis yo'q; production'da Redis majburiy (config validator) |
| `TASKS_MODE=inline` dev uchun | Worker'siz lokal ishlash; production'da ARQ |
| Presigned upload + lokal imzoli PUT | Fayl API serverdan o'tmaydi; dev'da S3'siz ishlaydi |
| Taklifnoma bloklari JSONB + Pydantic discriminated union | Shablonga qarab o'zgaruvchan tuzilma; validatsiya markazlashgan |
| `TELEGRAM_DRY_RUN` flag | Dev/testda haqiqiy foydalanuvchilarga bot xabari ketmasin |
| Telegram xabarlari commit'dan keyin (`after_commit` → `telegram_push_task`) | Bekor qilingan tranzaksiya haqida xabar ketmasin |
| Testlar haqiqiy PostgreSQL bilan, har test alohida IP | IP limitlari testlar orasida yig'ilmasin |

---

## 11. Keyingi qadam (2026-12-03 holati)

**Katta yangilanish (2026-12-03, ✅ 65/65 test, ruff toza, lint/typecheck/build o'tgan; brauzerda telefon + 1280px tekshirilgan):**

1. **Telegram SMS o'rnini butunlay oldi** (migratsiya `90a8b6798810`: `otp_requests` o'chdi, `telegram_login_requests`, `users.phone` nullable, `telegram_username`,
   `telegram_notify`, `bot_blocked_at`). Kirish oqimi — 6-bo'lim. Frontend: `lib/telegram.ts` (initData: skript → URL `#tgWebAppData` → sessionStorage), `lib/api/session.ts`
   (Mini App'da refresh bo'lmasa avtomatik `telegram/webapp`; `startTelegramLogin`/`pollTelegramLogin`), `kirish/login-flow.tsx` (tugma + QR + kutish; telefon bosqichi),
   `components/app/telegram-mini-app.tsx` (ready/expand, ranglar, BackButton), profilda Telegram paneli (xabarnomalarni o'chirish, botni ochish).
2. **Bot** (`backend/app/modules/telegram/`: `bot.py`, `push.py`, `ui.py`, `texts.py` uz/ru): `/start` (login, `phone`), kontakt, `/menu`, rolga qarab menyu tugmalari
   (to'yim, ishlar, katalog, kelishuvlar, sozlamalar; vendor: so'rovlar, band kunlar, statistika, kabinet; admin/moderator: moderatsiya). Xabarnomalar Telegram'ga ham ketadi
   (`notifications.notify(..., telegram=True)`), tugmalar bilan: xabarga javob (reply), taklifni qabul/rad, vendorni tasdiqlash/rad (sabab so'raladi), sharhni tasdiqlash.
   Kundalik xulosa (ARQ cron 04:00 UTC, `cli telegram-daily`). Bot bloklansa `bot_blocked_at`. Sayt havolalari https bo'lsa `web_app` tugmasi, aks holda oddiy havola.
   Sinov: dev'da `TELEGRAM_DRY_RUN=true` va webhook'ga update yuborish (`tests/conftest.py`: `tg_message`, `tg_callback`, `share_phone`); brauzer sinovida login so'rovi
   ID si bazadan olinadi (`telegram_login_requests`), so'ng `lg:ok:<id>` callback.
3. **Avtomatik ishlar** (`tasks/auto.py`): shablon ishlarida `action` (date, budget, guests, vendor, invitation, send_invites, rsvp, timeline, confirm_vendors) — holati har
   o'qishda saytdagi ma'lumotdan hisoblanadi (`sync`), qo'lda o'zgartirish 409 `TASK_AUTO`. O'zi qo'shgan ishlar qo'lda belgilanadi. `TaskOut`: `auto`, `actionPath`, `goal{current,target}`.
   Frontend: `ishlar/task-row.tsx` (holat belgisi, maslahat, progress, "Bajarish"/bosqich tugmasi), bosh sahifada ham shu qator. Vendor ishi → `/katalog?category=..&wedding=..`.
   Mehmonlar: `?invite=not_sent` filtri va `?rsvp=none` URL'dan.
4. **Solishtirish** (`lib/fit.ts`, `solishtirish/compare-view.tsx`): barcha bo'limlar; shartlar (sana, mehmon, viloyat, kun qismi) to'ydan olinadi; moslik bahosi 0–100
   (sig'im 30, bandlik 25, narx 20, reyting 15, joylashuv 10; faqat ma'lumoti bor mezonlar), sig'maydigan/band — "mos emas"; yagona g'olib "Sizga eng mosi" (sabablar, so'rov,
   to'yga qo'shish), teng bo'lsa g'olib yo'q. Telefonda: qator = sarlavha + ustunlar, yopishqoq vendor sarlavhalari, har qatorda eng yaxshi qiymat belgisi.
   Katalogda "To'yim bo'yicha tanlash" (sana + viloyat + sig'im; `?wedding=` bilan darhol).
   Admin `?tab=` qo'llaydi (bot havolalari uchun).

⚠️ Tekshirilmagan: haqiqiy bot (token kerak — foydalanuvchi `.env` ga o'zi qo'yadi: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`), Telegram ichida
Mini App (initData, kontakt so'rash, BackButton), ruscha ekranlar, planshet. Navbat: bot tokeni → `cli telegram-poll` bilan lokal sinov → BotFather'da Mini App URL (https domen kerak) → deploy.

### 2026-12-02 holati (tarix)

**Katta yangilanish (2026-12-02, ✅ 58/58 test, brauzerda 84 sahifa × 3 o'lcham + to'liq bron oqimi UI orqali tekshirilgan):**

1. **Yagona qobiq (layout).** Hamma sahifa `AppShell` ichida: kompyuter va planshetda (≥768px) chap panel, telefonda yuqorida ixcham panel
   (logo, UZ/RU, qo'ng'iroqcha, avatar/Kirish) + pastda suzuvchi menyu. To'y ichida — `WeddingShell`, qolgan hamma sahifa — `components/layout/site-shell.tsx`
   (`app/(hisob)/(sayt)/layout.tsx`). `/toylar`, `/toylar/yangi`, `/profil` endi `(sayt)/(shaxsiy)/` da; yangi `/xabarlarim` (umumiy xabarlar).
   `site-header.tsx` o'chirildi. Menyu: `nav-items.ts` (`useSiteNav`, `useAccountItems`, `activeHref` — ichki sahifada ham bo'lim faol; `/kelishuv/*` → "Kelishuvlar").
   Kelishuvlardagi o'qilmaganlar menyuda belgi (`GET /inquiries/unread`).
2. **Kelishuv (bron) jarayoni** — `backend/app/modules/bookings/` (migratsiya `c7c3afd7ccfe`): `offers` (sana, `slot`, `start_time`, xizmat, miqdor, `price_total`,
   `prepayment`, shartlar, `valid_until`, holat pending/accepted/declined/withdrawn/cancelled), `inquiry_messages` (mijoz/vendor/tizim hodisalari).
   API: `GET /inquiries/{id}` (mijoz yoki vendor egasi, boshqalarga 404), `POST .../messages`, `POST .../offers` (yangi taklif eskisini bekor qiladi; to'yxonada band slot → 409 `SLOT_BUSY`),
   `POST .../offers/{id}/accept|decline|withdraw`, `POST .../cancel`, `GET /inquiries/unread`. **Taklifni faqat ikkinchi tomon qabul qiladi** (`OFFER_OWN`).
   Qabul qilinganda bitta tranzaksiyada: vendor kalendarida slot band, `wedding_vendors` (status booked, `booking_offer_id`), budjetga xarajat (bo'lim avtomatik:
   `bookings/service.py: BUDGET_INDEX`), shu bo'limga bog'liq ishlar bajarildi (`tasks.vendor_categories`, `done_by_booking`). Bekor qilish hammasini qaytaradi (budjet yozuvi qoladi).
   So'rov holatlari: new/viewed/replied/offered/booked/won/lost/cancelled; vendor qo'lda faqat viewed/replied/lost qo'ya oladi. Anonim so'rovda yozishma yo'q (`INQUIRY_ANONYMOUS`).
   Frontend: `/kelishuv/[id]` (`components/deals/*`: yozishma, taklif kartasi + tasdiqlash oynasi, taklif formasi, bron kartasi), `/sorovlarim` = mijozning kelishuvlari,
   `/biznes?tab=inquiries` = vendor kelishuvlari, so'rov formasida kun qismi va xizmat; kirgan mijoz yuborgach kelishuvga o'tadi. Xabarnomalar: message_received,
   offer_received, offer_declined, booking_confirmed, booking_cancelled. "Ishlar" sahifasida bog'liq ishlar bosqichi (tanlanmagan → so'rov → taklif → band) va
   qo'lda belgilashda tasdiqlash; "Mutaxassislar"da bron tafsiloti (holat qo'lda o'zgartirilmaydi).
3. **Bo'limga xos xususiyatlar** (migratsiya `574e1170f49c`): `category_attributes` (select/multiselect/number/bool/text/links; `scope` vendor yoki service; required,
   filterable), `categories.profile_layout` (venue/performer/visual/product/fleet/service), `vendors.attributes`, `vendor_services.attributes` (JSONB).
   Seed: `app/seed_attributes.py` (21 bo'lim). API: `GET /categories` (attributes bilan), `PUT /me/vendor/attributes`, xizmatlarda `attributes`,
   katalog filtri `attrs=key:value` / `key>=n` (service scope — faol xizmatlar ichida), admin CRUD `GET/POST /admin/categories/{id}/attributes`,
   `PATCH/DELETE /admin/category-attributes/{id}`. Majburiy xususiyat yo'q bo'lsa `missing: attr:<key>`.
   Frontend: `lib/attributes.ts`, `components/market/attribute-{fields,view}.tsx`; kabinetda "Xususiyatlar" yorlig'i (nomi turga qarab), xizmat formasida xizmat
   xususiyatlari (avtopark: marka/model/rang/o'rindiq/yil); ommaviy profil turga qarab har xil (`katalog/[slug]/vendor-page.tsx: ORDER`, asosiy faktlar, avtopark/mahsulot kartalari,
   video havolalar); katalog kartasida asosiy belgilar, filtrda bo'limga xos filtrlar; admin "Bo'limlar"da profil turi va xususiyatlar boshqaruvi.
   Demo (`app/demo_data.py`) xususiyatlarni ham to'ldiradi.

⚠️ Tekshirilmagan: ruscha ekranlarni ko'z bilan ko'rish (matnlar bor), admin xususiyatlar UI (API testda), mijozning qarshi taklifi UI orqali (API testda),
bir nechta to'yli mijozning qabul oynasida to'y tanlash. Bulutli muhitda xarita plitkalari ko'rinmaydi.

**Demo ma'lumotlar (✅ 202 vendor yaratilib brauzerda ko'rilgan):** `python -m app.demo_data` (`backend/app/demo_data.py`; `--fresh` qayta yaratish, `--reset` o'chirish, `--photos D:\fotolar` — haqiqiy fotolar:
`<papka>/<bo'lim-slug>/*.jpg` yoki `<papka>/all`; production'da ishlamaydi). 21 yo'nalish (to'yxona 36, qolganlari 6–11 tadan), har biri narxlar/paketlar, rasmlar (kod bilan chizilgan illyustratsiya — haqiqiy foto emas),
sharhlar, bandlik, mahsulotlarda yetkazish hududlari; hammasi to'qima: telefonlar `+998 90 000 xx xx`, demo foydalanuvchilar `+9989000…` prefiksi bilan (reset shu bo'yicha o'chiradi).
Yangi bo'limlar seed'da: `singer`, `cars`, `jewelry`, `suit`, `travel` (kortej mashinalari, qo'shiqchilar, taqinchoq, kuyov kiyimlari, asal oyi). **Ishga tushishdan oldin `--reset` qiling.**

**Yo'l xaritasi 2-qadam ✅ (brauzer/curl bilan tekshirilgan, 54/54 test):** barcha viloyatlar tumanlari seed'da (202 ta; rus nomlari "район X"/"г. X"); vendor sahifasi `<title>`/description/og (`katalog/[slug]/page.tsx`
`generateMetadata`, `GET /vendors/{slug}?countView=false` — SSR ko'rishlarni sanamaydi); `VendorCard.priceUnit` (eng arzon xizmat/mahsulot birligi; katalog kartasida "180 000 so'm dan · dona").
⚠️ Tuman ro'yxatini foydalanuvchi o'zi ko'zdan kechirsin (nomlar xotiradan), ruscha nomlar soddalashtirilgan. Navbat: 1) QA (xarita, ruscha, kompyuter/planshet — foydalanuvchi kompyuterida), 3) production sinovi, 4) Eskiz SMS, 5) deploy.


**Mutaxassis narxi → to'y budjeti (✅ 53/53 test, brauzerda tekshirilgan):** `PUT /weddings/{id}/vendors/{itemId}/budget {amount, categoryId?}` budjetda xarajat yaratadi/yangilaydi
(`wedding_vendors.expense_id`, migratsiya `111a45845203`); `WeddingVendorOut` ga `expenseId`, `plannedAmount`, `paidAmount` qo'shildi; xarajat budjetdan o'chirilsa bog'lanish uziladi.
Frontend: `/toylar/[id]/mutaxassislar` → "Budjetga qo'shish" (`budget-sheet.tsx`): katalogdagi mutaxassis uchun hisoblagich (xizmat/mahsulot × miqdor + tuman bo'yicha yetkazish), summa qo'lda tuzatiladi.
⚠️ Tekshirilmagan: ruscha, kompyuter o'lchami, `viewer` roli (tugma ko'rinmaydi deb kutilgan).

**Loyihani tugatish yo'l xaritasi (foydalanuvchi bilan kelishilgan, 2026-12-02):** 1) QA: xarita, ruscha, kompyuter/planshet; 2) viloyatlar tumanlari + vendor `<title>` + katalogda birlik; 3) production sinovi (Docker Compose, Redis/ARQ, S3) — foydalanuvchi kompyuterida;
4) Eskiz SMS (haqiqiy login/parol kerak); 5) deploy VPS + domen + zaxira nusxa. Keyin (ixtiyoriy): Telegram bot, Click/Payme (pullik reklama/PRO), sharhga rasm.


**Xizmat va mahsulot bo'limlari (✅ backend 52/52 test, brauzerda tekshirilgan, telefon o'lchami, uz):** kategoriya turi `kind`: `venue` (to'yxona), `vendor` (xizmat: fotograf,
boshlovchi...), `product` (mahsulot: tort, salat... tayyorlab beradi; seed: `confectioner`, `catering`). Admin kodsiz bo'lim qo'shadi: `GET/POST /admin/categories`,
`PATCH/DELETE /admin/categories/{id}` (ruxsat `catalog:manage` = faqat admin; mutaxassisi bor bo'limni o'chirib/turini o'zgartirib bo'lmaydi → 409 `CATEGORY_IN_USE`, faqat `isActive=false`),
frontend: `/admin` → "Bo'limlar". Vendor: `teamSize` (1 = yakka usta, >1 = jamoa), `leadTimeDays`, `pickupAvailable`, `deliveryAvailable`, `deliveryNote`; paket (`vendor_services`):
`priceUnit` = event/hour/person/**piece/kg/portion**, `minQuantity` (min soat/kishi/dona/kg). Yetkazish narxi tuman bo'yicha: `vendor_delivery_zones` (region, district bo'sh = butun viloyat/shahar,
`price` bo'sh = "kelishiladi"), `PUT /me/vendor/delivery-zones {zones:[...]}` (to'liq almashtiradi). Mahsulot profili yuborilishi uchun: kamida 1 faol mahsulot (`services`) + olib ketish yoki yetkazish (`delivery`).
Kabinetda xizmat va mahsulot uchun alohida matn/birlik (`biz.s` / `biz.pr`), mahsulotda qo'shimcha "Yetkazib berish" yorlig'i; ommaviy sahifada "Olib ketish va yetkazib berish" bo'limi, jamoa belgisi.
Mijoz buyurtmani saytda rasmiylashtirmaydi — hozirgidek so'rov yuboradi, narx va shartni vendor bilan telefonda kelishadi (foydalanuvchi qarori).
⚠️ Tekshirilmagan: ruscha ekranlar, kompyuter o'lchami (kabinet), planshet; xizmat (fotograf) shaklidagi "soatiga + minimal soat" UI orqali; katalog kartasida mahsulot birligi ko'rsatilmaydi;
mahsulot rasmi (har mahsulotga alohida rasm) yo'q — umumiy portfolio. Xarita plitkalari (OpenStreetMap) bulutli muhitda proxy tomonidan bloklanadi — xarita faqat foydalanuvchi kompyuterida tekshiriladi.
Keyingi: 4-band (tanlangan mutaxassis narxini to'y budjetiga biriktirish: mahsulot soni/soat × narx + yetkazish).


**Bandlik kun qismlari bo'yicha (✅ brauzerda tekshirilgan, 50/50 test):** to'yxona kunning 3 qismini alohida band qiladi — nahorgi osh (ertalab), abet (kunduzi), kechki.
API: `PUT /me/vendor/busy-dates {start,end,dates:[butun kun],days:[{date,slots}]}`; `GET /vendors/{slug}/availability` → `busy` (butun kun band) + `days`;
`GET /vendors?date=&slot=` (slot berilmasa — kunning kamida bir qismi bo'sh bo'lganlar); `VendorOwnerOut.busyDates` + `busyDays`. Frontend: `lib/slots.ts`,
`components/market/slot-bars.tsx`, vendor sahifasida kalendar (3 chiziq + kun bosilsa qismlar), kabinetda kun bosilib qismlar belgilanadi, katalog filtrida sana + vaqt.
**Solishtirish (3-band) ✅ brauzerda tekshirilgan (telefon o'lchami, uz):** katalog kartasida "Solishtirish" (3 tagacha, `lib/compare.ts`, sessionStorage) → `/solishtirish`:
yonma-yon jadval (reyting, joy, sig'im + mehmonlar sig'adimi, narx/kishi, jami, zallar, parkovka, qulayliklar, tanlangan sana/vaqtdagi bandlik). Sana va mehmon soni eng yaqin to'ydan olinadi.
⚠️ Tekshirilmagan: ruscha, kompyuter/planshet o'lchami, 3 ta to'yxona bilan, katalogda slot filtri UI orqali (API testda tekshirilgan).

**Eslatma (bulutli muhit):** ishlayotgan backend `/tmp/claude-0/backend.log` ga yozadi ; yangi venv — `/tmp/venv`, bazaga `postgresql+asyncpg://tuylar:tuylar@localhost:5432/tuylar`.
Migratsiyani sinashda `alembic downgrade -1` ni faqat upgrade muvaffaqiyatli bo'lganini tekshirib ishlating.


**Yo'nalish o'zgardi (foydalanuvchi qarori):** o'tirish rejasi (stollar) KERAK EMAS — F2 bekor. O'zbek to'ylarida muhimi — to'yxona tanlash
(sig'im, to'g'ri lokatsiya, narx). Reja: 1) xarita ✅ kod yozilgan (Leaflet + OpenStreetMap: `components/map/`, vendor kabinetida xaritadan nuqta tanlash,
vendor sahifasida "Joylashuvi" + Yandex/Google yo'nalish; lint/typecheck/build o'tgan, ⚠️ brauzerda tekshirilmagan); 2) to'y mehmon soniga mos to'yxonalar tugmasi ✅ kod yozilgan (katalogda to'yxona kategoriyasida "Mening mehmonlarim sig'adigan", `catalog-view.tsx`; ⚠️ brauzerda tekshirilmagan; karta sig'imni avvaldan ko'rsatardi);
3) to'yxonalarni solishtirish; 4) tanlangan to'yxonani budjetga (narx × mehmon soni) biriktirish; 5) kichik tuzatishlar (zal UI sinovi, `<title>`, ruscha).
Quyidagi eski F2 matni eskirgan:

Hammasi commit va push qilingan (branch `claude/gracious-newton-ar18pr`; `main` ga PR hali ochilmagan). Taklif qilingan keyingi ish — **F2: o'tirish rejasi**
(stollar + mehmonlarni joylashtirish; `guests.table_id` arxitekturada rejalashtirilgan, hozir yo'q; to'y ichida yangi bo'lim, `READY` ro'yxati va `nav-items.ts` ga qo'shiladi).
Keyin: Telegram bot (token kerak), sharhga rasm, spravochnik CRUD (admin), vendor sahifasi `<title>`. Production tayyorlash (Eskiz SMS, Docker Compose, Redis/ARQ, S3)
foydalanuvchining kompyuterida (Docker bor muhitda) qilinadi. Bulutli muhitda yangi sessiya boshida: `git pull`, `service postgresql start`, backend va frontend serverlarini
qayta ko'taring (3-bo'lim va 1-bo'limdagi "bulutli muhit" qadamlari), sinov ma'lumotlari uchun katalog seed'i kerak bo'lsa — vendorlarni API orqali yarating (soxta emas).

## Deploy (2026-12-04)
- Serverda bitta `.env` (`/opt/tuylar/.env`, namuna — ildizdagi `.env.example`); compose `x-backend-env` uni backend sozlamalariga aylantiradi.
- Fayllar: SeaweedFS (`s3` xizmati), ichki `S3_ENDPOINT_URL=http://s3:8333`, brauzer uchun imzo `S3_PUBLIC_ENDPOINT_URL=FILES_URL` (yangi sozlama), ommaviy o'qish `FILES_URL/tuylar`.
- Frontend: `output: "standalone"`, `frontend/Dockerfile`; SSR so'rovlari `API_INTERNAL_URL` (compose'da `http://api:8000`) orqali.
- Deploy: `main` ga push → `.github/workflows/deploy.yml` (ruff+pytest, lint+tsc+build) → rsync → `deploy/deploy.sh` (build, up, `/ready` kutish, `telegram-setup`).
  GitHub secrets: `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`, ixtiyoriy `SSH_PORT`. Batafsil: `deploy/README.md`.

## 12. Ishlash qoidalari (keyingi sessiya uchun)
- Foydalanuvchi tasdig'isiz arxitektura qarorlarini o'zgartirmang; katta bosqich oldidan reja ko'rsating.
- Mock/soxta API yaratmang — foydalanuvchi talabi: haqiqiy production loyiha.
- Backend o'zgarsa: `alembic revision --autogenerate` → migratsiyani ko'zdan kechirish → `alembic upgrade head` → `alembic check` → `pytest` → `ruff check`.
- Frontend tiplari backend OpenAPI'dan olinadi; backend sxemasi o'zgarsa tiplarni qayta generatsiya qiling.
- Haqiqiy parol va sirlarni hujjat, log yoki chatga chiqarmang; `.env` qiymatlarini o'qimang (kalit nomlari yetarli).
