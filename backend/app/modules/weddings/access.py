"""To'y loyihasiga kirish huquqi (obyekt darajasidagi ruxsat).

view   — barcha a'zolar
edit   — owner, partner, organizer
manage — faqat owner (a'zolar, o'chirish)
A'zo bo'lmagan foydalanuvchi uchun 404 qaytadi: loyiha borligi oshkor qilinmaydi.
"""

import uuid
from dataclasses import dataclass
from typing import Annotated, Literal

from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import Forbidden, NotFound
from app.modules.users.models import User, UserRole
from app.modules.weddings.models import Wedding, WeddingMember, WeddingRole
from app.shared.deps import CurrentUser, DbSession

Level = Literal["view", "edit", "manage"]

LEVELS: dict[Level, set[WeddingRole]] = {
    "view": set(WeddingRole),
    "edit": {WeddingRole.owner, WeddingRole.partner, WeddingRole.organizer},
    "manage": {WeddingRole.owner},
}


@dataclass
class WeddingAccess:
    wedding: Wedding
    role: WeddingRole
    user: User

    def can(self, level: Level) -> bool:
        return self.role in LEVELS[level]


async def get_access(db: AsyncSession, wedding_id: uuid.UUID, user: User, level: Level = "view") -> WeddingAccess:
    wedding = await db.get(Wedding, wedding_id)
    if wedding is None:
        raise NotFound()
    if user.role == UserRole.admin:
        role = WeddingRole.owner
    else:
        member = await db.get(WeddingMember, (wedding_id, user.id))
        if member is None:
            raise NotFound()
        role = member.role
    access = WeddingAccess(wedding=wedding, role=role, user=user)
    if not access.can(level):
        raise Forbidden()
    return access


async def member_user_ids(db: AsyncSession, wedding_id: uuid.UUID,
                          roles: set[WeddingRole] | None = None) -> list[uuid.UUID]:
    stmt = select(WeddingMember.user_id).where(WeddingMember.wedding_id == wedding_id)
    if roles:
        stmt = stmt.where(WeddingMember.role.in_(roles))
    return list(await db.scalars(stmt))


def _dep(level: Level):
    async def dependency(wedding_id: uuid.UUID, user: CurrentUser, db: DbSession) -> WeddingAccess:
        return await get_access(db, wedding_id, user, level)

    return Depends(dependency)


ViewAccess = Annotated[WeddingAccess, _dep("view")]
EditAccess = Annotated[WeddingAccess, _dep("edit")]
ManageAccess = Annotated[WeddingAccess, _dep("manage")]
