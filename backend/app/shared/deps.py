import uuid
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.errors import Forbidden, Unauthorized
from app.core.security import decode_access_token
from app.modules.users.models import User
from app.shared.permissions import has_permission

bearer = HTTPBearer(auto_error=False)

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def _load_user(db: AsyncSession, token: str) -> User:
    payload = decode_access_token(token)
    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError):
        raise Unauthorized("TOKEN_INVALID") from None
    user = await db.get(User, user_id)
    if user is None or not user.is_active or user.deleted_at is not None:
        raise Unauthorized("TOKEN_INVALID")
    return user


async def get_current_user(
    db: DbSession,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User:
    if creds is None:
        raise Unauthorized()
    return await _load_user(db, creds.credentials)


async def get_optional_user(
    db: DbSession,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> User | None:
    if creds is None:
        return None
    try:
        return await _load_user(db, creds.credentials)
    except Unauthorized:
        return None


CurrentUser = Annotated[User, Depends(get_current_user)]
OptionalUser = Annotated[User | None, Depends(get_optional_user)]


def require_permission(permission: str):
    async def checker(user: CurrentUser) -> User:
        if not has_permission(user.role, permission):
            raise Forbidden()
        return user

    return Depends(checker)


def client_ip(request: Request) -> str | None:
    # Reverse proxy ortida uvicorn --proxy-headers X-Forwarded-For dan haqiqiy IP ni oladi
    return request.client.host if request.client else None
