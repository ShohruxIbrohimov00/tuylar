import uuid
from datetime import date, datetime
from typing import Annotated

from pydantic import Field, field_validator

from app.core.phone import normalize_phone
from app.core.schemas import CamelModel
from app.modules.vendors.models import ContactChannel, InquiryStatus, ReviewStatus


class InquiryCreate(CamelModel):
    name: Annotated[str, Field(min_length=2, max_length=100)]
    phone: str
    event_date: date | None = None
    guest_count: Annotated[int, Field(ge=1, le=20000)] | None = None
    message: Annotated[str, Field(max_length=2000)] | None = None
    contact_channel: ContactChannel = ContactChannel.phone
    wedding_id: uuid.UUID | None = None

    @field_validator("phone", mode="before")
    @classmethod
    def _phone(cls, v):
        return normalize_phone(v)


class InquiryStatusUpdate(CamelModel):
    status: InquiryStatus


class VendorBrief(CamelModel):
    slug: str
    name: str


class InquiryOut(CamelModel):
    id: uuid.UUID
    name: str
    phone: str
    event_date: date | None
    guest_count: int | None
    message: str | None
    contact_channel: ContactChannel
    status: InquiryStatus
    wedding_id: uuid.UUID | None
    created_at: datetime
    vendor: VendorBrief | None = None


class ReviewCreate(CamelModel):
    rating: Annotated[int, Field(ge=1, le=5)]
    text: Annotated[str, Field(max_length=2000)] | None = None
    wedding_date: date | None = None


class ReviewReply(CamelModel):
    text: Annotated[str, Field(min_length=1, max_length=1000)]


class ReviewOut(CamelModel):
    id: uuid.UUID
    author_name: str
    rating: int
    text: str | None
    wedding_date: date | None
    vendor_reply: str | None
    replied_at: datetime | None
    created_at: datetime
    status: ReviewStatus | None = None  # faqat muallifga ko'rinadi


class VendorStats(CamelModel):
    view_count: int
    favorites: int
    rating_avg: float
    rating_count: int
    pending_reviews: int
    inquiries_total: int
    inquiries_by_status: dict[str, int]
