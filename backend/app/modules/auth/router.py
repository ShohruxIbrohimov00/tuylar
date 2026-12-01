from fastapi import APIRouter, Request, Response

from app.core.config import settings
from app.core.schemas import Message
from app.modules.auth import service
from app.modules.auth.schemas import LoginOut, OtpSendIn, OtpSendOut, OtpVerifyIn, TokenOut
from app.modules.users.service import user_out
from app.shared.deps import DbSession, client_ip

router = APIRouter(prefix="/auth", tags=["Auth"])

COOKIE_PATH = "/api/v1/auth"


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        settings.REFRESH_COOKIE_NAME,
        token,
        max_age=settings.REFRESH_TOKEN_TTL_DAYS * 86400,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="lax",
        path=COOKIE_PATH,
    )


@router.post("/otp/send", response_model=OtpSendOut)
async def send_otp(body: OtpSendIn, request: Request, db: DbSession):
    expires_in, resend_in = await service.send_otp(db, body.phone, client_ip(request))
    return OtpSendOut(expires_in=expires_in, resend_in=resend_in)


@router.post("/otp/verify", response_model=LoginOut)
async def verify_otp(body: OtpVerifyIn, request: Request, response: Response, db: DbSession):
    user, is_new = await service.verify_otp(db, body.phone, body.code)
    refresh = await service.issue_refresh_token(db, user, request.headers.get("user-agent"))
    access, ttl = service.issue_access_token(user)
    _set_refresh_cookie(response, refresh)
    return LoginOut(access_token=access, expires_in=ttl, user=await user_out(db, user), is_new_user=is_new)


@router.post("/refresh", response_model=TokenOut)
async def refresh(request: Request, response: Response, db: DbSession):
    token = request.cookies.get(settings.REFRESH_COOKIE_NAME)
    user, new_refresh = await service.rotate_refresh_token(db, token, request.headers.get("user-agent"))
    access, ttl = service.issue_access_token(user)
    _set_refresh_cookie(response, new_refresh)
    return TokenOut(access_token=access, expires_in=ttl)


@router.post("/logout", response_model=Message)
async def logout(request: Request, response: Response, db: DbSession):
    await service.revoke_refresh_token(db, request.cookies.get(settings.REFRESH_COOKIE_NAME))
    response.delete_cookie(settings.REFRESH_COOKIE_NAME, path=COOKIE_PATH)
    return Message(message="ok")
