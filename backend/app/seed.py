"""Spravochniklarni to'ldirish. Qayta ishga tushirish xavfsiz (mavjud yozuvlar yangilanadi).

Ishga tushirish: `python -m app.seed`
"""

import asyncio

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import SessionLocal, engine
from app.modules.invitations.models import InvitationTemplate
from app.modules.reference.models import Category, District, Feature, Region, VenueType
from app.modules.tasks.models import TaskTemplate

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

# Boshqa viloyatlar tumanlari admin paneldan qo'shiladi
DISTRICTS = {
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
TASKS = [
    ("Muhim", "Главное", "To'y sanasini belgilang", "Выберите дату свадьбы", 52),
    ("Muhim", "Главное", "Budjetni hisoblang", "Рассчитайте бюджет", 50),
    ("Muhim", "Главное", "Mehmonlar ro'yxatini tuzing", "Составьте список гостей", 44),
    ("Muhim", "Главное", "To'yxonani band qiling", "Забронируйте площадку", 40),
    ("Xizmatlar", "Подрядчики", "Fotograf va videografni band qiling", "Забронируйте фото и видео", 36),
    ("Xizmatlar", "Подрядчики", "Boshlovchini tanlang", "Выберите ведущего", 30),
    ("Shaxsiy", "Личное", "Kelin libosini tanlang", "Выберите свадебное платье", 28),
    ("Xizmatlar", "Подрядчики", "Musiqachilar yoki DJ ni band qiling", "Забронируйте музыкантов или DJ", 26),
    ("Shaxsiy", "Личное", "Asal oyi safarini rejalashtiring", "Запланируйте медовый месяц", 24),
    ("Xizmatlar", "Подрядчики", "Stilist va dekoratorni band qiling", "Забронируйте стилиста и декоратора", 20),
    ("Shaxsiy", "Личное", "Uzuk va taqinchoqlarni tanlang", "Выберите кольца и украшения", 16),
    ("Xizmatlar", "Подрядчики", "Tortni buyurtma qiling", "Закажите торт", 12),
    ("So'nggi haftalar", "Последние недели", "Elektron taklifnomani tayyorlang", "Подготовьте электронное приглашение", 10),
    ("So'nggi haftalar", "Последние недели", "Taklifnomalarni yuboring", "Разошлите приглашения", 6),
    ("So'nggi haftalar", "Последние недели", "Mehmonlar javoblarini tekshiring", "Проверьте ответы гостей", 3),
    ("So'nggi haftalar", "Последние недели", "To'y kuni taymingini tuzing", "Составьте тайминг дня", 2),
    ("So'nggi haftalar", "Последние недели", "Barcha xizmatlar bilan aloqani tasdiqlang", "Подтвердите детали со всеми подрядчиками", 1),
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
        await _upsert(db, Category, {"slug": slug}, {"kind": kind, "name_uz": uz, "name_ru": ru, "icon": icon, "sort": i})
    for i, (slug, uz, ru) in enumerate(VENUE_TYPES):
        await _upsert(db, VenueType, {"slug": slug}, {"name_uz": uz, "name_ru": ru, "sort": i})
    for i, (slug, scope, uz, ru) in enumerate(FEATURES):
        await _upsert(db, Feature, {"slug": slug}, {"scope": scope, "name_uz": uz, "name_ru": ru, "sort": i})
    for i, (cat_uz, cat_ru, uz, ru, weeks) in enumerate(TASKS):
        await _upsert(db, TaskTemplate, {"title_uz": uz},
                      {"title_ru": ru, "category_uz": cat_uz, "category_ru": cat_ru, "weeks_before": weeks, "sort": i})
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
