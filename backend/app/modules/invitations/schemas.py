import uuid
from datetime import date, datetime, time
from typing import Annotated, Literal

from pydantic import Field

from app.core.schemas import CamelModel, LocalizedName
from app.modules.guests.schemas import RsvpOut
from app.modules.invitations.blocks import BlockList, HexColor
from app.modules.invitations.models import SiteStatus
from app.modules.media.schemas import MediaOut

# Lotin va kirill harflarini qo'llab-quvvatlaydigan shriftlar
FONTS = Literal["Playfair Display", "Cormorant Garamond", "Lora", "Marck Script", "Montserrat",
                "Inter", "Nunito", "Manrope"]

Slug = Annotated[str, Field(min_length=3, max_length=50)]


class ThemeOverrides(CamelModel):
    primary: HexColor | None = None
    background: HexColor | None = None
    text: HexColor | None = None
    accent: HexColor | None = None
    heading_font: FONTS | None = None
    body_font: FONTS | None = None


class TemplateOut(CamelModel):
    id: int
    slug: str
    name: LocalizedName
    preview_image_url: str | None
    theme: dict
    default_blocks: list[str]
    is_premium: bool


class SiteCreate(CamelModel):
    template_id: int
    slug: Slug | None = None


class SiteUpdate(CamelModel):
    template_id: int | None = None
    slug: Slug | None = None
    theme_overrides: ThemeOverrides | None = None
    blocks: BlockList | None = None
    cover_media_id: uuid.UUID | None = None
    music_media_id: uuid.UUID | None = None
    rsvp_enabled: bool | None = None
    rsvp_deadline: date | None = None


class SiteOut(CamelModel):
    id: uuid.UUID
    wedding_id: uuid.UUID
    template_id: int
    slug: str
    url: str
    theme: dict
    theme_overrides: dict
    blocks: BlockList
    cover_media: MediaOut | None
    music_media: MediaOut | None
    # Bloklardagi `mediaId` lar shu lug'at orqali topiladi (konstruktor uchun; holati ham bor)
    media: dict[str, MediaOut]
    rsvp_enabled: bool
    rsvp_deadline: date | None
    status: SiteStatus
    published_at: datetime | None
    view_count: int
    updated_at: datetime


class RecentView(CamelModel):
    guest_id: uuid.UUID | None
    guest_name: str | None
    viewed_at: datetime


class ViewsOut(CamelModel):
    view_count: int
    unique_guests_opened: int
    recent: list[RecentView]


class PublicMedia(CamelModel):
    url: str
    thumb_url: str | None
    medium_url: str | None
    width: int | None
    height: int | None


class PublicCouple(CamelModel):
    bride_name: str
    groom_name: str


class PublicEvent(CamelModel):
    date: date | None
    time: time | None
    venue_name: str | None
    venue_address: str | None
    lat: float | None
    lng: float | None


class PublicRsvpState(CamelModel):
    enabled: bool
    deadline: date | None
    is_open: bool


class PublicGuest(CamelModel):
    full_name: str
    max_party_size: int
    rsvp: RsvpOut | None


class PublicInvitationOut(CamelModel):
    slug: str
    is_preview: bool
    locale: str
    theme: dict
    blocks: BlockList
    media: dict[str, PublicMedia]
    cover: PublicMedia | None
    music_url: str | None
    couple: PublicCouple
    event: PublicEvent
    rsvp: PublicRsvpState
    guest: PublicGuest | None


class PublicRsvpIn(CamelModel):
    guest_token: str = Field(..., min_length=10, max_length=64)
    status: Literal["attending", "declined", "maybe"]
    party_size: int = Field(1, ge=0, le=20)
    dietary_note: str | None = Field(None, max_length=300)
    message: str | None = Field(None, max_length=1000)
