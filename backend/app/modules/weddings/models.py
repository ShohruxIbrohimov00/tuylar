import uuid
from datetime import date, datetime, time
from enum import StrEnum

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Time,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk
from app.core.types import str_enum


class Wedding(UUIDPk, Timestamps, Base):
    __tablename__ = "weddings"
    __table_args__ = (
        CheckConstraint("guest_estimate IS NULL OR guest_estimate >= 0", name="guest_estimate_nonneg"),
        CheckConstraint("budget_total IS NULL OR budget_total >= 0", name="budget_total_nonneg"),
    )

    title: Mapped[str | None] = mapped_column(String(200))
    bride_name: Mapped[str] = mapped_column(String(100))
    groom_name: Mapped[str] = mapped_column(String(100))
    # Mahalliy (Asia/Tashkent) sana va vaqt — vaqt zonasi o'zgarsa ham "18:00" o'zgarmaydi
    event_date: Mapped[date | None] = mapped_column(Date)
    event_time: Mapped[time | None] = mapped_column(Time)
    region_id: Mapped[int | None] = mapped_column(ForeignKey("regions.id", ondelete="SET NULL"))
    venue_name: Mapped[str | None] = mapped_column(String(200))
    venue_address: Mapped[str | None] = mapped_column(String(300))
    venue_lat: Mapped[float | None] = mapped_column(Float)
    venue_lng: Mapped[float | None] = mapped_column(Float)
    guest_estimate: Mapped[int | None] = mapped_column(Integer)
    budget_total: Mapped[int | None] = mapped_column(BigInteger)
    locale: Mapped[str] = mapped_column(String(2), default="uz")
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))


class WeddingRole(StrEnum):
    owner = "owner"
    partner = "partner"
    organizer = "organizer"
    viewer = "viewer"


class WeddingMember(Base):
    __tablename__ = "wedding_members"

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True, index=True)
    role: Mapped[WeddingRole] = mapped_column(str_enum(WeddingRole))
    invited_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class WeddingMemberInvite(UUIDPk, Base):
    __tablename__ = "wedding_member_invites"

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), index=True)
    role: Mapped[WeddingRole] = mapped_column(str_enum(WeddingRole))
    phone: Mapped[str | None] = mapped_column(String(13))
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    created_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    accepted_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
