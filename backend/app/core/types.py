from datetime import date, datetime
from enum import StrEnum
from zoneinfo import ZoneInfo

from sqlalchemy import Enum as SAEnum

from app.core.config import settings

TZ = ZoneInfo(settings.TIMEZONE)


def str_enum(enum_cls: type[StrEnum], length: int = 20) -> SAEnum:
    """PostgreSQL enum o'rniga VARCHAR + CHECK: migratsiyada qiymat qo'shish oson."""
    return SAEnum(
        enum_cls,
        name=enum_cls.__name__.lower(),
        native_enum=False,
        create_constraint=True,
        length=length,
        values_callable=lambda e: [m.value for m in e],
        validate_strings=True,
    )


def local_now() -> datetime:
    return datetime.now(TZ)


def local_today() -> date:
    return local_now().date()
