"""Bo'limlarga xos xususiyatlar va profil ko'rinishi (seed). Admin paneldan ham o'zgartiriladi.

Har bir xususiyat: kalit, tur (select/multiselect/number/bool/text/links), nom (uz/ru), variantlar,
`scope` — profilga (vendor) yoki har bir xizmatga (service), `filterable` — katalogda filtr.
"""

from __future__ import annotations


def opts(*items: tuple[str, str, str]) -> list[dict]:
    return [{"value": v, "uz": uz, "ru": ru} for v, uz, ru in items]


def attr(key: str, type_: str, uz: str, ru: str, *, scope: str = "vendor", options: list | None = None,
         unit: tuple[str, str] | None = None, hint: tuple[str, str] | None = None, required: bool = False,
         filterable: bool = False) -> dict:
    return {
        "key": key, "type": type_, "label_uz": uz, "label_ru": ru, "scope": scope, "options": options or [],
        "unit_uz": unit[0] if unit else None, "unit_ru": unit[1] if unit else None,
        "hint_uz": hint[0] if hint else None, "hint_ru": hint[1] if hint else None,
        "required": required, "filterable": filterable,
    }


LANGUAGES = opts(("uz", "O'zbek", "Узбекский"), ("ru", "Rus", "Русский"), ("en", "Ingliz", "Английский"),
                 ("tr", "Turk", "Турецкий"), ("tj", "Tojik", "Таджикский"), ("kk", "Qozoq", "Казахский"))
MUSIC_GENRES = opts(("estrada", "O'zbek estradasi", "Узбекская эстрада"), ("folk", "Xalq qo'shiqlari", "Народные песни"),
                    ("maqom", "Maqom", "Макомы"), ("pop", "Pop", "Поп"), ("ru_estrada", "Rus estradasi", "Русская эстрада"),
                    ("oriental", "Sharq", "Восточная"), ("jazz", "Jaz / lounge", "Джаз / лаунж"),
                    ("retro", "Retro", "Ретро"), ("dance", "Raqs musiqasi", "Танцевальная"))
VIDEOS = ("Video havolalar", "Ссылки на видео")
VIDEOS_HINT = ("YouTube, Instagram yoki Telegram havolalari (https://...)", "Ссылки YouTube, Instagram или Telegram (https://...)")
DAYS = ("kun", "дн.")
PEOPLE = ("kishi", "чел.")
MINUTES = ("daqiqa", "мин")

# Bo'lim → mijozga ko'rinadigan profil turi
LAYOUTS = {
    "venues": "venue",
    "toastmaster": "performer", "singer": "performer", "cover_band": "performer", "dj": "performer",
    "show_program": "performer", "choreographer": "performer",
    "photographer": "visual", "videographer": "visual", "reelsmaker": "visual",
    "confectioner": "product", "catering": "product",
    "cars": "fleet",
}

