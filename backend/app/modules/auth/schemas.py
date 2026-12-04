import uuid
from typing import Literal

from pydantic import Field

from app.core.schemas import CamelModel
from app.modules.users.schemas import UserOut


class TelegramWebAppIn(CamelModel):
    init_data: str = Field(..., min_length=10, max_length=4096)


class TelegramConfigOut(CamelModel):
    bot_username: str | None
    bot_url: str | None


class LoginRequestOut(CamelModel):
    request_id: uuid.UUID
    poll_secret: str
    bot_url: str
    expires_in: int


class LoginPollIn(CamelModel):
    request_id: uuid.UUID
    poll_secret: str = Field(..., max_length=100)


class TokenOut(CamelModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class LoginOut(TokenOut):
    user: UserOut
    is_new_user: bool


class LoginPollOut(CamelModel):
    status: Literal["pending", "confirmed", "rejected", "expired"]
    login: LoginOut | None = None
