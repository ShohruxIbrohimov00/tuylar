import uuid
from datetime import date, datetime, time
from typing import Annotated

from pydantic import Field, field_validator, model_validator

from app.core.phone import normalize_phone
from app.core.schemas import CamelModel, LocalizedName
from app.modules.wedding_vendors.models import WeddingVendorStatus


class WeddingVendorIn(CamelModel):
    """`vendor_id` berilsa nom va telefon katalogdan olinadi; aks holda `name` majburiy."""

    vendor_id: uuid.UUID | None = None
    category_id: int | None = None
    name: Annotated[str, Field(min_length=1, max_length=150)] | None = None
    phone: str | None = None
    status: WeddingVendorStatus = WeddingVendorStatus.considering
    note: Annotated[str, Field(max_length=2000)] | None = None

    @field_validator("phone", mode="before")
    @classmethod
    def _phone(cls, v):
        return normalize_phone(v) if v else None

    @model_validator(mode="after")
    def _need_name(self):
        if self.vendor_id is None and not (self.name or "").strip():
            raise ValueError("name is required when vendorId is empty")
        return self


class WeddingVendorUpdate(CamelModel):
    category_id: int | None = None
    name: Annotated[str, Field(min_length=1, max_length=150)] | None = None
    phone: str | None = None
    status: WeddingVendorStatus | None = None
    note: Annotated[str, Field(max_length=2000)] | None = None

    @field_validator("phone", mode="before")
    @classmethod
    def _phone(cls, v):
        return normalize_phone(v) if v else None


class WeddingVendorOut(CamelModel):
    id: uuid.UUID
    vendor_id: uuid.UUID | None
    vendor_slug: str | None
    category_id: int | None
    category_name: LocalizedName | None
    name: str
    phone: str | None
    status: WeddingVendorStatus
    note: str | None
    created_at: datetime
    expense_id: uuid.UUID | None
    planned_amount: int | None  # budjetdagi reja summasi
    paid_amount: int  # shu xarajat bo'yicha to'langan
    booking: "BookingBrief | None" = None  # sayt orqali tasdiqlangan bron


class BookingBrief(CamelModel):
    inquiry_id: uuid.UUID
    event_date: date
    slot: str | None
    start_time: time | None
    title: str
    quantity: int | None
    price_total: int
    prepayment: int | None


class WeddingVendorBudgetIn(CamelModel):
    """Mutaxassis narxini to'y budjetiga xarajat sifatida qo'shadi yoki yangilaydi."""

    amount: Annotated[int, Field(ge=0, le=10**13)]
    category_id: uuid.UUID | None = None  # budjet bo'limi


WeddingVendorOut.model_rebuild()
