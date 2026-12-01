# Tuylar.uz 💍

O'zbekistondagi to'y mutaxassislari va joylari platformasi.

> **Ilhom:** [wedwed.ru](https://wedwed.ru) dan ilhomlangan, O'zbekiston bozori uchun to'liq qayta yaratilgan.

---

## Stack

| Layer     | Texnologiya                          |
|-----------|--------------------------------------|
| Frontend  | Next.js 14 (App Router) + TypeScript |
| Styling   | Tailwind CSS + shadcn/ui             |
| State     | Zustand + React Query                |
| Backend   | FastAPI (Python)                     |
| Database  | PostgreSQL (asyncpg + SQLAlchemy)    |
| Auth      | JWT + OTP (Eskiz.uz SMS)             |
| Storage   | Cloudinary (rasmlar)                 |
| Cache     | Redis                                |
| PWA       | next-pwa                             |
| i18n      | O'zbek (lotin) + Rus                 |

---

## Loyiha strukturasi

```
tuylar-uz/
├── frontend/                  # Next.js 14
│   ├── app/
│   │   ├── layout.tsx         # Root layout
│   │   ├── globals.css        # Global styles
│   │   ├── providers.tsx      # React Query provider
│   │   ├── main/
│   │   │   ├── layout.tsx     # Main layout (Navbar + MobileNav)
│   │   │   └── page.tsx       # Home page
│   │   ├── catalog/
│   │   │   └── page.tsx       # Mutaxassislar katalogi
│   │   ├── vendor/
│   │   │   └── [slug]/page.tsx # Vendor profil sahifasi
│   │   ├── venues/
│   │   │   ├── page.tsx       # Joylar katalogi
│   │   │   └── [type]/[slug]/page.tsx # Joy detail
│   │   ├── planner/
│   │   │   └── page.tsx       # To'y planner
│   │   ├── invitations/
│   │   │   └── page.tsx       # Elektron taklifnomalar
│   │   └── dashboard/
│   │       └── page.tsx       # Vendor dashboard
│   ├── components/
│   │   ├── layout/
│   │   │   ├── MainNavbar.tsx       # Desktop navbar + mega menu
│   │   │   └── MobileBottomNav.tsx  # Mobile bottom nav + drawer
│   │   ├── cards/
│   │   │   ├── ServiceCard.tsx      # Vendor card
│   │   │   └── VenueCard.tsx        # Venue card
│   │   ├── sections/
│   │   │   ├── HeroSection.tsx      # Landing hero
│   │   │   ├── CategoriesSection.tsx
│   │   │   ├── FeaturedVendors.tsx
│   │   │   ├── FeaturedVenues.tsx
│   │   │   ├── HowItWorks.tsx
│   │   │   ├── Testimonials.tsx
│   │   │   └── ForVendorsCTA.tsx    # + Footer
│   │   └── ui/
│   │       ├── FilterSidebar.tsx    # Catalog filters
│   │       ├── AuthModal.tsx        # Phone + OTP login
│   │       └── CityPicker.tsx       # City selection modal
│   ├── lib/
│   │   ├── api.ts             # Axios API client
│   │   ├── store.ts           # Zustand stores
│   │   └── utils.ts           # Helpers, formatters
│   ├── types/
│   │   └── index.ts           # TypeScript types
│   └── public/
│       ├── manifest.json      # PWA manifest
│       └── locales/
│           ├── uz/common.json # O'zbek tarjimalar
│           └── ru/common.json # Rus tarjimalar
│
└── backend/                   # FastAPI
    ├── main.py                # App entry point
    ├── requirements.txt
    ├── .env.example
    ├── core/
    │   └── database.py        # DB, JWT, OTP helpers
    ├── models/
    │   └── models.py          # SQLAlchemy models
    └── routers/
        ├── all_routers.py     # Barcha API endpointlar
        ├── auth.py
        ├── vendors.py
        ├── venues.py
        ├── planner.py
        ├── invitations.py
        ├── upload.py
        └── admin.py
```

---

## Ishga tushirish

### Frontend

```bash
cd frontend
npm install
npm run dev
# http://localhost:3000
```

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env       # .env ni to'ldiring
uvicorn main:app --reload --port 8000
# http://localhost:8000/docs
```

### PostgreSQL bazani yaratish

```sql
CREATE DATABASE tuylar;
CREATE USER tuylar_user WITH PASSWORD 'password';
GRANT ALL PRIVILEGES ON DATABASE tuylar TO tuylar_user;
```

---

## API Endpointlar

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/send-otp` | SMS-kod yuborish |
| POST | `/api/v1/auth/verify-otp` | Kodni tasdiqlash + JWT |
| GET | `/api/v1/auth/me` | Joriy foydalanuvchi |
| PATCH | `/api/v1/auth/profile` | Profilni yangilash |

### Vendors
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/vendors` | Katalog (filter + sort + pagination) |
| GET | `/api/v1/vendors/featured` | Tanlangan mutaxassislar |
| GET | `/api/v1/vendors/slug/{slug}` | Slug orqali |
| POST | `/api/v1/vendors` | Mutaxassis ro'yxatdan o'tishi |
| PATCH | `/api/v1/vendors/{id}` | Profilni yangilash |
| POST | `/api/v1/vendors/{id}/favorite` | Sevimlilarga qo'shish |
| GET | `/api/v1/vendors/{id}/reviews` | Sharhlar |
| POST | `/api/v1/vendors/{id}/requests` | So'rov yuborish |

### Venues
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/venues` | Joylar katalogi |
| GET | `/api/v1/venues/featured` | Tanlangan joylar |
| GET | `/api/v1/venues/type/{type}` | Tur bo'yicha |
| GET | `/api/v1/venues/slug/{slug}` | Joy detail |

### Planner
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/planner/wedding` | To'y ma'lumotlari |
| POST | `/api/v1/planner/wedding` | To'y yaratish |
| GET | `/api/v1/planner/checklist` | Vazifalar ro'yxati |
| PATCH | `/api/v1/planner/checklist/{id}/toggle` | Vazifani belgilash |

### Invitations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/invitations/templates` | Shablonlar |
| POST | `/api/v1/invitations` | Yaratish |
| GET | `/api/v1/invitations/{id}` | Ko'rish |

---

## Sahifalar

| Route | Tavsif |
|-------|--------|
| `/` | Bosh sahifa (Hero + Kategoriyalar + Featured) |
| `/catalog` | Mutaxassislar katalogi (filtr, sort, grid/list) |
| `/vendor/[slug]` | Vendor profil (portfolio, xizmatlar, sharhlar) |
| `/venues` | Joylar katalogi |
| `/venues/[type]/[slug]` | Joy detail (galereya, plan, xonalar) |
| `/planner` | To'y planner (checklist, byudjet) |
| `/invitations` | Taklifnomalar (shablon → sozlash → ulashish) |
| `/dashboard` | Vendor dashboard (statistika, profil, galereya) |

---

## Asosiy komponentlar

### `MainNavbar`
- Glassmorphism sticky header
- Mega menu: Katalog (13 kategoriya) va Joylar (8 tur)
- Locale switcher (UZ/RU)
- City picker
- Favorites badge

### `MobileBottomNav`
- Fixed bottom navigation
- Catalog bottom drawer (barcha kategoriyalar va joylar)
- Safe area support (iOS)

### `ServiceCard` / `VenueCard`
- Image zoom on hover
- Favorite toggle
- Verified badge
- Price display
- Skeleton loader

### `FilterSidebar`
- Desktop: sticky sidebar
- Mobile: right drawer
- Kategoriya, shahar, narx, reyting, home_visit filtrlari

### `AuthModal`
- Phone input (UZ format masking)
- 6-digit OTP input (auto-focus, auto-submit)
- Name step (first login)
- Countdown timer for resend

### `InvitationPreview`
- Live preview as user types
- 6 ta shablon
- Dark/light mode preview

---

## Dizayn tizimi

### Ranglar
- `gold` (`#B8860B`) — asosiy brend rangi
- `ivory` (`#FAF7F2`) — fon
- `charcoal` (`#1C1C1C`) — matn
- `blush` (`#F4C2C2`) — aktsent
- `sage` (`#87A878`) — muvaffaqiyat

### Shriftlar
- **Display**: Cormorant Garamond (sarlavhalar)
- **Body**: Jost (matn)

### Komponetlar
```css
.btn-primary    /* Oltin fon, oq matn */
.btn-secondary  /* Oq fon, chegara */
.btn-ghost      /* Shaffof */
.btn-gold-outline /* Oltin chegara */
.card           /* Rounded + shadow */
.card-glass     /* Glassmorphism */
.badge-gold     /* Oltin nishon */
.badge-verified /* Yashil nishon */
.input-base     /* Standart input */
.section-title  /* H2 display font */
```

---

## PWA

`public/manifest.json` to'liq sozlangan:
- Install prompt (Android/iOS)
- Offline support (next-pwa)
- Shortcuts: Katalog, Planner
- Theme color: `#B8860B`

---

## Keyingi qadamlar

- [ ] Alembic migrations sozlash
- [ ] Real Eskiz.uz SMS integratsiya
- [ ] Cloudinary upload integratsiya  
- [ ] Redis caching (hot vendors)
- [ ] Docker Compose (frontend + backend + postgres + redis)
- [ ] CI/CD (GitHub Actions → VPS)
- [ ] Vendor admin panel (to'liq)
- [ ] Search (Elasticsearch yoki pg_trgm)
- [ ] Push notifications (FCM)

---

**Tuylar.uz** — O'zbekistonda to'y sanoatini raqamlashtirish 🇺🇿💍
