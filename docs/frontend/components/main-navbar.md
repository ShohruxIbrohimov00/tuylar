Tushundim, sherik! "Место для свадьбы" menyusi ichidagi o'sha 8 ta yo'nalishni ham kiritib, barcha tahlillarimizni bitta mukammal hujjatga jamlaymiz. Bu loyihaning eng asosiy "yo'l xaritasi" bo'ladi.

Component: MainNavbar (Asosiy Menyu & Mega-Menu)
1. Tavsif
Saytning yuqori (Desktop) va pastki (Mobile PWA) navigatsiya tizimi. Desktopda "Katalog" va "To'y joylari" uchun alohida Mega-Menu mantiqi ishlaydi.

2. Elementlar (Desktop Layout)
Logo: Chap tomonda, Tuylar.uz brendi.

City Picker: Logodan keyin (📍 Toshkent, Navoiy...).

Nav Links (Asosiy):

Katalog: (Mega-Menu Trigger). Barcha 13 ta mutaxassislik yo'nalishi uchun.

Место для свадьбы: (Mega-Menu Trigger). Biz tahlil qilgan 8 ta joy turi uchun.

Taklifnomalar: (Yonida pushti new! badge bilan).

Planner, Liboslar, Blog, Agentlik.

User Action Icons (O'ngda): Saralanganlar (Yurak), Chat (Xabar), Profil (User), Chiqish (Logout).

3. Mega-Menu Strukturasi (Hover Holati)
A. "Katalog" menyusi (Mutaxassislar)
"Выберите интересующую тему" sarlavhasi ostida 3 ta ustunli ikonkalik ro'yxat:

Boshlovchilar, 2. Fotograflar, 3. Videograflar, 4. Reelsmakerlar, 5. Stilistlar, 6. Kaver-guruhlar, 7. Qandolatchilar, 8. Shou-programma, 9. Xoreograflar, 10. DJ va Texnika, 11. Kelin liboslari, 12. Dekor va Bezash, 13. Taklifnomalar.

B. "Место для свадьбы" menyusi (To'y joylari)
Hover qilinganda ochiladigan 8 ta asosiy yo'nalish:

Restoranlar (Klassik banket zallari)

Chodirlar (Tabiat qo'ynidagi shaterlar)

Verandalar (Manzarali ochiq ayvonlar)

Otellar (Mehmonxona ichidagi restoranlar)

Zagorodniy klublar (Dam olish maskanlari)

Loftlar (Industrial uslubdagi erkin maydonlar)

Yacht-klublar (Suv bo'yidagi maskanlar)

Osobnyaklar (Xususiy dabdabali villalar)

O'ng tomonda har doim vizual promo-banner va "Katalogga o'tish" yashil tugmasi bo'ladi.

4. Mobile Navigation (Bottom PWA Bar)
Tablar (5 ta): Asosiy, Katalog, Mening to'yim (Planner), Saralanganlar, Menyu.

Logika: Katalog bosilganda yuqoridagi barcha yo'nalishlar (Mutaxassislar + Joylar) guruhlangan holda Drawer oynasida ochiladi.

5. Dizayn va Interaktivlik
Sticky: sticky top-0, z-50.

Fon: bg-white/85, backdrop-blur-md (Glassmorphism effekti).

Ranglar: Aktiv va hover holatdagi elementlar Gold (#B8860B) rangida.

Shadow: Mega-Menu ochilganda pastga mayin shadow-2xl soyasi tushadi.