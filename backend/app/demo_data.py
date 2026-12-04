"""Demo (sinov) ma'lumotlari: har bir yo'nalish bo'yicha ko'p vendor, rasm, narx, sharh, bandlik.

DIQQAT: hammasi to'qima. Ismlar tasodifiy, telefonlar `+998 90 000 xx xx` (haqiqiy emas), rasmlar — kod bilan
chizilgan illyustratsiya yoki sizning o'z fotolaringiz. Ishga tushishdan (production) oldin `--reset` bilan o'chiring.

    python -m app.demo_data                  # yaratish (bor bo'lsa tegmaydi)
    python -m app.demo_data --fresh          # avval o'chirib, qaytadan yaratish
    python -m app.demo_data --reset          # faqat demo ma'lumotlarni o'chirish
    python -m app.demo_data --photos D:\\fotolar   # haqiqiy fotolar: D:\\fotolar\\<bo'lim-slug>\\*.jpg (yoki all\\*.jpg)
"""

from __future__ import annotations

import argparse
import asyncio
import io
import random
import uuid
from datetime import date, timedelta
from pathlib import Path

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.db import SessionLocal, engine
from app.core.security import utcnow
from app.integrations.storage import get_storage
from app.modules.media import service as media_service
from app.modules.media.models import Media, MediaKind, MediaStatus
from app.modules.reference.models import (
    AttrScope,
    AttrType,
    Category,
    CategoryAttribute,
    District,
    Feature,
    Region,
    VenueType,
)
from app.modules.users.models import User, UserRole
from app.modules.vendors import service as vendors_service
from app.modules.vendors.models import (
    BusySlot,
    PriceUnit,
    Review,
    ReviewStatus,
    Vendor,
    VendorBusyDate,
    VendorDeliveryZone,
    VendorFeature,
    VendorPortfolio,
    VendorService,
    VendorStatus,
    VenueDetail,
    VenueHall,
)

VENDOR_PHONE = "+99890000{:04d}"
REVIEWER_PHONE = "+99890001{:04d}"
DEMO_PREFIX = "+9989000"

# viloyat → (lat, lng, vaznlik)
GEO = {
    "toshkent-shahri": (41.311, 69.279, 34),
    "toshkent-viloyati": (41.040, 69.360, 6),
    "samarqand": (39.654, 66.975, 9),
    "buxoro": (39.768, 64.421, 6),
    "fargona": (40.384, 71.783, 7),
    "andijon": (40.783, 72.344, 6),
    "namangan": (40.998, 71.672, 5),
    "qashqadaryo": (38.861, 65.789, 4),
    "xorazm": (41.550, 60.633, 4),
    "navoiy": (40.084, 65.379, 3),
    "jizzax": (40.126, 67.842, 3),
    "sirdaryo": (40.489, 68.784, 2),
    "surxondaryo": (37.224, 67.278, 3),
    "qoraqalpogiston": (42.460, 59.617, 3),
}

MALE = ["Jasur", "Bobur", "Sherzod", "Aziz", "Otabek", "Dilshod", "Rustam", "Sardor", "Anvar", "Farrux", "Ulug'bek",
        "Behzod", "Jahongir", "Akmal", "Hasan", "Sanjar", "Eldor", "Murod"]
FEMALE = ["Malika", "Nilufar", "Gulnora", "Dilafruz", "Madina", "Sevara", "Zarina", "Shahlo", "Nargiza", "Feruza",
          "Dildora", "Mohira", "Barno", "Lola", "Nodira", "Ziyoda"]
SURNAMES = ["Karimov", "Aliyev", "Rahimov", "Tursunov", "Qodirov", "Ergashev", "Yusupov", "Ismoilov", "Abdullayev",
            "Nazarov", "Hasanov", "Saidov", "Mirzayev", "Xolmatov", "Sobirov", "Umarov", "Normatov", "Boboyev"]

