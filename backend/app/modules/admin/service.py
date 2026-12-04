import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, Conflict, NotFound
from app.core.security import utcnow
from app.modules.admin import schemas as A
from app.modules.audit import service as audit
from app.modules.audit.models import AuditLog
from app.modules.guests.models import Guest  # noqa: F401  (modellar to'liq yuklansin)
from app.modules.invitations.models import InvitationSite, SiteStatus
from app.modules.notifications import service as notifications
from app.modules.reference.attributes import attribute_out
from app.modules.reference.models import AttrType, Category, CategoryAttribute
from app.modules.reference.schemas import CategoryAttributeOut
from app.modules.users.models import User, UserRole
from app.modules.vendors import engagement
from app.modules.vendors import service as vendors_service
from app.modules.vendors.engagement_schemas import ReviewOut  # noqa: F401
from app.modules.vendors.models import Inquiry, Review, ReviewStatus, Vendor, VendorStatus
from app.modules.weddings.models import Wedding


async def _count_by(db: AsyncSession, col, model) -> dict[str, int]:
    rows = (await db.execute(select(col, func.count()).select_from(model).group_by(col))).all()
    return {(k.value if hasattr(k, "value") else str(k)): v for k, v in rows}


async def stats(db: AsyncSession) -> A.AdminStats:
    by_role = await _count_by(db, User.role, User)
    by_status = await _count_by(db, Vendor.status, Vendor)
    return A.AdminStats(
        users_total=sum(by_role.values()), users_by_role={r.value: by_role.get(r.value, 0) for r in UserRole},
        weddings_total=await db.scalar(select(func.count()).select_from(Wedding)) or 0,
        vendors_by_status={s.value: by_status.get(s.value, 0) for s in VendorStatus},
        inquiries_total=await db.scalar(select(func.count()).select_from(Inquiry)) or 0,
        reviews_pending=await db.scalar(
            select(func.count()).select_from(Review).where(Review.status == ReviewStatus.pending)) or 0,
        invitations_published=await db.scalar(select(func.count()).select_from(InvitationSite).where(
            InvitationSite.status == SiteStatus.published)) or 0,
    )


# ─── Foydalanuvchilar ─────────────────────────

async def list_users(db: AsyncSession, q: str | None, role: UserRole | None, offset: int, limit: int):
    cond = []
    if role:
        cond.append(User.role == role)
    if q and q.strip():
        like = "%" + q.strip().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        cond.append(User.phone.ilike(like, escape="\\") | User.name.ilike(like, escape="\\"))
    total = await db.scalar(select(func.count()).select_from(User).where(*cond)) or 0
    rows = await db.scalars(select(User).where(*cond).order_by(User.created_at.desc()).offset(offset).limit(limit))
    return [A.AdminUser.model_validate(u) for u in rows], total


async def update_user(db: AsyncSession, actor: User, user_id: uuid.UUID, data: A.AdminUserUpdate,
                      ip: str | None) -> A.AdminUser:
    user = await db.get(User, user_id)
    if user is None or user.deleted_at is not None:
        raise NotFound()
    changes = data.model_dump(exclude_unset=True, exclude_none=True)
    if user.id == actor.id and changes:
        raise Conflict("CANNOT_MODIFY_SELF")
    before = {k: (getattr(user, k).value if hasattr(getattr(user, k), "value") else getattr(user, k))
              for k in changes}
    for key, value in changes.items():
        setattr(user, key, value)
    audit.record(db, actor.id, "user.update", "user", user.id,
                 changes={"before": before, "after": {k: (v.value if hasattr(v, "value") else v)
                                                      for k, v in changes.items()}}, ip=ip)
    await db.commit()
    return A.AdminUser.model_validate(user)


# ─── Vendorlar ────────────────────────────────

