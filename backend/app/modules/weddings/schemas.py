import uuid
from datetime import date, datetime, time
from typing import Literal

from pydantic import Field

from app.core.schemas import CamelModel
from app.modules.weddings.models import WeddingRole

Name = Field(..., min_length=1, max_length=100)


class WeddingBase(CamelModel):
    title: str | None = Field(None, max_length=200)
    event_date: date | None = None
    event_time: time | None = None
    region_id: int | None = None
    venue_name: str | None = Field(None, max_length=200)
    venue_address: str | None = Field(None, max_length=300)
    venue_lat: float | None = Field(None, ge=-90, le=90)
    venue_lng: float | None = Field(None, ge=-180, le=180)
    guest_estimate: int | None = Field(None, ge=0, le=10000)
    budget_total: int | None = Field(None, ge=0, le=10**13)


class WeddingCreate(WeddingBase):
    bride_name: str = Name
    groom_name: str = Name


class WeddingUpdate(WeddingBase):
    bride_name: str | None = Field(None, min_length=1, max_length=100)
    groom_name: str | None = Field(None, min_length=1, max_length=100)


class WeddingOut(CamelModel):
    id: uuid.UUID
    title: str | None
    bride_name: str
    groom_name: str
    event_date: date | None
    event_time: time | None
    region_id: int | None
    venue_name: str | None
    venue_address: str | None
    venue_lat: float | None
    venue_lng: float | None
    guest_estimate: int | None
    budget_total: int | None
    locale: str
    my_role: WeddingRole
    days_left: int | None
    created_at: datetime


class MemberOut(CamelModel):
    user_id: uuid.UUID
    name: str | None
    phone: str
    role: WeddingRole
    joined_at: datetime


class MemberRoleUpdate(CamelModel):
    role: WeddingRole


class InviteCreate(CamelModel):
    role: Literal["partner", "organizer", "viewer"]
    phone: str | None = None


class InviteOut(CamelModel):
    id: uuid.UUID
    role: WeddingRole
    phone: str | None
    expires_at: datetime
    accepted_at: datetime | None
    # Havola faqat yaratilganda qaytadi (token bazada faqat hash ko'rinishida)
    url: str | None = None


class InvitePreviewOut(CamelModel):
    wedding_title: str
    role: WeddingRole
    expires_at: datetime
