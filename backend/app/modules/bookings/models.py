"""Kelishuv: so'rov ichidagi yozishma va takliflar (sana, vaqt, narx, shartlar).

Taklifni bir tomon beradi, ikkinchi tomon qabul qiladi — shunda bron tasdiqlanadi.
"""

import uuid
from datetime import date, datetime, time
from enum import StrEnum

from sqlalchemy import BigInteger, CheckConstraint, Date, DateTime, ForeignKey, Integer, String, Text, Time, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, UUIDPk
from app.core.types import str_enum
from app.modules.vendors.models import BusySlot


class Party(StrEnum):
    client = "client"
    vendor = "vendor"
    system = "system"


class OfferStatus(StrEnum):
    pending = "pending"  # javob kutilmoqda
    accepted = "accepted"  # qabul qilindi → bron
    declined = "declined"  # rad etildi
    withdrawn = "withdrawn"  # muallif qaytarib oldi yoki yangi taklif berildi
    cancelled = "cancelled"  # bron keyin bekor qilindi


class Offer(UUIDPk, Base):
    __tablename__ = "offers"
    __table_args__ = (
        CheckConstraint("price_total >= 0", name="price_nonneg"),
        CheckConstraint("prepayment IS NULL OR prepayment >= 0", name="prepayment_nonneg"),
        CheckConstraint("author <> 'system'", name="author_party"),
    )

    inquiry_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("inquiries.id", ondelete="CASCADE"), index=True)
    author: Mapped[Party] = mapped_column(str_enum(Party))
    author_user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    event_date: Mapped[date] = mapped_column(Date)
    slot: Mapped[BusySlot | None] = mapped_column(str_enum(BusySlot))
    start_time: Mapped[time | None] = mapped_column(Time)
    service_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("vendor_services.id", ondelete="SET NULL"))
    title: Mapped[str] = mapped_column(String(200))
    quantity: Mapped[int | None] = mapped_column(Integer)  # soat / dona / kishi
    price_total: Mapped[int] = mapped_column(BigInteger)
    prepayment: Mapped[int | None] = mapped_column(BigInteger)
    terms: Mapped[str | None] = mapped_column(Text)
    details: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")
    valid_until: Mapped[date | None] = mapped_column(Date)
    status: Mapped[OfferStatus] = mapped_column(str_enum(OfferStatus), default=OfferStatus.pending, index=True)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class InquiryMessage(UUIDPk, Base):
    __tablename__ = "inquiry_messages"

    inquiry_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("inquiries.id", ondelete="CASCADE"), index=True)
    author: Mapped[Party] = mapped_column(str_enum(Party))
    author_user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    text: Mapped[str] = mapped_column(Text)
    # Tizim xabari qaysi hodisa haqida: offer_sent, offer_accepted, offer_declined, offer_withdrawn, booking_cancelled
    event: Mapped[str | None] = mapped_column(String(40))
    offer_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("offers.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