async def list_vendors(db: AsyncSession, status: VendorStatus | None, q: str | None, offset: int, limit: int):
    cond = []
    if status:
        cond.append(Vendor.status == status)
    if q and q.strip():
        cond.append(Vendor.name.ilike("%" + q.strip().replace("%", "\\%").replace("_", "\\_") + "%", escape="\\"))
    total = await db.scalar(select(func.count()).select_from(Vendor).where(*cond)) or 0
    vendors = list(await db.scalars(select(Vendor).where(*cond).order_by(
        # Moderatsiya kutayotganlar birinchi, eng eskisi tepada
        (Vendor.status != VendorStatus.pending), Vendor.created_at).offset(offset).limit(limit)))
    cards = await vendors_service.cards(db, vendors)
    owners = {u.id: u for u in await db.scalars(select(User).where(User.id.in_({v.owner_user_id for v in vendors})))}
    rows = [A.AdminVendorRow(**c.model_dump(), status=v.status, reject_reason=v.reject_reason,
                             owner_phone=owners[v.owner_user_id].phone if v.owner_user_id in owners else None,
                             created_at=v.created_at) for c, v in zip(cards, vendors, strict=True)]
    return rows, total


async def get_vendor(db: AsyncSession, vendor_id: uuid.UUID) -> Vendor:
    vendor = await db.get(Vendor, vendor_id)
    if vendor is None:
        raise NotFound("VENDOR_NOT_FOUND")
    return vendor


async def _transition(db: AsyncSession, actor: User, vendor_id: uuid.UUID, allowed: set[VendorStatus],
                      target: VendorStatus, action: str, notice: str, reason: str | None, ip: str | None) -> Vendor:
    vendor = await get_vendor(db, vendor_id)
    if vendor.status not in allowed:
        raise Conflict("VENDOR_STATUS_INVALID")
    vendor.status = target
    vendor.reject_reason = reason if target in (VendorStatus.rejected, VendorStatus.suspended) else None
    if target == VendorStatus.active:
        vendor.published_at = vendor.published_at or utcnow()
    audit.record(db, actor.id, action, "vendor", vendor.id, changes={"reason": reason} if reason else None, ip=ip)
    notifications.notify(db, [vendor.owner_user_id], notice, {
        "vendorId": str(vendor.id), "name": vendor.name, **({"reason": reason} if reason else {})})
    await db.commit()
    return vendor


async def approve(db, actor, vendor_id, ip):
    return await _transition(db, actor, vendor_id, {VendorStatus.pending, VendorStatus.suspended},
                             VendorStatus.active, "vendor.approve", "vendor_approved", None, ip)


async def reject(db, actor, vendor_id, reason, ip):
    return await _transition(db, actor, vendor_id, {VendorStatus.pending}, VendorStatus.rejected,
                             "vendor.reject", "vendor_rejected", reason, ip)


async def suspend(db, actor, vendor_id, reason, ip):
    return await _transition(db, actor, vendor_id, {VendorStatus.active}, VendorStatus.suspended,
                             "vendor.suspend", "vendor_suspended", reason, ip)


async def set_flags(db: AsyncSession, actor: User, vendor_id: uuid.UUID, flags: A.VendorFlags,
                    ip: str | None) -> Vendor:
    vendor = await get_vendor(db, vendor_id)
    changes = flags.model_dump(exclude_none=True)
    for key, value in changes.items():
        setattr(vendor, key, value)
    audit.record(db, actor.id, "vendor.flags", "vendor", vendor.id, changes=changes, ip=ip)
    await db.commit()
    return vendor


# ─── Sharhlar ─────────────────────────────────

async def list_reviews(db: AsyncSession, status: ReviewStatus, offset: int, limit: int):
    total = await db.scalar(select(func.count()).select_from(Review).where(Review.status == status)) or 0
    rows = (await db.execute(
        select(Review, User, Vendor).join(User, User.id == Review.author_id).join(Vendor, Vendor.id == Review.vendor_id)
        .where(Review.status == status).order_by(Review.created_at).offset(offset).limit(limit))).all()
    items = [A.AdminReview(**engagement.review_out(r, u, with_status=True).model_dump(),
                           vendor_id=v.id, vendor_name=v.name, vendor_slug=v.slug) for r, u, v in rows]
    return items, total


