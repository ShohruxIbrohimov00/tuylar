from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.modules.media import service as media_service
from app.modules.media.models import Media, MediaKind
from app.modules.reference.models import Region
from app.modules.users.models import User
from app.modules.users.schemas import UserOut, UserUpdate


async def user_out(db: AsyncSession, user: User) -> UserOut:
    out = UserOut.model_validate(user)
    out.has_telegram = user.telegram_id is not None
    if user.avatar_media_id:
        media = await db.get(Media, user.avatar_media_id)
        if media:
            m = media_service.media_out(media)
            out.avatar_url = m.thumb_url or m.url
    return out


async def update_me(db: AsyncSession, user: User, data: UserUpdate) -> User:
    changes = data.model_dump(exclude_unset=True)
    if changes.get("region_id") is not None and await db.get(Region, changes["region_id"]) is None:
        raise AppError("VALIDATION_ERROR", details=[{"field": "regionId", "message": "not found"}],
                       status_code=422)
    if changes.get("avatar_media_id") is not None:
        await media_service.ensure_usable(db, [changes["avatar_media_id"]], {user.id}, MediaKind.image)
    if changes.get("telegram_notify") is None:
        changes.pop("telegram_notify", None)
    for key, value in changes.items():
        setattr(user, key, value)
    await db.commit()
    await db.refresh(user)
    return user
