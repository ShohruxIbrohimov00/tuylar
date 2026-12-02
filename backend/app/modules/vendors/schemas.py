import uuid
from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import Field, field_validator, model_validator

from app.core.phone import normalize_phone
from app.core.schemas import CamelModel, LocalizedName
from app.modules.media.schemas import MediaOut
from app.modules.reference.models import CategoryKind
from app.modules.vendors.models import BusySlot, PriceUnit, VendorStatus

Money = Annotated[int, Field(ge=0, le=10_000_000_000_000)]
Short = Annotated[str, Field(max_length=150)]
Long = Annotated[str, Field(max_length=5000)]


def _handle(v: str | None) -> str | None:
    """@username, t.me/username, instagram.com/username → username"""
    if not v:
        return None
    v = v.strip().rstrip("/")
    for prefix in ("https://", "http://"):
        v = v.removeprefix(prefix)
    v = v.split("/")[-1].lstrip("@")
    return v[:100] or None


class _Contacts(CamelModel):
    @field_validator("telegram", "instagram", mode="before", check_fields=False)
    @classmethod
    def _clean_handle(cls, v):
        return _handle(v)

    @field_validator("phone", mode="before", check_fields=False)
    @classmethod
    def _clean_phone(cls, v):
        return normalize_phone(v) if v else None


class VendorCreate(CamelModel):
    category_id: int
    name: Annotated[str, Field(min_length=2, max_length=150)]
    phone: str | None = None
    region_id: int | None = None

    @field_validator("phone", mode="before")
    @classmethod
    def _phone(cls, v):
        return normalize_phone(v) if v else None


class VendorUpdate(_Contacts):
    name: Annotated[str, Field(min_length=2, max_length=150)] | None = None
    description_uz: Long | None = None
    description_ru: Long | None = None
    region_id: int | None = None
    district_id: int | None = None
    address: Annotated[str, Field(max_length=300)] | None = None
    lat: Annotated[float, Field(ge=-90, le=90)] | None = None
    lng: Annotated[float, Field(ge=-180, le=180)] | None = None
    phone: str | None = None
    telegram: str | None = None
    instagram: str | None = None
    price_from: Money | None = None
    price_to: Money | None = None
    home_visit: bool | None = None
    cover_media_id: uuid.UUID | None = None
    team_size: Annotated[int, Field(ge=1, le=500)] | None = None
    lead_time_days: Annotated[int, Field(ge=0, le=365)] | None = None
    pickup_available: bool | None = None
    delivery_available: bool | None = None
    delivery_note: Annotated[str, Field(max_length=300)] | None = None


class VenueIn(CamelModel):
    venue_type_id: int | None = None
    capacity_min: Annotated[int, Field(ge=0, le=20000)] | None = None
    capacity_max: Annotated[int, Field(ge=0, le=20000)] | None = None
    price_per_person_from: Money | None = None
    parking_slots: Annotated[int, Field(ge=0, le=10000)] | None = None

    @model_validator(mode="after")
    def _range(self):
        if self.capacity_min is not None and self.capacity_max is not None and self.capacity_min > self.capacity_max:
            raise ValueError("capacityMin must be <= capacityMax")
        return self


class VenueOut(VenueIn):
    pass


class HallIn(CamelModel):
    name: Annotated[str, Field(min_length=1, max_length=100)]
    capacity_min: Annotated[int, Field(ge=0, le=20000)] | None = None
    capacity_max: Annotated[int, Field(ge=0, le=20000)] | None = None
    price_per_person: Money | None = None

    @model_validator(mode="after")
    def _range(self):
        if self.capacity_min is not None and self.capacity_max is not None and self.capacity_min > self.capacity_max:
            raise ValueError("capacityMin must be <= capacityMax")
        return self


class HallOut(HallIn):
    id: uuid.UUID


class ServiceIn(CamelModel):
    name_uz: Annotated[str, Field(min_length=1, max_length=150)]
    name_ru: Short | None = None
    description_uz: Long | None = None
    description_ru: Long | None = None
    price: Money | None = None
    price_unit: PriceUnit = PriceUnit.event
    min_quantity: Annotated[int, Field(ge=1, le=100000)] | None = None
    attributes: dict[str, Any] = {}
    is_active: bool = True


class ServiceUpdate(CamelModel):
    name_uz: Annotated[str, Field(min_length=1, max_length=150)] | None = None
    name_ru: Short | None = None
    description_uz: Long | None = None
    description_ru: Long | None = None
    price: Money | None = None
    price_unit: PriceUnit | None = None
    min_quantity: Annotated[int, Field(ge=1, le=100000)] | None = None
    attributes: dict[str, Any] | None = None
    is_active: bool | None = None


