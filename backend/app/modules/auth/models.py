import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, UUIDPk
from app.core.types import str_enum


class LoginRequestStatus(StrEnum):
    pending = "pending"
    confirmed = "confirmed"
    rejected = "rejected"
    used = "used"


class TelegramLoginRequest(UUIDPk, Base):
    """Brauzerdan kirish: sayt so'rov yaratadi → bot havolasi (start token) → foydalanuvchi botda tasdiqlaydi →
    sayt (poll secret bilan) tokenlarni oladi. Ikkala sir ham faqat hash ko'rinishida saqlanadi."""

    __tablename__ = "telegram_login_requests"

    start_token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    poll_secret_hash: Mapped[str] = mapped_column(String(64))
    status: Mapped[LoginRequestStatus] = mapped_column(str_enum(LoginRequestStatus), default=LoginRequestStatus.pending)
    # Botda havolani ochgan foydalanuvchi — faqat u tasdiqlay oladi
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ip_hash: Mapped[str | None] = mapped_column(String(32))
    user_agent: Mapped[str | None] = mapped_column(String(255))
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class RefreshToken(UUIDPk, Base):
    __tablename__ = "refresh_tokens"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    # Bitta login'dan kelib chiqqan barcha tokenlar bitta "oila" — o'g'irlik aniqlansa hammasi bekor
    family_id: Mapped[uuid.UUID] = mapped_column(index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    user_agent: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
