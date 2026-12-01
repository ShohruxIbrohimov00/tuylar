export type InvLocale = "uz" | "ru";

/** Taklifnoma tili toʻy tiliga bogʻliq (tashrif buyuruvchining saytdagi tiliga emas) */
export const INV_TEXTS = {
  uz: {
    days: "kun", hours: "soat", minutes: "daqiqa", seconds: "soniya", started: "Toʻy boshlandi",
    at: "Soat", openMap: "Xaritada ochish", copy: "Nusxa olish", call: "Qoʻngʻiroq qilish",
    rsvpAttending: "Kelaman", rsvpMaybe: "Aniq emas", rsvpDeclined: "Kela olmayman",
    people: "Necha kishi keladi", dietary: "Ovqat boʻyicha izoh", message: "Xabaringiz", send: "Yuborish", sending: "Yuborilmoqda...",
    thanks: "Rahmat! Javobingiz qabul qilindi.", yourAnswer: "Sizning javobingiz", change: "Oʻzgartirish",
    needPersonal: "Javob berish uchun sizga yuborilgan shaxsiy havoladan foydalaning.", closed: "Javob qabul qilish yopilgan.",
    deadline: "Javobni {date} gacha bering.", guestHello: "Hurmatli {name}!", preview: "Koʻrib chiqish rejimi: bu sahifa hali eʼlon qilinmagan.",
    notFound: "Taklifnoma topilmadi yoki hali eʼlon qilinmagan.", error: "Sahifani yuklab boʻlmadi. Birozdan keyin qayta urinib koʻring.", loading: "Yuklanmoqda...",
    music: "Musiqa", attending: "Keladi", declined: "Kelmaydi", maybe: "Aniq emas", watch: "Videoni koʻrish",
    dressColors: "Tavsiya etilgan ranglar",
  },
  ru: {
    days: "дн.", hours: "ч.", minutes: "мин.", seconds: "сек.", started: "Свадьба началась",
    at: "В", openMap: "Открыть на карте", copy: "Копировать", call: "Позвонить",
    rsvpAttending: "Приду", rsvpMaybe: "Пока не знаю", rsvpDeclined: "Не смогу прийти",
    people: "Сколько человек придёт", dietary: "Пожелания по еде", message: "Ваше сообщение", send: "Отправить", sending: "Отправляем...",
    thanks: "Спасибо! Ваш ответ принят.", yourAnswer: "Ваш ответ", change: "Изменить",
    needPersonal: "Чтобы ответить, используйте личную ссылку, которую вам прислали.", closed: "Приём ответов закрыт.",
    deadline: "Ответьте до {date}.", guestHello: "Дорогой(ая) {name}!", preview: "Режим просмотра: страница ещё не опубликована.",
    notFound: "Приглашение не найдено или ещё не опубликовано.", error: "Не удалось загрузить страницу. Попробуйте позже.", loading: "Загрузка...",
    music: "Музыка", attending: "Придёт", declined: "Не придёт", maybe: "Не уверен", watch: "Смотреть видео",
    dressColors: "Рекомендуемые цвета",
  },
} as const;

export type InvTexts = (typeof INV_TEXTS)[InvLocale];
