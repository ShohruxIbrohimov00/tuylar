import uuid
from datetime import datetime

from pydantic import Field

from app.core.schemas import CamelModel
from app.modules.guests.models import GuestSide, InviteStatus, RsvpSource, RsvpStatus


class GroupIn(CamelModel):
    name: str = Field(..., min_length=1, max_length=100)
    side: GuestSide | None = None
    sort: int | None = None


class GroupUpdate(CamelModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    side: GuestSide | None = None
    sort: int | None = None


class GroupOut(CamelModel):
    id: uuid.UUID
    name: str
    side: GuestSide | None
    sort: int
    guest_count: int = 0


class RsvpOut(CamelModel):
    status: RsvpStatus
    party_size: int
    dietary_note: str | None
    message: str | None
    source: RsvpSource
    responded_at: datetime


class GuestIn(CamelModel):
    full_name: str = Field(..., min_length=1, max_length=150)
    phone: str | None = None
    group_id: uuid.UUID | None = None
    side: GuestSide | None = None
    max_party_size: int = Field(1, ge=1, le=20)
    note: str | None = Field(None, max_length=1000)


class GuestUpdate(CamelModel):
    full_name: str | None = Field(None, min_length=1, max_length=150)
    phone: str | None = None
    group_id: uuid.UUID | None = None
    side: GuestSide | None = None
    max_party_size: int | None = Field(None, ge=1, le=20)
    note: str | None = Field(None, max_length=1000)


class GuestOut(CamelModel):
    id: uuid.UUID
    full_name: str
    phone: str | None
    group_id: uuid.UUID | None
    side: GuestSide | None
    max_party_size: int
    invite_status: InviteStatus
    sent_at: datetime | None
    first_opened_at: datetime | None
    note: str | None
    rsvp: RsvpOut | None = None
    created_at: datetime


class ManualRsvpIn(CamelModel):
    status: RsvpStatus
    party_size: int = Field(0, ge=0, le=20)
    dietary_note: str | None = Field(None, max_length=300)


class InviteLinkOut(CamelModel):
    url: str
    # data:image/png;base64,... — mehmonga yuborish yoki chop etish uchun
    qr_code: str
    invitation_published: bool


class GuestStatsOut(CamelModel):
    total_guests: int
    total_invited_people: int
    sent: int
    opened: int
    attending_guests: int
    attending_people: int
    declined: int
    maybe: int
    no_response: int


class ImportResultOut(CamelModel):
    created: int
    skipped: int
    errors: list[dict]
