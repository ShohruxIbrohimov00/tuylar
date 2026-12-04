"""Spravochniklarni to'ldirish. Qayta ishga tushirish xavfsiz (mavjud yozuvlar yangilanadi).

Ishga tushirish: `python -m app.seed`
"""

import asyncio

from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import SessionLocal, engine
from app.modules.invitations.models import InvitationTemplate
from app.modules.reference.models import Category, CategoryAttribute, District, Feature, Region, VenueType
from app.modules.tasks.models import TaskTemplate
from app.seed_attributes import ATTRIBUTES, LAYOUTS

REGIONS = [
    ("toshkent-shahri", "Toshkent shahri", "г. Ташкент"),
    ("toshkent-viloyati", "Toshkent viloyati", "Ташкентская область"),
    ("andijon", "Andijon viloyati", "Андижанская область"),
    ("buxoro", "Buxoro viloyati", "Бухарская область"),
    ("fargona", "Farg'ona viloyati", "Ферганская область"),
    ("jizzax", "Jizzax viloyati", "Джизакская область"),
    ("xorazm", "Xorazm viloyati", "Хорезмская область"),
    ("namangan", "Namangan viloyati", "Наманганская область"),
    ("navoiy", "Navoiy viloyati", "Навоийская область"),
    ("qashqadaryo", "Qashqadaryo viloyati", "Кашкадарьинская область"),
    ("samarqand", "Samarqand viloyati", "Самаркандская область"),
    ("sirdaryo", "Sirdaryo viloyati", "Сырдарьинская область"),
    ("surxondaryo", "Surxondaryo viloyati", "Сурхандарьинская область"),
    ("qoraqalpogiston", "Qoraqalpog'iston Respublikasi", "Республика Каракалпакстан"),
]

# Viloyatlar tumanlari: (uz asosi, ru asosi). Tuman: "X tumani" / "район X"; shahar: "X shahri" / "г. X".
# Toshkent shahri tumanlari alohida (to'liq nomlar bilan).
CITY_DISTRICTS = {
    "toshkent-shahri": [
        ("bektemir", "Bektemir tumani", "Бектемирский район"),
        ("chilonzor", "Chilonzor tumani", "Чиланзарский район"),
        ("mirobod", "Mirobod tumani", "Мирабадский район"),
        ("mirzo-ulugbek", "Mirzo Ulug'bek tumani", "Мирзо-Улугбекский район"),
        ("olmazor", "Olmazor tumani", "Алмазарский район"),
        ("sergeli", "Sergeli tumani", "Сергелийский район"),
        ("shayxontohur", "Shayxontohur tumani", "Шайхантахурский район"),
        ("uchtepa", "Uchtepa tumani", "Учтепинский район"),
        ("yakkasaroy", "Yakkasaroy tumani", "Яккасарайский район"),
        ("yangihayot", "Yangihayot tumani", "Янгихаётский район"),
        ("yashnobod", "Yashnobod tumani", "Яшнабадский район"),
        ("yunusobod", "Yunusobod tumani", "Юнусабадский район"),
    ],
}