class ServiceOut(CamelModel):
    id: uuid.UUID
    name_uz: str
    name_ru: str | None
    description_uz: str | None
    description_ru: str | None
    price: int | None
    price_unit: PriceUnit
    min_quantity: int | None
    attributes: dict[str, Any]
    is_active: bool


class DeliveryZoneIn(CamelModel):
    region_id: int
    district_id: int | None = None
    price: Money | None = None  # bo'sh = kelishiladi


class DeliveryZonesIn(CamelModel):
    zones: Annotated[list[DeliveryZoneIn], Field(max_length=60)]


class PortfolioIn(CamelModel):
    media_id: uuid.UUID
    caption: Annotated[str, Field(max_length=200)] | None = None


class PortfolioOut(CamelModel):
    id: uuid.UUID
    caption: str | None
    media: MediaOut


class AttributesIn(CamelModel):
    """Profil xususiyatlari to'liq almashtiriladi."""

    values: dict[str, Any]


class FeaturesIn(CamelModel):
    feature_ids: Annotated[list[int], Field(max_length=40)]


class BusyDay(CamelModel):
    date: date
    slots: Annotated[list[BusySlot], Field(min_length=1, max_length=3)]


class BusyDatesIn(CamelModel):
    """Berilgan oraliqdagi band kunlar to'liq almashtiriladi."""

    start: date
    end: date
    # Butun kun band
    dates: Annotated[list[date], Field(max_length=400)] = []
    # Kunning faqat ayrim qismlari band (nahorgi osh / abet / kechki)
    days: Annotated[list[BusyDay], Field(max_length=400)] = []

    @model_validator(mode="after")
    def _range(self):
        if self.end < self.start or (self.end - self.start).days > 400:
            raise ValueError("invalid range")
        if any(not (self.start <= d <= self.end) for d in [*self.dates, *(x.date for x in self.days)]):
            raise ValueError("dates must be inside the range")
        return self


class CategoryRef(CamelModel):
    id: int
    slug: str
    kind: CategoryKind
    name: LocalizedName


class PlaceRef(CamelModel):
    id: int
    name: LocalizedName


class VenueSummary(CamelModel):
    venue_type: PlaceRef | None
    capacity_min: int | None
    capacity_max: int | None
    price_per_person_from: int | None


class VendorCard(CamelModel):
    id: uuid.UUID
    slug: str
    name: str
    category: CategoryRef
    region: PlaceRef | None
    district: PlaceRef | None
    address: str | None
    price_from: int | None
    price_unit: PriceUnit | None  # price_from qaysi birlikda (aniq bo'lsa)
    price_to: int | None
    rating_avg: float
    rating_count: int
    is_verified: bool
    is_pro: bool
    home_visit: bool
    cover: MediaOut | None
    venue: VenueSummary | None
    attributes: dict[str, Any]  # bo'limga xos xususiyatlar (kartada asosiylari ko'rsatiladi)


class FeatureRef(CamelModel):
    id: int
    slug: str
    name: LocalizedName


class DeliveryZoneOut(CamelModel):
    region: PlaceRef
    district: PlaceRef | None
    price: int | None


class VendorDetail(VendorCard):
    team_size: int
    lead_time_days: int | None
    pickup_available: bool
    delivery_available: bool
    delivery_note: str | None
    delivery_zones: list[DeliveryZoneOut]
    description: LocalizedName | None
    phone: str | None
    telegram: str | None
    instagram: str | None
    lat: float | None
    lng: float | None
    features: list[FeatureRef]
    halls: list[HallOut]
    services: list[ServiceOut]
    portfolio: list[PortfolioOut]
    parking_slots: int | None


class VendorOwnerOut(VendorDetail):
    """Egasining ko'rinishi: holat, rad etish sababi, to'ldirilmagan maydonlar."""

    status: VendorStatus
    reject_reason: str | None
    description_uz: str | None
    description_ru: str | None
    view_count: int
    published_at: datetime | None
    missing: list[str]
    feature_ids: list[int]
    busy_dates: list[date]  # butun kun band
    busy_days: list[BusyDay]  # kun qismlari bilan


class AvailabilityOut(CamelModel):
    month: str
    busy: list[date]  # butun kun band
    days: list[BusyDay]  # band qismi bor barcha kunlar


SortKey = Literal["rating", "price_asc", "price_desc", "new", "popular"]
