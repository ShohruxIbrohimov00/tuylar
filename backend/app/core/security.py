import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import settings
from app.core.errors import Unauthorized

ALGORITHM = "HS256"


def utcnow() -> datetime:
    return datetime.now(UTC)


def create_access_token(user_id: uuid.UUID, role: str) -> tuple[str, int]:
    ttl = settings.ACCESS_TOKEN_TTL_MINUTES * 60
    now = utcnow()
    payload = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(seconds=ttl),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM), ttl


def decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise Unauthorized("TOKEN_EXPIRED") from None
    except jwt.InvalidTokenError:
        raise Unauthorized("TOKEN_INVALID") from None
    if payload.get("type") != "access":
        raise Unauthorized("TOKEN_INVALID")
    return payload


def new_token(nbytes: int = 32) -> str:
    """URL uchun xavfsiz tasodifiy token."""
    return secrets.token_urlsafe(nbytes)


def hash_token(token: str) -> str:
    """Bazada saqlanadigan tokenlar (refresh, taklif) uchun bir tomonlama hash."""
    return hashlib.sha256(token.encode()).hexdigest()


def hash_secret(value: str) -> str:
    """Qisqa sirlar (OTP kodi) uchun kalitli hash — bazadan kodni tiklab bo'lmaydi."""
    return hmac.new(settings.SECRET_KEY.encode(), value.encode(), hashlib.sha256).hexdigest()


def secrets_equal(a: str, b: str) -> bool:
    return hmac.compare_digest(a, b)


def generate_otp(length: int = 6) -> str:
    return "".join(secrets.choice("0123456789") for _ in range(length))


def sign(value: str, expires_at: int) -> str:
    msg = f"{value}:{expires_at}".encode()
    return hmac.new(settings.SECRET_KEY.encode(), msg, hashlib.sha256).hexdigest()


def hash_ip(ip: str | None) -> str | None:
    if not ip:
        return None
    return hash_secret(f"ip:{ip}")[:32]
