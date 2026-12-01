import uuid

from pydantic import Field

from app.core.schemas import CamelModel
from app.modules.media.models import MediaKind, MediaStatus


class UploadIn(CamelModel):
    kind: MediaKind
    mime: str = Field(..., max_length=100)
    size_bytes: int = Field(..., gt=0)
    filename: str | None = Field(None, max_length=255)


class MediaOut(CamelModel):
    id: uuid.UUID
    kind: MediaKind
    status: MediaStatus
    mime: str
    url: str
    thumb_url: str | None = None
    medium_url: str | None = None
    width: int | None = None
    height: int | None = None


class UploadTargetOut(CamelModel):
    url: str
    method: str
    headers: dict[str, str]


class UploadOut(CamelModel):
    media: MediaOut
    upload: UploadTargetOut