# ─── Yo'nalishlar ───────────────────────────────────────────────
# kind: brand (nom = brend + tur) / person (ism familiya). services: (uz, ru, narx_min, narx_max, birlik, min_miqdor)
SPECS: dict[str, dict] = {
    "toastmaster": dict(
        n=9, kind="person", people=MALE + FEMALE, team=1, colors=("#02a2fe", "#7c4dff"),
        uz=["{name} — tajribali to'y boshlovchisi. Dasturni qiziqarli o'tkazadi, mehmonlarni zeriktirmaydi, o'zbek va rus tillarida olib boradi.",
            "{name} to'ylar, yubileylar va nikoh marosimlarini {n} yildan beri olib boradi. Dastur oldindan kelishiladi."],
        ru=["{name} — опытный ведущий свадеб. Проводит программу интересно, на узбекском и русском языках.",
            "{name} ведёт свадьбы и юбилеи уже {n} лет. Программа согласуется заранее."],
        services=[("To'y dasturini olib borish", "Ведение свадьбы", 2_000_000, 7_000_000, "event", None),
                  ("Nikoh marosimi", "Церемония никаха", 1_000_000, 3_000_000, "event", None),
                  ("Soatbay xizmat", "Почасовая работа", 500_000, 1_200_000, "hour", 3)]),
    "singer": dict(
        n=9, kind="person", people=MALE + FEMALE, team=1, colors=("#e91e63", "#ff9800"),
        uz=["{name} — to'ylarda jonli ijro qiladi. Repertuarda o'zbek, rus va jahon qo'shiqlari bor.",
            "{name} to'y va davralarda {n} yildan beri chiqish qiladi. Ovozi va sahna madaniyati bilan mehmonlarni xursand qiladi."],
        ru=["{name} выступает на свадьбах вживую. В репертуаре узбекские, русские и мировые песни.",
            "{name} выступает на торжествах уже {n} лет."],
        services=[("To'yda jonli ijro (2 soat)", "Живое выступление (2 часа)", 3_000_000, 15_000_000, "event", None),
                  ("Soatbay chiqish", "Почасовое выступление", 1_000_000, 4_000_000, "hour", 2)]),
    "photographer": dict(
        n=11, kind="brand", brands=["Lens", "Kadr", "Moment", "Zarb", "Vaqt", "Nur", "Fokus", "Ramka", "Tasvir", "Obraz",
                                    "Sehr", "Xotira", "Lahza", "Yorug'lik"],
        kinds=["Foto Studio", "Photography", "Foto"], team=2, colors=("#00bcd4", "#3f51b5"),
        uz=["{name} — to'y va oilaviy suratga olish. Rangli retush, tezkor topshirish, albom bilan.",
            "{name}: nikoh, to'y va love-story suratlari. Tabiiy va sifatli kadrlar."],
        ru=["{name} — свадебная и семейная фотосъёмка. Ретушь, быстрая сдача, фотоальбом.",
            "{name}: свадебные и love-story съёмки. Естественные и качественные кадры."],
        services=[("To'y kuni (8 soat)", "Свадебный день (8 часов)", 2_500_000, 9_000_000, "event", None),
                  ("Love-story", "Love-story", 800_000, 2_500_000, "event", None),
                  ("Soatbay suratga olish", "Почасовая съёмка", 400_000, 900_000, "hour", 2),
                  ("Fotoalbom (30 sahifa)", "Фотоальбом (30 страниц)", 600_000, 1_500_000, "piece", None)]),
    "videographer": dict(
        n=9, kind="brand", brands=["Kino", "Film", "Epik", "Zamon", "Asr", "Sehrli", "Dron", "Kadr", "Shoh"],
        kinds=["Video Studio", "Production", "Film"], team=3, colors=("#455a64", "#ff5722"),
        uz=["{name} — to'y videolari, 4K, dron bilan suratga olish va kino uslubidagi montaj.",
            "{name}: to'yingiz haqida qisqa klip va to'liq film. Montaj {n} kun ichida."],
        ru=["{name} — свадебное видео, 4K, съёмка с дрона и кинематографичный монтаж.",
            "{name}: короткий клип и полный фильм о вашей свадьбе."],
        services=[("To'liq to'y filmi", "Полный свадебный фильм", 3_000_000, 12_000_000, "event", None),
                  ("Dron bilan suratga olish", "Съёмка с дрона", 700_000, 2_000_000, "event", None),
                  ("Qisqa klip (3 daqiqa)", "Короткий клип (3 минуты)", 800_000, 2_500_000, "event", None)]),
    "reelsmaker": dict(
        n=7, kind="brand", brands=["Reels", "Trend", "Viral", "Story", "Klip", "Content", "Vibe"],
        kinds=["Media", "Studio", "Lab"], team=1, colors=("#9c27b0", "#ff4081"),
        uz=["{name} — to'yingizdan Instagram va TikTok uchun tezkor reels va stories.",
            "{name}: to'y kuni vertikal videolar, ertasiga tayyor reels."],
        ru=["{name} — быстрые reels и stories для Instagram и TikTok с вашей свадьбы.",
            "{name}: вертикальные видео в день свадьбы, reels готов на следующий день."],
        services=[("To'y kuni reels (5 ta)", "Reels за день свадьбы (5 шт.)", 600_000, 2_000_000, "event", None),
                  ("Soatbay xizmat", "Почасовая съёмка", 300_000, 700_000, "hour", 3)]),
    "stylist": dict(
        n=9, kind="brand", brands=["Nilufar", "Gulchehra", "Zarina", "Mehrangiz", "Sevinch", "Lola", "Barno", "Dildora",
                                   "Sitora", "Zebo"],
        kinds=["Beauty Studio", "Go'zallik saloni", "Makeup Artist"], team=2, colors=("#f06292", "#ffb74d"),
        uz=["{name} — kelin uchun makiyaj va soch turmagi. Sinov makiyaji bilan, uyga borib xizmat qilamiz.",
            "{name}: nikoh va to'y makiyaji, soch turmagi, manikyur. Sifatli kosmetika."],
        ru=["{name} — свадебный макияж и причёска для невесты. Пробный макияж, выезд на дом.",
            "{name}: макияж, причёска и маникюр. Качественная косметика."],
        services=[("Kelin makiyaji va soch turmagi", "Макияж и причёска невесты", 800_000, 3_000_000, "event", None),
                  ("Sinov makiyaji", "Пробный макияж", 300_000, 800_000, "event", None),
                  ("Yaqinlar uchun makiyaj", "Макияж для родственниц", 200_000, 500_000, "person", 1)],
        home=True),
    "dress": dict(
        n=9, kind="brand", brands=["Malika", "Oydin", "Nazokat", "Ziynat", "Hur", "Nilufar", "Sanam", "Oqqush", "Marjon"],
        kinds=["Kelin libosi", "Bridal Salon", "Libos ateliesi"], team=3, colors=("#fce4ec", "#ad1457"),
        uz=["{name} — nikoh va to'y liboslari: sotuv, ijara va buyurtma bo'yicha tikish.",
            "{name}: yuzlab kelin libosi, o'lchab tikish, kerak bo'lsa tuzatish."],
        ru=["{name} — свадебные платья: продажа, аренда и пошив на заказ.",
            "{name}: сотни платьев, индивидуальный пошив и подгонка."],
        services=[("Libos ijarasi (1 kun)", "Аренда платья (1 день)", 700_000, 3_500_000, "event", None),
                  ("Buyurtma bo'yicha tikish", "Пошив на заказ", 4_000_000, 15_000_000, "piece", None),
                  ("Fata va aksessuarlar", "Фата и аксессуары", 150_000, 600_000, "piece", None)]),
    "suit": dict(
        n=7, kind="brand", brands=["Sulton", "Jasur", "Afsona", "Mirzo", "Dandy", "Elegant", "Premium", "Shoh"],
        kinds=["Kostyum ateliesi", "Men's Style", "Kuyov kiyimlari"], team=2, colors=("#263238", "#90a4ae"),
        uz=["{name} — kuyov uchun kostyum, chopon va to'y ko'ylaklari. Ijara va buyurtma bo'yicha tikish.",
            "{name}: zamonaviy va milliy uslubdagi kuyov kiyimlari, o'lchab berish."],
        ru=["{name} — костюмы, национальные халаты и сорочки для жениха. Аренда и пошив.",
            "{name}: современные и национальные образы жениха, подгонка по фигуре."],
        services=[("Kostyum ijarasi", "Аренда костюма", 500_000, 2_000_000, "event", None),
                  ("Milliy chopon + do'ppi", "Национальный халат + тюбетейка", 300_000, 1_200_000, "event", None),
                  ("Buyurtma bo'yicha kostyum tikish", "Пошив костюма на заказ", 2_500_000, 8_000_000, "piece", None)]),
    "decor": dict(
        n=11, kind="brand", brands=["Gulsum", "Bahor", "Orom", "Navro'z", "Ziynat", "Rang", "Sehrli", "Nafis", "Lola",
                                    "Shodlik", "Gulzor"],
        kinds=["Dekor", "Dekor va gullar", "Flora", "Bezak studiyasi"], team=4, colors=("#66bb6a", "#f48fb1"),
        uz=["{name} — to'yxona bezagi, gul kompozitsiyalari, arka va fotozona. Konsepsiyadan o'rnatishgacha.",
            "{name}: jonli gullar, sun'iy gullar, sham va yoritish bilan bezak."],
        ru=["{name} — оформление зала, цветочные композиции, арки и фотозоны. От идеи до монтажа.",
            "{name}: живые и искусственные цветы, свечи и освещение."],
        services=[("Zalni to'liq bezash", "Полное оформление зала", 4_000_000, 25_000_000, "event", None),
                  ("Fotozona va arka", "Фотозона и арка", 1_000_000, 5_000_000, "event", None),
                  ("Kelin guldastasi", "Букет невесты", 250_000, 900_000, "piece", None),
                  ("Stol bezagi", "Оформление столов", 80_000, 250_000, "piece", 10)]),
    "confectioner": dict(
        n=11, kind="brand", brands=["Shirin", "Asal", "Malika", "Dolce", "Saodat", "Nafosat", "Qaymoq", "Medovik",
                                    "Lazzat", "Bahor", "Oq Bulut"],
        kinds=["Tortlari", "Konditerskaya", "Shirinliklar", "Tort ustaxonasi"], team=3, colors=("#ffb74d", "#f06292"),
        uz=["{name} — to'y torti va shirinliklar buyurtma asosida. Yangi mahsulotlar, mavjud shakl va dizaynlar.",
            "{name}: ko'p qavatli to'y tortlari, kapkeyk, makaron va shirin dasturxon. Buyurtma {n} kun oldin."],
        ru=["{name} — свадебные торты и десерты на заказ. Свежие продукты, любой дизайн.",
            "{name}: многоярусные торты, капкейки, макаронс и сладкий стол."],
        services=[("To'y torti", "Свадебный торт", 220_000, 450_000, "kg", 3),
                  ("Kapkeyklar", "Капкейки", 15_000, 30_000, "piece", 24),
                  ("Makaron to'plami", "Набор макаронс", 18_000, 35_000, "piece", 30),
                  ("Shirin dasturxon (assorti)", "Сладкий стол (ассорти)", 90_000, 180_000, "portion", 30)],
        product=True),
    "catering": dict(
        n=11, kind="brand", brands=["Dasturxon", "Lazzat", "Bobo oshxona", "Sarbon", "Osh markazi", "Mehmon", "Bahor",
                                    "Nonvoy", "Qozon", "Tandir", "Shirdon"],
        kinds=["Katering", "Oshxona", "Taomlar", "Nahorgi osh", "Salatlar"], team=6, colors=("#ff7043", "#ffd54f"),
        uz=["{name} — nahorgi osh, salatlar va issiq taomlar to'yga tayyorlab yetkazib beramiz.",
            "{name}: qozonda osh, kabob, salat va gazaklar. Katta buyurtmalar uchun chegirma."],
        ru=["{name} — плов, салаты и горячие блюда для свадьбы с доставкой.",
            "{name}: плов в казане, шашлык, салаты и закуски. Скидки на большие заказы."],
        services=[("Nahorgi osh", "Утренний плов", 35_000, 60_000, "portion", 100),
                  ("Salatlar assorti", "Салаты ассорти", 18_000, 40_000, "portion", 50),
                  ("Issiq taomlar (kabob, qovurma)", "Горячие блюда (шашлык, жаркое)", 45_000, 90_000, "portion", 50),
                  ("Dasturxon uchun to'plam", "Набор для стола", 120_000, 250_000, "person", 50)],
        product=True),
    "cover_band": dict(
        n=7, kind="brand", brands=["Sado", "Navo", "Dutor", "Rubob", "Zarb", "Sharq taronalari", "Bahor", "Melodiya"],
        kinds=["ansambli", "guruhi", "orkestri"], team=5, colors=("#5c6bc0", "#26c6da"),
        uz=["{name} — to'ylarda jonli musiqa: milliy va zamonaviy repertuar, o'z ovoz uskunalari bilan.",
            "{name}: jonli ijro, karnay-surnay, doira va zamonaviy cholg'ular."],
        ru=["{name} — живая музыка на свадьбах: национальный и современный репертуар, своя аппаратура.",
            "{name}: живое исполнение, карнай-сурнай, дойра и современные инструменты."],
        services=[("To'yda jonli musiqa (3 soat)", "Живая музыка (3 часа)", 3_500_000, 12_000_000, "event", None),
                  ("Soatbay ijro", "Почасовое выступление", 1_000_000, 3_000_000, "hour", 2)]),
    "dj": dict(
        n=7, kind="brand", brands=["DJ Sardor", "DJ Nik", "DJ Amir", "DJ Rafo", "DJ Max", "DJ Zafar", "DJ Bek", "Sound Pro",
                                   "Light & Sound"],
        kinds=[""], team=2, colors=("#7e57c2", "#00e5ff"),
        uz=["{name} — to'y uchun DJ, ovoz va yoritish uskunalari, lazer va tutun mashinasi.",
            "{name}: raqs bo'limi uchun musiqa, mikrofonlar, professional ovoz sistemasi."],
        ru=["{name} — DJ, звук и свет для свадьбы, лазеры и дым-машина.",
            "{name}: музыка для танцев, микрофоны, профессиональная акустика."],
        services=[("DJ + ovoz (4 soat)", "DJ + звук (4 часа)", 1_500_000, 5_000_000, "event", None),
                  ("Yoritish va lazer", "Свет и лазеры", 800_000, 3_000_000, "event", None),
                  ("Soatbay DJ", "DJ почасово", 350_000, 800_000, "hour", 3)]),
    "show_program": dict(
        n=7, kind="brand", brands=["Sehr", "Olov", "Yulduzlar", "Karnaval", "Bahor shou", "Sirk", "Raqs", "Fantaziya"],
        kinds=["shou-dastur", "teatr", "studiyasi"], team=6, colors=("#ff7043", "#7e57c2"),
        uz=["{name} — to'y uchun shou-dastur: raqs, olov shousi, sehrgarlik va qiziqarli o'yinlar.",
            "{name}: mehmonlarni xursand qiladigan chiqishlar, kostyumli sahna ko'rinishlari."],
        ru=["{name} — шоу-программа для свадьбы: танцы, огненное шоу, фокусы и игры.",
            "{name}: яркие выступления и костюмированные номера."],
        services=[("Shou-dastur (30 daqiqa)", "Шоу-программа (30 минут)", 1_500_000, 6_000_000, "event", None),
                  ("Olov shousi", "Огненное шоу", 1_200_000, 4_000_000, "event", None)]),
    "choreographer": dict(
        n=6, kind="brand", brands=["Zilola", "Nodira", "Shahzoda", "Dilbar", "Sevinch", "Lola", "Oydin"],
        kinds=["Dance", "raqs studiyasi", "xoreograf"], team=2, colors=("#ec407a", "#ab47bc"),
        uz=["{name} — kelin-kuyov uchun birinchi raqs, to'y raqslari va guruh chiqishlari.",
            "{name}: raqsni noldan o'rgatamiz, mehmonlar uchun flesh-mob ham tayyorlaymiz."],
        ru=["{name} — первый танец молодожёнов, свадебные танцы и групповые номера.",
            "{name}: обучим с нуля, подготовим флешмоб для гостей."],
        services=[("Birinchi raqs (4 dars)", "Первый танец (4 занятия)", 800_000, 2_500_000, "event", None),
                  ("Soatbay dars", "Занятие (час)", 150_000, 400_000, "hour", 1)]),
    "organizer": dict(
        n=7, kind="brand", brands=["Orzu", "Baxtli kun", "Sevgi", "Mazali", "Oltin", "To'yona", "Hayot", "Shodiyona"],
        kinds=["Event", "Tashkilotchilik agentligi", "To'y rejalash"], team=5, colors=("#26a69a", "#5c6bc0"),
        uz=["{name} — to'yni boshidan oxirigacha tashkil qilamiz: reja, budjet, pudratchilar va to'y kuni nazorati.",
            "{name}: to'y koordinatori, jadval va hamma ishtirokchilar bilan kelishuv."],
        ru=["{name} — организуем свадьбу от начала до конца: план, бюджет, подрядчики и координация в день свадьбы.",
            "{name}: координатор, расписание и согласование со всеми участниками."],
        services=[("To'liq tashkil qilish", "Полная организация", 5_000_000, 25_000_000, "event", None),
                  ("To'y kuni koordinatori", "Координатор в день свадьбы", 1_500_000, 5_000_000, "event", None)]),
    "invitation": dict(
        n=6, kind="brand", brands=["Taklif", "Qutlov", "Nafis", "Hilol", "Marjon", "Qog'oz"],
        kinds=["Taklifnomalar", "Print", "Dizayn"], team=2, colors=("#8d6e63", "#ffcc80"),
        uz=["{name} — bosma taklifnomalar: nafis dizayn, tez bosish, ism-sharif bilan bezash.",
            "{name}: an'anaviy va zamonaviy taklifnomalar, elektron variant ham mavjud."],
        ru=["{name} — печатные пригласительные: изящный дизайн, быстрая печать, именные.",
            "{name}: традиционные и современные пригласительные, есть электронный вариант."],
        services=[("Bosma taklifnoma", "Печатное приглашение", 6_000, 25_000, "piece", 100),
                  ("Dizayn (individual)", "Индивидуальный дизайн", 300_000, 900_000, "event", None)]),
    "cars": dict(
        n=11, kind="brand", brands=["Premium", "Oq Limuzin", "Royal", "Kortej Servis", "Shoh", "Elit", "Marvarid", "Toshkent",
                                    "Super", "Sharq", "Gold"],
        kinds=["Kortej", "Avto", "Limo", "Rent"], team=3, colors=("#37474f", "#eceff1"),
        uz=["{name} — to'y kortejiga mashinalar: Mercedes, BMW, Chevrolet, limuzin. Haydovchi va bezak bilan.",
            "{name}: kelin-kuyov mashinasi va kortej, shaharda va viloyatlarga qatnov."],
        ru=["{name} — автомобили для свадебного кортежа: Mercedes, BMW, Chevrolet, лимузин. С водителем и украшением.",
            "{name}: машина для молодожёнов и кортеж, по городу и в области."],
        services=[("Premium sedan (soatiga)", "Премиум седан (в час)", 250_000, 600_000, "hour", 3),
                  ("Limuzin (soatiga)", "Лимузин (в час)", 500_000, 1_200_000, "hour", 3),
                  ("Kortej: 5 ta mashina", "Кортеж: 5 машин", 1_500_000, 4_500_000, "event", None),
                  ("Mashina bezagi", "Украшение автомобиля", 150_000, 400_000, "event", None)]),
    "jewelry": dict(
        n=6, kind="brand", brands=["Zargarlik", "Oltin Uzuk", "Marjon", "Brilliant", "Sadaf", "Zebo"],
        kinds=["zargarlik uyi", "taqinchoqlar", "zargar ustaxonasi"], team=3, colors=("#ffd54f", "#8d6e63"),
        uz=["{name} — nikoh uzuklari, to'y to'plamlari va buyurtma taqinchoqlar. Oltin va kumush.",
            "{name}: kelin uchun to'plam, nikoh uzuklarini ismingiz bilan o'yib beramiz."],
        ru=["{name} — обручальные кольца, свадебные наборы и украшения на заказ. Золото и серебро.",
            "{name}: наборы для невесты, гравировка на кольцах."],
        services=[("Nikoh uzuklari (juft)", "Обручальные кольца (пара)", 2_500_000, 12_000_000, "piece", None),
                  ("Kelin to'plami", "Набор для невесты", 5_000_000, 30_000_000, "piece", None),
                  ("Uzukka o'yib yozish", "Гравировка на кольцах", 80_000, 200_000, "piece", None)]),
    "travel": dict(
        n=6, kind="brand", brands=["Asal oyi", "Safar", "Sayyoh", "Dunyo", "Baxt", "Orom"],
        kinds=["Travel", "sayohat agentligi", "turizm"], team=4, colors=("#29b6f6", "#ffa726"),
        uz=["{name} — asal oyi sayohatlari: Dubay, Turkiya, Maldiv, Bali. Viza va chiptalar bilan.",
            "{name}: ikki kishilik paketlar, mehmonxona, transfer va ekskursiyalar."],
        ru=["{name} — свадебные путешествия: Дубай, Турция, Мальдивы, Бали. Виза и билеты.",
            "{name}: пакеты на двоих, отель, трансфер и экскурсии."],
        services=[("Turkiya (7 kecha, 2 kishi)", "Турция (7 ночей, 2 человека)", 9_000_000, 25_000_000, "event", None),
                  ("Dubay (5 kecha, 2 kishi)", "Дубай (5 ночей, 2 человека)", 12_000_000, 30_000_000, "event", None),
                  ("Maldiv (7 kecha, 2 kishi)", "Мальдивы (7 ночей, 2 человека)", 35_000_000, 90_000_000, "event", None)]),
}

