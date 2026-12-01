# Component: ServiceCard (Xizmat Kartochkasi)

## Tavsif
Katalog sahifasida xizmatlarni (to'yxona, san'atkor) ko'rsatuvchi asosiy vizual blok.

## Tuzilishi
- **Media Slayder:** `Embla Carousel` yoki `Swiper.js` yordamida rasmlarni o'tkazish. Mobilda swipe-to-scroll.
- **Top Overlay:** O'ng burchakda "Like" (Heart) tugmasi (Framer Motion animatsiyasi bilan).
- **Badge:** Chap burchakda "Premium" yoki "Top" statusi (agar mavjud bo'lsa).
- **Body:** 
  - Sarlavha (18px, Semi-bold).
  - Sig'imi (Ikonka + "300-500 kishi").
  - Manzil (Ikonka + Tuman nomi).
- **Footer:** `PriceBadge` komponenti va "Batafsil" tugmasi.

## Vizual Qoidalar
- **Border Radius:** `rounded-2xl` (16px).
- **Shadow:** `hover:shadow-xl transition-shadow duration-300`.
- **Image Ratio:** 4:3 nisbatda, `object-cover`.