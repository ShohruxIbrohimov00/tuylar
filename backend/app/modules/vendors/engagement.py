import uuid

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import ratelimit
from app.core.errors import AppError, Conflict, Forbidden, NotFound
from app.core.security import utcnow
from app.modules.audit import service as audit
from app.modules.notifications import service as notifications
from app.modules.reference.models import Category
from app.modules.users.models import User
from app.modules.vendors import engagement_schemas as E
from app.modules.vendors import service
from app.modules.vendors.models import (
    Favorite,
    Inquiry,
    InquiryStatus,
    Review,
    ReviewStatus,
    Vendor,
    VendorService,
)
from app.modules.weddings.access import member_user_ids
from app.modules.weddings.models import Wedding, WeddingMember, WeddingRole


def _author_name(user: User | None) -> str:
    """Maxfiylik: "Aziza K." ko'rinishida."""
    parts = (user.name or "").split() if user else []
    if not parts:
        return "—"
    return parts[0] if len(parts) == 1 else f"{parts[0]} {parts[1][0]}."


# ─── So'rovlar ────────────────────────────────

async def create_inquiry(db: AsyncSession, slug: str, data: E.InquiryCreate, user: User | None,
                         ip: str | None) -> Inquiry:
    vendor = await service.get_public(db, slug, ip, count_view=False)
    if ip:
        await ratelimit.hit(f"inquiry:ip:{ip}", 20, 86400)
    await ratelimit.hit(f"inquiry:{vendor.id}:{data.phone}", 3, 86400)
    if user and user.id == vendor.owner_user_id:
        raise Forbidden()
    if data.wedding_id is not None:
        if user is None or user.id not in await member_user_ids(db, data.wedding_id) \
                or await db.get(Wedding, data.wedding_id) is None:
            raise AppError("VALIDATION_ERROR", status_code=422,
                           details=[{"field": "weddingId", "message": "not found"}])
    if data.service_id is not None:
        svc = await db.get(VendorService, data.service_id)
        if svc is None or svc.vendor_id != vendor.id:
            raise AppError("VALIDATION_ERROR", status_code=422,
                           details=[{"field": "serviceId", "message": "not found"}])
    wedding_id = data.wedding_id
    if wedding_id is None and user is not None:
        # Mijozning yagona to'yi bo'lsa so'rov o'shanga bog'lanadi (bron shu to'yga yoziladi)
        ids = list(await db.scalars(select(WeddingMember.wedding_id).where(
            WeddingMember.user_id == user.id,
            WeddingMember.role.in_([WeddingRole.owner, WeddingRole.partner, WeddingRole.organizer]))))
        wedding_id = ids[0] if len(ids) == 1 else None
    inquiry = Inquiry(vendor_id=vendor.id, user_id=user.id if user else None, wedding_id=wedding_id,
                      name=data.name.strip(), phone=data.phone, event_date=data.event_date,
                      guest_count=data.guest_count, message=data.message,
                      contact_channel=data.contact_channel, slot=data.slot, service_id=data.service_id,
                      client_read_at=utcnow() if user else None)
    db.add(inquiry)
    await db.flush()
    notifications.notify(db, [vendor.owner_user_id], "inquiry_received", {
        "vendorId": str(vendor.id), "inquiryId": str(inquiry.id), "name": inquiry.name})
    await db.commit()
    return inquiry


def inquiry_out(i: Inquiry, vendor: Vendor | None = None, category: Category | None = None,
                unread: int = 0, offer=None) -> E.InquiryOut:
    out = E.InquiryOut.model_validate(i)
    out.unread = unread
    if offer is not None:
        out.offer = E.OfferBrief(event_date=offer.event_date, price_total=offer.price_total,
                                 status=offer.status, author=offer.author)
    if vendor:
        out.vendor = E.VendorBrief(slug=vendor.slug, name=vendor.name,
                                   category_name=category.name_uz if category else None)
    return out


async def _decorate(db: AsyncSession, rows: list[tuple[Inquiry, Vendor | None, Category | None]],
                    user: User, role) -> list[E.InquiryOut]:
    from app.modules.bookings import service as bookings

    inquiries = [r[0] for r in rows]
    unread = await bookings.unread_counts(db, inquiries, user.id, role)
    offers = await bookings.latest_offers(db, [i.id for i in inquiries])
    return [inquiry_out(i, v, c, unread.get(i.id, 0), offers.get(i.id)) for i, v, c in rows]