# ─── To'yxonalar ───────────────────────────────────────────────
VENUE_N = 36
VENUE_BRANDS = ["Oq saroy", "Navro'z", "Bahor", "Sharq", "Gulshan", "Zarafshon", "Lazzat", "Humo", "Samo", "Afsona", "Orzu",
                "Nur", "Yulduz", "Chinor", "Hilol", "Sadaf", "Ziyo", "Guliston", "Marvarid", "Sitora", "Oltin vodiy",
                "Bo'ston", "Anor", "Zumrad", "Jannat", "Barkamol", "Fayz", "Mehr", "Dilnoza", "Shodlik", "Atirgul",
                "Qasr", "Hayot", "Baxt", "Sulton", "Shohsaroy", "Farovon", "Muhabbat", "Navbahor", "Chorsu"]
VENUE_KINDS = [("to'yxonasi", "banquet_hall"), ("saroyi", "banquet_hall"), ("banket zali", "banquet_hall"),
               ("restorani", "restaurant"), ("majlislar saroyi", "banquet_hall"), ("bog'i", "country_club"),
               ("chodiri", "tent"), ("verandasi", "veranda"), ("mehmonxonasi", "hotel"), ("hovlisi", "mansion"),
               ("loft zali", "loft")]
CAPACITIES = [(80, 250), (100, 300), (150, 500), (200, 700), (300, 1000), (400, 1500), (500, 2000)]
HALL_NAMES = ["Katta zal", "Oq zal", "Oltin zal", "VIP zal", "Kichik zal", "Yozgi bog'", "Nahorgi osh zali", "Panoramali zal"]
VENUE_DESC_UZ = [
    "{name} {city}da joylashgan zamonaviy to'yxona. Keng zal, professional oshxona, mehmonlar uchun qulay avtoturargoh va yoritilgan sahna.",
    "{name} — oilaviy to'ylar uchun qulay maskan. Kuyov-kelin uchun alohida xona, nahorgi osh uchun alohida zal, tajribali xizmat jamoasi.",
    "{name}: {city}dagi eng mashhur to'y maskanlaridan biri. Shinam interyer, konditsioner, keng sahna va yuqori sifatli xizmat.",
]
VENUE_DESC_RU = [
    "{name} — современный банкетный зал ({city}). Просторный зал, профессиональная кухня, удобная парковка и сцена.",
    "{name} — удобное место для семейных свадеб. Комната для молодожёнов, отдельный зал для утреннего плова, опытная команда.",
    "{name}: один из популярных залов ({city}). Уютный интерьер, кондиционеры, большая сцена и высокий уровень сервиса.",
]
REVIEWS_UZ = [
    "Juda yaxshi ishladi, hammasi vaqtida bo'ldi. Tavsiya qilaman!",
    "Narxi hamyonbop, sifati a'lo. Mehmonlarimiz ham rozi bo'lishdi.",
    "Do'stona va mas'uliyatli jamoa. Katta rahmat!",
    "Kutganimizdan ham yaxshi chiqdi, to'yimiz esda qolarli bo'ldi.",
    "Hammasi yaxshi, faqat biroz kechikishdi. Lekin natija zo'r.",
    "Xizmat darajasi yuqori, narx-navo mos. Yana murojaat qilamiz.",
    "Oldindan kelishib oldik, hech qanday muammo bo'lmadi.",
    "Hamma narsa tartibli va chiroyli. Do'stlarimga ham tavsiya qildim.",
    "Yaxshi, lekin narxi biroz qimmatroq tuyuldi.",
    "Mutaxassis odamlar, so'ragan narsamizni aynan qilib berishdi.",
]
FEATURE_PICKS_VENUE = ["parking", "stage", "own_kitchen", "outside_food", "osh_hall", "air_conditioning", "outdoor_area",
                       "accommodation"]


