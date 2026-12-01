import logging
import uuid
from datetime import timedelta

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import ratelimit
from app.core.config import settings
from app.core.errors import AppError, Forbidden, Unauthorized
from app.core.phone import mask_phone, normalize_phone
from app.core.security import (
    create_access_token,
    generate_otp,
    hash_ip,
    hash_secret,
    hash_token,
    new_token,
    secrets_equal,
    utcnow,
)
from app.core.tasks import enqueue
from app.integrations.sms import OTP_TEMPLATE
from app.modules.auth.models import OtpRequest, RefreshToken
from app.modules.users.models import User

log = logging.getLogger("app.auth")

RESEND_SECONDS = 60


async def send_otp(db: AsyncSession, raw_phone: str, ip: str | None) -> tuple[int, int]:
    phone = normalize_phone(raw_phone)
    # SMS-bombing'dan himoya: raqam va IP bo'yicha limitlar
    await ratelimit.hit(f"otp:phone:min:{phone}", 1, RESEND_SECONDS)
    await ratelimit.hit(f"otp:phone:hour:{phone}", 5, 3600)
    if ip:
        await ratelimit.hit(f"otp:ip:{ip}", 20, 3600)

    code = generate_otp()
    db.add(OtpRequest(
        phone=phone,
        code_hash=hash_secret(f"{phone}:{code}"),
        expires_at=utcnow() + timedelta(seconds=settings.OTP_TTL_SECONDS),
        ip_hash=hash_ip(ip),
    ))
    await db.commit()

    if settings.ENVIRONMENT == "development":
        log.warning("DEV OTP %s: %s", mask_phone(phone), code)
    await enqueue("send_sms_task", phone=phone, text=OTP_TEMPLATE.format(code=code))
    return settings.OTP_TTL_SECONDS, RESEND_SECONDS


async def verify_otp(db: AsyncSession, raw_phone: str, code: str) -> tuple[User, bool]:
    phone = normalize_phone(raw_phone)
    await ratelimit.hit(f"otp:verify:{phone}", 20, 3600)

    otp = await db.scalar(
        select(OtpRequest)
        .where(OtpRequest.phone == phone, OtpRequest.consumed_at.is_(None))
        .order_by(OtpRequest.created_at.desc())
        .limit(1)
        .with_for_update()
    )
    if otp is None or otp.expires_at <= utcnow():
        raise AppError("OTP_EXPIRED")
    if otp.attempts >= settings.OTP_MAX_ATTEMPTS:
        raise AppError("OTP_TOO_MANY_ATTEMPTS")

    if not secrets_equal(otp.code_hash, hash_secret(f"{phone}:{code}")):
        otp.attempts += 1
        await db.commit()
        raise AppError("OTP_INVALID", details={"attemptsLeft": settings.OTP_MAX_ATTEMPTS - otp.attempts})

    otp.consumed_at = utcnow()
    user = await db.scalar(select(User).where(User.phone == phone))
    is_new = user is None
    if user is None:
        user = User(phone=phone)
        db.add(user)
    elif not user.is_active or user.deleted_at is not None:
        await db.commit()
        raise Forbidden("USER_BLOCKED")
    user.last_login_at = utcnow()
    await db.commit()
    return user, is_new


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
