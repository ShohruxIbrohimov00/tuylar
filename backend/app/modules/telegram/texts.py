# ruff: noqa: E501
"""Bot matnlari (o'zbek va rus). HTML parse_mode: foydalanuvchi matni doim `esc()` bilan."""

from html import escape

T: dict[str, dict[str, str]] = {
    # Menyu tugmalari (pastki klaviatura). Matn bo'yicha aniqlanadi — ikkala tilda ham.
    "btn.wedding": {"uz": "🎉 Toʻyim", "ru": "🎉 Моя свадьба"},
    "btn.tasks": {"uz": "✅ Ishlar", "ru": "✅ Задачи"},
    "btn.catalog": {"uz": "🔍 Mutaxassislar", "ru": "🔍 Специалисты"},
    "btn.deals": {"uz": "💬 Kelishuvlar", "ru": "💬 Переписки"},
    "btn.settings": {"uz": "⚙️ Sozlamalar", "ru": "⚙️ Настройки"},
    "btn.inquiries": {"uz": "📥 Soʻrovlar", "ru": "📥 Заявки"},
    "btn.busy": {"uz": "📅 Band kunlar", "ru": "📅 Занятые дни"},
    "btn.stats": {"uz": "📊 Statistika", "ru": "📊 Статистика"},
    "btn.cabinet": {"uz": "🏪 Kabinet", "ru": "🏪 Кабинет"},
    "btn.moderation": {"uz": "🛡 Moderatsiya", "ru": "🛡 Модерация"},
    "btn.share_phone": {"uz": "📱 Raqamni ulashish", "ru": "📱 Поделиться номером"},
    "btn.open_site": {"uz": "🌐 Ilovani ochish", "ru": "🌐 Открыть приложение"},
    "btn.open": {"uz": "📄 Ochish", "ru": "📄 Открыть"},
    "btn.reply": {"uz": "✍️ Javob yozish", "ru": "✍️ Ответить"},
    "btn.make_offer": {"uz": "💰 Taklif berish", "ru": "💰 Сделать предложение"},
    "btn.accept": {"uz": "✅ Qabul qilish", "ru": "✅ Принять"},
    "btn.decline": {"uz": "❌ Rad etish", "ru": "❌ Отклонить"},
    "btn.approve": {"uz": "✅ Tasdiqlash", "ru": "✅ Одобрить"},
    "btn.reject": {"uz": "❌ Rad etish", "ru": "❌ Отклонить"},
    "btn.login_yes": {"uz": "✅ Ha, men kiryapman", "ru": "✅ Да, это я"},
    "btn.login_no": {"uz": "❌ Yoʻq, men emas", "ru": "❌ Нет, не я"},
    "btn.guests": {"uz": "👥 Mehmonlar", "ru": "👥 Гости"},
    "btn.all_tasks": {"uz": "📋 Barcha ishlar", "ru": "📋 Все задачи"},
    "btn.create_wedding": {"uz": "➕ Toʻy yaratish", "ru": "➕ Создать свадьбу"},
    "btn.notify_on": {"uz": "🔔 Xabarnomalar: yoqilgan", "ru": "🔔 Уведомления: включены"},
    "btn.notify_off": {"uz": "🔕 Xabarnomalar: oʻchirilgan", "ru": "🔕 Уведомления: выключены"},
    "btn.lang": {"uz": "🇺🇿 Oʻzbekcha", "ru": "🇷🇺 Русский"},
    "btn.cancel": {"uz": "Bekor qilish", "ru": "Отмена"},
    "btn.do": {"uz": "▶️", "ru": "▶️"},
    "btn.admin": {"uz": "🛡 Admin panel", "ru": "🛡 Админ-панель"},
    "btn.busy_edit": {"uz": "📅 Kalendarni ochish", "ru": "📅 Открыть календарь"},

    # Kirish va telefon
    "welcome": {
        "uz": "Assalomu alaykum, <b>{name}</b>! 👋\n\n<b>Tuylar.uz</b> — toʻyni bir joyda rejalashtirish: toʻyxona va "
              "mutaxassislarni tanlash, kelishish, budjet, mehmonlar va taklifnoma.\n\nPastdagi menyudan foydalaning "
              "yoki ilovani oching.",
        "ru": "Здравствуйте, <b>{name}</b>! 👋\n\n<b>Tuylar.uz</b> — вся подготовка к свадьбе в одном месте: выбор "
              "площадки и специалистов, договорённости, бюджет, гости и приглашение.\n\nПользуйтесь меню ниже "
              "или откройте приложение.",
    },
    "ask_phone": {
        "uz": "📱 Davom etish uchun telefon raqamingizni ulashing — pastdagi <b>«Raqamni ulashish»</b> tugmasini bosing.\n"
              "Raqam Telegram orqali tasdiqlanadi, SMS kerak emas. U faqat siz bilan kelishgan mutaxassislarga koʻrinadi.",
        "ru": "📱 Чтобы продолжить, поделитесь номером телефона — нажмите кнопку <b>«Поделиться номером»</b> внизу.\n"
              "Номер подтверждается через Telegram, SMS не нужно. Его видят только специалисты, с которыми вы договариваетесь.",
    },
    "phone_saved": {"uz": "✅ Rahmat! Raqamingiz saqlandi: <b>{phone}</b>", "ru": "✅ Спасибо! Номер сохранён: <b>{phone}</b>"},
    "phone_already": {"uz": "Raqamingiz ulangan: <b>{phone}</b>", "ru": "Ваш номер уже привязан: <b>{phone}</b>"},
    "phone_not_own": {"uz": "Faqat oʻz raqamingizni tugma orqali ulashing.", "ru": "Поделитесь своим номером через кнопку."},
    "phone_taken": {
        "uz": "Bu raqam boshqa akkauntga bogʻlangan. Yordam uchun administratorga yozing.",
        "ru": "Этот номер привязан к другому аккаунту. Обратитесь к администратору.",
    },
    "login_confirm": {
        "uz": "🔐 <b>Saytga kirish</b>\n\nKimdir sizning akkauntingiz bilan saytga kirmoqchi.\n{device}\n\n"
              "Agar bu siz boʻlsangiz — tasdiqlang. Boshqa birov havola yuborgan boʻlsa, <b>bosmang</b>.",
        "ru": "🔐 <b>Вход на сайт</b>\n\nКто-то хочет войти на сайт с вашим аккаунтом.\n{device}\n\n"
              "Если это вы — подтвердите. Если ссылку прислал кто-то другой — <b>не нажимайте</b>.",
    },
    "login_device": {"uz": "Qurilma: {ua}", "ru": "Устройство: {ua}"},
    "login_ok": {"uz": "✅ Kirish tasdiqlandi. Saytga qayting — u oʻzi ochiladi.", "ru": "✅ Вход подтверждён. Вернитесь на сайт — он откроется сам."},
    "login_no": {"uz": "❌ Kirish rad etildi.", "ru": "❌ Вход отклонён."},
    "login_expired": {"uz": "Bu havola eskirgan. Saytda «Telegram orqali kirish»ni qayta bosing.", "ru": "Ссылка устарела. Нажмите «Войти через Telegram» на сайте ещё раз."},
    "blocked": {"uz": "Akkauntingiz bloklangan.", "ru": "Ваш аккаунт заблокирован."},
    "help": {
        "uz": "Pastdagi menyudan boʻlim tanlang yoki ilovani oching. Menyu yoʻqolsa — /menu",
        "ru": "Выберите раздел в меню ниже или откройте приложение. Если меню пропало — /menu",
    },
    "cancelled": {"uz": "Bekor qilindi.", "ru": "Отменено."},
    "error": {"uz": "Xatolik: {msg}", "ru": "Ошибка: {msg}"},
    "no_access": {"uz": "Bu amal uchun ruxsat yoʻq.", "ru": "Нет доступа."},

    # Toʻy va ishlar
    "no_wedding": {"uz": "Sizda hali toʻy loyihasi yoʻq. Uni ilovada yarating — 1 daqiqa.", "ru": "У вас пока нет свадьбы. Создайте её в приложении — это минута."},
    "wedding_card": {
        "uz": "💍 <b>{names}</b>\n📅 {date}{days}\n\n💰 Budjet: {spent} / {budget}\n✅ Ishlar: {done}/{total}{overdue}\n"
              "👥 Mehmonlar: {attending} keladi, {invited} taklif qilingan",
        "ru": "💍 <b>{names}</b>\n📅 {date}{days}\n\n💰 Бюджет: {spent} / {budget}\n✅ Задачи: {done}/{total}{overdue}\n"
              "👥 Гости: придут {attending}, приглашено {invited}",
    },
    "days_left": {"uz": " — {n} kun qoldi", "ru": " — осталось {n} дн."},
    "today": {"uz": " — bugun! 🎉", "ru": " — сегодня! 🎉"},
    "overdue": {"uz": " (⚠️ {n} ta kechikkan)", "ru": " (⚠️ просрочено: {n})"},
    "no_date": {"uz": "sana belgilanmagan", "ru": "дата не выбрана"},
    "not_set": {"uz": "belgilanmagan", "ru": "не задан"},
    "tasks_head": {"uz": "✅ <b>Navbatdagi ishlar</b> — {names}\nHar bir ish ilovada bajariladi va oʻzi belgilanadi.\n", "ru": "✅ <b>Ближайшие задачи</b> — {names}\nКаждая задача выполняется в приложении и отмечается сама.\n"},
    "tasks_none": {"uz": "🎉 Barcha ishlar bajarilgan!", "ru": "🎉 Все задачи выполнены!"},
    "task_line": {"uz": "{icon} {title}{due}", "ru": "{icon} {title}{due}"},
    "task_due": {"uz": " — {date}", "ru": " — {date}"},
    "task_stage.none": {"uz": "tanlanmagan", "ru": "не выбрано"},
    "task_stage.inquiry": {"uz": "soʻrov yuborilgan", "ru": "заявка отправлена"},
    "task_stage.offer": {"uz": "taklif keldi", "ru": "есть предложение"},
    "catalog_head": {"uz": "🔍 Qaysi mutaxassis kerak?", "ru": "🔍 Какой специалист нужен?"},

    # Kelishuvlar
    "deals_head": {"uz": "💬 <b>Kelishuvlar</b>", "ru": "💬 <b>Переписки</b>"},
    "deals_none": {"uz": "Hali kelishuvlar yoʻq. Mutaxassis sahifasida «Soʻrov yuborish»ni bosing.", "ru": "Переписок пока нет. Нажмите «Отправить заявку» на странице специалиста."},
    "deal_line": {"uz": "{unread}<b>{name}</b> — {status}", "ru": "{unread}<b>{name}</b> — {status}"},
    "inquiries_head": {"uz": "📥 <b>Ochiq soʻrovlar</b>", "ru": "📥 <b>Открытые заявки</b>"},
    "inquiries_none": {"uz": "Yangi soʻrovlar yoʻq.", "ru": "Новых заявок нет."},
    "status.new": {"uz": "yangi", "ru": "новая"},
    "status.viewed": {"uz": "koʻrildi", "ru": "просмотрена"},
    "status.replied": {"uz": "javob berilgan", "ru": "есть ответ"},
    "status.offered": {"uz": "taklif yuborilgan", "ru": "отправлено предложение"},
    "status.booked": {"uz": "✅ band qilindi", "ru": "✅ забронировано"},
    "status.won": {"uz": "kelishildi", "ru": "договорились"},
    "status.lost": {"uz": "yopilgan", "ru": "закрыта"},
    "status.cancelled": {"uz": "bekor qilingan", "ru": "отменена"},
    "reply_prompt": {"uz": "✍️ <b>{name}</b> uchun javobingizni yozing.\nBekor qilish: /cancel", "ru": "✍️ Напишите ответ для <b>{name}</b>.\nОтмена: /cancel"},
    "reply_sent": {"uz": "✅ Yuborildi.", "ru": "✅ Отправлено."},
    "reason_prompt": {"uz": "Rad etish sababini yozing (mutaxassis uni koʻradi).\nBekor qilish: /cancel", "ru": "Напишите причину отказа (специалист её увидит).\nОтмена: /cancel"},

    # Vendor
    "busy_head": {"uz": "📅 <b>Yaqin 60 kundagi band kunlar</b>", "ru": "📅 <b>Занятые дни на 60 дней</b>"},
    "busy_none": {"uz": "Yaqin 60 kunda band kun yoʻq.", "ru": "В ближайшие 60 дней занятых дней нет."},
    "slot.morning": {"uz": "nahorgi osh", "ru": "утренний плов"},
    "slot.afternoon": {"uz": "abet", "ru": "обед"},
    "slot.evening": {"uz": "kechki", "ru": "вечер"},
    "slot.all": {"uz": "butun kun", "ru": "весь день"},
    "stats": {
        "uz": "📊 <b>{name}</b>\n\n👁 Koʻrishlar: {views}\n❤️ Sevimlilarda: {favs}\n⭐ Reyting: {rating} ({reviews} ta sharh)\n"
              "📥 Soʻrovlar: {inq}\n✅ Band qilingan: {booked}",
        "ru": "📊 <b>{name}</b>\n\n👁 Просмотры: {views}\n❤️ В избранном: {favs}\n⭐ Рейтинг: {rating} (отзывов: {reviews})\n"
              "📥 Заявки: {inq}\n✅ Забронировано: {booked}",
    },
    "no_vendor": {"uz": "Sizda hali biznes profil yoʻq. Uni ilovada oching.", "ru": "У вас нет бизнес-профиля. Создайте его в приложении."},
    "vendor_status.draft": {"uz": "📝 Profil toʻldirilmoqda (katalogda koʻrinmaydi)", "ru": "📝 Профиль заполняется (не виден в каталоге)"},
    "vendor_status.pending": {"uz": "⏳ Moderatsiyada", "ru": "⏳ На модерации"},
    "vendor_status.active": {"uz": "🟢 Katalogda", "ru": "🟢 В каталоге"},
    "vendor_status.rejected": {"uz": "🔴 Rad etilgan", "ru": "🔴 Отклонён"},
    "vendor_status.suspended": {"uz": "⛔ Toʻxtatilgan", "ru": "⛔ Приостановлен"},

    # Moderatsiya
    "mod_head": {"uz": "🛡 <b>Moderatsiya</b>\nTekshiruvdagi profillar: {vendors}\nTekshiruvdagi sharhlar: {reviews}", "ru": "🛡 <b>Модерация</b>\nПрофили на проверке: {vendors}\nОтзывы на проверке: {reviews}"},
    "mod_vendor": {"uz": "🏪 <b>{name}</b>\n{category} · {region}\n{phone}", "ru": "🏪 <b>{name}</b>\n{category} · {region}\n{phone}"},
    "mod_review": {"uz": "⭐ {rating}/5 — <b>{vendor}</b>\n{text}", "ru": "⭐ {rating}/5 — <b>{vendor}</b>\n{text}"},
    "done_approved": {"uz": "✅ Tasdiqlandi", "ru": "✅ Одобрено"},
    "done_rejected": {"uz": "❌ Rad etildi", "ru": "❌ Отклонено"},
    "done_accepted": {"uz": "✅ Qabul qilindi — bron tasdiqlandi", "ru": "✅ Принято — бронь подтверждена"},
    "done_declined": {"uz": "❌ Rad etildi", "ru": "❌ Отклонено"},
    "choose_wedding": {"uz": "Sizda bir nechta toʻy bor — qaysi toʻyga yozilishini ilovada tanlang.", "ru": "У вас несколько свадеб — выберите нужную в приложении."},

    # Sozlamalar
    "settings": {"uz": "⚙️ <b>Sozlamalar</b>\nTelefon: {phone}\nTil: Oʻzbekcha", "ru": "⚙️ <b>Настройки</b>\nТелефон: {phone}\nЯзык: Русский"},
    "lang_changed": {"uz": "Til oʻzgartirildi.", "ru": "Язык изменён."},

    # Xabarnomalar
    "n.inquiry_received": {"uz": "📥 <b>Yangi soʻrov</b>\n\n👤 {name}{details}", "ru": "📥 <b>Новая заявка</b>\n\n👤 {name}{details}"},
    "n.message_received": {"uz": "💬 <b>{sender}</b>:\n{text}", "ru": "💬 <b>{sender}</b>:\n{text}"},
    "n.offer_received": {"uz": "💰 <b>Yangi taklif</b> — {vendor}\n\n{details}", "ru": "💰 <b>Новое предложение</b> — {vendor}\n\n{details}"},
    "n.offer_declined": {"uz": "❌ <b>{vendor}</b>: taklif rad etildi.", "ru": "❌ <b>{vendor}</b>: предложение отклонено."},
    "n.booking_confirmed": {"uz": "🎉 <b>Bron tasdiqlandi!</b>\n{vendor} — {date}\nToʻy budjeti va ishlar oʻzi yangilandi.", "ru": "🎉 <b>Бронь подтверждена!</b>\n{vendor} — {date}\nБюджет и задачи обновлены автоматически."},
    "n.booking_cancelled": {"uz": "⚠️ <b>Bron bekor qilindi</b> — {vendor}{reason}", "ru": "⚠️ <b>Бронь отменена</b> — {vendor}{reason}"},
    "n.rsvp_received": {"uz": "👥 <b>{guest}</b>: {status}", "ru": "👥 <b>{guest}</b>: {status}"},
    "n.member_joined": {"uz": "🤝 <b>{name}</b> toʻy loyihangizga qoʻshildi.", "ru": "🤝 <b>{name}</b> присоединился к вашей свадьбе."},
    "n.vendor_approved": {"uz": "🟢 <b>{name}</b> profili tasdiqlandi va katalogda koʻrinmoqda!", "ru": "🟢 Профиль <b>{name}</b> одобрен и виден в каталоге!"},
    "n.vendor_rejected": {"uz": "🔴 <b>{name}</b> profili rad etildi.{reason}", "ru": "🔴 Профиль <b>{name}</b> отклонён.{reason}"},
    "n.vendor_suspended": {"uz": "⛔ <b>{name}</b> profili toʻxtatildi.{reason}", "ru": "⛔ Профиль <b>{name}</b> приостановлен.{reason}"},
    "n.review_published": {"uz": "⭐ Sizga yangi sharh: {rating}/5", "ru": "⭐ Новый отзыв: {rating}/5"},
    "n.vendor_submitted": {"uz": "🛡 <b>Yangi profil tekshiruvga keldi</b>\n\n", "ru": "🛡 <b>Новый профиль на проверку</b>\n\n"},
    "n.review_submitted": {"uz": "🛡 <b>Yangi sharh tekshiruvga keldi</b>\n\n", "ru": "🛡 <b>Новый отзыв на проверку</b>\n\n"},
    "reason": {"uz": "\nSabab: {reason}", "ru": "\nПричина: {reason}"},
    "rsvp.attending": {"uz": "✅ keladi ({n} kishi)", "ru": "✅ придёт ({n} чел.)"},
    "rsvp.declined": {"uz": "❌ kela olmaydi", "ru": "❌ не придёт"},
    "rsvp.maybe": {"uz": "🤔 hali aniq emas", "ru": "🤔 пока не уверен"},
    "d.date": {"uz": "📅 {v}", "ru": "📅 {v}"},
    "d.guests": {"uz": "👥 {v} mehmon", "ru": "👥 {v} гостей"},
    "d.phone": {"uz": "📞 {v}", "ru": "📞 {v}"},
    "d.price": {"uz": "💵 Narx: {v}", "ru": "💵 Цена: {v}"},
    "d.prepay": {"uz": "💳 Oldindan toʻlov: {v}", "ru": "💳 Предоплата: {v}"},
    "d.valid": {"uz": "⏳ {v} gacha amal qiladi", "ru": "⏳ Действует до {v}"},
    "d.time": {"uz": "🕒 {v}", "ru": "🕒 {v}"},
    "d.qty": {"uz": "🔢 Miqdor: {v}", "ru": "🔢 Количество: {v}"},
    "money": {"uz": "{v} soʻm", "ru": "{v} сум"},

    # Kunlik eslatma
    "daily_head": {"uz": "☀️ <b>Xayrli tong!</b>", "ru": "☀️ <b>Доброе утро!</b>"},
    "daily_wedding": {"uz": "💍 <b>{names}</b>{days}", "ru": "💍 <b>{names}</b>{days}"},
    "daily_overdue": {"uz": "⚠️ Kechikkan ishlar:", "ru": "⚠️ Просроченные задачи:"},
    "daily_soon": {"uz": "📌 Yaqin kunlardagi ishlar:", "ru": "📌 Задачи на ближайшие дни:"},
    "milestone": {
        "uz": "\n⏰ Toʻygacha <b>{n} kun</b> qoldi!",
        "ru": "\n⏰ До свадьбы осталось <b>{n} дн.</b>!",
    },
}

MONTHS = {
    "uz": ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"],
    "ru": ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября",
           "декабря"],
}


def lang(locale: str | None) -> str:
    return "ru" if locale == "ru" else "uz"


def t(locale: str | None, key: str, **kw) -> str:
    text = T[key][lang(locale)]
    return text.format(**kw) if kw else text


def esc(value) -> str:
    return escape(str(value)) if value is not None else ""


def fmt_date(locale: str | None, d) -> str:
    if d is None:
        return ""
    return f"{d.day} {MONTHS[lang(locale)][d.month - 1]} {d.year}"


def fmt_money(locale: str | None, v: int | None) -> str:
    if v is None:
        return "—"
    return t(locale, "money", v=f"{v:,}".replace(",", " "))


def button_key(text: str) -> str | None:
    """Pastki menyu tugmasi matni → amal kaliti (ikkala tilda)."""
    for key, val in T.items():
        if key.startswith("btn.") and text in val.values():
            return key[4:]
    return None
