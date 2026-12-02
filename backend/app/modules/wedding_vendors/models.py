import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import DateTime, ForeignKey, Index, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, UUIDPk
from app.core.types import str_enum


class WeddingVendorStatus(StrEnum):
    considering = "considering"
    booked = "booked"
    paid = "paid"


class WeddingVendor(UUIDPk, Base):
    """To'y uchun tanlangan mutaxassis: katalogdagi vendor yoki qo'lda yozilgan kontakt."""

    __tablename__ = "wedding_vendors"
    __table_args__ = (
        UniqueConstraint("wedding_id", "vendor_id"),
        Index("ix_wedding_vendors_wedding", "wedding_id", "status"),
    )

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"))
    vendor_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("vendors.id", ondelete="SET NULL"))
    category_id: Mapped[int | None] = mapped_column(ForeignKey("categories.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(150))
    phone: Mapped[str | None] = mapped_column(String(20))
    status: Mapped[WeddingVendorStatus] = mapped_column(
        str_enum(WeddingVendorStatus), default=WeddingVendorStatus.considering)
    note: Mapped[str | None] = mapped_column(Text)
    # Budjetdagi bog'langan xarajat (budjetga qo'shilgan bo'lsa)
    expense_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("expenses.id", ondelete="SET NULL"))
    # Sayt orqali tasdiqlangan bron (qabul qilingan taklif): sana, vaqt, narx shu yerdan
    booking_offer_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("offers.id", ondelete="SET NULL"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