async def list_vendor_inquiries(db: AsyncSession, user: User, status: InquiryStatus | None,
                                offset: int, limit: int) -> tuple[list[E.InquiryOut], int]:
    from app.modules.bookings.models import Party

    vendor = await service.get_own(db, user)
    cond = [Inquiry.vendor_id == vendor.id]
    if status:
        cond.append(Inquiry.status == status)
    total = await db.scalar(select(func.count()).select_from(Inquiry).where(*cond)) or 0
    rows = await db.scalars(select(Inquiry).where(*cond).order_by(Inquiry.last_activity_at.desc())
                            .offset(offset).limit(limit))
    return await _decorate(db, [(i, None, None) for i in rows], user, Party.vendor), total


async def set_inquiry_status(db: AsyncSession, user: User, inquiry_id: uuid.UUID,
                             status: InquiryStatus) -> Inquiry:
    vendor = await service.get_own(db, user)
    inquiry = await db.get(Inquiry, inquiry_id)
    if inquiry is None or inquiry.vendor_id != vendor.id:
        raise NotFound()
    # Bron faqat taklif qabul qilinganda bo'ladi; qo'lda faqat "ko'rildi / javob berildi / rad etildi"
    if status not in (InquiryStatus.viewed, InquiryStatus.replied, InquiryStatus.lost) \
            or inquiry.status in (InquiryStatus.booked, InquiryStatus.cancelled):
        raise Conflict("INQUIRY_CLOSED" if inquiry.status in (InquiryStatus.booked, InquiryStatus.cancelled)
                       else "VALIDATION_ERROR")
    inquiry.status = status
    await db.commit()
    return inquiry


async def list_my_inquiries(db: AsyncSession, user: User, offset: int,
                            limit: int) -> tuple[list[E.InquiryOut], int]:
    from app.modules.bookings.models import Party

    total = await db.scalar(select(func.count()).select_from(Inquiry).where(Inquiry.user_id == user.id)) or 0
    rows = (await db.execute(select(Inquiry, Vendor, Category).join(Vendor, Vendor.id == Inquiry.vendor_id)
                             .join(Category, Category.id == Vendor.category_id)
                             .where(Inquiry.user_id == user.id).order_by(Inquiry.last_activity_at.desc())
                             .offset(offset).limit(limit))).all()
    return await _decorate(db, [tuple(r) for r in rows], user, Party.client), total


# ─── Sharhlar ─────────────────────────────────

async def recalc_rating(db: AsyncSession, vendor_id: uuid.UUID) -> None:
    avg, count = (await db.execute(select(func.avg(Review.rating), func.count()).where(
        Review.vendor_id == vendor_id, Review.status == ReviewStatus.published))).one()
    vendor = await db.get(Vendor, vendor_id)
    vendor.rating_avg = float(avg or 0)
    vendor.rating_count = count or 0


async def create_review(db: AsyncSession, slug: str, data: E.ReviewCreate, user: User, ip: str | None) -> Review:
    vendor = await service.get_public(db, slug, ip, count_view=False)
    if vendor.owner_user_id == user.id:
        raise Forbidden("CANNOT_REVIEW_OWN")
    await ratelimit.hit(f"review:{user.id}", 10, 86400)
    if await db.scalar(select(Review.id).where(Review.vendor_id == vendor.id, Review.author_id == user.id)):
        raise Conflict("REVIEW_EXISTS")
    review = Review(vendor_id=vendor.id, author_id=user.id, rating=data.rating, text=(data.text or "").strip() or None,
                    wedding_date=data.wedding_date, status=ReviewStatus.pending)
    db.add(review)
    audit.record(db, user.id, "review.create", "vendor", vendor.id, ip=ip)
    await db.flush()
    notifications.notify(db, await notifications.staff_ids(db), "review_submitted", {
        "reviewId": str(review.id), "vendorId": str(vendor.id), "vendorName": vendor.name,
        "rating": review.rating, "text": (review.text or "")[:300]})
    await db.commit()
    return review


def review_out(r: Review, author: User | None, with_status: bool = False) -> E.ReviewOut:
    return E.ReviewOut(id=r.id, author_name=_author_name(author), rating=r.rating, text=r.text,
                       wedding_date=r.wedding_date, vendor_reply=r.vendor_reply, replied_at=r.replied_at,
                       created_at=r.created_at, status=r.status if with_status else None)


