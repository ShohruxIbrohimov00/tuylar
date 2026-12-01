import re

from app.core.errors import AppError

_UZ = re.compile(r"^\+998\d{9}$")


def normalize_phone(raw: str) -> str:
    """'+998 90 123-45-67', '998901234567', '901234567' → '+998901234567'."""
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) == 9:
        digits = "998" + digits
    phone = "+" + digits
    if not _UZ.match(phone):
        raise AppError("PHONE_INVALID", status_code=422)
    return phone


def mask_phone(phone: str) -> str:
    return phone[:6] + "***" + phone[-2:] if len(phone) > 8 else "***"
