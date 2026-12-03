import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import BigInteger, Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk
from app.core.types import str_enum


class UserRole(StrEnum):
    couple = "couple"
    vendor = "vendor"
    moderator = "moderator"
    admin = "admin"


class User(UUIDPk, Timestamps, Base):
    __tablename__ = "users"

    # Telegram orqali ulashilgan (Telegram tasdiqlagan) raqam. Birinchi kirishda bo'sh bo'lishi mumkin.
    phone: Mapped[str | None] = mapped_column(String(16), unique=True)
    name: Mapped[str | None] = mapped_column(String(100))
    email: Mapped[str | None] = mapped_column(String(255))
    avatar_media_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("media.id", ondelete="SET NULL", use_alter=True))
    role: Mapped[UserRole] = mapped_column(str_enum(UserRole), default=UserRole.couple)
    locale: Mapped[str] = mapped_column(String(2), default="uz")
    region_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("regions.id", ondelete="SET NULL"))
    telegram_id: Mapped[int | None] = mapped_column(BigInteger, unique=True)
    telegram_username: Mapped[str | None] = mapped_column(String(64))
    # Xabarnomalarni Telegram'ga yuborish (foydalanuvchi o'chirib qo'yishi mumkin)
    telegram_notify: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    # Foydalanuvchi botni bloklagan — xabar yuborilmaydi (botga qayta yozsa tozalanadi)
    bot_blocked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
