import uuid
from datetime import datetime
from typing import Literal

from pydantic import EmailStr, Field

from app.core.schemas import CamelModel
from app.modules.users.models import UserRole


class UserOut(CamelModel):
    id: uuid.UUID
    phone: str | None
    name: str | None
    telegram_username: str | None = None
    has_telegram: bool = False
    telegram_notify: bool = True
    email: str | None
    role: UserRole
    locale: str
    region_id: int | None
    avatar_url: str | None = None
    created_at: datetime


class UserUpdate(CamelModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    email: EmailStr | None = None
    locale: Literal["uz", "ru"] | None = None
    region_id: int | None = None
    avatar_media_id: uuid.UUID | None = None
    telegram_notify: bool | None = None
