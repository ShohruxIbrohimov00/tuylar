Page: Planner Desktop (Foydalanuvchi Ishchi Stoli)
1. Tavsif
Foydalanuvchi (kelin yoki kuyov) o‘z to‘yini rejalashtirish jarayonini to‘liq nazorat qiladigan shaxsiy kabinet. Ro‘yxatdan o‘tgan foydalanuvchilar uchun asosiy xabarlar paneli (Dashboard).

2. Asosiy Vidjetlar (Tools)
Sahifa markazida quyidagi 5 ta interaktiv blok joylashadi:

To‘y Taymeri: "To‘ygacha 45 kun qoldi" ko‘rinishidagi vizual hisoblagich.

Byudjet Kalkulyatori: Umumiy xarajatlar, to‘langan pullar va qolgan qarzlarni hisoblash jadvali.

Mehmonlar Ro‘yxati (Список гостей): Mehmonlarni guruhlash (Erkaklar, ayollar, bolalar), ularning kelishini tasdiqlash (RSVP) statusi.

Vazifalar Ro‘yxati (Check-list): To‘yga tayyorgarlikning har bir oyi uchun qilinishi kerak bo‘lgan ishlar (masalan: "Zalni band qilish", "Kostyum sotib olish").

Tanlanganlar (Избранное): Katalogdan "yurakcha" bosilgan barcha to‘yxonalar va mutaxassislar saqlanadigan tezkor bo‘lim.

3. Sidebar (Yon Panel) Navigatsiyasi
Kabineting chap tomonida quyidagi bo‘limlar bo‘ladi:

Moy sayt (Sitemaker): Taklifnoma saytini boshqarish.

Katalog: Mutaxassis qidirishga qaytish.

Chat: Mutaxassislar bilan yozishmalar.

Sozlamalar: Profil ma'lumotlarini o'zgartirish.

4. Progress Bar
Sahifaning eng tepasida "To'yga tayyorgarlik holati: 45%" ko'rinishidagi progress-bar bo'ladi. Foydalanuvchi qanchalik ko'p vazifani bajarsa, bu ko'rsatkich oshib boradi (Gamifikatsiya).

5. Texnik Mantiq
Lokal saqlash: Foydalanuvchi tizimga kirmagan bo'lsa ham, ma'lumotlar vaqtincha localStorageda saqlanadi.

Sinxronizatsiya: Ro'yxatdan o'tgach, barcha ma'lumotlar bazaga (Backend) yuboriladi va mobil versiya bilan sinxronlashadi.


# Page: Planner Desktop (User Dashboard)

## Structure
- Header: To'y taymeri va umumiy progress bar.
- Widgets: 
    1. Byudjet vidjeti (so'mda).
    2. Mehmonlar vidjeti.
    3. Check-list (Vazifalar).
- Sidebar: Sitemaker, Katalog va Sozlamalarga tezkor o'tish.

## Behavior
- Ma'lumotlarni Backend bilan sinxronizatsiya qilish.
- Offline rejimda localStorage'dan foydalanish.