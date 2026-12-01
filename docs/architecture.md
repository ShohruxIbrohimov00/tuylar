# Tuylar.uz — Backend arxitekturasi (1-bosqich loyihasi)

> Holat: **tasdiq kutilmoqda.** Bu hujjat tasdiqlanmaguncha kod yozilmaydi.
> Hujjat backend va frontend o'rtasidagi yagona shartnoma asosi bo'ladi.

---

## 0. Hozirgi backend bo'yicha xulosa

Hozirgi `backend/` — prototip. Ishlatib bo'lmaydigan joylari:

| Muammo | Tafsilot |
|---|---|
| Barcha endpointlar soxta | `routers/all_routers.py` qattiq yozilgan ro'yxatlarni qaytaradi, bazaga ulanmaydi |
| Avtorizatsiya yo'q | `verify-otp` istalgan 6 xonali kodni qabul qiladi, `/admin/*` ochiq |
| OTP javobda qaytadi | `send-otp` kodni `dev_code` sifatida beradi |
| Modullar yo'q | Bitta 587 qatorli fayl, biznes mantiq routerlarda |
| Model kamchiliklari | Mehmonlar, RSVP, individual havolalar, xarajat to'lovlari, vazifa muddatlari, tuman, zallar, bandlik kalendari, audit, media — yo'q |
| Pul va vaqt | `wedding_date` vaqt zonasi siyosatisiz, budjet to'lovlari yo'q |
| Muhit | `venv` mavjud bo'lmagan Python 3.13 ga bog'langan |