async def list_reviews(db: AsyncSession, vendor_id: uuid.UUID, offset: int,
                       limit: int) -> tuple[list[E.ReviewOut], int]:
    cond = [Review.vendor_id == vendor_id, Review.status == ReviewStatus.published]
    total = await db.scalar(select(func.count()).select_from(Review).where(*cond)) or 0
    rows = (await db.execute(select(Review, User).join(User, User.id == Review.author_id).where(*cond)
                             .order_by(Review.created_at.desc()).offset(offset).limit(limit))).all()
    return [review_out(r, u) for r, u in rows], total


async def my_review(db: AsyncSession, slug: str, user: User) -> E.ReviewOut:
    vendor = await service.get_public(db, slug, None, count_view=False)
    review = await db.scalar(select(Review).where(Review.vendor_id == vendor.id, Review.author_id == user.id))
    if review is None:
        raise NotFound()
    return review_out(review, user, with_status=True)


async def reply_to_review(db: AsyncSession, user: User, review_id: uuid.UUID, text: str) -> E.ReviewOut:
    from app.core.security import utcnow

    vendor = await service.get_own(db, user)
    review = await db.get(Review, review_id)
    if review is None or review.vendor_id != vendor.id or review.status != ReviewStatus.published:
        raise NotFound()
    review.vendor_reply = text.strip()
    review.replied_at = utcnow()
    await db.commit()
    return review_out(review, await db.get(User, review.author_id))


# ─── Sevimlilar ───────────────────────────────

async def add_favorite(db: AsyncSession, user: User, vendor_id: uuid.UUID) -> None:
    vendor = await db.get(Vendor, vendor_id)
    if vendor is None or vendor.status.value != "active":
        raise NotFound("VENDOR_NOT_FOUND")
    if await db.get(Favorite, (user.id, vendor_id)) is None:
        count = await db.scalar(select(func.count()).select_from(Favorite).where(Favorite.user_id == user.id)) or 0
        if count >= 500:
            raise AppError("LIMIT_REACHED", status_code=409)
        db.add(Favorite(user_id=user.id, vendor_id=vendor_id))
        await db.commit()


async def remove_favorite(db: AsyncSession, user: User, vendor_id: uuid.UUID) -> None:
    await db.execute(delete(Favorite).where(Favorite.user_id == user.id, Favorite.vendor_id == vendor_id))
    await db.commit()


async def favorite_ids(db: AsyncSession, user: User) -> list[uuid.UUID]:
    return list(await db.scalars(select(Favorite.vendor_id).where(Favorite.user_id == user.id)
                                 .order_by(Favorite.created_at.desc())))


async def favorites(db: AsyncSession, user: User, offset: int, limit: int):
    from app.modules.vendors.models import VendorStatus

    cond = [Favorite.user_id == user.id, Vendor.status == VendorStatus.active]
    total = await db.scalar(select(func.count()).select_from(Favorite).join(Vendor, Vendor.id == Favorite.vendor_id)
                            .where(*cond)) or 0
    vendors = list(await db.scalars(select(Vendor).join(Favorite, Favorite.vendor_id == Vendor.id).where(*cond)
                                    .order_by(Favorite.created_at.desc()).offset(offset).limit(limit)))
    return await service.cards(db, vendors), total


# ─── Statistika ───────────────────────────────

async def stats(db: AsyncSession, user: User) -> E.VendorStats:
    vendor = await service.get_own(db, user)
    by_status = dict((await db.execute(select(Inquiry.status, func.count()).where(Inquiry.vendor_id == vendor.id)
                                       .group_by(Inquiry.status))).all())
    by_status = {k.value if hasattr(k, "value") else k: v for k, v in by_status.items()}
    favs = await db.scalar(select(func.count()).select_from(Favorite).where(Favorite.vendor_id == vendor.id)) or 0
    pending = await db.scalar(select(func.count()).select_from(Review).where(
        Review.vendor_id == vendor.id, Review.status == ReviewStatus.pending)) or 0
    return E.VendorStats(view_count=vendor.view_count, favorites=favs, rating_avg=round(vendor.rating_avg or 0, 1),
                         rating_count=vendor.rating_count or 0, pending_reviews=pending,
                         inquiries_total=sum(by_status.values()),
                         inquiries_by_status={s.value: by_status.get(s.value, 0) for s in InquiryStatus})
