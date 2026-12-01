from fastapi import APIRouter

from app.modules.users import service
from app.modules.users.schemas import UserOut, UserUpdate
from app.shared.deps import CurrentUser, DbSession

router = APIRouter(prefix="/me", tags=["Me"])


@router.get("", response_model=UserOut)
async def get_me(user: CurrentUser, db: DbSession):
    return await service.user_out(db, user)


@router.patch("", response_model=UserOut)
async def update_me(body: UserUpdate, user: CurrentUser, db: DbSession):
    return await service.user_out(db, await service.update_me(db, user, body))
