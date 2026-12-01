import uuid
from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk
from app.core.types import str_enum


class VendorStatus(StrEnum):
    draft = "draft"
    pending = "pending"
    active = "active"
    rejected = "rejected"
    suspended = "suspended"


class PriceUnit(StrEnum):
    event = "event"
    hour = "hour"
    person = "person"


class Vendor(UUIDPk, Timestamps, Base):
    """Xizmat ko'rsatuvchi. To'yxona ham vendor: `category.kind = 'venue'` + `venue_details`/`venue_halls`."""

    __tablename__ = "vendors"
    __table_args__ = (
        CheckConstraint("price_from IS NULL OR price_from >= 0", name="price_from_nonneg"),
        CheckConstraint("price_to IS NULL OR price_to >= 0", name="price_to_nonneg"),
    )

    owner_user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True)  # MVP: bitta foydalanuvchi — bitta profil
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), index=True)
    slug: Mapped[str] = mapped_column(String(60), unique=True)
    name: Mapped[str] = mapped_column(String(150))
    description_uz: Mapped[str | None] = mapped_column(Text)
    description_ru: Mapped[str | None] = mapped_column(Text)
    region_id: Mapped[int | None] = mapped_column(ForeignKey("regions.id", ondelete="SET NULL"), index=True)
    district_id: Mapped[int | None] = mapped_column(ForeignKey("districts.id", ondelete="SET NULL"))
    address: Mapped[str | None] = mapped_column(String(300))
    lat: Mapped[float | None] = mapped_column(Float)
    lng: Mapped[float | None] = mapped_column(Float)
    phone: Mapped[str | None] = mapped_column(String(20))
    telegram: Mapped[str | None] = mapped_column(String(100))
    instagram: Mapped[str | None] = mapped_column(String(100))
    price_from: Mapped[int | None] = mapped_column(BigInteger)
    price_to: Mapped[int | None] = mapped_column(BigInteger)
    rating_avg: Mapped[float] = mapped_column(Float, default=0)
    rating_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[VendorStatus] = mapped_column(str_enum(VendorStatus), default=VendorStatus.draft, index=True)
    reject_reason: Mapped[str | None] = mapped_column(String(500))
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    is_pro: Mapped[bool] = mapped_column(Boolean, default=False)
    home_visit: Mapped[bool] = mapped_column(Boolean, default=False)
    cover_media_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("media.id", ondelete="SET NULL"))
    view_count: Mapped[int] = mapped_column(Integer, default=0)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class VenueDetail(Base):
    """Faqat to'yxonalar uchun (1:1)."""

    __tablename__ = "venue_details"
    __table_args__ = (
        CheckConstraint("capacity_min IS NULL OR capacity_min >= 0", name="capacity_min_nonneg"),
        CheckConstraint("capacity_max IS NULL OR capacity_max >= 0", name="capacity_max_nonneg"),
    )

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), primary_key=True)
    venue_type_id: Mapped[int | None] = mapped_column(ForeignKey("venue_types.id", ondelete="SET NULL"))
    capacity_min: Mapped[int | None] = mapped_column(Integer)
    capacity_max: Mapped[int | None] = mapped_column(Integer)
    price_per_person_from: Mapped[int | None] = mapped_column(BigInteger)
    parking_slots: Mapped[int | None] = mapped_column(Integer)


class VenueHall(UUIDPk, Base):
    __tablename__ = "venue_halls"

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    capacity_min: Mapped[int | None] = mapped_column(Integer)
    capacity_max: Mapped[int | None] = mapped_column(Integer)
    price_per_person: Mapped[int | None] = mapped_column(BigInteger)
    sort: Mapped[int] = mapped_column(Integer, default=0)


class VendorFeature(Base):
    __tablename__ = "vendor_features"

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), primary_key=True)
    feature_id: Mapped[int] = mapped_column(ForeignKey("features.id", ondelete="CASCADE"), primary_key=True)


class VendorService(UUIDPk, Base):
    """Xizmat paketi: "Standart paket — 3 000 000 so'm / tadbir"."""

    __tablename__ = "vendor_services"
    __table_args__ = (CheckConstraint("price IS NULL OR price >= 0", name="price_nonneg"),)

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    name_uz: Mapped[str] = mapped_column(String(150))
    name_ru: Mapped[str | None] = mapped_column(String(150))
    description_uz: Mapped[str | None] = mapped_column(Text)
    description_ru: Mapped[str | None] = mapped_column(Text)
    price: Mapped[int | None] = mapped_column(BigInteger)
    price_unit: Mapped[PriceUnit] = mapped_column(str_enum(PriceUnit), default=PriceUnit.event)
    sort: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class VendorPortfolio(UUIDPk, Base):
    __tablename__ = "vendor_portfolio"
    __table_args__ = (UniqueConstraint("vendor_id", "media_id"),)

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    media_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("media.id", ondelete="CASCADE"))
    caption: Mapped[str | None] = mapped_column(String(200))
    sort: Mapped[int] = mapped_column(Integer, default=0)


class VendorBusyDate(Base):
    __tablename__ = "vendor_busy_dates"

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), primary_key=True)
    date: Mapped[date] = mapped_column(Date, primary_key=True)
    note: Mapped[str | None] = mapped_column(String(200))