# viloyat slug → (tumanlar, shaharlar)
REGION_PLACES = {
    "toshkent-viloyati": (
        [("Bo'ka", "Бука"), ("Bo'stonliq", "Бостанлык"), ("Chinoz", "Чиназ"), ("Qibray", "Кибрай"),
         ("Ohangaron", "Ахангаран"), ("Oqqo'rg'on", "Аккурган"), ("Parkent", "Паркент"), ("Piskent", "Пскент"),
         ("Quyi Chirchiq", "Нижний Чирчик"), ("O'rta Chirchiq", "Средний Чирчик"), ("Yuqori Chirchiq", "Верхний Чирчик"),
         ("Yangiyo'l", "Янгиюль"), ("Zangiota", "Зангиата"), ("Toshkent", "Ташкент"), ("Bekobod", "Бекабад")],
        [("Nurafshon", "Нурафшан"), ("Olmaliq", "Алмалык"), ("Angren", "Ангрен"), ("Bekobod", "Бекабад"),
         ("Chirchiq", "Чирчик"), ("Ohangaron", "Ахангаран"), ("Yangiyo'l", "Янгиюль")]),
    "andijon": (
        [("Andijon", "Андижан"), ("Asaka", "Асака"), ("Baliqchi", "Балыкчи"), ("Bo'z", "Буз"),
         ("Buloqboshi", "Булакбаши"), ("Izboskan", "Избоскан"), ("Jalaquduq", "Жалакудук"), ("Xo'jaobod", "Ходжаабад"),
         ("Qo'rg'ontepa", "Кургантепа"), ("Marhamat", "Мархамат"), ("Oltinko'l", "Алтынкуль"),
         ("Paxtaobod", "Пахтаабад"), ("Shahrixon", "Шахрихан"), ("Ulug'nor", "Улугнор")],
        [("Andijon", "Андижан"), ("Xonobod", "Ханабад")]),
    "buxoro": (
        [("Buxoro", "Бухара"), ("G'ijduvon", "Гиждуван"), ("Jondor", "Жондор"), ("Kogon", "Каган"), ("Olot", "Алат"),
         ("Peshku", "Пешку"), ("Qorako'l", "Каракуль"), ("Qorovulbozor", "Караулбазар"), ("Romitan", "Ромитан"),
         ("Shofirkon", "Шафиркан"), ("Vobkent", "Вабкент")],
        [("Buxoro", "Бухара"), ("Kogon", "Каган")]),
    "fargona": (
        [("Beshariq", "Бешарык"), ("Bag'dod", "Багдад"), ("Buvayda", "Бувайда"), ("Dang'ara", "Дангара"),
         ("Farg'ona", "Фергана"), ("Furqat", "Фуркат"), ("Oltiariq", "Алтыарык"), ("O'zbekiston", "Узбекистан"),
         ("Quva", "Кува"), ("Rishton", "Риштан"), ("So'x", "Сох"), ("Toshloq", "Ташлак"),
         ("Uchko'prik", "Учкуприк"), ("Yozyovon", "Язъяван")],
        [("Farg'ona", "Фергана"), ("Marg'ilon", "Маргилан"), ("Qo'qon", "Коканд"), ("Quvasoy", "Кувасай")]),
    "jizzax": (
        [("Arnasoy", "Арнасай"), ("Baxmal", "Бахмал"), ("Do'stlik", "Дустлик"), ("Forish", "Фариш"),
         ("G'allaorol", "Галляарал"), ("Sharof Rashidov", "Шароф Рашидов"), ("Mirzacho'l", "Мирзачуль"),
         ("Paxtakor", "Пахтакор"), ("Yangiobod", "Янгиабад"), ("Zafarobod", "Зафарабад"), ("Zarbdor", "Зарбдар"),
         ("Zomin", "Зомин")],
        [("Jizzax", "Джизак")]),
    "xorazm": (
        [("Bog'ot", "Багат"), ("Gurlan", "Гурлен"), ("Xiva", "Хива"), ("Xonqa", "Ханка"), ("Hazorasp", "Хазарасп"),
         ("Qo'shko'pir", "Кошкупыр"), ("Shovot", "Шават"), ("Urganch", "Ургенч"), ("Yangiariq", "Янгиарык"),
         ("Yangibozor", "Янгибазар"), ("Tuproqqal'a", "Тупроккала")],
        [("Urganch", "Ургенч"), ("Xiva", "Хива")]),
    "namangan": (
        [("Chortoq", "Чартак"), ("Chust", "Чуст"), ("Kosonsoy", "Касансай"), ("Mingbuloq", "Мингбулак"),
         ("Namangan", "Наманган"), ("Norin", "Нарын"), ("Pop", "Пап"), ("To'raqo'rg'on", "Туракурган"),
         ("Uchqo'rg'on", "Учкурган"), ("Uychi", "Уйчи"), ("Yangiqo'rg'on", "Янгикурган")],
        [("Namangan", "Наманган")]),
    "navoiy": (
        [("Konimex", "Канимех"), ("Karmana", "Кармана"), ("Navbahor", "Навбахор"), ("Nurota", "Нурата"),
         ("Qiziltepa", "Кызылтепа"), ("Tomdi", "Тамды"), ("Uchquduq", "Учкудук"), ("Xatirchi", "Хатырчи")],
        [("Navoiy", "Навои"), ("Zarafshon", "Зарафшан")]),
    "qashqadaryo": (
        [("Chiroqchi", "Чиракчи"), ("Dehqonobod", "Дехканабад"), ("G'uzor", "Гузар"), ("Qamashi", "Камаши"),
         ("Qarshi", "Карши"), ("Koson", "Касан"), ("Kitob", "Китаб"), ("Mirishkor", "Миришкор"),
         ("Muborak", "Мубарек"), ("Nishon", "Нишан"), ("Shahrisabz", "Шахрисабз"), ("Yakkabog'", "Яккабаг"),
         ("Kasbi", "Касби")],
        [("Qarshi", "Карши"), ("Shahrisabz", "Шахрисабз")]),
    "samarqand": (
        [("Bulung'ur", "Булунгур"), ("Ishtixon", "Иштыхан"), ("Jomboy", "Джамбай"), ("Kattaqo'rg'on", "Каттакурган"),
         ("Narpay", "Нарпай"), ("Nurobod", "Нурабад"), ("Oqdaryo", "Акдарья"), ("Pastdarg'om", "Пастдаргом"),
         ("Paxtachi", "Пахтачи"), ("Payariq", "Пайарык"), ("Qo'shrabot", "Кошрабад"), ("Samarqand", "Самарканд"),
         ("Toyloq", "Тайлак"), ("Urgut", "Ургут")],
        [("Samarqand", "Самарканд"), ("Kattaqo'rg'on", "Каттакурган")]),
    "sirdaryo": (
        [("Boyovut", "Баяут"), ("Guliston", "Гулистан"), ("Mirzaobod", "Мирзаабад"), ("Oqoltin", "Акалтын"),
         ("Sardoba", "Сардоба"), ("Sayxunobod", "Сайхунабад"), ("Sirdaryo", "Сырдарья"), ("Xovos", "Хаваст")],
        [("Guliston", "Гулистан"), ("Yangiyer", "Янгиер"), ("Shirin", "Ширин")]),
    "surxondaryo": (
        [("Angor", "Ангор"), ("Boysun", "Байсун"), ("Denov", "Денау"), ("Jarqo'rg'on", "Джаркурган"),
         ("Muzrabot", "Музрабад"), ("Oltinsoy", "Алтынсай"), ("Qiziriq", "Кизирик"), ("Qumqo'rg'on", "Кумкурган"),
         ("Sariosiyo", "Сарыасия"), ("Sherobod", "Шерабад"), ("Sho'rchi", "Шурчи"), ("Termiz", "Термез"),
         ("Uzun", "Узун"), ("Bandixon", "Бандихан")],
        [("Termiz", "Термез")]),
    "qoraqalpogiston": (
        [("Amudaryo", "Амударья"), ("Beruniy", "Беруни"), ("Chimboy", "Чимбай"), ("Ellikqal'a", "Элликкала"),
         ("Kegeyli", "Кегейли"), ("Mo'ynoq", "Муйнак"), ("Nukus", "Нукус"), ("Qanliko'l", "Канлыкуль"),
         ("Qo'ng'irot", "Кунград"), ("Qorao'zak", "Караузяк"), ("Shumanay", "Шуманай"), ("Taxtako'pir", "Тахтакупыр"),
         ("To'rtko'l", "Турткуль"), ("Xo'jayli", "Ходжейли"), ("Bo'zatov", "Бозатау")],
        [("Nukus", "Нукус")]),
}


