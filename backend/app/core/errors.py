"""Markazlashgan xatolar. Javob formati: {"error": {"code", "message", "details"}}."""

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

log = logging.getLogger("app.errors")

# Kod → {uz, ru}. Kod frontend uchun barqaror, matn ko'rsatish uchun.
MESSAGES: dict[str, dict[str, str]] = {
    "VALIDATION_ERROR": {"uz": "Ma'lumotlar noto'g'ri", "ru": "Некорректные данные"},
    "NOT_AUTHENTICATED": {"uz": "Tizimga kiring", "ru": "Требуется авторизация"},
    "TOKEN_EXPIRED": {"uz": "Sessiya muddati tugadi", "ru": "Сессия истекла"},
    "TOKEN_INVALID": {"uz": "Token yaroqsiz", "ru": "Недействительный токен"},
    "FORBIDDEN": {"uz": "Bu amal uchun ruxsat yo'q", "ru": "Недостаточно прав"},
    "NOT_FOUND": {"uz": "Topilmadi", "ru": "Не найдено"},
    "RATE_LIMITED": {"uz": "Juda ko'p urinish. Birozdan keyin qayta urining", "ru": "Слишком много попыток. Повторите позже"},
    "PHONE_INVALID": {"uz": "Telefon raqam +998XXXXXXXXX formatida bo'lishi kerak", "ru": "Номер должен быть в формате +998XXXXXXXXX"},
    "TELEGRAM_AUTH_INVALID": {"uz": "Telegram ma'lumotlari tasdiqlanmadi. Ilovani qayta oching", "ru": "Не удалось проверить данные Telegram. Откройте приложение заново"},
    "TELEGRAM_NOT_CONFIGURED": {"uz": "Telegram orqali kirish hali sozlanmagan", "ru": "Вход через Telegram ещё не настроен"},
    "LOGIN_REQUEST_INVALID": {"uz": "Kirish so'rovi topilmadi yoki muddati tugagan", "ru": "Запрос на вход не найден или истёк"},
    "PHONE_REQUIRED": {"uz": "Avval Telegram orqali telefon raqamingizni ulashing", "ru": "Сначала поделитесь номером телефона в Telegram"},
    "USER_BLOCKED": {"uz": "Akkaunt bloklangan", "ru": "Аккаунт заблокирован"},
    "CONFLICT": {"uz": "Ziddiyat", "ru": "Конфликт"},
    "SLUG_TAKEN": {"uz": "Bu manzil band", "ru": "Этот адрес занят"},
    "SLUG_INVALID": {"uz": "Manzil faqat lotin harflari, raqam va '-' dan iborat bo'lishi kerak", "ru": "Адрес может содержать только латиницу, цифры и '-'"},
    "INVITE_INVALID": {"uz": "Taklif havolasi yaroqsiz yoki muddati tugagan", "ru": "Ссылка приглашения недействительна"},
    "ALREADY_MEMBER": {"uz": "Siz allaqachon bu loyiha a'zosisiz", "ru": "Вы уже участник проекта"},
    "OWNER_REQUIRED": {"uz": "Loyihada kamida bitta egasi bo'lishi kerak", "ru": "В проекте должен остаться владелец"},
    "INVITATION_NOT_PUBLISHED": {"uz": "Taklifnoma nashr qilinmagan", "ru": "Приглашение не опубликовано"},
    "INVITATION_EXISTS": {"uz": "Bu to'y uchun taklifnoma allaqachon bor", "ru": "Приглашение уже создано"},
    "RSVP_CLOSED": {"uz": "Javob qabul qilish yopilgan", "ru": "Приём ответов закрыт"},
    "PARTY_SIZE_INVALID": {"uz": "Kishilar soni ruxsat etilganidan ko'p", "ru": "Превышено количество гостей"},
    "MEDIA_INVALID": {"uz": "Fayl turi yoki hajmi mos emas", "ru": "Недопустимый тип или размер файла"},
    "MEDIA_NOT_UPLOADED": {"uz": "Fayl hali yuklanmagan", "ru": "Файл ещё не загружен"},
    "IMPORT_INVALID": {"uz": "Faylni o'qib bo'lmadi", "ru": "Не удалось прочитать файл"},
    "VENDOR_NOT_FOUND": {"uz": "Xizmat ko'rsatuvchi topilmadi", "ru": "Исполнитель не найден"},
    "VENDOR_EXISTS": {"uz": "Sizda allaqachon profil bor", "ru": "У вас уже есть профиль"},
    "VENDOR_INCOMPLETE": {"uz": "Profil to'liq emas: majburiy maydonlarni to'ldiring", "ru": "Профиль заполнен не полностью"},
    "VENDOR_STATUS_INVALID": {"uz": "Profil holati bu amalga mos emas", "ru": "Статус профиля не позволяет это действие"},
    "NOT_A_VENUE": {"uz": "Bu amal faqat to'yxonalar uchun", "ru": "Действие доступно только для площадок"},
    "LIMIT_REACHED": {"uz": "Chegaraga yetildi", "ru": "Достигнут лимит"},
    "CANNOT_REVIEW_OWN": {"uz": "O'z profilingizga sharh yoza olmaysiz", "ru": "Нельзя оставить отзыв на свой профиль"},
    "REVIEW_EXISTS": {"uz": "Siz bu xizmatga allaqachon sharh yozgansiz", "ru": "Вы уже оставили отзыв"},
    "CANNOT_MODIFY_SELF": {"uz": "O'z akkauntingizni bu yerda o'zgartirib bo'lmaydi", "ru": "Нельзя изменить собственный аккаунт"},
    "VENDOR_ALREADY_ADDED": {"uz": "Bu mutaxassis ro'yxatingizda allaqachon bor", "ru": "Этот исполнитель уже в вашем списке"},
    "ATTRIBUTE_EXISTS": {"uz": "Bunday kalitli xususiyat bor", "ru": "Характеристика с таким ключом уже есть"},
    "INQUIRY_ANONYMOUS": {"uz": "Mijoz ro'yxatdan o'tmagan — u bilan telefon orqali bog'laning", "ru": "Клиент не зарегистрирован — свяжитесь по телефону"},
    "INQUIRY_CLOSED": {"uz": "Bu kelishuv yopilgan", "ru": "Эта переписка закрыта"},
    "SLOT_BUSY": {"uz": "Bu kun va vaqt allaqachon band", "ru": "Эта дата и время уже заняты"},
    "OFFER_NOT_PENDING": {"uz": "Bu taklif endi amalda emas", "ru": "Это предложение уже неактуально"},
    "OFFER_OWN": {"uz": "O'z taklifingizni qabul qila olmaysiz — ikkinchi tomon tasdiqlaydi", "ru": "Своё предложение подтверждает другая сторона"},
    "OFFER_NOT_OWN": {"uz": "Faqat o'z taklifingizni qaytarib olishingiz mumkin", "ru": "Отозвать можно только своё предложение"},
    "OFFER_EXPIRED": {"uz": "Taklif muddati o'tgan", "ru": "Срок предложения истёк"},
    "CATEGORY_IN_USE": {"uz": "Bu bo'limda mutaxassislar bor — avval o'chirib qo'yish (faolsizlantirish) mumkin", "ru": "В этом разделе есть исполнители — можно только отключить"},
    "TASK_AUTO": {"uz": "Bu ish saytdagi amal bajarilganda o'zi belgilanadi", "ru": "Эта задача отмечается автоматически, когда действие выполнено в приложении"},
    "INTERNAL_ERROR": {"uz": "Server xatosi", "ru": "Ошибка сервера"},
}


