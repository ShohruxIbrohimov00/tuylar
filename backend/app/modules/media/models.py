import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import BigInteger, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, UUIDPk
from app.core.types import str_enum


class MediaKind(StrEnum):
    image = "image"
    audio = "audio"


class MediaStatus(StrEnum):
    pending = "pending"
    ready = "ready"
    failed = "failed"


class Media(UUIDPk, Base):
    __tablename__ = "media"

    owner_user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    storage_key: Mapped[str] = mapped_column(String(300), unique=True)
    kind: Mapped[MediaKind] = mapped_column(str_enum(MediaKind))
    mime: Mapped[str] = mapped_column(String(100))
    size_bytes: Mapped[int | None] = mapped_column(BigInteger)
    width: Mapped[int | None] = mapped_column(Integer)
    height: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[MediaStatus] = mapped_column(str_enum(MediaStatus), default=MediaStatus.pending)
    # {"thumb": "key", "medium": "key"}
    variants: Mapped[dict] = mapped_column(JSONB, default=dict)
    original_name: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