def _slugify(text: str) -> str:
    out = "".join(c if c.isalnum() else "-" for c in text.lower().replace("'", "").replace("ʻ", ""))
    return "-".join(p for p in out.split("-") if p)


def _build_districts() -> dict:
    result = {k: list(v) for k, v in CITY_DISTRICTS.items()}
    for region, (districts, cities) in REGION_PLACES.items():
        items = [(_slugify(uz) + "-tumani", f"{uz} tumani", f"район {ru}") for uz, ru in districts]
        items += [(_slugify(uz) + "-shahri", f"{uz} shahri", f"г. {ru}") for uz, ru in cities]
        result[region] = items
    return result


DISTRICTS = _build_districts()

CATEGORIES = [
    ("venues", "venue", "To'yxonalar", "Площадки", "building"),
    ("toastmaster", "vendor", "Boshlovchilar", "Ведущие", "mic"),
    ("photographer", "vendor", "Fotograflar", "Фотографы", "camera"),
    ("videographer", "vendor", "Videograflar", "Видеографы", "video"),
    ("reelsmaker", "vendor", "Reelsmakerlar", "Рилсмейкеры", "smartphone"),
    ("stylist", "vendor", "Stilistlar", "Стилисты", "sparkles"),
    ("dress", "vendor", "Kelin liboslari", "Свадебные платья", "shirt"),
    ("decor", "vendor", "Dekor va gullar", "Декор и флористика", "flower"),
    ("confectioner", "product", "Tort va shirinliklar", "Торты и десерты", "cake"),
    ("catering", "product", "Taom va salatlar", "Блюда и салаты", "utensils"),
    ("cover_band", "vendor", "Musiqachilar", "Музыканты", "music"),
    ("dj", "vendor", "DJ va texnika", "DJ и техника", "disc"),
    ("show_program", "vendor", "Shou-dastur", "Шоу-программа", "star"),
    ("choreographer", "vendor", "Xoreograflar", "Хореографы", "footprints"),
    ("organizer", "vendor", "Tashkilotchilar", "Организаторы", "clipboard"),
    ("invitation", "vendor", "Taklifnomalar", "Приглашения", "mail"),
    ("singer", "vendor", "Qo'shiqchilar", "Певцы", "mic"),
    ("cars", "vendor", "Kortej uchun mashinalar", "Авто для кортежа", "car"),
    ("jewelry", "vendor", "Taqinchoq va uzuklar", "Украшения и кольца", "gem"),
    ("suit", "vendor", "Kuyov kiyimlari", "Костюмы для жениха", "shirt"),
    ("travel", "vendor", "Asal oyi sayohati", "Свадебное путешествие", "plane"),
]

