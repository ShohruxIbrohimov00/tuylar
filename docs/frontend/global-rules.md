Bu juda pishiq va aniq Design DNA. Ayniqsa, ranglar palitrasidagi #B8860B (Dark Goldenrod) va #FDFDFD (Issiq oq) kombinatsiyasi saytga "Premium" ko‘rinish beradi.

Uni yanada sayqallash va Claude/Gemini kabi AI’lar tushunishi uchun texnik jihatdan mukammal holatga keltiramiz. Mana, takomillashtirilgan varianti:

Frontend Global Rules & Design DNA (Tuylar.uz)
1. Vizual Konsepsiya (The "Elegant Gold" Style)
Design Philosophy: "Modern Gold" – dabdabani modernizm bilan uyg'unlashtirish. Shovqinli va ortiqcha bezaklardan qochish (No clutter).

Ranglar Palitrasi:

Primary: #B8860B (Asosiy tilla rang – Logo, tugmalar, aktiv holatlar).

Background: #FDFDFD (Asosiy fon – ko'zni charchatmaydigan oq).

Secondary: #1A1A1A (Matnlar va sarlavhalar uchun).

Surface: #FFFFFF (Kartochkalar va oq fonli bloklar uchun).

Border: #E5E5E5 (Ingichka chiziqlar va bo'limlarni ajratish uchun).

Radius: Elementlar burchagi yumshoq bo'lishi kerak (rounded-xl yoki rounded-2xl).

2. Milliy va Lokalizatsiya (Localization logic)
Til Tanlovchisi (Language Switcher):

Navbar’da ixcham ko'rinishda: UZB / УЗБ / RUS.

Cookie yoki LocalStorage orqali foydalanuvchi tanlovini eslab qolish.

Mentalitet Filtri:

Tasvirlarda "Sodda va Elegant" (Modest & Elegant) uslubiga urg'u berish.

Bayramona va milliy elementlarni (masalan, naqshlar) faqat juda ingichka va shaffof (opacity-10) holatda fon sifatida ishlatish.

Geolokatsiya: Saytga kirganda birinchi marta "Shahringizni tanlang" (Default: Toshkent) oynasini chiqarish.

3. Texnik Stack & Performance
Framework: Next.js 14/15 (App Router).

Styling: Tailwind CSS (Shadcn UI bilan).

Typography: - Sarlavhalar uchun: Playfair Display (Serif - hashamat uchun).

Matnlar uchun: Inter yoki Montserrat (Sans-serif - o'qishga qulaylik uchun).

State Management: React Context API (Byudjet va Planner ma'lumotlarini sahifalararo saqlash uchun).

4. UI/UX "Oltin Qoidalari" (Claude uchun)
Micro-interactions: Tugma ustiga borganda (hover) silliq o'tish (transition-all duration-300).

Glassmorphism: Navbar va Floating tugmalar uchun backdrop-blur-md va bg-white/80 ishlatish.

Mobile First: Saytning barcha funksiyalari (ayniqsa Planner va Sitemaker) bir qo'l bilan boshqarishga mos bo'lishi (Bottom Sheet menyularidan foydalanish).