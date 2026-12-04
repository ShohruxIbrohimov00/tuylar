import uuid
from datetime import date, datetime, time
from typing import Annotated, Any

from pydantic import Field, field_validator

from app.core.schemas import CamelModel, LocalizedName
from app.modules.bookings.models import OfferStatus, Party
from app.modules.reference.models import ProfileLayout
from app.modules.vendors.models import BusySlot, ContactChannel, InquiryStatus, PriceUnit

Money = Annotated[int, Field(ge=0, le=10**13)]


class OfferIn(CamelModel):
    """Taklif: aniq sana, kun qismi/vaqt, xizmat, miqdor va umumiy narx. Ikkinchi tomon qabul qilsa — bron."""

    event_date: date
    slot: BusySlot | None = None
    start_time: time | None = None
    service_id: uuid.UUID | None = None
    title: Annotated[str, Field(min_length=1, max_length=200)]
    quantity: Annotated[int, Field(ge=1, le=100000)] | None = None
    price_total: Money
    prepayment: Money | None = None
    terms: Annotated[str, Field(max_length=2000)] | None = None
    details: dict[str, Any] = {}
    valid_until: date | None = None

    @field_validator("details")
    @classmethod
    def _details(cls, v: dict) -> dict:
        if len(v) > 20 or any(len(str(x)) > 500 for x in v.values()):
            raise ValueError("details too large")
        return v


class MessageIn(CamelModel):
    text: Annotated[str, Field(min_length=1, max_length=2000)]


class AcceptIn(CamelModel):
    wedding_id: uuid.UUID | None = None  # qaysi to'yga yoziladi (mijoz bir nechta to'yda bo'lsa)


class ReasonIn(CamelModel):
    reason: Annotated[str, Field(max_length=500)] | None = None


class OfferOut(CamelModel):
    id: uuid.UUID
    author: Party
    event_date: date
    slot: BusySlot | None
    start_time: time | None
    service_id: uuid.UUID | None
    service_name: str | None = None
    price_unit: PriceUnit | None = None
    title: str
    quantity: int | None
    price_total: int
    prepayment: int | None
    terms: str | None
    details: dict[str, Any]
    valid_until: date | None
    status: OfferStatus
    is_expired: bool = False
    responded_at: datetime | None
    created_at: datetime


class MessageOut(CamelModel):
    id: uuid.UUID
    author: Party
    text: str
    event: str | None
    offer_id: uuid.UUID | None
    created_at: datetime


class ThreadVendor(CamelModel):
    id: uuid.UUID
    slug: str
    name: str
    phone: str | None
    category_slug: str
    category_name: LocalizedName
    profile_layout: ProfileLayout
    cover_url: str | None


class ThreadClient(CamelModel):
    name: str
    phone: str


class ThreadWedding(CamelModel):
    id: uuid.UUID
    title: str
    event_date: date | None


class ServiceOption(CamelModel):
    id: uuid.UUID
    name: LocalizedName
    price: int | None
    price_unit: PriceUnit
    min_quantity: int | None


class ThreadOut(CamelModel):
    """So'rov (kelishuv) to'liq ko'rinishi: ikkala tomon uchun ham bir xil, `my_role` farq qiladi."""

    id: uuid.UUID
    status: InquiryStatus
    my_role: Party
    vendor: ThreadVendor
    client: ThreadClient
    wedding: ThreadWedding | None
    event_date: date | None
    guest_count: int | None
    slot: BusySlot | None
    service_id: uuid.UUID | None
    message: str | None
    contact_channel: ContactChannel
    created_at: datetime
    last_activity_at: datetime
    messages: list[MessageOut]
    offers: list[OfferOut]
    booking: OfferOut | None  # qabul qilingan taklif
    services: list[ServiceOption]  # taklif berishda tanlash uchun (vendorning faol xizmatlari)
    can_write: bool  # mijoz anonim bo'lsa yozishma yo'q (faqat telefon)


class UnreadSummary(CamelModel):
    client: int  # mijoz sifatida: javob kelgan kelishuvlar
    vendor: int  # vendor sifatida: yangi/javobsiz so'rovlar
