import uuid
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_ip
from app.modules.audit.models import AuditLog


def record(db: AsyncSession, actor_id: uuid.UUID | None, action: str, entity_type: str,
           entity_id: Any, changes: dict | None = None, ip: str | None = None) -> None:
    """Audit yozuvini sessiyaga qo'shadi; asosiy amal bilan bitta tranzaksiyada commit qilinadi."""
    db.add(AuditLog(actor_user_id=actor_id, action=action, entity_type=entity_type,
                    entity_id=str(entity_id), changes=changes, ip_hash=hash_ip(ip)))