VENUE_TYPES = [
    ("banquet_hall", "To'yxona (banket zali)", "Банкетный зал"),
    ("restaurant", "Restoran", "Ресторан"),
    ("tent", "Chodir", "Шатёр"),
    ("veranda", "Veranda", "Веранда"),
    ("hotel", "Mehmonxona", "Отель"),
    ("country_club", "Dam olish maskani", "Загородный клуб"),
    ("loft", "Loft", "Лофт"),
    ("mansion", "Qasr / hovli", "Особняк / усадьба"),
]

FEATURES = [
    ("parking", "venue", "Avtoturargoh", "Парковка"),
    ("stage", "venue", "Sahna", "Сцена"),
    ("own_kitchen", "venue", "O'z oshxonasi", "Собственная кухня"),
    ("outside_food", "venue", "Tashqi ovqat mumkin", "Можно свою еду"),
    ("osh_hall", "venue", "Nahorgi osh uchun zal", "Зал для утреннего плова"),
    ("air_conditioning", "venue", "Konditsioner", "Кондиционер"),
    ("outdoor_area", "venue", "Ochiq maydon", "Открытая площадка"),
    ("accommodation", "venue", "Mehmonlar uchun xonalar", "Номера для гостей"),
    ("drone", "vendor", "Dron bilan suratga olish", "Съёмка с дрона"),
    ("contract", "vendor", "Shartnoma asosida", "Работа по договору"),
    ("same_day_edit", "vendor", "To'y kuni montaj", "Монтаж в день свадьбы"),
]