NUMBER_RANGES = {
    "experience_years": (2, 18), "weddings_done": (40, 900), "set_minutes": (30, 120), "members": (3, 9),
    "max_guests": (150, 1500), "duration": (10, 40), "performers": (2, 12), "lessons": (3, 10),
    "delivery_days": (7, 45), "photos_count": (300, 1500), "cameras": (1, 4), "delivery_hours": (6, 48),
    "people_per_day": (3, 12), "setup_hours": (2, 8), "max_portions": (300, 3000), "production_days": (2, 10),
    "min_order": (30, 150), "fleet_size": (3, 25), "deposit_percent": (10, 50), "tiers": (1, 5),
    "servings": (30, 300), "nights": (4, 10), "hotel_stars": (3, 5), "seats": (4, 8), "year": (2016, 2025),
}
TEXT_SAMPLES = {
    "repertoire": ["Yor-yor\nO'zbegim\nToshkent\nSevgi\nKelinchak", "Bahor\nOnajon\nYorim\nMuhabbat\nTo'yona"],
    "end_time": ["23:00 gacha", "00:00 gacha", "22:30 gacha"],
    "cosmetics": ["MAC, Huda Beauty, Dior", "Make Up For Ever, NARS", "Charlotte Tilbury, Bobbi Brown"],
    "sizes": ["44–60", "46–58", "44–62"],
}
DEMO_LINK = "https://www.youtube.com/results?search_query=uzbek+wedding"
CARS = [("mercedes", "Mercedes-Benz", ["S-Class", "E-Class", "Maybach", "G-Class"]), ("bmw", "BMW", ["7 Series", "5 Series", "X7"]),
        ("lexus", "Lexus", ["LX 600", "ES 350"]), ("toyota", "Toyota", ["Camry 75", "Land Cruiser 300"]),
        ("chevrolet", "Chevrolet", ["Tahoe", "Malibu 2", "Tracker"]), ("hyundai", "Hyundai", ["Sonata", "Palisade"]),
        ("kia", "Kia", ["K8", "Carnival"]), ("limo", "Limuzin", ["Lincoln Town Car", "Chrysler 300C"])]
