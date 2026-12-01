"""Taklifnoma bloklari sxemasi. JSONB da saqlanadi, kirishda shu sxema bilan tekshiriladi."""

import uuid
from typing import Annotated, Literal

from pydantic import Field, TypeAdapter

from app.core.schemas import CamelModel

Text = Annotated[str, Field(max_length=5000)]
Short = Annotated[str, Field(max_length=200)]
HexColor = Annotated[str, Field(pattern=r"^#[0-9A-Fa-f]{6}$")]


def _block_id() -> str:
    return uuid.uuid4().hex[:12]


class _Block(CamelModel):
    id: str = Field(default_factory=_block_id, max_length=40)
    enabled: bool = True


class CoverData(CamelModel):
    title: Short | None = None
    subtitle: Annotated[str, Field(max_length=300)] | None = None
    media_id: uuid.UUID | None = None


class CoverBlock(_Block):
    type: Literal["cover"]
    data: CoverData = CoverData()


class CountdownData(CamelModel):
    title: Short | None = None


class CountdownBlock(_Block):
    type: Literal["countdown"]
    data: CountdownData = CountdownData()


class StoryItem(CamelModel):
    year: Annotated[str, Field(max_length=20)] | None = None
    title: Short
    text: Text | None = None
    media_id: uuid.UUID | None = None


class StoryData(CamelModel):
    title: Short | None = None
    text: Text | None = None
    items: list[StoryItem] = Field(default_factory=list, max_length=20)


class StoryBlock(_Block):
    type: Literal["story"]
    data: StoryData = StoryData()


class ScheduleItem(CamelModel):
    time: Annotated[str, Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")]
    title: Short
    location: Short | None = None


class ScheduleData(CamelModel):
    title: Short | None = None
    items: list[ScheduleItem] = Field(default_factory=list, max_length=30)


class ScheduleBlock(_Block):
    type: Literal["schedule"]
    data: ScheduleData = ScheduleData()


class LocationData(CamelModel):
    title: Short | None = None
    venue_name: Short | None = None
    address: Annotated[str, Field(max_length=300)] | None = None
    lat: float | None = Field(None, ge=-90, le=90)
    lng: float | None = Field(None, ge=-180, le=180)
    map_url: Annotated[str, Field(max_length=500, pattern=r"^https://")] | None = None


class LocationBlock(_Block):
    type: Literal["location"]
    data: LocationData = LocationData()


class GalleryData(CamelModel):
    title: Short | None = None
    media_ids: list[uuid.UUID] = Field(default_factory=list, max_length=30)


class GalleryBlock(_Block):
    type: Literal["gallery"]
    data: GalleryData = GalleryData()


class DressCodeData(CamelModel):
    title: Short | None = None
    text: Text | None = None
    colors: list[HexColor] = Field(default_factory=list, max_length=8)


class DressCodeBlock(_Block):
    type: Literal["dress_code"]
    data: DressCodeData = DressCodeData()


class RsvpData(CamelModel):
    title: Short | None = None
    text: Text | None = None
    ask_dietary: bool = False
    ask_message: bool = True


class RsvpBlock(_Block):
    type: Literal["rsvp"]
    data: RsvpData = RsvpData()


class GiftsData(CamelModel):
    title: Short | None = None
    text: Text | None = None


class GiftsBlock(_Block):
    type: Literal["gifts"]
    data: GiftsData = GiftsData()


class Contact(CamelModel):
    name: Short
    phone: Annotated[str, Field(max_length=20)]
    role: Short | None = None


class ContactsData(CamelModel):
    title: Short | None = None
    items: list[Contact] = Field(default_factory=list, max_length=10)


class ContactsBlock(_Block):
    type: Literal["contacts"]
    data: ContactsData = ContactsData()


class VideoData(CamelModel):
    title: Short | None = None
    url: Annotated[str, Field(max_length=500, pattern=r"^https://")]


class VideoBlock(_Block):
    type: Literal["video"]
    data: VideoData


class CustomTextData(CamelModel):
    title: Short | None = None
    text: Text


class CustomTextBlock(_Block):
    type: Literal["custom_text"]
    data: CustomTextData


Block = Annotated[
    CoverBlock | CountdownBlock | StoryBlock | ScheduleBlock | LocationBlock | GalleryBlock
    | DressCodeBlock | RsvpBlock | GiftsBlock | ContactsBlock | VideoBlock | CustomTextBlock,
    Field(discriminator="type"),
]
BlockList = Annotated[list[Block], Field(max_length=30)]
blocks_adapter = TypeAdapter(list[Block])

BLOCK_TYPES = ["cover", "countdown", "story", "schedule", "location", "gallery", "dress_code",
               "rsvp", "gifts", "contacts", "video", "custom_text"]


def media_ids(blocks: list) -> set[uuid.UUID]:
    ids: set[uuid.UUID] = set()
    for b in blocks:
        data = b.data
        if isinstance(b, CoverBlock) and data.media_id:
            ids.add(data.media_id)
        elif isinstance(b, StoryBlock):
            ids.update(i.media_id for i in data.items if i.media_id)
        elif isinstance(b, GalleryBlock):
            ids.update(data.media_ids)
    return ids


def dump(blocks: list) -> list[dict]:
    """JSONB ga saqlash uchun (camelCase emas, snake_case — bazadagi ichki format)."""
    return [b.model_dump(mode="json") for b in blocks]


def load(raw: list[dict]) -> list:
    return blocks_adapter.validate_python(raw)
