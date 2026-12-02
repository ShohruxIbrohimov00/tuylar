import re
import uuid
from datetime import datetime
from typing import Annotated

from pydantic import Field, field_validator

from app.core.schemas import CamelModel
from app.modules.reference.models import AttrScope, AttrType, CategoryKind, ProfileLayout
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


_SLUG = re.compile(r"^[a-z0-9][a-z0-9_-]{1,48}[a-z0-9]$")


class AdminCategoryIn(CamelModel):
    slug: Annotated[str, Field(min_length=3, max_length=50)]
    kind: CategoryKind
    profile_layout: ProfileLayout = ProfileLayout.service
    name_uz: Annotated[str, Field(min_length=2, max_length=100)]
    name_ru: Annotated[str, Field(min_length=2, max_length=100)]
    icon: Annotated[str, Field(max_length=50)] | None = None
    sort: Annotated[int, Field(ge=0, le=1000)] | None = None
    is_active: bool = True

    @field_validator("slug")
    @classmethod
    def _slug(cls, v: str) -> str:
        if not _SLUG.match(v):
            raise ValueError("slug: a-z, 0-9, - yoki _")
        return v


class AdminCategoryUpdate(CamelModel):
    kind: CategoryKind | None = None
    profile_layout: ProfileLayout | None = None
    name_uz: Annotated[str, Field(min_length=2, max_length=100)] | None = None
    name_ru: Annotated[str, Field(min_length=2, max_length=100)] | None = None
    icon: Annotated[str, Field(max_length=50)] | None = None
    sort: Annotated[int, Field(ge=0, le=1000)] | None = None
    is_active: bool | None = None


class AdminCategory(CamelModel):
    id: int
    slug: str
    kind: CategoryKind
    profile_layout: ProfileLayout
    name_uz: str
    name_ru: str
    icon: str | None
    sort: int
    is_active: bool
    vendors_count: int


_KEY = re.compile(r"^[a-z][a-z0-9_]{1,39}$")


class AttributeOptionIn(CamelModel):
    value: Annotated[str, Field(min_length=1, max_length=40, pattern=r"^[a-z0-9_]+$")]
    uz: Annotated[str, Field(min_length=1, max_length=80)]
    ru: Annotated[str, Field(min_length=1, max_length=80)]


class AdminAttributeIn(CamelModel):
    """Bo'lim xususiyati. `select`/`multiselect` uchun `options` majburiy."""

    key: Annotated[str, Field(min_length=2, max_length=40)]
    scope: AttrScope = AttrScope.vendor
    type: AttrType
    label_uz: Annotated[str, Field(min_length=1, max_length=100)]
    label_ru: Annotated[str, Field(min_length=1, max_length=100)]
    hint_uz: Annotated[str, Field(max_length=200)] | None = None
    hint_ru: Annotated[str, Field(max_length=200)] | None = None
    unit_uz: Annotated[str, Field(max_length=20)] | None = None
    unit_ru: Annotated[str, Field(max_length=20)] | None = None
    options: Annotated[list[AttributeOptionIn], Field(max_length=60)] = []
    required: bool = False
    filterable: bool = False
    sort: Annotated[int, Field(ge=0, le=1000)] = 0

    @field_validator("key")
    @classmethod
    def _key(cls, v: str) -> str:
        if not _KEY.match(v):
            raise ValueError("key: a-z, 0-9, _")
        return v


class AdminAttributeUpdate(CamelModel):
    label_uz: Annotated[str, Field(min_length=1, max_length=100)] | None = None
    label_ru: Annotated[str, Field(min_length=1, max_length=100)] | None = None
    hint_uz: Annotated[str, Field(max_length=200)] | None = None
    hint_ru: Annotated[str, Field(max_length=200)] | None = None
    unit_uz: Annotated[str, Field(max_length=20)] | None = None
    unit_ru: Annotated[str, Field(max_length=20)] | None = None
    options: Annotated[list[AttributeOptionIn], Field(max_length=60)] | None = None
    required: bool | None = None
    filterable: bool | None = None
    sort: Annotated[int, Field(ge=0, le=1000)] | None = None