CAR_COLORS = [("white", "oq", "белый"), ("black", "qora", "чёрный"), ("silver", "kumushrang", "серебристый")]


def _round(value: float, step: int = 10_000) -> int:
    return max(step, int(round(value / step)) * step)


# ─── Rasm yaratish ─────────────────────────────────────────────
def _font(size: int):
    from PIL import ImageFont

    for name in ("arialbd.ttf", "segoeuib.ttf", "DejaVuSans-Bold.ttf", "DejaVuSans.ttf", "Arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size)


def _hex(c: str) -> tuple[int, int, int]:
    c = c.lstrip("#")
    return int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)


def make_art(title: str, subtitle: str, colors: tuple[str, str], seed: int, size=(1280, 853)) -> bytes:
    """Illyustratsiya: gradient + yumshoq shakllar + nom. Haqiqiy foto emas."""
    from PIL import Image, ImageDraw, ImageFilter

    rnd = random.Random(seed)
    w, h = size
    c1, c2 = _hex(colors[0]), _hex(colors[1])
    if rnd.random() < 0.5:
        c1, c2 = c2, c1
    img = Image.new("RGB", size)
    px = ImageDraw.Draw(img)
    for y in range(h):  # vertikal/diagonal gradient
        t = y / h
        px.line([(0, y), (w, y)], fill=tuple(int(c1[i] * (1 - t) + c2[i] * t) for i in range(3)))
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for _ in range(rnd.randint(6, 10)):  # yumshoq doiralar
        r = rnd.randint(80, 330)
        x, y = rnd.randint(-100, w + 100), rnd.randint(-100, h + 100)
        a = rnd.randint(25, 70)
        col = (255, 255, 255, a) if rnd.random() < 0.65 else (0, 0, 0, a // 2)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    for _ in range(rnd.randint(2, 4)):  # diagonal chiziqlar
        x = rnd.randint(-200, w)
        d.polygon([(x, 0), (x + 90, 0), (x - 260 + 90, h), (x - 260, h)], fill=(255, 255, 255, rnd.randint(14, 34)))
    layer = layer.filter(ImageFilter.GaussianBlur(rnd.randint(2, 6)))
    img = Image.alpha_composite(img.convert("RGBA"), layer)
    d = ImageDraw.Draw(img)
    band = Image.new("RGBA", (w, 260), (0, 0, 0, 105))  # pastki qoraytirilgan chiziq
    img.alpha_composite(band, (0, h - 260))
    font_big, font_small = _font(58), _font(34)
    text = title if len(title) <= 28 else title[:27] + "…"
    d.text((150, h - 230), text, font=font_big, fill=(255, 255, 255, 255))  # chekkadan ichkarida: karta rasmni kesadi
    d.text((152, h - 150), subtitle, font=font_small, fill=(255, 255, 255, 220))
    out = io.BytesIO()
    img.convert("RGB").save(out, format="JPEG", quality=86)
    return out.getvalue()


async def store_image(db: AsyncSession, owner: User, data: bytes, name: str) -> Media:
    """Rasmni xuddi haqiqiy yuklashdagidek qayta kodlab (thumb/medium) saqlaydi."""
    original, variants, w, h, fmt = await asyncio.to_thread(media_service._process_image, data)
    mime = {"JPEG": "image/jpeg", "PNG": "image/png", "WEBP": "image/webp"}[fmt]
    ext = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}[fmt]
    media = Media(id=uuid.uuid4(), owner_user_id=owner.id, kind=MediaKind.image, mime=mime, original_name=name)
    media.storage_key = f"u/{owner.id.hex}/{media.id.hex}.{ext}"
    storage = get_storage()
    await storage.write(media.storage_key, original, mime)
    base = media.storage_key.rsplit(".", 1)[0]
    keys = {}
    for vname, content in variants.items():
        key = f"{base}_{vname}.webp"
        await storage.write(key, content, "image/webp")
        keys[vname] = key
    media.variants, media.width, media.height = keys, w, h
    media.size_bytes, media.status = len(original), MediaStatus.ready
    db.add(media)
    await db.flush()
    return media


