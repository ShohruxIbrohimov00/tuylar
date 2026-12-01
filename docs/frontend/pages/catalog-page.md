# Page: Generic Catalog (Umumiy Katalog)

## 1. Konsepsiya
Ushbu qoida barcha kataloglar (To'yxonalar, Boshlovchilar, Fotochi va h.k.) uchun amal qiladi. Faqat ma'lumotlar (data) va filtrlar o'zgaradi.

## 2. Layout
- **Desktop:** Chapda `FilterSidebar` (25%), o'ngda `ServiceGrid` (75%).
- **Mobile:** Tepada `Sort/Filter` tugmalari, pastda 1 ta ustunli `ServiceCard`lar ro'yxati.

## 3. Dinamik Komponentlar
- **Filter Content:** Agar kategoriya "Boshlovchi" bo'lsa, filtrlarga "Tillar" va "Jamoa tarkibi" qo'shilsin.
- **Card Action:** Boshlovchilar uchun kartochka ustida "Video ko'rish" tugmasi paydo bo'lsin.

## 4. Milliy Mantiq (Custom Logic)
- **Narx:** "Boshlovchi" uchun narx ko'pincha "Xizmat haqi" yoki "Stavka" ko'rinishida bo'ladi.
- **Kategoriya:** Boshlovchilarni "Milliy to'y", "Zamonaviy/Yevropa uslubi", "Sharqona" yo'nalishlariga ajratish filtri bo'lishi kerak.

# Extension: Photo & Video Catalog Logic

## 1. Card Layout Update
- **Hover Action:** Fotochi kartochkasi ustiga kelganda, uning eng yaxshi 3-4 ta ishi (portfolio) kichik mini-galereya bo'lib almashishi kerak (Auto-play slider).
- **Style Badges:** Kartochkada fotochining yo'nalishi ko'rsatiladi: "Wedding", "Love Story", "Family".

## 2. Specific Filters
- **Uslub (Style):** Klassik, Reportaj, Badiiy, Minimalizm.
- **Xizmat muddati:** Tayyor rasmlarni topshirish vaqti (masalan: "15 kun ichida", "1 oy ichida").
- **Texnika:** (Ixtiyoriy) "Dron bor", "4K video" va h.k.

## 3. Milliy Mantiq
- **Ayol fotochi:** O'zbekistonda "Faqat ayollar uchun" to'ylar yoki tadbirlar bor (ayollar majlisi). Filtrda "Ayol fotochi/videochi" opsiyasi bo'lishi bizning bozor uchun juda muhim!

Tadbir turi: "Ertalabki Osh", "Kechki Bazm", "Nikoh o'qish (Hovlida)".

Zal turi: "Klassik", "Zamonaviy (Modern)", "Open Air (Ochiq osmon ostida)", "Loft".

Alkogol: "Ruxsat beriladi" yoki "Taqiqlangan" (Halol to'ylar uchun).

Qulayliklar: "Ayollar uchun alohida xona", "Namozxona", "Grimyorka (San'atkorlar uchun)".