ATTRIBUTES: dict[str, list[dict]] = {
    "venues": [
        attr("cuisine", "multiselect", "Oshxona", "Кухня", filterable=True, options=opts(
            ("uzbek", "O'zbek", "Узбекская"), ("european", "Yevropa", "Европейская"), ("turkish", "Turk", "Турецкая"),
            ("russian", "Rus", "Русская"), ("arabic", "Arab", "Арабская"))),
        attr("alcohol", "select", "Spirtli ichimlik", "Алкоголь", filterable=True, options=opts(
            ("no", "Taqiqlangan", "Запрещён"), ("own", "O'zingiz olib kelasiz", "Можно своё"),
            ("bar", "Bar mavjud", "Есть бар"))),
        attr("dance_floor", "bool", "Raqs maydonchasi", "Танцпол"),
        attr("bride_room", "bool", "Kelin-kuyov xonasi", "Комната для молодожёнов", filterable=True),
        attr("decor_included", "bool", "Bezak narxga kiradi", "Оформление включено"),
        attr("sound_included", "bool", "Ovoz va yorug'lik narxga kiradi", "Звук и свет включены"),
        attr("end_time", "text", "Tadbir qachongacha davom etishi mumkin", "До скольких можно проводить",
             hint=("Masalan: 23:00 gacha", "Например: до 23:00")),
        attr("deposit_percent", "number", "Oldindan to'lov", "Предоплата", unit=("%", "%")),
    ],
    "toastmaster": [
        attr("languages", "multiselect", "Qaysi tillarda olib boradi", "Языки ведения", options=LANGUAGES,
             required=True, filterable=True),
        attr("style", "multiselect", "Uslubi", "Стиль", filterable=True, options=opts(
            ("classic", "Klassik, rasmiy", "Классический"), ("modern", "Zamonaviy", "Современный"),
            ("humor", "Hazil-mutoyiba", "С юмором"), ("interactive", "O'yin va tanlovlar bilan", "Интерактив, игры"))),
        attr("experience_years", "number", "Tajriba", "Опыт", unit=("yil", "лет"), filterable=True),
        attr("weddings_done", "number", "O'tkazilgan to'ylar", "Проведено свадеб", unit=("ta", "шт.")),
        attr("includes", "multiselect", "Narxga kiradi", "Входит в стоимость", options=opts(
            ("scenario", "Ssenariy", "Сценарий"), ("dj", "DJ va ovoz", "DJ и звук"), ("games", "O'yinlar, sovg'alar", "Игры, призы"),
            ("ceremony", "Nikoh marosimi", "Церемония"), ("meeting", "Oldindan uchrashuv", "Встреча заранее"))),
        attr("videos", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "singer": [
        attr("genres", "multiselect", "Janrlar", "Жанры", options=MUSIC_GENRES, required=True, filterable=True),
        attr("languages", "multiselect", "Qo'shiq tillari", "Языки песен", options=LANGUAGES, filterable=True),
        attr("performance", "select", "Ijro turi", "Формат исполнения", filterable=True, options=opts(
            ("live", "Jonli (musiqachilar bilan)", "Вживую с музыкантами"), ("minus", "Minus fonogramma ostida", "Под минусовку"),
            ("both", "Ikkalasi ham", "Оба варианта"))),
        attr("set_minutes", "number", "Bitta chiqish davomiyligi", "Длительность выступления", unit=MINUTES),
        attr("with_band", "bool", "O'z musiqachilari bor", "Есть свои музыканты"),
        attr("repertoire", "text", "Repertuar (mashhur qo'shiqlar)", "Репертуар (известные песни)",
             hint=("Har qatorda bitta qo'shiq", "По одной песне в строке")),
        attr("videos", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "cover_band": [
        attr("instruments", "multiselect", "Cholg'ular", "Инструменты", filterable=True, options=opts(
            ("doira", "Doira", "Дойра"), ("karnay", "Karnay-surnay", "Карнай-сурнай"), ("rubob", "Rubob", "Рубаб"),
            ("dutor", "Dutor", "Дутар"), ("keys", "Sintezator", "Синтезатор"), ("guitar", "Gitara", "Гитара"),
            ("sax", "Saksafon", "Саксофон"), ("violin", "Skripka", "Скрипка"), ("drums", "Baraban", "Барабаны"))),
        attr("members", "number", "Guruh a'zolari", "Состав", unit=PEOPLE),
        attr("genres", "multiselect", "Janrlar", "Жанры", options=MUSIC_GENRES, filterable=True),
        attr("own_sound", "bool", "O'z ovoz uskunasi bor", "Своя аппаратура"),
        attr("videos", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "dj": [
        attr("equipment", "multiselect", "Uskunalar", "Оборудование", filterable=True, options=opts(
            ("sound", "Ovoz tizimi", "Акустика"), ("light", "Yorug'lik", "Свет"), ("laser", "Lazer", "Лазер"),
            ("smoke", "Tutun mashinasi", "Дым-машина"), ("led", "LED ekran", "LED-экран"), ("mics", "Simsiz mikrofonlar", "Радиомикрофоны"))),
        attr("max_guests", "number", "Ovoz necha mehmonga yetadi", "Звук рассчитан на", unit=PEOPLE),
        attr("genres", "multiselect", "Musiqa", "Музыка", options=MUSIC_GENRES),
        attr("mc", "bool", "Boshlovchilik ham qiladi", "Может вести программу"),
        attr("videos", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "show_program": [
        attr("show_types", "multiselect", "Shou turlari", "Виды шоу", required=True, filterable=True, options=opts(
            ("dance", "Raqs", "Танцы"), ("fire", "Olov shousi", "Огненное шоу"), ("magic", "Sehrgar", "Фокусник"),
            ("acrobat", "Akrobatika", "Акробатика"), ("sand", "Qum animatsiyasi", "Песочное шоу"),
            ("kids", "Bolalar animatorlari", "Детские аниматоры"), ("national", "Milliy raqs", "Национальные танцы"))),
        attr("duration", "number", "Davomiyligi", "Длительность", unit=MINUTES),
        attr("performers", "number", "Ijrochilar soni", "Количество артистов", unit=PEOPLE),
        attr("videos", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "choreographer": [
        attr("dance_styles", "multiselect", "Raqs uslublari", "Стили", filterable=True, options=opts(
            ("waltz", "Vals", "Вальс"), ("national", "Milliy raqs", "Национальный"), ("modern", "Zamonaviy", "Современный"),
            ("tango", "Tango", "Танго"), ("latino", "Lotin", "Латино"), ("flashmob", "Flesh-mob", "Флешмоб"))),
        attr("lessons", "number", "Darslar soni (paketda)", "Занятий в пакете", unit=("ta", "шт.")),
        attr("studio", "bool", "O'z zali bor", "Есть свой зал"),
        attr("videos", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "photographer": [
        attr("styles", "multiselect", "Suratga olish uslubi", "Стиль съёмки", required=True, filterable=True, options=opts(
            ("reportage", "Reportaj", "Репортаж"), ("classic", "Klassik", "Классика"), ("fashion", "Fashion", "Fashion"),
            ("cinematic", "Kino uslubida", "Кинематографичный"), ("documentary", "Hujjatli", "Документальный"))),
        attr("delivery_days", "number", "Tayyor suratlar", "Срок сдачи", unit=DAYS, filterable=True),
        attr("photos_count", "number", "To'y kuni suratlar soni", "Количество фото за день", unit=("ta", "шт.")),
        attr("extras", "multiselect", "Qo'shimcha", "Дополнительно", filterable=True, options=opts(
            ("album", "Fotoalbom", "Фотоальбом"), ("love_story", "Love-story", "Love-story"), ("drone", "Dron", "Дрон"),
            ("second", "Ikkinchi fotograf", "Второй фотограф"), ("prints", "Bosma suratlar", "Печать фото"))),
        attr("portfolio_links", "links", "Portfolio havolalari", "Ссылки на портфолио", hint=VIDEOS_HINT),
    ],
    "videographer": [
        attr("formats", "multiselect", "Formatlar", "Форматы", required=True, filterable=True, options=opts(
            ("film", "To'liq film", "Полный фильм"), ("clip", "Klip", "Клип"), ("sde", "To'y kuni montaj", "Монтаж в день свадьбы"),
            ("4k", "4K", "4K"), ("drone", "Dron", "Дрон"), ("live", "Jonli efir", "Прямая трансляция"))),
        attr("delivery_days", "number", "Tayyor video", "Срок сдачи", unit=DAYS, filterable=True),
        attr("cameras", "number", "Kameralar soni", "Количество камер", unit=("ta", "шт.")),
        attr("portfolio_links", "links", *VIDEOS, hint=VIDEOS_HINT),
    ],
    "reelsmaker": [
        attr("platforms", "multiselect", "Platformalar", "Платформы", filterable=True, options=opts(
            ("instagram", "Instagram", "Instagram"), ("tiktok", "TikTok", "TikTok"), ("youtube", "YouTube Shorts", "YouTube Shorts"))),
        attr("delivery_hours", "number", "Tayyor bo'ladi", "Готово через", unit=("soat", "ч.")),
        attr("device", "select", "Qurilma", "Техника", options=opts(
            ("iphone", "iPhone", "iPhone"), ("camera", "Kamera", "Камера"), ("both", "Ikkalasi", "Оба"))),
        attr("portfolio_links", "links", "Namunalar", "Примеры работ", hint=VIDEOS_HINT),
    ],
    "stylist": [
        attr("services", "multiselect", "Xizmatlar", "Услуги", required=True, filterable=True, options=opts(
            ("makeup", "Makiyaj", "Макияж"), ("hair", "Soch turmagi", "Причёска"), ("nails", "Manikyur", "Маникюр"),
            ("brows", "Qosh", "Брови"), ("lashes", "Kiprik", "Ресницы"), ("henna", "Xina", "Хна"))),
        attr("trial", "bool", "Sinov makiyaji", "Пробный макияж", filterable=True),
        attr("cosmetics", "text", "Kosmetika brendlari", "Бренды косметики"),
        attr("people_per_day", "number", "Bir kunda necha kishiga", "Человек за день", unit=PEOPLE),
    ],
    "dress": [
        attr("offer", "multiselect", "Qanday", "Формат", required=True, filterable=True, options=opts(
            ("sale", "Sotuv", "Продажа"), ("rent", "Ijara", "Прокат"), ("tailoring", "Buyurtma bo'yicha tikish", "Пошив"))),
        attr("sizes", "multiselect", "O'lchamlar", "Размеры", options=opts(
            ("xs", "XS", "XS"), ("s", "S", "S"), ("m", "M", "M"), ("l", "L", "L"), ("xl", "XL", "XL"), ("xxl", "XXL+", "XXL+"))),
        attr("fitting", "bool", "Tikib moslash bepul", "Бесплатная подгонка"),
        attr("silhouette", "select", "Silueti", "Силуэт", scope="service", options=opts(
            ("a_line", "A-silueti", "А-силуэт"), ("mermaid", "Baliqcha", "Русалка"), ("ball", "Pishmon", "Пышное"),
            ("straight", "To'g'ri", "Прямое"), ("national", "Milliy", "Национальное"))),
        attr("color", "select", "Rangi", "Цвет", scope="service", options=opts(
            ("white", "Oq", "Белый"), ("ivory", "Sut rang", "Айвори"), ("champagne", "Shampan", "Шампань"), ("other", "Boshqa", "Другой"))),
    ],
    "suit": [
        attr("offer", "multiselect", "Qanday", "Формат", required=True, filterable=True, options=opts(
            ("sale", "Sotuv", "Продажа"), ("rent", "Ijara", "Прокат"), ("tailoring", "Buyurtma bo'yicha tikish", "Пошив"))),
        attr("styles", "multiselect", "Uslub", "Стиль", filterable=True, options=opts(
            ("classic", "Klassik kostyum", "Классический костюм"), ("tuxedo", "Smoking", "Смокинг"),
            ("national", "Milliy chopon", "Национальный чапан"))),
        attr("sizes", "text", "O'lchamlar", "Размеры", hint=("Masalan: 44–62", "Например: 44–62")),
    ],
    "decor": [
        attr("styles", "multiselect", "Uslub", "Стиль", filterable=True, options=opts(
            ("classic", "Klassik", "Классика"), ("modern", "Zamonaviy", "Современный"), ("national", "Milliy", "Национальный"),
            ("rustic", "Rustik", "Рустик"), ("minimal", "Minimal", "Минимализм"))),
        attr("flowers", "select", "Gullar", "Цветы", filterable=True, options=opts(
            ("live", "Jonli", "Живые"), ("artificial", "Sun'iy", "Искусственные"), ("both", "Ikkalasi", "Оба"))),
        attr("services", "multiselect", "Nimalar qilinadi", "Что делаем", required=True, options=opts(
            ("arch", "Arka", "Арка"), ("photozone", "Fotozona", "Фотозона"), ("tables", "Stol bezagi", "Столы"),
            ("lighting", "Yoritish", "Освещение"), ("ceiling", "Ship bezagi", "Потолок"), ("bouquet", "Kelin guldastasi", "Букет невесты"),
            ("car", "Mashina bezagi", "Украшение машины"))),
        attr("setup_hours", "number", "O'rnatish vaqti", "Время монтажа", unit=("soat", "ч.")),
    ],
    "confectioner": [
        attr("cake_types", "multiselect", "Tort turlari", "Виды тортов", required=True, filterable=True, options=opts(
            ("tiered", "Ko'p qavatli", "Многоярусный"), ("naked", "Naked", "Naked"), ("mousse", "Muss", "Муссовый"),
            ("bento", "Bento", "Бенто"), ("figure", "Figurali", "С фигурками"), ("cupcakes", "Kapkeyk", "Капкейки"))),
        attr("fillings", "multiselect", "Ichlik", "Начинки", options=opts(
            ("vanilla", "Vanil", "Ваниль"), ("chocolate", "Shokolad", "Шоколад"), ("medovik", "Medovik", "Медовик"),
            ("napoleon", "Napoleon", "Наполеон"), ("fruit", "Mevali", "Фруктовая"), ("pistachio", "Pista", "Фисташка"))),
        attr("tasting", "bool", "Tatib ko'rish mumkin", "Есть дегустация"),
        attr("sugar_free", "bool", "Shakarsiz variant", "Без сахара"),
        attr("tiers", "number", "Qavatlar", "Ярусов", scope="service", unit=("ta", "шт.")),
        attr("servings", "number", "Necha kishiga", "На сколько гостей", scope="service", unit=PEOPLE),
    ],
    "catering": [
        attr("cuisine", "multiselect", "Oshxona", "Кухня", filterable=True, options=opts(
            ("uzbek", "O'zbek", "Узбекская"), ("european", "Yevropa", "Европейская"), ("turkish", "Turk", "Турецкая"),
            ("russian", "Rus", "Русская"))),
        attr("dishes", "multiselect", "Taomlar", "Блюда", required=True, filterable=True, options=opts(
            ("osh", "Nahorgi osh", "Утренний плов"), ("kabob", "Kabob", "Шашлык"), ("salads", "Salatlar", "Салаты"),
            ("soups", "Sho'rva", "Супы"), ("desserts", "Shirinliklar", "Десерты"), ("non", "Non", "Лепёшки"))),
        attr("tableware", "bool", "Idish-tovoq bilan", "С посудой", filterable=True),
        attr("waiters", "bool", "Ofitsiantlar bilan", "С официантами", filterable=True),
        attr("max_portions", "number", "Bir kunda maksimal", "Максимум за день", unit=("porsiya", "порций")),
    ],
    "organizer": [
        attr("services", "multiselect", "Xizmatlar", "Услуги", required=True, options=opts(
            ("full", "To'liq tashkil qilish", "Полная организация"), ("coordination", "To'y kuni koordinatsiya", "Координация"),
            ("vendors", "Mutaxassislarni topish", "Подбор подрядчиков"), ("budget", "Budjet nazorati", "Контроль бюджета"),
            ("concept", "Dizayn konsepsiyasi", "Концепция"))),
        attr("weddings_done", "number", "O'tkazilgan to'ylar", "Проведено свадеб", unit=("ta", "шт.")),
        attr("languages", "multiselect", "Tillar", "Языки", options=LANGUAGES),
    ],
    "invitation": [
        attr("types", "multiselect", "Turlari", "Виды", required=True, filterable=True, options=opts(
            ("printed", "Bosma", "Печатные"), ("electronic", "Elektron", "Электронные"), ("video", "Video-taklifnoma", "Видео"),
            ("box", "Qutili", "В коробке"))),
        attr("production_days", "number", "Tayyorlash muddati", "Срок изготовления", unit=DAYS),
        attr("min_order", "number", "Eng kam buyurtma", "Минимальный заказ", unit=("ta", "шт.")),
    ],
    "cars": [
        attr("fleet_size", "number", "Avtoparkda mashinalar", "Машин в автопарке", unit=("ta", "шт.")),
        attr("with_driver", "bool", "Haydovchi bilan", "С водителем", filterable=True),
        attr("intercity", "bool", "Viloyatlarga ham boradi", "Выезд в регионы", filterable=True),
        attr("brand", "select", "Marka", "Марка", scope="service", required=True, filterable=True, options=opts(
            ("mercedes", "Mercedes-Benz", "Mercedes-Benz"), ("bmw", "BMW", "BMW"), ("lexus", "Lexus", "Lexus"),
            ("toyota", "Toyota", "Toyota"), ("chevrolet", "Chevrolet", "Chevrolet"), ("hyundai", "Hyundai", "Hyundai"),
            ("kia", "Kia", "Kia"), ("limo", "Limuzin", "Лимузин"), ("retro", "Retro mashina", "Ретро-авто"))),
        attr("model", "text", "Model", "Модель", scope="service"),
        attr("color", "select", "Rangi", "Цвет", scope="service", filterable=True, options=opts(
            ("white", "Oq", "Белый"), ("black", "Qora", "Чёрный"), ("silver", "Kumushrang", "Серебристый"),
            ("red", "Qizil", "Красный"), ("other", "Boshqa", "Другой"))),
        attr("seats", "number", "O'rindiqlar", "Мест", scope="service", unit=("ta", "шт."), filterable=True),
        attr("year", "number", "Yili", "Год выпуска", scope="service"),
    ],
    "jewelry": [
        attr("metals", "multiselect", "Metall", "Металл", filterable=True, options=opts(
            ("gold585", "Oltin 585", "Золото 585"), ("gold750", "Oltin 750", "Золото 750"), ("silver", "Kumush", "Серебро"),
            ("platinum", "Platina", "Платина"))),
        attr("stones", "multiselect", "Toshlar", "Камни", options=opts(
            ("diamond", "Olmos", "Бриллиант"), ("cz", "Fianit", "Фианит"), ("pearl", "Marvarid", "Жемчуг"), ("none", "Toshsiz", "Без камней"))),
        attr("engraving", "bool", "O'yib yozish", "Гравировка"),
        attr("custom", "bool", "Buyurtma bo'yicha yasash", "Изготовление на заказ", filterable=True),
    ],
    "travel": [
        attr("destinations", "multiselect", "Yo'nalishlar", "Направления", required=True, filterable=True, options=opts(
            ("turkey", "Turkiya", "Турция"), ("uae", "BAA (Dubay)", "ОАЭ (Дубай)"), ("maldives", "Maldiv", "Мальдивы"),
            ("egypt", "Misr", "Египет"), ("georgia", "Gruziya", "Грузия"), ("bali", "Bali", "Бали"),
            ("malaysia", "Malayziya", "Малайзия"), ("uzbekistan", "O'zbekiston bo'ylab", "По Узбекистану"))),
        attr("services", "multiselect", "Narxga kiradi", "Включено", options=opts(
            ("tickets", "Aviachipta", "Авиабилеты"), ("hotel", "Mehmonxona", "Отель"), ("visa", "Viza", "Виза"),
            ("transfer", "Transfer", "Трансфер"), ("tours", "Ekskursiyalar", "Экскурсии"), ("insurance", "Sug'urta", "Страховка"))),
        attr("nights", "number", "Kechalar", "Ночей", scope="service", unit=("kecha", "ноч.")),
        attr("hotel_stars", "number", "Mehmonxona yulduzi", "Звёзд у отеля", scope="service", unit=("★", "★")),
    ],
}
