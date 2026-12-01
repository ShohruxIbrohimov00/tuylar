"""Buyruqlar qatori: birinchi administratorni tayinlash.

    python -m app.cli set-role +998901234567 admin

Foydalanuvchi avval ilovada kamida bir marta kirgan bo'lishi kerak.
"""

import asyncio
import sys

from sqlalchemy import select

import app.models  # noqa: F401  (barcha jadvallar metadata'ga yuklansin)
from app.core.db import SessionLocal, engine
from app.core.phone import normalize_phone
from app.modules.users.models import User, UserRole


async def set_role(phone: str, role: str) -> None:
    async with SessionLocal() as db:
        user = await db.scalar(select(User).where(User.phone == normalize_phone(phone)))
        if user is None:
            raise SystemExit("Foydalanuvchi topilmadi: avval ilovaga shu raqam bilan kiring")
        user.role = UserRole(role)
        await db.commit()
        print(f"{user.phone}: rol = {user.role.value}")
    await engine.dispose()


def main() -> None:
    if len(sys.argv) != 4 or sys.argv[1] != "set-role" or sys.argv[3] not in {r.value for r in UserRole}:
        raise SystemExit(__doc__)
    asyncio.run(set_role(sys.argv[2], sys.argv[3]))


if __name__ == "__main__":
    main()
