from pydantic import Field

from app.core.schemas import CamelModel
from app.modules.users.schemas import UserOut


class OtpSendIn(CamelModel):
    phone: str = Field(..., examples=["+998901234567"])


class OtpSendOut(CamelModel):
    expires_in: int
    resend_in: int


class OtpVerifyIn(CamelModel):
    phone: str
    code: str = Field(..., pattern=r"^\d{6}$")


class TokenOut(CamelModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class LoginOut(TokenOut):
    user: UserOut
    is_new_user: bool
