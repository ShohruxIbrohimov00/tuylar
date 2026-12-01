# Component: VideoServiceCard (Videograf Kartochkasi)

## Tavsif
Videograflar katalogi uchun maxsus vizual blok.

## Strukturaviy elementlar
- **Video Player:** `next-video` yoki `react-player` yordamida yengil video-preview.
- **Duration Badge:** Videograf odatda necha minutlik tayyor mahsulot berishini ko'rsatuvchi yorliq (masalan: "3-5 min highlight").
- **Quality Label:** 4K, Full HD yoki Log-profile (rang berish darajasi).

## Texnik talablar
- Videolar sahifa yuklanishini sekinlashtirmasligi uchun faqat `hover` bo'lganda yuklanishi (lazy load) yoki juda kichik hajmdagi `.webm` formatida bo'lishi shart.
- PWA rejimida videolarni "Preload" qilmaslik kerak (trafikni tejash uchun).