# ─── Tozalash ──────────────────────────────────────────────────
async def reset(db: AsyncSession) -> int:
    users = (await db.scalars(select(User).where(User.phone.like(DEMO_PREFIX + "%")))).all()
    ids = [u.id for u in users]
    if not ids:
        return 0
    storage = get_storage()
    for m in await db.scalars(select(Media).where(Media.owner_user_id.in_(ids))):
        for key in [m.storage_key, *(m.variants or {}).values()]:
            try:
                await storage.delete(key)
            except Exception:  # noqa: BLE001 — fayl allaqachon yo'q bo'lishi mumkin
                pass
    await db.execute(update(User).where(User.id.in_(ids)).values(avatar_media_id=None))
    await db.execute(delete(Vendor).where(Vendor.owner_user_id.in_(ids)))  # bog'liq jadvallar CASCADE
    await db.execute(delete(Media).where(Media.owner_user_id.in_(ids)))
    await db.execute(delete(User).where(User.id.in_(ids)))
    await db.commit()
    return len(ids)


# ─── Yaratish ──────────────────────────────────────────────────
def _person_name(rnd: random.Random, people: list[str], used: set[str]) -> str:
    for _ in range(200):
        n = f"{rnd.choice(people)} {rnd.choice(SURNAMES)}"
        if n not in used:
            return n
    return f"{rnd.choice(people)} {rnd.choice(SURNAMES)}-{rnd.randint(2, 9)}"


def _brand_name(rnd: random.Random, spec: dict, used: set[str]) -> str:
    for _ in range(200):
        n = f"{rnd.choice(spec['brands'])} {rnd.choice(spec['kinds'])}".strip()
        if n not in used:
            return n
    return f"{rnd.choice(spec['brands'])} {rnd.choice(spec['kinds'])} {rnd.randint(2, 9)}".strip()


