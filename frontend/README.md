# Tuylar.uz frontend

Next.js (App Router), Tailwind 4, shadcn/ui.

```powershell
npm install
npm run dev
```

- Sayt: http://localhost:3100
- Kirish: http://localhost:3100/kirish · Profil: /profil
- Dizayn namunasi (faqat development): http://localhost:3100/dizayn
- API tiplari (backend ishlab tursin): `npm run api:types`
- Production build uchun `NEXT_PUBLIC_API_URL` majburiy (`.env.example`)
- Backend: `backend` papkasida `.venv\Scripts\python dev.py` (port 8100)
- Tekshiruv: `npm run lint`, `npm run typecheck`, `npm run build`