# (kategoriya uz, kategoriya ru, sarlavha uz, sarlavha ru, necha hafta oldin)
# (kategoriya uz, kategoriya ru, sarlavha uz, sarlavha ru, necha hafta oldin, bog'liq mutaxassis bo'limlari)
# Bo'lim berilgan ish sayt orqali bron tasdiqlanganda o'zi bajariladi.
TASKS = [
    ("Muhim", "Главное", "To'y sanasini belgilang", "Выберите дату свадьбы", 52, None, "date"),
    ("Muhim", "Главное", "Budjetni hisoblang", "Рассчитайте бюджет", 50, None, "budget"),
    ("Muhim", "Главное", "Mehmonlar ro'yxatini tuzing", "Составьте список гостей", 44, None, "guests"),
    ("Muhim", "Главное", "To'yxonani band qiling", "Забронируйте площадку", 40, "venues", "vendor"),
    ("Xizmatlar", "Подрядчики", "Fotograf va videografni band qiling", "Забронируйте фото и видео", 36, "photographer,videographer", "vendor"),
    ("Xizmatlar", "Подрядчики", "Boshlovchini tanlang", "Выберите ведущего", 30, "toastmaster", "vendor"),
    ("Shaxsiy", "Личное", "Kelin libosini tanlang", "Выберите свадебное платье", 28, "dress", "vendor"),
    ("Xizmatlar", "Подрядчики", "Musiqachilar yoki DJ ni band qiling", "Забронируйте музыкантов или DJ", 26, "singer,cover_band,dj", "vendor"),
    ("Shaxsiy", "Личное", "Asal oyi safarini rejalashtiring", "Запланируйте медовый месяц", 24, "travel", "vendor"),
    ("Xizmatlar", "Подрядчики", "Stilist va dekoratorni band qiling", "Забронируйте стилиста и декоратора", 20, "stylist,decor", "vendor"),
    ("Shaxsiy", "Личное", "Uzuk va taqinchoqlarni tanlang", "Выберите кольца и украшения", 16, "jewelry", "vendor"),
    ("Xizmatlar", "Подрядчики", "Tortni buyurtma qiling", "Закажите торт", 12, "confectioner", "vendor"),
    ("Xizmatlar", "Подрядчики", "Kortej mashinalarini band qiling", "Забронируйте машины для кортежа", 10, "cars", "vendor"),
    ("Xizmatlar", "Подрядчики", "Nahorgi osh va taomlarni kelishing", "Договоритесь об утреннем плове и блюдах", 8, "catering", "vendor"),
    ("So'nggi haftalar", "Последние недели", "Elektron taklifnomani tayyorlang", "Подготовьте электронное приглашение", 10, None, "invitation"),
    ("So'nggi haftalar", "Последние недели", "Taklifnomalarni yuboring", "Разошлите приглашения", 6, None, "send_invites"),
    ("So'nggi haftalar", "Последние недели", "Mehmonlar javoblarini tekshiring", "Проверьте ответы гостей", 3, None, "rsvp"),
    ("So'nggi haftalar", "Последние недели", "To'y kuni taymingini tuzing", "Составьте тайминг дня", 2, None, "timeline"),
    ("So'nggi haftalar", "Последние недели", "Barcha xizmatlar bilan aloqani tasdiqlang", "Подтвердите детали со всеми подрядчиками", 1, None, "confirm_vendors"),
]

INVITATION_TEMPLATES = [
    ("classic-gold", "Klassik oltin", "Классика золото",
     {"primary": "#B8860B", "background": "#FFFDF8", "text": "#2B2118", "accent": "#E9D8A6",
      "headingFont": "Cormorant Garamond", "bodyFont": "Montserrat"},
     ["cover", "countdown", "schedule", "location", "dress_code", "rsvp", "contacts"]),
    ("modern-minimal", "Zamonaviy minimal", "Современный минимализм",
     {"primary": "#1F2937", "background": "#FFFFFF", "text": "#111827", "accent": "#D1D5DB",
      "headingFont": "Playfair Display", "bodyFont": "Inter"},
     ["cover", "countdown", "story", "schedule", "location", "gallery", "rsvp"]),
    ("romantic-blush", "Romantik", "Романтика",
     {"primary": "#B76E79", "background": "#FFF7F5", "text": "#3F2A2E", "accent": "#F4C2C2",
      "headingFont": "Marck Script", "bodyFont": "Lora"},
     ["cover", "story", "countdown", "schedule", "location", "gallery", "rsvp", "gifts"]),
    ("national-ornament", "Milliy naqsh", "Национальный орнамент",
     {"primary": "#0F5C4A", "background": "#FBF8F1", "text": "#1C2B27", "accent": "#C8A24A",
      "headingFont": "Playfair Display", "bodyFont": "Manrope"},
     ["cover", "countdown", "schedule", "location", "dress_code", "rsvp", "contacts"]),
]