async def moderate_review(db: AsyncSession, actor: User, review_id: uuid.UUID, approve: bool, ip: str | None):
    review = await db.get(Review, review_id)
    if review is None:
        raise NotFound()
    review.status = ReviewStatus.published if approve else ReviewStatus.rejected
    await engagement.recalc_rating(db, review.vendor_id)
    vendor = await db.get(Vendor, review.vendor_id)
    audit.record(db, actor.id, "review.approve" if approve else "review.reject", "review", review.id, ip=ip)
    if approve:
        notifications.notify(db, [vendor.owner_user_id], "review_published",
                             {"vendorId": str(vendor.id), "reviewId": str(review.id), "rating": review.rating})
    await db.commit()
    author = await db.get(User, review.author_id)
    return A.AdminReview(**engagement.review_out(review, author, with_status=True).model_dump(),
                         vendor_id=vendor.id, vendor_name=vendor.name, vendor_slug=vendor.slug)


# ─── Audit ────────────────────────────────────

async def audit_logs(db: AsyncSession, action: str | None, entity_type: str | None, offset: int, limit: int):
    cond = []
    if action:
        cond.append(AuditLog.action == action)
    if entity_type:
        cond.append(AuditLog.entity_type == entity_type)
    total = await db.scalar(select(func.count()).select_from(AuditLog).where(*cond)) or 0
    rows = (await db.execute(select(AuditLog, User.name).outerjoin(User, User.id == AuditLog.actor_user_id)
                             .where(*cond).order_by(AuditLog.id.desc()).offset(offset).limit(limit))).all()
    return [A.AuditEntry(id=a.id, actor_user_id=a.actor_user_id, actor_name=name, action=a.action,
                         entity_type=a.entity_type, entity_id=a.entity_id, changes=a.changes,
                         created_at=a.created_at) for a, name in rows], total




# ─── Kategoriyalar (bo'limlar) ──────────────────

async def _category_out(db: AsyncSession, c: Category) -> A.AdminCategory:
    n = await db.scalar(select(func.count()).select_from(Vendor).where(Vendor.category_id == c.id)) or 0
    return A.AdminCategory(id=c.id, slug=c.slug, kind=c.kind, profile_layout=c.profile_layout, name_uz=c.name_uz,
                           name_ru=c.name_ru, icon=c.icon,
                           sort=c.sort, is_active=c.is_active, vendors_count=n)


async def list_categories(db: AsyncSession) -> list[A.AdminCategory]:
    rows = (await db.scalars(select(Category).order_by(Category.sort, Category.id))).all()
    return [await _category_out(db, c) for c in rows]


async def create_category(db: AsyncSession, actor: User, data: A.AdminCategoryIn, ip: str | None) -> A.AdminCategory:
    if await db.scalar(select(Category.id).where(Category.slug == data.slug)):
        raise Conflict("SLUG_TAKEN")
    sort = data.sort
    if sort is None:
        sort = (await db.scalar(select(func.coalesce(func.max(Category.sort), 0))) or 0) + 1
    c = Category(slug=data.slug, kind=data.kind, profile_layout=data.profile_layout,
                 name_uz=data.name_uz.strip(), name_ru=data.name_ru.strip(),
                 icon=data.icon, sort=sort, is_active=data.is_active)
    db.add(c)
    await db.flush()
    audit.record(db, actor.id, "category.create", "category", str(c.id), ip=ip)
    await db.commit()
    return await _category_out(db, c)


async def _category(db: AsyncSession, category_id: int) -> Category:
    c = await db.get(Category, category_id)
    if c is None:
        raise NotFound()
    return c


