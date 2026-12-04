import logging
import uuid
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import ratelimit
from app.core.config import settings
from app.core.errors import AppError, Forbidden, Unauthorized
from app.core.security import create_access_token, hash_ip, hash_token, new_token, secrets_equal, utcnow
from app.core.tasks import enqueue
from app.integrations import telegram
from app.modules.auth.models import LoginRequestStatus, RefreshToken, TelegramLoginRequest
from app.modules.users.models import User

log = logging.getLogger("app.auth")

LOGIN_START_PREFIX = "login_"


# ─── Telegram foydalanuvchisi ─────────────────

def _tg_name(tg: dict) -> str | None:
    name = " ".join(p for p in (tg.get("first_name"), tg.get("last_name")) if p).strip()
    return name[:100] or None


async def upsert_telegram_user(db: AsyncSession, tg: dict) -> tuple[User, bool]:
    """Telegram ID bo'yicha foydalanuvchi (yo'q bo'lsa yaratiladi). Commit chaqiruvchida."""
    tg_id = int(tg["id"])
    user = await db.scalar(select(User).where(User.telegram_id == tg_id))
    is_new = user is None
    if user is None:
        lang = (tg.get("language_code") or "").lower()
        user = User(telegram_id=tg_id, name=_tg_name(tg), locale="ru" if lang in ("ru", "be", "uk", "kk") else "uz")
        db.add(user)
    elif not user.is_active or user.deleted_at is not None:
        raise Forbidden("USER_BLOCKED")
    user.telegram_username = (tg.get("username") or None) and tg["username"][:64]
    if not user.name:
        user.name = _tg_name(tg)
    return user, is_new


async def after_login(db: AsyncSession, user: User) -> None:
    user.last_login_at = utcnow()
    await db.commit()
    if user.avatar_media_id is None:
        await enqueue("telegram_avatar_task", user_id=str(user.id))


async def login_webapp(db: AsyncSession, init_data: str, ip: str | None) -> tuple[User, bool]:
    """Mini App ichidan kirish: Telegram imzolagan initData tekshiriladi, kod kerak emas."""
    if ip:
        await ratelimit.hit(f"tg:webapp:{ip}", 60, 3600)
    tg = telegram.verify_init_data(init_data)
    user, is_new = await upsert_telegram_user(db, tg)
    await after_login(db, user)
    return user, is_new


# ─── Brauzerdan kirish: bot orqali tasdiqlash ─

async def create_login_request(db: AsyncSession, ip: str | None,
                               user_agent: str | None) -> tuple[TelegramLoginRequest, str, str]:
    if not settings.TELEGRAM_BOT_USERNAME:
        raise AppError("TELEGRAM_NOT_CONFIGURED", status_code=503)
    if ip:
        await ratelimit.hit(f"tg:login:{ip}", 30, 3600)
    start_token, poll_secret = new_token(24), new_token(32)
    req = TelegramLoginRequest(
        start_token_hash=hash_token(start_token), poll_secret_hash=hash_token(poll_secret),
        expires_at=utcnow() + timedelta(seconds=settings.TELEGRAM_LOGIN_TTL_SECONDS),
        ip_hash=hash_ip(ip), user_agent=(user_agent or "")[:255] or None)
    db.add(req)
    await db.commit()
    return req, start_token, poll_secret


async def poll_login(db: AsyncSession, request_id: uuid.UUID, poll_secret: str) -> tuple[str, User | None]:
    """Holat: pending | confirmed (bir marta, tokenlar beriladi) | rejected | expired."""
    req = await db.scalar(select(TelegramLoginRequest).where(TelegramLoginRequest.id == request_id)
                          .with_for_update())
    if req is None or not secrets_equal(req.poll_secret_hash, hash_token(poll_secret)):
        raise AppError("LOGIN_REQUEST_INVALID", status_code=404)
    if req.status == LoginRequestStatus.rejected:
        return "rejected", None
    if req.status == LoginRequestStatus.used:
        raise AppError("LOGIN_REQUEST_INVALID", status_code=404)
    if req.status == LoginRequestStatus.confirmed:
        user = await db.get(User, req.user_id)
        req.status = LoginRequestStatus.used
        if user is None or not user.is_active or user.deleted_at is not None:
            await db.commit()
            raise Forbidden("USER_BLOCKED")
        await after_login(db, user)
        return "confirmed", user
    if req.expires_at <= utcnow():
        return "expired", None
    return "pending", None


