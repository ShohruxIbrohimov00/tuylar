import uuid
from datetime import datetime
from typing import Annotated

from pydantic import Field

from app.core.schemas import CamelModel
from app.modules.users.models import UserRole
from app.modules.vendors.engagement_schemas import ReviewOut
from app.modules.vendors.models import ReviewStatus, VendorStatus
from app.modules.vendors.schemas import VendorCard


class AdminStats(CamelModel):
    users_total: int
    users_by_role: dict[str, int]
    weddings_total: int
    vendors_by_status: dict[str, int]
    inquiries_total: int
    reviews_pending: int
    invitations_published: int


class AdminUser(CamelModel):
    id: uuid.UUID
    phone: str
    name: str | None
    role: UserRole
    is_active: bool
    created_at: datetime
    last_login_at: datetime | None


class AdminUserUpdate(CamelModel):
    role: UserRole | None = None
    is_active: bool | None = None


class AdminVendorRow(VendorCard):
    status: VendorStatus
    reject_reason: str | None
    owner_phone: str | None
    created_at: datetime


class Reason(CamelModel):
    reason: Annotated[str, Field(min_length=3, max_length=500)]


class OptionalReason(CamelModel):
    reason: Annotated[str, Field(max_length=500)] | None = None


class VendorFlags(CamelModel):
    is_verified: bool | None = None
    is_pro: bool | None = None


class AdminReview(ReviewOut):
    vendor_id: uuid.UUID
    vendor_name: str
    vendor_slug: str


class AuditEntry(CamelModel):
    id: int
    actor_user_id: uuid.UUID | None
    actor_name: str | None
    action: str
    entity_type: str
    entity_id: str
    changes: dict | None
    created_at: datetime


ReviewFilter = ReviewStatus