async def _upsert(db: AsyncSession, model, key: dict, values: dict):
    obj = await db.scalar(select(model).filter_by(**key))
    if obj is None:
        obj = model(**key, **values)
        db.add(obj)
    else:
        for k, v in values.items():
            setattr(obj, k, v)
    await db.flush()
    return obj


async def seed(db: AsyncSession) -> None:
    regions = {}
    for i, (slug, uz, ru) in enumerate(REGIONS):
        regions[slug] = await _upsert(db, Region, {"slug": slug}, {"name_uz": uz, "name_ru": ru, "sort": i})
    for region_slug, items in DISTRICTS.items():
        for i, (slug, uz, ru) in enumerate(items):
            await _upsert(db, District, {"region_id": regions[region_slug].id, "slug": slug},
                          {"name_uz": uz, "name_ru": ru, "sort": i})
    for i, (slug, kind, uz, ru, icon) in enumerate(CATEGORIES):
        cat = await _upsert(db, Category, {"slug": slug}, {"kind": kind, "name_uz": uz, "name_ru": ru, "icon": icon, "sort": i,
                                                          "profile_layout": LAYOUTS.get(slug, "service")})
        for j, a in enumerate(ATTRIBUTES.get(slug, [])):
            await _upsert(db, CategoryAttribute, {"category_id": cat.id, "scope": a["scope"], "key": a["key"]},
                          {k: v for k, v in a.items() if k not in ("scope", "key")} | {"sort": j})
    for i, (slug, uz, ru) in enumerate(VENUE_TYPES):
        await _upsert(db, VenueType, {"slug": slug}, {"name_uz": uz, "name_ru": ru, "sort": i})
    for i, (slug, scope, uz, ru) in enumerate(FEATURES):
        await _upsert(db, Feature, {"slug": slug}, {"scope": scope, "name_uz": uz, "name_ru": ru, "sort": i})
    # Har bir shablon ishi saytdagi amalga bog'langan (tasks/auto.py) — qo'lda belgilanmaydi
    for i, (cat_uz, cat_ru, uz, ru, weeks, vendor_cats, action) in enumerate(TASKS):
        await _upsert(db, TaskTemplate, {"title_uz": uz},
                      {"title_ru": ru, "category_uz": cat_uz, "category_ru": cat_ru, "weeks_before": weeks, "sort": i,
                       "vendor_categories": vendor_cats, "action": action})
    await db.flush()
    # Mavjud to'ylardagi shablondan olingan ishlar ham bo'limga va amalga bog'lanadi
    await db.execute(text(
        "UPDATE tasks SET vendor_categories = t.vendor_categories, action = t.action FROM task_templates t "
        "WHERE tasks.source_template_id = t.id AND (tasks.vendor_categories IS DISTINCT FROM t.vendor_categories "
        "OR tasks.action IS DISTINCT FROM t.action)"))
    for i, (slug, uz, ru, theme, blocks) in enumerate(INVITATION_TEMPLATES):
        await _upsert(db, InvitationTemplate, {"slug": slug},
                      {"name_uz": uz, "name_ru": ru, "theme": theme, "default_blocks": blocks, "sort": i})
    await db.commit()


async def main() -> None:
    async with SessionLocal() as db:
        await seed(db)
    await engine.dispose()
    print("Seed tugadi")


if __name__ == "__main__":
    asyncio.run(main())