async def update_category(db: AsyncSession, actor: User, category_id: int, data: A.AdminCategoryUpdate,
                          ip: str | None) -> A.AdminCategory:
    c = await _category(db, category_id)
    changes = data.model_dump(exclude_unset=True)
    if "kind" in changes and changes["kind"] != c.kind:
        if await db.scalar(select(func.count()).select_from(Vendor).where(Vendor.category_id == c.id)):
            raise Conflict("CATEGORY_IN_USE")  # turini o'zgartirish mavjud profillarni buzadi
    for key, value in changes.items():
        if value is None and key != "icon":
            continue
        setattr(c, key, value)
    audit.record(db, actor.id, "category.update", "category", str(c.id), ip=ip)
    await db.commit()
    return await _category_out(db, c)


async def delete_category(db: AsyncSession, actor: User, category_id: int, ip: str | None) -> None:
    c = await _category(db, category_id)
    if await db.scalar(select(func.count()).select_from(Vendor).where(Vendor.category_id == c.id)):
        raise Conflict("CATEGORY_IN_USE")
    await db.delete(c)
    audit.record(db, actor.id, "category.delete", "category", str(category_id), ip=ip)
    await db.commit()


# ─── Bo'lim xususiyatlari ──────────────────────

def _check_options(attr_type: AttrType, options: list) -> None:
    if attr_type in (AttrType.select, AttrType.multiselect):
        values = [o["value"] for o in options]
        if not values or len(values) != len(set(values)):
            raise AppError("VALIDATION_ERROR", status_code=422,
                           details=[{"field": "options", "message": "options required and unique"}])


async def list_attributes(db: AsyncSession, category_id: int) -> list[CategoryAttributeOut]:
    await _category(db, category_id)
    rows = await db.scalars(select(CategoryAttribute).where(CategoryAttribute.category_id == category_id)
                            .order_by(CategoryAttribute.scope, CategoryAttribute.sort, CategoryAttribute.id))
    return [attribute_out(a) for a in rows]


async def create_attribute(db: AsyncSession, actor: User, category_id: int, data: A.AdminAttributeIn,
                           ip: str | None) -> CategoryAttributeOut:
    await _category(db, category_id)
    if await db.scalar(select(CategoryAttribute.id).where(
            CategoryAttribute.category_id == category_id, CategoryAttribute.scope == data.scope,
            CategoryAttribute.key == data.key)):
        raise Conflict("ATTRIBUTE_EXISTS")
    payload = data.model_dump()
    _check_options(data.type, payload["options"])
    a = CategoryAttribute(category_id=category_id, **payload)
    db.add(a)
    await db.flush()
    audit.record(db, actor.id, "category_attribute.create", "category", str(category_id),
                 changes={"key": data.key}, ip=ip)
    await db.commit()
    return attribute_out(a)


async def update_attribute(db: AsyncSession, actor: User, attribute_id: int, data: A.AdminAttributeUpdate,
                           ip: str | None) -> CategoryAttributeOut:
    a = await db.get(CategoryAttribute, attribute_id)
    if a is None:
        raise NotFound()
    changes = data.model_dump(exclude_unset=True)
    if changes.get("options") is not None:
        _check_options(a.type, changes["options"])
    for key, value in changes.items():
        if value is None and key in ("label_uz", "label_ru", "options", "required", "filterable", "sort"):
            continue
        setattr(a, key, value)
    audit.record(db, actor.id, "category_attribute.update", "category", str(a.category_id),
                 changes={"key": a.key}, ip=ip)
    await db.commit()
    return attribute_out(a)


async def delete_attribute(db: AsyncSession, actor: User, attribute_id: int, ip: str | None) -> None:
    """Ta'rif o'chiriladi; vendorlardagi eski qiymat ko'rsatilmaydi (keyingi saqlashda tozalanadi)."""
    a = await db.get(CategoryAttribute, attribute_id)
    if a is None:
        raise NotFound()
    audit.record(db, actor.id, "category_attribute.delete", "category", str(a.category_id),
                 changes={"key": a.key}, ip=ip)
    await db.delete(a)
    await db.commit()
