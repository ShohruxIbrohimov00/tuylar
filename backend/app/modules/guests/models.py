import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk
from app.core.types import str_enum


class GuestSide(StrEnum):
    bride = "bride"
    groom = "groom"
    both = "both"


class InviteStatus(StrEnum):
    not_sent = "not_sent"
    sent = "sent"
    opened = "opened"


class RsvpStatus(StrEnum):
    attending = "attending"
    declined = "declined"
    maybe = "maybe"


class RsvpSource(StrEnum):
    web = "web"
    manual = "manual"
    telegram = "telegram"


class GuestGroup(UUIDPk, Base):
    __tablename__ = "guest_groups"

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    side: Mapped[GuestSide | None] = mapped_column(str_enum(GuestSide))
    sort: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Guest(UUIDPk, Timestamps, Base):
    __tablename__ = "guests"
    __table_args__ = (
        CheckConstraint("max_party_size BETWEEN 1 AND 20", name="party_size_range"),
        Index("ix_guests_wedding_group", "wedding_id", "group_id"),
    )

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"))
    group_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("guest_groups.id", ondelete="SET NULL"))
    full_name: Mapped[str] = mapped_column(String(150))
    phone: Mapped[str | None] = mapped_column(String(13))
    side: Mapped[GuestSide | None] = mapped_column(str_enum(GuestSide))
    # Bu taklifnoma bilan necha kishi kelishi mumkin (o'zi bilan birga)
    max_party_size: Mapped[int] = mapped_column(Integer, default=1)
    # Shaxsiy taklifnoma havolasi uchun tasodifiy token
    invite_token: Mapped[str] = mapped_column(String(43), unique=True)
    invite_status: Mapped[InviteStatus] = mapped_column(str_enum(InviteStatus), default=InviteStatus.not_sent)
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    first_opened_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    note: Mapped[str | None] = mapped_column(Text)


class RsvpResponse(Base):
    __tablename__ = "rsvp_responses"
    __table_args__ = (CheckConstraint("party_size >= 0", name="party_size_nonneg"),)

    guest_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("guests.id", ondelete="CASCADE"), primary_key=True)
    status: Mapped[RsvpStatus] = mapped_column(str_enum(RsvpStatus))
    party_size: Mapped[int] = mapped_column(Integer, default=0)
    dietary_note: Mapped[str | None] = mapped_column(String(300))
    message: Mapped[str | None] = mapped_column(Text)
    source: Mapped[RsvpSource] = mapped_column(str_enum(RsvpSource), default=RsvpSource.web)
    responded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