async def bind_login_request(db: AsyncSession, start_token: str, user: User) -> TelegramLoginRequest | None:
    """Botda /start login_<token>: so'rov shu Telegram foydalanuvchisiga bog'lanadi (tasdiqlash uchun)."""
    req = await db.scalar(select(TelegramLoginRequest).where(
        TelegramLoginRequest.start_token_hash == hash_token(start_token)).with_for_update())
    if req is None or req.status != LoginRequestStatus.pending or req.expires_at <= utcnow():
        return None
    if req.user_id is not None and req.user_id != user.id:
        return None
    req.user_id = user.id
    await db.commit()
    return req


async def resolve_login_request(db: AsyncSession, request_id: uuid.UUID, user: User, approve: bool) -> bool:
    req = await db.scalar(select(TelegramLoginRequest).where(TelegramLoginRequest.id == request_id)
                          .with_for_update())
    if req is None or req.user_id != user.id or req.status != LoginRequestStatus.pending \
            or req.expires_at <= utcnow():
        return False
    req.status = LoginRequestStatus.confirmed if approve else LoginRequestStatus.rejected
    req.confirmed_at = utcnow()
    await db.commit()
    return True


# ─── Tokenlar ─────────────────────────────────

async def issue_refresh_token(db: AsyncSession, user: User, user_agent: str | None,
                              family_id: uuid.UUID | None = None) -> str:
    token = new_token(48)
    db.add(RefreshToken(
        user_id=user.id,
        token_hash=hash_token(token),
        family_id=family_id or uuid.uuid4(),
        expires_at=utcnow() + timedelta(days=settings.REFRESH_TOKEN_TTL_DAYS),
        user_agent=(user_agent or "")[:255] or None,
    ))
    await db.commit()
    return token


def issue_access_token(user: User) -> tuple[str, int]:
    return create_access_token(user.id, user.role.value)


async def rotate_refresh_token(db: AsyncSession, token: str | None,
                               user_agent: str | None) -> tuple[User, str]:
    if not token:
        raise Unauthorized()
    stored = await db.scalar(
        select(RefreshToken).where(RefreshToken.token_hash == hash_token(token)).with_for_update())
    if stored is None:
        raise Unauthorized("TOKEN_INVALID")
    if stored.revoked_at is not None:
        # Bekor qilingan token qayta ishlatildi — ehtimol o'g'irlangan. Butun oilani bekor qilamiz.
        await db.execute(update(RefreshToken)
                         .where(RefreshToken.family_id == stored.family_id, RefreshToken.revoked_at.is_(None))
                         .values(revoked_at=utcnow()))
        await db.commit()
        log.warning("Refresh token qayta ishlatildi, oila bekor qilindi: user=%s", stored.user_id)
        raise Unauthorized("TOKEN_INVALID")
    if stored.expires_at <= utcnow():
        raise Unauthorized("TOKEN_EXPIRED")

    user = await db.get(User, stored.user_id)
    if user is None or not user.is_active or user.deleted_at is not None:
        raise Unauthorized("TOKEN_INVALID")
    stored.revoked_at = utcnow()
    new = await issue_refresh_token(db, user, user_agent, family_id=stored.family_id)
    return user, new


async def revoke_refresh_token(db: AsyncSession, token: str | None) -> None:
    if not token:
        return
    await db.execute(update(RefreshToken)
                     .where(RefreshToken.token_hash == hash_token(token), RefreshToken.revoked_at.is_(None))
                     .values(revoked_at=utcnow()))
    await db.commit()