class Maker:
    def __init__(self, db: AsyncSession, rnd: random.Random, photos: Path | None):
        self.db, self.rnd, self.photos = db, rnd, photos
        self.counter = 0
        self.regions: dict[str, Region] = {}
        self.districts: dict[int, list[District]] = {}
        self.cats: dict[str, Category] = {}
        self.features: dict[str, Feature] = {}
        self.venue_types: dict[str, VenueType] = {}
        self.reviewers: list[User] = []

    async def load(self) -> None:
        self.regions = {r.slug: r for r in await self.db.scalars(select(Region))}
        for d in await self.db.scalars(select(District)):
            self.districts.setdefault(d.region_id, []).append(d)
        self.cats = {c.slug: c for c in await self.db.scalars(select(Category))}
        self.features = {f.slug: f for f in await self.db.scalars(select(Feature))}
        self.venue_types = {t.slug: t for t in await self.db.scalars(select(VenueType))}
        self.attr_defs: dict[tuple[int, str], list[CategoryAttribute]] = {}
        for a in await self.db.scalars(select(CategoryAttribute).order_by(CategoryAttribute.sort)):
            self.attr_defs.setdefault((a.category_id, a.scope), []).append(a)

    def attr_values(self, category_id: int, scope: AttrScope, fixed: dict | None = None) -> dict:
        """Bo'lim xususiyatlariga mos, ishonarli tasodifiy qiymatlar."""
        rnd, out = self.rnd, {}
        for d in self.attr_defs.get((category_id, scope), []):
            if not d.required and rnd.random() < 0.15:
                continue  # ba'zilari to'ldirilmagan — haqiqatdagidek
            values = [o["value"] for o in d.options or []]
            if d.type == AttrType.select and values:
                out[d.key] = rnd.choice(values)
            elif d.type == AttrType.multiselect and values:
                out[d.key] = rnd.sample(values, rnd.randint(1, min(4, len(values))))
            elif d.type == AttrType.number:
                lo, hi = NUMBER_RANGES.get(d.key, (1, 10))
                out[d.key] = rnd.randint(lo, hi)
            elif d.type == AttrType.bool:
                out[d.key] = rnd.random() < 0.6
            elif d.type == AttrType.text and d.key in TEXT_SAMPLES:
                out[d.key] = rnd.choice(TEXT_SAMPLES[d.key])
            elif d.type == AttrType.links:
                out[d.key] = [DEMO_LINK]
        out.update(fixed or {})
        return out

    def pick_region(self) -> str:
        slugs = [s for s in GEO if s in self.regions]
        return self.rnd.choices(slugs, weights=[GEO[s][2] for s in slugs])[0]

    async def make_reviewers(self, count: int) -> None:
        for i in range(count):
            u = User(phone=REVIEWER_PHONE.format(i), name=f"{self.rnd.choice(FEMALE + MALE)} {self.rnd.choice(SURNAMES)}",
                     role=UserRole.couple, locale="uz")
            self.db.add(u)
            self.reviewers.append(u)
        await self.db.flush()

    def _photo_files(self, slug: str) -> list[Path]:
        if not self.photos:
            return []
        for sub in (slug, "all"):
            folder = self.photos / sub
            if folder.is_dir():
                files = [p for p in folder.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
                if files:
                    return files
        return []

    async def add_photos(self, vendor: Vendor, owner: User, slug: str, title: str, subtitle: str, colors, count: int,
                         captions: list[str] | None = None) -> None:
        files = self._photo_files(slug)
        first: Media | None = None
        for i in range(count):
            if files:
                data = self.rnd.choice(files).read_bytes()
            else:
                data = await asyncio.to_thread(make_art, title, subtitle, colors, self.rnd.randint(1, 10**9))
            media = await store_image(self.db, owner, data, f"{slug}-{i + 1}.jpg")
            first = first or media
            self.db.add(VendorPortfolio(vendor_id=vendor.id, media_id=media.id, sort=i,
                                        caption=(captions[i % len(captions)] if captions else None)))
        if first:
            vendor.cover_media_id = first.id

    async def add_reviews(self, vendor: Vendor) -> None:
        count = self.rnd.choices([0, 1, 2, 3, 4, 5, 6], weights=[2, 2, 3, 3, 3, 2, 1])[0]
        authors = self.rnd.sample(self.reviewers, min(count, len(self.reviewers)))
        ratings = []
        for a in authors:
            r = self.rnd.choices([5, 4, 3], weights=[6, 3, 1])[0]
            ratings.append(r)
            self.db.add(Review(vendor_id=vendor.id, author_id=a.id, rating=r, text=self.rnd.choice(REVIEWS_UZ),
                               status=ReviewStatus.published,
                               wedding_date=date.today() - timedelta(days=self.rnd.randint(20, 400))))
        vendor.rating_count = len(ratings)
        vendor.rating_avg = round(sum(ratings) / len(ratings), 2) if ratings else 0

    async def add_busy(self, vendor: Vendor) -> None:
        today = date.today()
        seen: set[tuple[date, BusySlot]] = set()
        for _ in range(self.rnd.randint(6, 40)):
            d = today + timedelta(days=self.rnd.randint(1, 150))
            slots = list(BusySlot) if self.rnd.random() < 0.55 else self.rnd.sample(list(BusySlot), self.rnd.randint(1, 2))
            for s in slots:
                if (d, s) not in seen:
                    seen.add((d, s))
                    self.db.add(VendorBusyDate(vendor_id=vendor.id, date=d, slot=s))

    async def create_vendor(self, slug: str, name: str, spec: dict, venue: bool = False) -> Vendor:
        rnd, db = self.rnd, self.db
        self.counter += 1
        region_slug = self.pick_region()
        region = self.regions[region_slug]
        lat0, lng0, _ = GEO[region_slug]
        district = rnd.choice(self.districts[region.id]) if self.districts.get(region.id) else None
        owner = User(phone=VENDOR_PHONE.format(self.counter), name=name, role=UserRole.vendor, locale="uz", region_id=region.id)
        db.add(owner)
        await db.flush()
        city = region.name_uz
        years = rnd.randint(2, 15)
        template = rnd.randrange(2) if not venue else rnd.randrange(3)
        d_uz = (VENUE_DESC_UZ if venue else spec["uz"])[template].format(name=name, city=city, n=years)
        d_ru = (VENUE_DESC_RU if venue else spec["ru"])[template].format(name=name, city=region.name_ru, n=years)
        cat = self.cats[slug]
        vendor = Vendor(
            owner_user_id=owner.id, category_id=cat.id, slug=await vendors_service._unique_slug(db, name), name=name,
            description_uz=d_uz, description_ru=d_ru, region_id=region.id, district_id=district.id if district else None,
            address=f"{rnd.choice(['Navoiy', 'Amir Temur', 'Mustaqillik', 'Bunyodkor', 'Shifokor', 'Gulobod', 'Oqtepa'])} ko'chasi, {rnd.randint(1, 120)}-uy",
            lat=round(lat0 + rnd.uniform(-0.03, 0.03), 6), lng=round(lng0 + rnd.uniform(-0.04, 0.04), 6),
            phone=owner.phone, telegram=f"demo_{self.counter}", instagram=f"demo.{self.counter}",
            status=VendorStatus.active, published_at=utcnow() - timedelta(days=rnd.randint(1, 200)),
            is_verified=rnd.random() < 0.35, is_pro=rnd.random() < 0.12, view_count=rnd.randint(5, 900),
            team_size=1 if venue or spec.get("team", 1) == 1 else max(1, spec["team"] + rnd.randint(-1, 2)),
            home_visit=bool(spec.get("home")) if not venue else False,
        )
        vendor.attributes = self.attr_values(cat.id, AttrScope.vendor)
        db.add(vendor)
        await db.flush()
        await self.add_busy(vendor)
        await self.add_reviews(vendor)
        return vendor

    # --- to'yxona ---
    async def make_venue(self, name: str, type_slug: str) -> None:
        rnd, db = self.rnd, self.db
        vendor = await self.create_vendor("venues", name, {}, venue=True)
        owner = await db.get(User, vendor.owner_user_id)
        cap = rnd.choice(CAPACITIES)
        pp = _round(rnd.uniform(90_000, 260_000), 5_000)
        parking = rnd.choice([30, 50, 80, 120, 200, 300])
        vtype = self.venue_types.get(type_slug) or next(iter(self.venue_types.values()))
        db.add(VenueDetail(vendor_id=vendor.id, venue_type_id=vtype.id, capacity_min=cap[0], capacity_max=cap[1],
                           price_per_person_from=pp, parking_slots=parking))
        vendor.price_from = pp
        for i, hall in enumerate(rnd.sample(HALL_NAMES, rnd.randint(1, 3))):
            hmax = max(60, int(cap[1] * (1 if i == 0 else rnd.uniform(0.3, 0.7))) // 10 * 10)
            hmin = max(30, int(hmax * 0.4) // 10 * 10)
            db.add(VenueHall(vendor_id=vendor.id, name=hall, capacity_min=hmin, capacity_max=hmax,
                             price_per_person=_round(pp * rnd.uniform(0.95, 1.25), 5_000), sort=i))
        for slug in rnd.sample(FEATURE_PICKS_VENUE, rnd.randint(3, 7)):
            if slug in self.features:
                db.add(VendorFeature(vendor_id=vendor.id, feature_id=self.features[slug].id))
        await self.add_photos(vendor, owner, "venues", name, f"{self.regions_name(vendor)} · {cap[0]}–{cap[1]} kishi",
                              ("#1e88e5", "#8e24aa"), 5, ["Asosiy zal", "Sahna", "Dasturxon", "Kirish qismi", "Tashqi ko'rinish"])
        await db.commit()

    def regions_name(self, vendor: Vendor) -> str:
        for r in self.regions.values():
            if r.id == vendor.region_id:
                return r.name_uz
        return ""

    # --- boshqa yo'nalishlar ---
    async def make_service_vendor(self, slug: str, name: str, spec: dict) -> None:
        rnd, db = self.rnd, self.db
        vendor = await self.create_vendor(slug, name, spec)
        owner = await db.get(User, vendor.owner_user_id)
        picks = rnd.sample(spec["services"], rnd.randint(min(2, len(spec["services"])), len(spec["services"])))
        if slug == "cars":  # avtopark: har bir mashina alohida xizmat
            picks = []
            for brand, brand_name, models in rnd.sample(CARS, rnd.randint(3, 6)):
                model = rnd.choice(models)
                color, c_uz, c_ru = rnd.choice(CAR_COLORS)
                lo, hi = (500_000, 1_200_000) if brand in ("limo", "mercedes", "lexus") else (250_000, 600_000)
                picks.append((f"{brand_name} {model} ({c_uz})", f"{brand_name} {model} ({c_ru})", lo, hi, "hour", 3,
                              {"brand": brand, "model": model, "color": color,
                               "seats": 7 if model in ("Tahoe", "Carnival", "Palisade", "Land Cruiser 300", "X7") else 4,
                               "year": rnd.randint(2017, 2025)}))
        prices = []
        cat_id = self.cats[slug].id
        for i, (uz, ru, lo, hi, unit, minq, *extra) in enumerate(picks):
            step = 1_000 if hi < 100_000 else 10_000
            price = _round(rnd.uniform(lo, hi), step)
            prices.append(price)
            db.add(VendorService(vendor_id=vendor.id, name_uz=uz, name_ru=ru, price=price, price_unit=PriceUnit(unit),
                                 min_quantity=minq, sort=i, is_active=True,
                                 attributes=extra[0] if extra else self.attr_values(cat_id, AttrScope.service),
                                 description_uz=None, description_ru=None))
        vendor.price_from = min(prices)
        vendor.price_to = max(prices)
        if spec.get("product"):
            vendor.lead_time_days = rnd.choice([1, 2, 3, 5, 7])
            vendor.pickup_available = rnd.random() < 0.85
            vendor.delivery_available = rnd.random() < 0.85 or not vendor.pickup_available
            vendor.delivery_note = rnd.choice([None, "Katta buyurtmada yetkazish bepul", "Yetkazish 2 soat ichida",
                                               "Buyurtma kuniga 2 soat oldin tayyor bo'ladi"])
            if vendor.delivery_available:
                tosh = self.regions.get("toshkent-shahri")
                if tosh and vendor.region_id == tosh.id:
                    for d in rnd.sample(self.districts[tosh.id], rnd.randint(3, 8)):
                        db.add(VendorDeliveryZone(vendor_id=vendor.id, region_id=tosh.id, district_id=d.id,
                                                  price=rnd.choice([15_000, 20_000, 25_000, 30_000, 40_000])))
                    db.add(VendorDeliveryZone(vendor_id=vendor.id, region_id=tosh.id, district_id=None, price=None))
                else:
                    db.add(VendorDeliveryZone(vendor_id=vendor.id, region_id=vendor.region_id, district_id=None,
                                              price=rnd.choice([20_000, 30_000, None])))
        for slug_f in rnd.sample(["drone", "contract", "same_day_edit"], rnd.randint(0, 2)) if slug in (
                "photographer", "videographer", "reelsmaker") else (["contract"] if rnd.random() < 0.4 else []):
            if slug_f in self.features:
                db.add(VendorFeature(vendor_id=vendor.id, feature_id=self.features[slug_f].id))
        cat = self.cats[slug]
        await self.add_photos(vendor, owner, slug, name, cat.name_uz, spec["colors"], rnd.randint(3, 5))
        await db.commit()


async def create_all(db: AsyncSession, seed: int, photos: Path | None) -> dict[str, int]:
    rnd = random.Random(seed)
    maker = Maker(db, rnd, photos)
    await maker.load()
    missing = [s for s in [*SPECS, "venues"] if s not in maker.cats]
    if missing:
        raise SystemExit(f"Bo'limlar topilmadi: {missing}. Avval `python -m app.seed` ni ishga tushiring.")
    await maker.make_reviewers(40)
    await db.commit()
    stats: dict[str, int] = {}
    used: set[str] = set()
    names = random.Random(seed + 1).sample([(b, k) for b in VENUE_BRANDS for k, _ in VENUE_KINDS], VENUE_N)
    kind_type = dict(VENUE_KINDS)
    for brand, kind in names:
        await maker.make_venue(f"{brand} {kind}", kind_type[kind])
    stats["venues"] = VENUE_N
    for slug, spec in SPECS.items():
        for _ in range(spec["n"]):
            name = _person_name(rnd, spec["people"], used) if spec["kind"] == "person" else _brand_name(rnd, spec, used)
            used.add(name)
            await maker.make_service_vendor(slug, name, spec)
        stats[slug] = spec["n"]
        print(f"  {slug}: {spec['n']} ta", flush=True)
    return stats


async def main() -> None:
    ap = argparse.ArgumentParser(description="Demo ma'lumotlar")
    ap.add_argument("--reset", action="store_true", help="demo ma'lumotlarni o'chirish")
    ap.add_argument("--fresh", action="store_true", help="o'chirib, qaytadan yaratish")
    ap.add_argument("--photos", type=Path, help="haqiqiy fotolar papkasi (<papka>/<bo'lim-slug>/*.jpg yoki <papka>/all)")
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--force", action="store_true", help="production'da ham ishlatish (tavsiya qilinmaydi)")
    args = ap.parse_args()
    if settings.is_production and not args.force:
        raise SystemExit("Production'da demo ma'lumot yaratilmaydi.")
    async with SessionLocal() as db:
        if args.reset or args.fresh:
            print(f"O'chirildi: {await reset(db)} ta demo foydalanuvchi (vendorlari bilan)")
            if args.reset:
                return
        elif await db.scalar(select(User.id).where(User.phone.like(DEMO_PREFIX + "%")).limit(1)):
            raise SystemExit("Demo ma'lumotlar allaqachon bor. Qaytadan yaratish: --fresh, o'chirish: --reset")
        print("Yaratilmoqda (1-3 daqiqa)...")
        stats = await create_all(db, args.seed, args.photos)
    print(f"Tayyor: {sum(stats.values())} ta vendor, {len(stats)} ta yo'nalish")
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
