from enum import StrEnum

from sqlalchemy import Boolean, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base
from app.core.types import str_enum


class Region(Base):
    __tablename__ = "regions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    name_uz: Mapped[str] = mapped_column(String(100))
    name_ru: Mapped[str] = mapped_column(String(100))
    sort: Mapped[int] = mapped_column(Integer, default=0)


class District(Base):
    __tablename__ = "districts"
    __table_args__ = (UniqueConstraint("region_id", "slug"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    region_id: Mapped[int] = mapped_column(ForeignKey("regions.id", ondelete="CASCADE"), index=True)
    slug: Mapped[str] = mapped_column(String(50))
    name_uz: Mapped[str] = mapped_column(String(100))
    name_ru: Mapped[str] = mapped_column(String(100))
    sort: Mapped[int] = mapped_column(Integer, default=0)


class CategoryKind(StrEnum):
    vendor = "vendor"  # xizmat: ishtirok etadi (fotograf, boshlovchi...)
    venue = "venue"  # joy: to'yxona
    product = "product"  # mahsulot: tayyorlab beradi (tort, salat...)


class ProfileLayout(StrEnum):
    venue = "venue"  # to'yxona: zallar, sig'im, xarita
    performer = "performer"  # ijrochi: janr, repertuar, videolar
    visual = "visual"  # foto/video: uslub, topshirish muddati, portfolio
    product = "product"  # mahsulot: tort, taom — mahsulotlar va yetkazish
    fleet = "fleet"  # avtopark: har bir mashina alohida
    service = "service"  # oddiy xizmat


class AttrType(StrEnum):
    select = "select"
    multiselect = "multiselect"
    number = "number"
    bool = "bool"
    text = "text"
    links = "links"  # https havolalar (video, Instagram)


class AttrScope(StrEnum):
    vendor = "vendor"  # profilning o'ziga (qo'shiqchining janrlari)
    service = "service"  # har bir xizmat/mahsulotga (mashinaning markasi, tortning qavati)


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    kind: Mapped[CategoryKind] = mapped_column(str_enum(CategoryKind))
    # Mijozga ko'rinadigan profil qanday tuzilgan (to'yxona, ijrochi, suratchi, mahsulot, avtopark, oddiy xizmat)
    profile_layout: Mapped["ProfileLayout"] = mapped_column(
        str_enum(ProfileLayout), default=ProfileLayout.service, server_default="service")
    name_uz: Mapped[str] = mapped_column(String(100))
    name_ru: Mapped[str] = mapped_column(String(100))
    icon: Mapped[str | None] = mapped_column(String(50))
    sort: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class VenueType(Base):
    __tablename__ = "venue_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    name_uz: Mapped[str] = mapped_column(String(100))
    name_ru: Mapped[str] = mapped_column(String(100))
    sort: Mapped[int] = mapped_column(Integer, default=0)


class FeatureScope(StrEnum):
    venue = "venue"
    vendor = "vendor"


class Feature(Base):
    __tablename__ = "features"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    scope: Mapped[FeatureScope] = mapped_column(str_enum(FeatureScope))
    name_uz: Mapped[str] = mapped_column(String(100))
    name_ru: Mapped[str] = mapped_column(String(100))
    sort: Mapped[int] = mapped_column(Integer, default=0)


class CategoryAttribute(Base):
    """Bo'limga xos xususiyat. `options`: [{"value": "pop", "uz": "Pop", "ru": "Поп"}]."""

    __tablename__ = "category_attributes"
    __table_args__ = (UniqueConstraint("category_id", "scope", "key"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id", ondelete="CASCADE"), index=True)
    key: Mapped[str] = mapped_column(String(40))
    scope: Mapped[AttrScope] = mapped_column(str_enum(AttrScope), default=AttrScope.vendor)
    type: Mapped[AttrType] = mapped_column(str_enum(AttrType))
    label_uz: Mapped[str] = mapped_column(String(100))
    label_ru: Mapped[str] = mapped_column(String(100))
    hint_uz: Mapped[str | None] = mapped_column(String(200))
    hint_ru: Mapped[str | None] = mapped_column(String(200))
    unit_uz: Mapped[str | None] = mapped_column(String(20))
    unit_ru: Mapped[str | None] = mapped_column(String(20))
    options: Mapped[list] = mapped_column(JSONB, default=list)
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    filterable: Mapped[bool] = mapped_column(Boolean, default=False)
    sort: Mapped[int] = mapped_column(Integer, default=0)
