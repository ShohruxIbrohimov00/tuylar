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
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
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
    piece = "piece"  # dona
    kg = "kg"
    portion = "portion"  # porsiya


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
    team_size: Mapped[int] = mapped_column(Integer, default=1, server_default="1")  # 1 = yakka usta, >1 = jamoa
    lead_time_days: Mapped[int | None] = mapped_column(Integer)  # necha kun oldin buyurtma (mahsulot)
    pickup_available: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    delivery_available: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    delivery_note: Mapped[str | None] = mapped_column(String(300))
    # Bo'limga xos xususiyatlar qiymatlari: {"genres": ["pop"], "languages": ["uz", "ru"]}
    attributes: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")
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
    min_quantity: Mapped[int | None] = mapped_column(Integer)  # min. soat / dona / kg / kishi
    attributes: Mapped[dict] = mapped_column(JSONB, default=dict, server_default="{}")  # xizmatga xos xususiyatlar
    sort: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class VendorPortfolio(UUIDPk, Base):
    __tablename__ = "vendor_portfolio"
    __table_args__ = (UniqueConstraint("vendor_id", "media_id"),)

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    media_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("media.id", ondelete="CASCADE"))
    caption: Mapped[str | None] = mapped_column(String(200))
    sort: Mapped[int] = mapped_column(Integer, default=0)


class VendorDeliveryZone(Base):
    """Yetkazib berish narxi hudud bo'yicha. `district_id` bo'sh = butun viloyat/shahar; `price` bo'sh = kelishiladi."""

    __tablename__ = "vendor_delivery_zones"
    __table_args__ = (
        UniqueConstraint("vendor_id", "region_id", "district_id", name="vendor_region_district"),
        CheckConstraint("price IS NULL OR price >= 0", name="price_nonneg"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    region_id: Mapped[int] = mapped_column(ForeignKey("regions.id", ondelete="CASCADE"))
    district_id: Mapped[int | None] = mapped_column(ForeignKey("districts.id", ondelete="CASCADE"))
    price: Mapped[int | None] = mapped_column(BigInteger)


class BusySlot(StrEnum):
    """Kunning qismi: nahorgi osh (ertalab), abet (kunduzi), kechki (kechqurun)."""

    morning = "morning"
    afternoon = "afternoon"
    evening = "evening"


ALL_SLOTS = tuple(BusySlot)


class VendorBusyDate(Base):
    """Band kun qismi. Butun kun band = 3 ta qator."""

    __tablename__ = "vendor_busy_dates"

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), primary_key=True)
    date: Mapped[date] = mapped_column(Date, primary_key=True)
    slot: Mapped[BusySlot] = mapped_column(str_enum(BusySlot), primary_key=True, default=BusySlot.morning)
    note: Mapped[str | None] = mapped_column(String(200))


class ReviewStatus(StrEnum):
    pending = "pending"
    published = "published"
    rejected = "rejected"


class Review(UUIDPk, Base):
    __tablename__ = "reviews"
    __table_args__ = (
        UniqueConstraint("vendor_id", "author_id"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="rating_range"),
    )

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    author_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    wedding_date: Mapped[date | None] = mapped_column(Date)
    rating: Mapped[int] = mapped_column(Integer)
    text: Mapped[str | None] = mapped_column(Text)
    status: Mapped[ReviewStatus] = mapped_column(str_enum(ReviewStatus), default=ReviewStatus.pending, index=True)
    vendor_reply: Mapped[str | None] = mapped_column(Text)
    replied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Favorite(Base):
    __tablename__ = "favorites"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class InquiryStatus(StrEnum):
    new = "new"
    viewed = "viewed"
    replied = "replied"  # yozishma boshlangan
    offered = "offered"  # taklif berilgan, javob kutilmoqda
    booked = "booked"  # taklif qabul qilindi — bron tasdiqlangan
    won = "won"  # (eski) vendor qo'lda "kelishildi" deb belgilagan
    lost = "lost"
    cancelled = "cancelled"  # bron bekor qilindi


class ContactChannel(StrEnum):
    phone = "phone"
    telegram = "telegram"
    whatsapp = "whatsapp"


class Inquiry(UUIDPk, Base):
    """Mijozning vendorga yuborgan so'rovi (lead)."""

    __tablename__ = "inquiries"
    __table_args__ = (CheckConstraint("guest_count IS NULL OR guest_count >= 0", name="guest_count_nonneg"),)

    vendor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("vendors.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    wedding_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("weddings.id", ondelete="SET NULL"))
    name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str] = mapped_column(String(13))
    event_date: Mapped[date | None] = mapped_column(Date)
    guest_count: Mapped[int | None] = mapped_column(Integer)
    message: Mapped[str | None] = mapped_column(Text)
    contact_channel: Mapped[ContactChannel] = mapped_column(str_enum(ContactChannel), default=ContactChannel.phone)
    status: Mapped[InquiryStatus] = mapped_column(str_enum(InquiryStatus), default=InquiryStatus.new)
    # Mijoz so'rovda tanlagan kun qismi va xizmat (taklif uchun boshlang'ich ma'lumot)
    slot: Mapped[BusySlot | None] = mapped_column(str_enum(BusySlot))
    service_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("vendor_services.id", ondelete="SET NULL"))
    last_activity_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    client_read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    vendor_read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