class AppError(Exception):
    status_code = 400
    code = "BAD_REQUEST"

    def __init__(self, code: str | None = None, message: str | None = None,
                 details: Any = None, status_code: int | None = None):
        self.code = code or self.code
        self.message = message
        self.details = details
        if status_code:
            self.status_code = status_code
        super().__init__(self.code)


class NotFound(AppError):
    status_code = 404
    code = "NOT_FOUND"


class Unauthorized(AppError):
    status_code = 401
    code = "NOT_AUTHENTICATED"


class Forbidden(AppError):
    status_code = 403
    code = "FORBIDDEN"


class Conflict(AppError):
    status_code = 409
    code = "CONFLICT"


class RateLimited(AppError):
    status_code = 429
    code = "RATE_LIMITED"


def _locale(request: Request) -> str:
    lang = request.headers.get("accept-language", "uz").lower()
    return "ru" if lang.startswith("ru") else "uz"


def _body(request: Request, code: str, message: str | None, details: Any = None) -> dict:
    text = message or MESSAGES.get(code, {}).get(_locale(request)) or code
    return {"error": {"code": code, "message": text, "details": details}}


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app_error(request: Request, exc: AppError):
        headers = {"Retry-After": str(exc.details.get("retryAfter"))} if (
            isinstance(exc, RateLimited) and isinstance(exc.details, dict) and exc.details.get("retryAfter")
        ) else None
        return JSONResponse(_body(request, exc.code, exc.message, exc.details), exc.status_code, headers=headers)

    @app.exception_handler(RequestValidationError)
    async def _validation(request: Request, exc: RequestValidationError):
        details = [
            {"field": ".".join(str(p) for p in e["loc"] if p not in ("body", "query", "path")),
             "message": e["msg"], "type": e["type"]}
            for e in exc.errors()
        ]
        return JSONResponse(_body(request, "VALIDATION_ERROR", None, details), 422)

    @app.exception_handler(StarletteHTTPException)
    async def _http(request: Request, exc: StarletteHTTPException):
        code = {401: "NOT_AUTHENTICATED", 403: "FORBIDDEN", 404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}.get(
            exc.status_code, "HTTP_ERROR")
        message = None if code != "HTTP_ERROR" else str(exc.detail)
        return JSONResponse(_body(request, code, message), exc.status_code)

    @app.exception_handler(Exception)
    async def _unhandled(request: Request, exc: Exception):
        log.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(_body(request, "INTERNAL_ERROR", None), 500)