**Qaror:** backend noldan, quyidagi arxitektura bo'yicha qayta yoziladi. Hozirgi koddan faqat g'oyalar (kategoriyalar ro'yxati, standart checklist) olinadi. Eski Alembic migratsiyalari o'chiriladi va yangi boshlang'ich migratsiya yoziladi — agar lokal bazada saqlash kerak bo'lgan ma'lumot bo'lsa, oldindan ayting.

---

## 1. wedwed.ru dan nimalar olinadi

wedwed.ru ning ochiq sahifalari o'rganildi (bosh sahifa, joylar va boshlovchilar katalogi, taklifnomalar, planner promo, hamkorlar va agentlik sahifalari). Konstruktor (`/sitemaker`) va shaxsiy kabinet ichi ko'rilmadi — ular ro'yxatdan o'tishni talab qiladi.

| wedwed.ru da | Tuylar.uz da | Bosqich |
|---|---|---|
| Mutaxassislar katalogi (14 kategoriya), paketlar "от X ₽" | Kategoriyalar + xizmat paketlari, so'mda | 6 |
| Joylar: tur, o'rtacha chek, sig'im, okrug, xususiyatlar (suv bo'yida, o'z alkogoli...) | Joylar: tur, **viloyat/tuman**, sig'im, kishi boshiga narx, xususiyatlar; har joyda bir nechta **zal** | 6 |
| "Стоимость и занятость" — sana bo'yicha bandlik | Vendor bandlik kalendari + sana bo'yicha qidiruv | 6 |
| So'rov formasi (sana, mehmonlar, kontakt) | `inquiries` — lead boshqaruvi va statuslari | 6 |
| Sharhlar foto bilan | Sharhlar + moderatsiya | 6 |
| Taklifnoma konstruktori: muqova, love story, foto, jadval, dress-code, anketa, sovg'alar, video, musiqa, taymer, xarita, RSVP, shaxsiy havola + QR, PDF | Bloklarga asoslangan mini-sayt, individual havola + QR, RSVP | 4–5 (MVP) |
| Planner: xarajatlar (avans/to'liq), mehmonlar, checklist, o'tirish rejasi, tayming, kontaktlar, sherikni taklif qilish | Budjet + to'lovlar, mehmonlar, vazifalar, tayming, **sherik/tashkilotchini loyihaga qo'shish**; o'tirish rejasi keyin | 4–5 (MVP) |
| Telegram bot orqali RSVP | Telegram bot: taklifnoma yuborish va RSVP | Keyingi |
| Pullik: vendor PRO/reklama, taklifnomani nashr qilish | Click/Payme orqali, keyingi bosqich | Keyingi |

---

## 2. Tizim arxitekturasi

**Modulli monolit**: bitta FastAPI ilova, ichida mustaqil modullar. Mikroservislar hozir ortiqcha murakkablik — bitta jamoa, bitta baza, oson deploy. Modullar chegarasi aniq bo'lgani uchun kerak bo'lsa keyin ajratish mumkin.

```
             ┌─────────────────────┐
  Brauzer ──▶│ Next.js (frontend)  │
             └──────────┬──────────┘
                        │ REST /api/v1 (OpenAPI)
             ┌──────────▼──────────┐       ┌────────────┐
             │  FastAPI (api)      │──────▶│ PostgreSQL │
             │  modulli monolit    │       └────────────┘
             └───┬─────────┬───────┘       ┌────────────┐
                 │         └──────────────▶│   Redis    │◀──┐
                 │ presigned URL           └────────────┘   │ navbat
             ┌───▼──────────┐              ┌────────────────┴┐
             │ S3 storage   │◀─────────────│ worker (ARQ)    │── Eskiz SMS
             └──────────────┘  thumbnail   └─────────────────┘── Telegram
                                           ┌─────────────────┐
                                           │ telegram bot    │ (keyingi bosqich)
                                           └─────────────────┘
```

| Qaror | Sabab |
|---|---|
| Python 3.12, FastAPI, SQLAlchemy 2.0 async, asyncpg | Talab qilingan stack; async — tashqi API (SMS, Telegram) kutishda bloklanmaydi |
| Pydantic v2, **API javoblari camelCase** (alias generator) | Frontend bilan nomlar mos keladi; frontenddagi vaqtinchalik `lib/case.ts` keraksiz bo'ladi |
| Fon vazifalari: **ARQ** (Redis asosida) | Async koddan to'g'ridan-to'g'ri ishlaydi, Celery'dan ancha yengil; hajm oshsa almashtirish oson |
| Fayllar: S3-mos storage, **presigned upload** | Fayl API serverdan o'tmaydi, bazada faqat metama'lumot |
| Redis | OTP limitlari, rate limit, kesh, ARQ navbati |
| OpenAPI → `openapi-typescript` | Frontend tiplari backenddan avtomatik generatsiya qilinadi, ikki tomon zid kod yozmaydi |

---

## 3. Lokalizatsiya va ma'lumot qoidalari

- **Til:** `uz` (asosiy, lotin), `ru`. So'rovdagi `Accept-Language` bo'yicha xatolar va spravochnik nomlari tanlanadi.
- **Spravochniklar** (kategoriyalar, viloyatlar, tumanlar, xususiyatlar, shablonlar): `name_uz`, `name_ru` ustunlari. API ikkalasini ham qaytaradi (`name: {uz, ru}`) — frontend tilni o'zi almashtiradi, kesh oson.
- **Foydalanuvchi kontenti** (vendor tavsifi, sharh): `description_uz` majburiy, `description_ru` ixtiyoriy.
- **Pul:** faqat UZS, `BIGINT` butun so'm. Float ishlatilmaydi.
- **Vaqt:** bazada `timestamptz` (UTC). To'y sanasi — `date` + `time` (mahalliy, Asia/Tashkent), chunki "to'y 18:00 da" vaqt zonasi o'zgarsa ham o'zgarmasligi kerak. Muddat va eslatmalar Asia/Tashkent bo'yicha hisoblanadi.
- **Telefon:** E.164 formatda saqlanadi, faqat `+998XXXXXXXXX` qabul qilinadi.
- **ID:** UUID (PostgreSQL `gen_random_uuid()`), ommaviy havolalarda alohida tasodifiy token yoki slug.
- **O'chirish:** foydalanuvchi va vendor uchun yumshoq o'chirish (`deleted_at`), qolganlari — haqiqiy o'chirish + audit log.

---

## 4. Rollar va ruxsatlar (RBAC)

Ikki daraja:

1. **Platforma roli** (`users.role`): `couple`, `vendor`, `moderator`, `admin`. Ro'yxatdan o'tmagan foydalanuvchi — `guest` (token yo'q).
2. **Loyiha a'zoligi** (`wedding_members.role`): `owner`, `partner`, `organizer`, `viewer`. Tashkilotchi (organizer) — bu platforma roli emas, balki konkret to'yga taklif qilingan a'zo. Shu sabab "Organizer" bir nechta mijozning to'yini bir akkauntdan boshqara oladi.

Ruxsatlar kodda nomlangan huquqlar (`weddings:edit`, `vendors:moderate` ...) sifatida tekshiriladi, rol → huquqlar xaritasi bitta faylda. Obyekt darajasidagi tekshiruv (bu to'y sizniki-mi?) service qatlamida.

| Amal | guest | couple | vendor | moderator | admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Katalogni ko'rish, ommaviy taklifnoma | ✅ | ✅ | ✅ | ✅ | ✅ |
| RSVP yuborish (shaxsiy token bilan) | ✅ | ✅ | ✅ | ✅ | ✅ |
| To'y loyihasi yaratish | — | ✅ | ✅¹ | — | ✅ |
| O'z to'yini boshqarish (mehmon, budjet, vazifa, taklifnoma) | — | a'zo | a'zo | — | ✅ |
| Sevimlilar, so'rov yuborish, sharh yozish | — | ✅ | ✅ | — | ✅ |
| Vendor profilini yaratish/tahrirlash | — | — | o'ziniki | — | ✅ |
| Kelgan so'rovlarga javob berish | — | — | o'ziniki | — | ✅ |
| Vendor va sharhlarni moderatsiya qilish | — | — | — | ✅ | ✅ |
| Kategoriya, shablon, spravochniklar | — | — | — | — | ✅ |
| Foydalanuvchilar, rollar, audit log | — | — | — | ko'rish | ✅ |

¹ Masalan, tashkilotchi vendor mijoz uchun loyiha ochishi mumkin.

Loyiha ichida: `owner` — hamma narsa + a'zolarni boshqarish va o'chirish; `partner` va `organizer` — tahrirlash; `viewer` — faqat ko'rish.

---

## 5. Ma'lumotlar bazasi

### 5.1 ER diagramma

```mermaid
erDiagram
  users ||--o{ refresh_tokens : has
  users ||--o{ wedding_members : joins
  weddings ||--o{ wedding_members : has
  weddings ||--o{ guest_groups : has
  weddings ||--o{ guests : has
  guest_groups ||--o{ guests : groups
  guests ||--o| rsvp_responses : answers
  weddings ||--o{ budget_categories : has
  budget_categories ||--o{ expenses : has
  expenses ||--o{ expense_payments : has
  weddings ||--o{ tasks : has
  weddings ||--o{ timeline_events : has
  weddings ||--o| invitation_sites : has
  invitation_templates ||--o{ invitation_sites : uses
  invitation_sites ||--o{ invitation_views : logs
  guests ||--o{ invitation_views : opens
  weddings ||--o{ wedding_vendors : books
  vendors ||--o{ wedding_vendors : booked
  users ||--o| vendors : owns
  categories ||--o{ vendors : classifies
  regions ||--o{ districts : has
  districts ||--o{ vendors : located
  vendors ||--o{ vendor_services : offers
  vendors ||--o{ venue_halls : has
  vendors ||--o{ vendor_busy_dates : blocks
  vendors ||--o{ reviews : receives
  vendors ||--o{ inquiries : receives
  vendors ||--o{ favorites : saved
  users ||--o{ favorites : saves
  media ||--o{ vendor_portfolio : in
  vendors ||--o{ vendor_portfolio : shows
  users ||--o{ audit_logs : acts
```

### 5.2 Jadvallar

**Muhim qaror — joy (to'yxona) ham vendor.** To'yxona `category.kind = 'venue'` bo'lgan vendor, unga qo'shimcha `venue_details` va `venue_halls` bog'lanadi. Shunda sharh, sevimlilar, so'rovlar, bandlik, moderatsiya, statistika — bitta mexanizm. wedwed.ru da ham joylar katalogning bir bo'limi.

**Auth va foydalanuvchilar**

| Jadval | Asosiy ustunlar | Cheklovlar / indekslar |
|---|---|---|
| `users` | id, phone, name, email, avatar_media_id, role, locale, telegram_id, is_active, last_login_at, created_at, deleted_at | `phone` unique, `telegram_id` unique |
| `otp_requests` | id, phone, code_hash, purpose, attempts, expires_at, consumed_at, ip | index (phone, created_at). Kod faqat hash ko'rinishida |
| `refresh_tokens` | id, user_id, token_hash, family_id, expires_at, revoked_at, user_agent | Rotatsiya: qayta ishlatilsa butun oila bekor qilinadi |

**Spravochniklar**

| Jadval | Ustunlar |
|---|---|
| `regions` | id, slug, name_uz, name_ru, sort (14 ta: 12 viloyat, Toshkent shahri, Qoraqalpog'iston) |
| `districts` | id, region_id, slug, name_uz, name_ru |
| `categories` | id, slug, kind (`vendor`/`venue`), name_uz/ru, icon, sort, is_active |
| `venue_types` | id, slug, name_uz/ru (restoran, chodir, veranda, otel, dam olish maskani, loft, ...) |
| `features` | id, slug, scope (`venue`/`vendor`), name_uz/ru (parkovka, sahna, alohida osh zali, o'z ovqati mumkin, ...) |

**Marketplace**

| Jadval | Asosiy ustunlar | Izoh |
|---|---|---|
| `vendors` | id, owner_user_id, category_id, slug, name, description_uz/ru, region_id, district_id, address, lat, lng, phone, telegram, instagram, price_from, price_to, rating_avg, rating_count, status (`draft/pending/active/rejected/suspended`), is_verified, is_pro, home_visit, published_at | `slug` unique; indeks (category_id, region_id, status), (rating_avg); qidiruv uchun `pg_trgm` indeks `name` bo'yicha |
| `venue_details` | vendor_id (PK), venue_type_id, capacity_min, capacity_max, price_per_person_from, parking_slots, has_own_kitchen ... | Faqat joylar uchun, 1:1 |
| `venue_halls` | id, vendor_id, name, capacity_min, capacity_max, price_per_person | Bir joyda bir nechta zal |
| `vendor_features` | vendor_id, feature_id | PK (vendor_id, feature_id) |
| `vendor_services` | id, vendor_id, name_uz/ru, description, price, price_unit (`event/hour/person`), sort, is_active | Paketlar |
| `vendor_portfolio` | id, vendor_id, media_id, sort, caption | |
| `vendor_busy_dates` | vendor_id, date, note | PK (vendor_id, date) — "sana bo'shmi" filtri |
| `reviews` | id, vendor_id, author_id, wedding_date, rating 1–5, text, status (`pending/published/rejected`), vendor_reply, created_at | unique (vendor_id, author_id); `rating_avg` faqat `published` dan hisoblanadi |
| `review_media` | review_id, media_id | |
| `favorites` | user_id, vendor_id, created_at | PK (user_id, vendor_id) |
| `inquiries` | id, vendor_id, user_id (null bo'lishi mumkin), wedding_id, name, phone, event_date, guest_count, message, contact_channel, status (`new/viewed/replied/won/lost`), created_at | Lead; indeks (vendor_id, status, created_at) |

**To'y loyihasi (Planner)**

| Jadval | Asosiy ustunlar | Izoh |
|---|---|---|
| `weddings` | id, title, bride_name, groom_name, event_date, event_time, region_id, venue_vendor_id, venue_name, venue_address, guest_estimate, budget_total, created_by, created_at | |
| `wedding_members` | wedding_id, user_id, role, invited_by, joined_at | PK (wedding_id, user_id) |
| `wedding_member_invites` | id, wedding_id, phone, role, token_hash, expires_at, accepted_at | Sherik/tashkilotchini taklif qilish |
| `budget_categories` | id, wedding_id, name, planned_amount, sort | Yangi loyihada standart ro'yxat bilan to'ldiriladi |
| `expenses` | id, wedding_id, category_id, vendor_id, title, planned_amount, actual_amount, due_date, note | |
| `expense_payments` | id, expense_id, amount, paid_at, method, note | Avanslar va qisman to'lovlar; "qoldi" = actual − Σpayments |
| `tasks` | id, wedding_id, title, category, due_date, is_done, done_at, assignee_user_id, sort, source_template_id | Shablondan to'y sanasiga nisbatan muddat bilan yaratiladi |
| `task_templates` | id, title_uz/ru, category, weeks_before, sort | Admin boshqaradi |
| `timeline_events` | id, wedding_id, starts_at_time, title, location, note, sort | To'y kuni tayming |
| `wedding_vendors` | id, wedding_id, vendor_id (null bo'lishi mumkin), category_id, name, phone, status (`considering/booked/paid`), note | Tanlangan mutaxassislar va ularning kontaktlari |

**Mehmonlar**

| Jadval | Asosiy ustunlar | Izoh |
|---|---|---|
| `guest_groups` | id, wedding_id, name, side (`bride/groom/both`), sort | "Kuyov qarindoshlari", "Ishxona" ... |
| `guests` | id, wedding_id, group_id, full_name, phone, side, max_party_size, invite_token, invite_status (`not_sent/sent/opened`), sent_at, first_opened_at, table_id (keyin), note | `invite_token` unique, 128-bit tasodifiy; indeks (wedding_id, group_id) |
| `rsvp_responses` | guest_id (PK), status (`attending/declined/maybe`), party_size, dietary_note, message, responded_at, source (`web/telegram/manual`) | `party_size <= guests.max_party_size` service va CHECK orqali |

**Taklifnoma**

| Jadval | Asosiy ustunlar | Izoh |
|---|---|---|
| `invitation_templates` | id, slug, name_uz/ru, preview_media_id, theme (JSONB: ranglar, shriftlar), default_blocks (JSONB), is_premium, is_active | Admin boshqaradi |
| `invitation_sites` | id, wedding_id (unique), template_id, slug (unique), theme_overrides (JSONB), blocks (JSONB), cover_media_id, music_media_id, rsvp_enabled, rsvp_deadline, status (`draft/published`), published_at, view_count | Bloklar Pydantic sxema bilan tekshiriladi |
| `invitation_views` | id, site_id, guest_id (null — umumiy havola), viewed_at, ip_hash, user_agent | Kim ochganini aniqlash; statistika |

Blok turlari (`blocks` ichida, har biri `{type, enabled, data}`): `cover`, `countdown`, `story`, `schedule`, `location` (xarita koordinatalari), `gallery`, `dress_code`, `rsvp`, `gifts`, `contacts`, `video`, `custom_text`. JSONB tanlandi, chunki bloklar shablonga qarab o'zgaradi va har birini alohida jadvalga bo'lish ortiqcha; validatsiya Pydantic diskriminator orqali qilinadi.

**Umumiy**

| Jadval | Asosiy ustunlar | Izoh |
|---|---|---|
| `media` | id, owner_user_id, storage_key, mime, size_bytes, width, height, kind, status (`pending/ready/failed`), variants (JSONB: thumb, medium), created_at | Fayl S3 da, bazada faqat metama'lumot |
| `notifications` | id, user_id, type, payload (JSONB), read_at, created_at | Ilova ichidagi xabarnomalar |
| `audit_logs` | id, actor_user_id, action, entity_type, entity_id, changes (JSONB), ip, created_at | Moderatsiya, rol o'zgarishi, o'chirishlar, admin amallari |

---

## 6. Modullarning biznes mantiqi

**auth**
- `send-otp`: telefon tekshiriladi → Redis'da limit (1 daqiqada 1, soatda 5, IP bo'yicha ham) → 6 xonali kod `secrets` bilan, bazada hash → Eskiz orqali SMS (worker). Development rejimda kod faqat server logiga chiqadi, hech qachon javobga emas.
- `verify-otp`: 5 ta noto'g'ri urinishdan keyin kod bekor; muvaffaqiyatli bo'lsa foydalanuvchi topiladi yoki yaratiladi → access token (15 daqiqa) + refresh token (30 kun, httpOnly cookie).
- `refresh`: rotatsiya; eski token qayta ishlatilsa — o'g'irlik deb hisoblanib, shu oiladagi barcha tokenlar bekor qilinadi.
- Telegram Login Widget — keyingi bosqichda (imzo HMAC bilan tekshiriladi).

**weddings**
- Loyiha yaratilganda: yaratuvchi `owner`, standart budjet kategoriyalari va vazifalar shablondan (to'y sanasidan orqaga hisoblangan muddat bilan) yaratiladi — bitta tranzaksiyada.
- To'y sanasi o'zgarsa, bajarilmagan va qo'lda o'zgartirilmagan vazifalar muddati qayta hisoblanadi.
- Sherikni taklif: telefon raqamga havola (SMS/Telegram), qabul qilinganda `wedding_members` ga qo'shiladi.
- Dashboard: qolgan kunlar, budjet (reja/haqiqiy/to'langan), vazifalar foizi, RSVP statistikasi — bitta so'rov bilan.

**budget**
- Reja / haqiqiy / to'langan / qoldiq kategoriya va jami bo'yicha. To'lovlar yig'indisi `actual_amount` dan oshib ketsa — ogohlantirish (xato emas).

**guests**
- Mehmon yaratilganda `invite_token` generatsiya qilinadi. Shaxsiy havola: `https://tuylar.uz/i/{site_slug}?g={token}` + QR kod.
- CSV/Excel import va eksport.
- Statistika: jami taklif qilingan, ochgan, keladi (kishi soni bilan), kelmaydi, javob bermagan.

**invitations**
- Shablon tanlanadi → bloklar nusxalanadi → foydalanuvchi tahrirlaydi → nashr qilinadi. Slug noyob, band so'zlar ro'yxati bilan.
- Ommaviy sahifa: faqat `published` saytlar; mehmon tokeni bo'lsa ism bilan murojaat va RSVP formasi, ko'rish `invitation_views` ga yoziladi va `guests.first_opened_at` belgilanadi.
- RSVP: token orqali, login talab qilinmaydi; muddatdan keyin yopiladi; qayta yuborilsa javob yangilanadi. Egasiga xabarnoma.
- Ommaviy sahifa uchun javob keshlanadi (Redis, nashr qilinganda tozalanadi).

**marketplace**
- Vendor ro'yxatdan o'tadi → profil `draft` → to'ldirib `pending` ga yuboradi → moderator `active` yoki `rejected` (sabab bilan). Katalogda faqat `active`.
- Qidiruv filtrlari: kategoriya, viloyat, tuman, narx oralig'i, sig'im (joylar uchun), joy turi, xususiyatlar, reyting, uyga borish, **sana bo'shligi** (`vendor_busy_dates` bo'yicha), matn. Saralash: reyting, narx ↑↓, yangi, mashhur.
- So'rov (inquiry): login shart emas, lekin telefon va IP bo'yicha rate limit; vendorga xabarnoma; vendor status o'zgartiradi.
- Sharh: faqat ro'yxatdan o'tgan foydalanuvchi, bitta vendorga bitta; moderatsiyadan keyin chiqadi; reyting qayta hisoblanadi.
- Statistika: profil ko'rishlar (Redis hisoblagich, kuniga bazaga yoziladi), so'rovlar, sevimlilarga qo'shishlar.

**media**
- `POST /media/uploads` → ruxsat etilgan tur va hajm tekshiriladi → presigned PUT URL. Frontend S3 ga yuklaydi → `POST /media/{id}/complete` → worker o'lchamini tekshiradi, EXIF ni o'chiradi, thumbnail yaratadi.

**admin**
- Moderatsiya navbatlari (vendorlar, sharhlar), spravochniklar va shablonlar CRUD, foydalanuvchilarni bloklash, rol berish, platforma statistikasi, audit log.

---

## 7. API endpointlar (`/api/v1`)

Umumiy qoidalar:
- Ro'yxatlar: `?page=1&pageSize=20` (max 100), javob `{ items, total, page, pageSize }`. Saralash `?sort=-rating`.
- Xatolar: `{ "error": { "code": "WEDDING_NOT_FOUND", "message": "...", "details": {...} } }`, HTTP kodlar standart (400, 401, 403, 404, 409, 422, 429).
- Barcha JSON maydonlari camelCase.

| Modul | Endpointlar |
|---|---|
| auth | `POST /auth/otp/send`, `POST /auth/otp/verify`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me`, `PATCH /me` |
| reference | `GET /regions` (tumanlar bilan), `GET /categories`, `GET /venue-types`, `GET /features` |
| weddings | `GET/POST /weddings`, `GET/PATCH/DELETE /weddings/{id}`, `GET /weddings/{id}/dashboard`, `GET/POST /weddings/{id}/members`, `DELETE /weddings/{id}/members/{userId}`, `POST /wedding-invites/{token}/accept` |
| budget | `GET/POST /weddings/{id}/budget/categories`, `PATCH/DELETE .../categories/{cid}`, `GET/POST /weddings/{id}/expenses`, `PATCH/DELETE /weddings/{id}/expenses/{eid}`, `POST/DELETE .../expenses/{eid}/payments[/{pid}]`, `GET /weddings/{id}/budget/summary` |
| tasks | `GET/POST /weddings/{id}/tasks`, `PATCH/DELETE /weddings/{id}/tasks/{tid}`, `GET/POST /weddings/{id}/timeline`, `PATCH/DELETE .../timeline/{eid}` |
| guests | `GET/POST /weddings/{id}/guest-groups`, `PATCH/DELETE .../guest-groups/{gid}`, `GET/POST /weddings/{id}/guests`, `PATCH/DELETE /weddings/{id}/guests/{guestId}`, `POST /weddings/{id}/guests/import`, `GET /weddings/{id}/guests/export`, `GET /weddings/{id}/guests/stats`, `GET /weddings/{id}/guests/{guestId}/invite-link` (havola + QR) |
| invitations | `GET /invitation-templates`, `GET/PUT /weddings/{id}/invitation`, `POST /weddings/{id}/invitation/publish`, `POST .../unpublish`, `GET /weddings/{id}/invitation/views` |
| public | `GET /public/invitations/{slug}?g={token}`, `POST /public/invitations/{slug}/rsvp` |
| vendors (ommaviy) | `GET /vendors` (filtrlar), `GET /vendors/{slug}`, `GET /vendors/{slug}/reviews`, `GET /vendors/{slug}/availability?month=`, `POST /vendors/{slug}/inquiries`, `POST /vendors/{slug}/reviews`, `PUT/DELETE /me/favorites/{vendorId}`, `GET /me/favorites` |
| vendor kabineti | `POST /me/vendor`, `GET/PATCH /me/vendor`, `POST /me/vendor/submit`, `CRUD /me/vendor/services`, `CRUD /me/vendor/halls`, `CRUD /me/vendor/portfolio`, `PUT /me/vendor/busy-dates`, `GET /me/vendor/inquiries`, `PATCH /me/vendor/inquiries/{id}`, `POST /me/vendor/reviews/{id}/reply`, `GET /me/vendor/stats` |
| media | `POST /media/uploads`, `POST /media/{id}/complete`, `DELETE /media/{id}` |
| notifications | `GET /me/notifications`, `POST /me/notifications/read` |
| admin | `GET /admin/stats`, `GET /admin/users`, `PATCH /admin/users/{id}`, `GET /admin/vendors?status=pending`, `POST /admin/vendors/{id}/approve`, `POST /admin/vendors/{id}/reject`, `POST /admin/vendors/{id}/suspend`, `GET /admin/reviews?status=pending`, `POST /admin/reviews/{id}/approve|reject`, `CRUD /admin/categories`, `CRUD /admin/regions`, `CRUD /admin/features`, `CRUD /admin/invitation-templates`, `CRUD /admin/task-templates`, `GET /admin/audit-logs` |
| system | `GET /health`, `GET /ready` (DB va Redis tekshiruvi) |

---

## 8. Papkalar tuzilmasi

```
backend/
├── pyproject.toml            # bog'liqliklar (uv), ruff, pytest, mypy sozlamalari
├── Dockerfile
├── alembic.ini
├── migrations/               # Alembic
├── app/
│   ├── main.py               # ilova yaratish, routerlarni ulash
│   ├── core/                 # config, db, security (JWT, hash), redis, errors, pagination, i18n, logging
│   ├── shared/               # base model, umumiy sxemalar, enumlar, permission tekshiruvchilar
│   ├── integrations/         # eskiz.py, s3.py, telegram.py
│   ├── modules/
│   │   ├── auth/             # models.py schemas.py repository.py service.py router.py
│   │   ├── users/
│   │   ├── reference/        # regions, categories, features
│   │   ├── weddings/
│   │   ├── budget/
│   │   ├── tasks/
│   │   ├── guests/
│   │   ├── invitations/
│   │   ├── marketplace/      # vendors, venues, services, reviews, inquiries, favorites
│   │   ├── media/
│   │   ├── notifications/
│   │   ├── admin/
│   │   └── audit/
│   └── worker/               # ARQ: SMS, thumbnail, xabarnomalar, statistikani yig'ish
├── scripts/seed.py           # viloyatlar, tumanlar, kategoriyalar, shablonlar
└── tests/
    ├── unit/                 # service mantiqi
    └── integration/          # haqiqiy PostgreSQL (testcontainers) + httpx
```

Qatlamlar: `router` (HTTP, validatsiya, ruxsat) → `service` (biznes mantiq, tranzaksiya) → `repository` (SQL). Modul boshqa modulning faqat `service` ini chaqiradi, jadvallariga to'g'ridan-to'g'ri murojaat qilmaydi.

---

## 9. Xavfsizlik

- OTP: kriptografik generatsiya, hash, 5 daqiqa, 5 urinish, telefon + IP bo'yicha rate limit; SMS-bombing'dan himoya.
- JWT: qisqa access token, refresh token httpOnly + Secure + SameSite cookie'da, rotatsiya va bekor qilish. `SECRET_KEY` faqat muhit o'zgaruvchisidan, standart qiymat yo'q — bo'lmasa ilova ishga tushmaydi.
- Har bir so'rovda obyekt egaligi tekshiriladi (IDOR'dan himoya) — test bilan qoplanadi.
- Ommaviy tokenlar (mehmon havolasi, taklif) 128-bit tasodifiy, bazada indekslangan; ommaviy sahifa mehmonning faqat ismini ko'rsatadi, telefonini emas.
- Rate limit: auth, inquiry, RSVP, upload endpointlari uchun Redis'da.
- Fayl yuklash: MIME va hajm tekshiruvi, rasm qayta kodlanadi (EXIF o'chadi), S3 bucket ommaviy yozishga yopiq.
- CORS faqat frontend domenlariga; HTTPS majburiy; xavfsizlik headerlari reverse proxy'da.
- SQL injection — faqat ORM/parametrli so'rovlar. Pydantic barcha kiruvchi ma'lumotni tekshiradi.
- Audit log: rollar, moderatsiya, o'chirishlar, admin amallari.
- Shaxsiy ma'lumot: loglarda telefon raqam maskalanadi; foydalanuvchi o'z akkauntini o'chirishi mumkin.

---

## 10. Deploy arxitekturasi

- **Development:** `docker compose up` — `api`, `worker`, `postgres:16`, `redis:7`, `minio` (S3 o'rnida). Seed skripti spravochniklarni to'ldiradi.
- **Production (boshlanish):** bitta VPS (O'zbekistondagi hosting yoki yaqin region), Docker Compose: Caddy (avtomatik HTTPS) → `api` (gunicorn + uvicorn workerlar) va `worker`; PostgreSQL boshqariladigan servis yoki alohida server + kundalik zaxira (`pg_dump` → S3, 14 kun saqlash); S3-mos storage.
- **Frontend:** Next.js alohida konteynerda shu serverda yoki Vercel'da.
- **CI/CD:** GitHub Actions — ruff, mypy, pytest (PostgreSQL bilan) → Docker image → deploy, migratsiya avtomatik.
- **Kuzatuv:** Sentry (xatolar), strukturalangan JSON loglar, `/health` va `/ready` monitoring.
- **Kengayish:** API stateless — gorizontal ko'paytirish load balancer orqasida; PostgreSQL o'qish replikasi; ommaviy taklifnoma va katalog uchun Redis kesh va CDN. Yuz minglab foydalanuvchi uchun bu yetarli; mikroservislarga o'tish kerak bo'lmaydi.

---

## 11. Yo'l xaritasi

| Bosqich | Natija |
|---|---|
| **A. Backend asos** | Loyiha skeleti, config, DB, migratsiyalar, xatolar, pagination, auth (OTP + JWT + refresh), rollar, spravochniklar va seed, testlar infratuzilmasi, Docker Compose |
| **B. Backend MVP** | To'y loyihasi va a'zolar, budjet va to'lovlar, vazifalar va tayming, mehmonlar va guruhlar, taklifnoma konstruktori, ommaviy sahifa, individual havolalar, RSVP, media yuklash. OpenAPI shartnomasi qotiriladi |
| **C. Frontend dizayn tizimi** | shadcn/ui asosida komponentlar, ranglar, shriftlar, layoutlar, mobil navigatsiya |
| **D. Frontend MVP** | Login, dashboard, budjet, vazifalar, mehmonlar, taklifnoma konstruktori va ommaviy taklifnoma sahifasi — haqiqiy API bilan, generatsiya qilingan tiplar bilan |
| **E. Marketplace** | Vendor va joylar katalogi, filtrlar, profil sahifalari, so'rovlar, sharhlar, sevimlilar, vendor kabineti, admin moderatsiya |
| **F. Integratsiyalar** | Telegram bot (taklifnoma yuborish, RSVP), o'tirish rejasi, Click/Payme to'lovlari (vendor PRO, pullik shablonlar) |
| **G. Production** | Yuklama testi, xavfsizlik tekshiruvi, monitoring, deploy |

Frontend hozirgi koddan qayta yoziladi: hozirgi sahifalar va mock ma'lumotlar yangi dizayn tizimi va API shartnomasiga mos kelmaydi. Dizayn bo'yicha alohida hujjat C bosqichida tayyorlanadi.

---

## 12. Tasdiqlash kerak bo'lgan savollar

1. **To'yxona = vendor** modeli (5.2) ma'qulmi?
2. **ARQ** (Celery o'rniga) va **camelCase API** ma'qulmi?
3. MVP ga **ro'yxatdan o'tish faqat telefon + SMS** bilan kirsinmi (Telegram login keyinroq)? SMS uchun Eskiz akkaunti bormi?
4. Hosting va S3: qayerga joylashtirish rejangiz bor (masalan, mahalliy hosting, DigitalOcean, Hetzner)?
5. Lokal PostgreSQL'dagi hozirgi ma'lumotni saqlash kerakmi yoki eski migratsiyalarni o'chirib, toza boshlaymizmi?
