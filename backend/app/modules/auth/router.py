from fastapi import APIRouter, Request, Response

from app.core.config import settings
from app.core.schemas import Message
from app.integrations import telegram
from app.modules.auth import service
from app.modules.auth.schemas import (
    LoginOut,
    LoginPollIn,
    LoginPollOut,
    LoginRequestOut,
    TelegramConfigOut,
    TelegramWebAppIn,
    TokenOut,
)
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


async def _login(db, user, is_new: bool, request: Request, response: Response) -> LoginOut:
    refresh = await service.issue_refresh_token(db, user, request.headers.get("user-agent"))
    access, ttl = service.issue_access_token(user)
    _set_refresh_cookie(response, refresh)
    return LoginOut(access_token=access, expires_in=ttl, user=await user_out(db, user), is_new_user=is_new)


@router.get("/telegram/config", response_model=TelegramConfigOut)
async def telegram_config():
    """Bot nomi va havolasi (telefon ulashish va "botni ochish" tugmalari uchun)."""
    return TelegramConfigOut(bot_username=settings.TELEGRAM_BOT_USERNAME or None, bot_url=telegram.bot_url())


@router.post("/telegram/webapp", response_model=LoginOut)
async def telegram_webapp(body: TelegramWebAppIn, request: Request, response: Response, db: DbSession):
    """Telegram Mini App ichidan kirish: `Telegram.WebApp.initData` yuboriladi (imzo bot tokeni bilan tekshiriladi)."""
    user, is_new = await service.login_webapp(db, body.init_data, client_ip(request))
    return await _login(db, user, is_new, request, response)


@router.post("/telegram/start", response_model=LoginRequestOut)
async def telegram_start(request: Request, db: DbSession):
    """Brauzerdan kirish: bot havolasi beriladi. Foydalanuvchi botda "Tasdiqlash"ni bosadi,
    sayt esa `pollSecret` bilan `/auth/telegram/poll` ni so'rab turadi."""
    req, start_token, poll_secret = await service.create_login_request(
        db, client_ip(request), request.headers.get("user-agent"))
    return LoginRequestOut(request_id=req.id, poll_secret=poll_secret,
                           bot_url=telegram.bot_url(service.LOGIN_START_PREFIX + start_token),
                           expires_in=settings.TELEGRAM_LOGIN_TTL_SECONDS)


@router.post("/telegram/poll", response_model=LoginPollOut)
async def telegram_poll(body: LoginPollIn, request: Request, response: Response, db: DbSession):
    status, user = await service.poll_login(db, body.request_id, body.poll_secret)
    if user is None:
        return LoginPollOut(status=status)
    return LoginPollOut(status=status, login=await _login(db, user, False, request, response))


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
