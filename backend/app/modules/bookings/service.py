"""Kelishuv jarayoni: yozishma → taklif → qabul → bron.

Bron tasdiqlanganda bitta tranzaksiyada:
- vendor kalendarida shu sana/kun qismi band bo'ladi (to'yxonada ikki marta band qilib bo'lmaydi);
- to'ydagi mutaxassis "band qilindi" holatiga o'tadi va bronga bog'lanadi;
- budjetga xarajat (reja = kelishilgan narx) yoziladi;
- shu bo'limga bog'liq ishlar o'zi bajariladi.
"""

from __future__ import annotations

import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, Conflict, NotFound
from app.core.schemas import LocalizedName
from app.core.security import utcnow
from app.core.types import local_today
from app.modules.bookings import schemas as S
from app.modules.bookings.models import InquiryMessage, Offer, OfferStatus, Party
from app.modules.budget.models import BudgetCategory
from app.modules.budget.service import DEFAULT_CATEGORIES
from app.modules.media import service as media_service
from app.modules.media.models import MediaStatus
from app.modules.notifications import service as notifications
from app.modules.reference.models import Category, CategoryKind
from app.modules.tasks.models import Task
from app.modules.users.models import User
from app.modules.vendors.models import (
    Inquiry,
    InquiryStatus,
    Vendor,
    VendorBusyDate,
    VendorPortfolio,
    VendorService,
)
from app.modules.wedding_vendors import service as wv_service
from app.modules.wedding_vendors.models import WeddingVendor, WeddingVendorStatus
from app.modules.weddings.access import get_access
from app.modules.weddings.models import Wedding, WeddingMember, WeddingRole

CLOSED = {InquiryStatus.booked, InquiryStatus.cancelled, InquiryStatus.lost}
OPEN_FOR_OFFERS = {InquiryStatus.new, InquiryStatus.viewed, InquiryStatus.replied, InquiryStatus.offered,
                   InquiryStatus.won}
MESSAGE_NOTIFY_GAP = timedelta(minutes=10)

# Mutaxassis bo'limi → to'y budjetidagi standart bo'lim tartib raqami (budget.service.DEFAULT_CATEGORIES)
BUDGET_INDEX = {
    "venues": 0, "catering": 0, "confectioner": 0,
    "photographer": 1, "videographer": 1, "reelsmaker": 1,
    "dress": 2, "suit": 2,
    "toastmaster": 3, "singer": 3, "cover_band": 3, "dj": 3, "show_program": 3, "choreographer": 3,
    "decor": 4, "stylist": 5, "jewelry": 6, "invitation": 7, "cars": 8,
}


# ─── Yordamchilar ──────────────────────────────

async def _load(db: AsyncSession, inquiry_id: uuid.UUID, user: User) -> tuple[Inquiry, Vendor, Party]:
    """So'rov faqat mijozga va vendor egasiga ko'rinadi; boshqalarga 404."""
    inquiry = await db.get(Inquiry, inquiry_id)
    if inquiry is None:
        raise NotFound()
    vendor = await db.get(Vendor, inquiry.vendor_id)
    if vendor is not None and vendor.owner_user_id == user.id:
        return inquiry, vendor, Party.vendor
    if inquiry.user_id is not None and inquiry.user_id == user.id:
        return inquiry, vendor, Party.client
    raise NotFound()


def _other(role: Party) -> Party:
    return Party.vendor if role == Party.client else Party.client


def _recipient(inquiry: Inquiry, vendor: Vendor, role: Party) -> list[uuid.UUID]:
    if role == Party.client:
        return [vendor.owner_user_id]
    return [inquiry.user_id] if inquiry.user_id else []


def _touch(inquiry: Inquiry, role: Party) -> None:
    now = utcnow()
    inquiry.last_activity_at = now
    if role == Party.client:
        inquiry.client_read_at = now
    else:
        inquiry.vendor_read_at = now


def _system(db: AsyncSession, inquiry: Inquiry, user: User, event: str, text: str,
            offer: Offer | None = None) -> None:
    db.add(InquiryMessage(inquiry_id=inquiry.id, author=Party.system, author_user_id=user.id, event=event,
                          text=text, offer_id=offer.id if offer else None))


def _expired(o: Offer) -> bool:
    return o.status == OfferStatus.pending and o.valid_until is not None and o.valid_until < local_today()


def offer_out(o: Offer, service: VendorService | None = None) -> S.OfferOut:
    out = S.OfferOut.model_validate(o, from_attributes=True)
    out.is_expired = _expired(o)
    if service is not None:
        out.service_name = service.name_uz
        out.price_unit = service.price_unit
    return out


async def _slot_busy(db: AsyncSession, vendor_id: uuid.UUID, offer: Offer) -> bool:
    if offer.slot is None:
        return False
    return await db.scalar(select(VendorBusyDate.vendor_id).where(
        VendorBusyDate.vendor_id == vendor_id, VendorBusyDate.date == offer.event_date,
        VendorBusyDate.slot == offer.slot)) is not None


async def _is_venue(db: AsyncSession, vendor: Vendor) -> tuple[bool, Category]:
    cat = await db.get(Category, vendor.category_id)
    return cat.kind == CategoryKind.venue, cat


# ─── Ko'rish ──────────────────────────────────

async def thread(db: AsyncSession, inquiry_id: uuid.UUID, user: User) -> S.ThreadOut:
    inquiry, vendor, role = await _load(db, inquiry_id, user)
    _, cat = await _is_venue(db, vendor)
    # O'qildi deb belgilash; vendor birinchi marta ochsa holat "ko'rildi"
    if role == Party.client:
        inquiry.client_read_at = utcnow()
    else:
        inquiry.vendor_read_at = utcnow()
        if inquiry.status == InquiryStatus.new:
            inquiry.status = InquiryStatus.viewed
    await db.commit()

    messages = (await db.scalars(select(InquiryMessage).where(InquiryMessage.inquiry_id == inquiry.id)
                                 .order_by(InquiryMessage.created_at, InquiryMessage.id))).all()
    offers = (await db.scalars(select(Offer).where(Offer.inquiry_id == inquiry.id)
                               .order_by(Offer.created_at.desc()))).all()
    services = (await db.scalars(select(VendorService).where(VendorService.vendor_id == vendor.id)
                                 .order_by(VendorService.sort, VendorService.id))).all()
    by_id = {s.id: s for s in services}
    cover_id = vendor.cover_media_id or await db.scalar(
        select(VendorPortfolio.media_id).where(VendorPortfolio.vendor_id == vendor.id)
        .order_by(VendorPortfolio.sort).limit(1))
    cover = (await media_service.get_many(db, [cover_id])).get(cover_id) if cover_id else None
    cover_url = media_service.media_out(cover).thumb_url if cover and cover.status == MediaStatus.ready else None
    wedding = await db.get(Wedding, inquiry.wedding_id) if inquiry.wedding_id else None
    offers_out = [offer_out(o, by_id.get(o.service_id)) for o in offers]
    booking = next((o for o in offers_out if o.status == OfferStatus.accepted), None)
    return S.ThreadOut(
        id=inquiry.id, status=inquiry.status, my_role=role,
        vendor=S.ThreadVendor(id=vendor.id, slug=vendor.slug, name=vendor.name, phone=vendor.phone,
                              category_slug=cat.slug, category_name=LocalizedName(uz=cat.name_uz, ru=cat.name_ru),
                              profile_layout=cat.profile_layout, cover_url=cover_url),
        client=S.ThreadClient(name=inquiry.name, phone=inquiry.phone),
        wedding=S.ThreadWedding(id=wedding.id, title=wedding.title or f"{wedding.bride_name} & {wedding.groom_name}",
                                event_date=wedding.event_date) if wedding else None,
        event_date=inquiry.event_date, guest_count=inquiry.guest_count, slot=inquiry.slot,
        service_id=inquiry.service_id, message=inquiry.message, contact_channel=inquiry.contact_channel,
        created_at=inquiry.created_at, last_activity_at=inquiry.last_activity_at,
        messages=[S.MessageOut.model_validate(m, from_attributes=True) for m in messages],
        offers=offers_out, booking=booking,
        services=[S.ServiceOption(id=s.id, name=LocalizedName(uz=s.name_uz, ru=s.name_ru or s.name_uz), price=s.price,
                                  price_unit=s.price_unit, min_quantity=s.min_quantity)
                  for s in services if s.is_active],
        can_write=inquiry.user_id is not None,
    )


async def unread_counts(db: AsyncSession, inquiries: list[Inquiry], user_id: uuid.UUID,
                        role: Party) -> dict[uuid.UUID, int]:
    """Boshqa tomon yozgan va men hali o'qimagan xabarlar soni."""
    result: dict[uuid.UUID, int] = {}
    for i in inquiries:
        read_at = i.client_read_at if role == Party.client else i.vendor_read_at
        q = select(func.count()).select_from(InquiryMessage).where(
            InquiryMessage.inquiry_id == i.id, InquiryMessage.author_user_id.is_distinct_from(user_id))
        if read_at is not None:
            q = q.where(InquiryMessage.created_at > read_at)
        count = await db.scalar(q) or 0
        if role == Party.vendor and i.status == InquiryStatus.new:
            count = max(count, 1)  # yangi so'rovning o'zi ham o'qilmagan
        result[i.id] = count
    return result


async def latest_offers(db: AsyncSession, inquiry_ids: list[uuid.UUID]) -> dict[uuid.UUID, S.OfferOut]:
    """Har bir so'rov uchun amaldagi taklif (qabul qilingan yoki javob kutayotgan)."""
    if not inquiry_ids:
        return {}
    rows = await db.scalars(select(Offer).where(
        Offer.inquiry_id.in_(inquiry_ids), Offer.status.in_([OfferStatus.pending, OfferStatus.accepted]))
        .order_by(Offer.created_at.desc()))
    out: dict[uuid.UUID, S.OfferOut] = {}
    for o in rows:
        out.setdefault(o.inquiry_id, offer_out(o))
    return out


# ─── Yozishma ─────────────────────────────────

async def add_message(db: AsyncSession, inquiry_id: uuid.UUID, user: User, data: S.MessageIn) -> S.MessageOut:
    inquiry, vendor, role = await _load(db, inquiry_id, user)
    if inquiry.user_id is None:
        raise Conflict("INQUIRY_ANONYMOUS")  # mijoz ro'yxatdan o'tmagan — faqat telefon orqali
    recent = await db.scalar(select(InquiryMessage.id).where(
        InquiryMessage.inquiry_id == inquiry.id, InquiryMessage.author == role,
        InquiryMessage.created_at > utcnow() - MESSAGE_NOTIFY_GAP).limit(1))
    msg = InquiryMessage(inquiry_id=inquiry.id, author=role, author_user_id=user.id, text=data.text.strip())
    db.add(msg)
    if role == Party.vendor and inquiry.status in (InquiryStatus.new, InquiryStatus.viewed):
        inquiry.status = InquiryStatus.replied
    _touch(inquiry, role)
    if recent is None:  # ketma-ket xabarlar uchun bitta bildirishnoma
        notifications.notify(db, _recipient(inquiry, vendor, role), "message_received", {
            "inquiryId": str(inquiry.id), "vendorName": vendor.name, "from": role.value})
    await db.commit()
    await db.refresh(msg)
    return S.MessageOut.model_validate(msg, from_attributes=True)


# ─── Taklif ───────────────────────────────────

async def make_offer(db: AsyncSession, inquiry_id: uuid.UUID, user: User, data: S.OfferIn) -> S.OfferOut:
    inquiry, vendor, role = await _load(db, inquiry_id, user)
    if inquiry.user_id is None:
        raise Conflict("INQUIRY_ANONYMOUS")
    if inquiry.status not in OPEN_FOR_OFFERS:
        raise Conflict("INQUIRY_CLOSED")
    if data.event_date < local_today():
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "eventDate", "message": "past"}])
    if data.valid_until is not None and data.valid_until < local_today():
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "validUntil", "message": "past"}])
    if data.prepayment is not None and data.prepayment > data.price_total:
        raise AppError("VALIDATION_ERROR", status_code=422,
                       details=[{"field": "prepayment", "message": "prepayment > total"}])
    service = None
    if data.service_id is not None:
        service = await db.get(VendorService, data.service_id)
        if service is None or service.vendor_id != vendor.id:
            raise AppError("VALIDATION_ERROR", status_code=422,
                           details=[{"field": "serviceId", "message": "not found"}])
    offer = Offer(inquiry_id=inquiry.id, author=role, author_user_id=user.id, **data.model_dump())
    is_venue, _ = await _is_venue(db, vendor)
    if is_venue and await _slot_busy(db, vendor.id, offer):
        raise Conflict("SLOT_BUSY")
    # Oldingi javob kutayotgan takliflar o'z kuchini yo'qotadi — amalda bitta taklif bo'ladi
    for old in await db.scalars(select(Offer).where(Offer.inquiry_id == inquiry.id,
                                                    Offer.status == OfferStatus.pending)):
        old.status = OfferStatus.withdrawn
        old.responded_at = utcnow()
    db.add(offer)
    await db.flush()
    inquiry.status = InquiryStatus.offered
    if data.event_date and inquiry.event_date is None:
        inquiry.event_date = data.event_date
    _touch(inquiry, role)
    _system(db, inquiry, user, "offer_sent", data.title, offer)
    notifications.notify(db, _recipient(inquiry, vendor, role), "offer_received", {
        "inquiryId": str(inquiry.id), "vendorName": vendor.name, "from": role.value,
        "priceTotal": data.price_total, "eventDate": data.event_date.isoformat()})
    await db.commit()
    await db.refresh(offer)
    return offer_out(offer, service)


async def _pending_offer(db: AsyncSession, inquiry: Inquiry, offer_id: uuid.UUID) -> Offer:
    offer = await db.get(Offer, offer_id)
    if offer is None or offer.inquiry_id != inquiry.id:
        raise NotFound()
    if offer.status != OfferStatus.pending:
        raise Conflict("OFFER_NOT_PENDING")
    return offer


async def _client_wedding(db: AsyncSession, inquiry: Inquiry, wedding_id: uuid.UUID | None) -> Wedding | None:
    """Bron yoziladigan to'y: tanlangan → so'rovdagi → mijozning yagona to'yi (tahrirlash huquqi bilan)."""
    client = await db.get(User, inquiry.user_id)
    target = wedding_id or inquiry.wedding_id
    if target is not None:
        return (await get_access(db, target, client, "edit")).wedding
    ids = list(await db.scalars(select(WeddingMember.wedding_id).where(
        WeddingMember.user_id == client.id,
        WeddingMember.role.in_([WeddingRole.owner, WeddingRole.partner, WeddingRole.organizer]))))
    return await db.get(Wedding, ids[0]) if len(ids) == 1 else None


async def _budget_category(db: AsyncSession, wedding_id: uuid.UUID, slug: str) -> uuid.UUID | None:
    idx = BUDGET_INDEX.get(slug)
    if idx is None:
        return None
    names = {names[idx] for names in DEFAULT_CATEGORIES.values()}
    return await db.scalar(select(BudgetCategory.id).where(
        BudgetCategory.wedding_id == wedding_id, BudgetCategory.name.in_(names)).limit(1))


async def accept_offer(db: AsyncSession, inquiry_id: uuid.UUID, offer_id: uuid.UUID, user: User,
                       data: S.AcceptIn) -> S.ThreadOut:
    inquiry, vendor, role = await _load(db, inquiry_id, user)
    offer = await _pending_offer(db, inquiry, offer_id)
    if offer.author == role:
        raise Conflict("OFFER_OWN")  # o'z taklifini o'zi qabul qila olmaydi — ikkinchi tomon tasdiqlaydi
    if _expired(offer):
        raise Conflict("OFFER_EXPIRED")
    if offer.event_date < local_today():
        raise Conflict("OFFER_EXPIRED")
    is_venue, cat = await _is_venue(db, vendor)
    busy = await _slot_busy(db, vendor.id, offer)
    if busy and is_venue:
        raise Conflict("SLOT_BUSY")
    # Faqat mijoz tanlashi mumkin; vendor qabul qilsa so'rovdagi yoki yagona to'y olinadi
    wedding = await _client_wedding(db, inquiry, data.wedding_id if role == Party.client else None)

    now = utcnow()
    offer.status, offer.responded_at = OfferStatus.accepted, now
    inquiry.status = InquiryStatus.booked
    if offer.slot is not None and not busy:
        db.add(VendorBusyDate(vendor_id=vendor.id, date=offer.event_date, slot=offer.slot,
                              note=f"Bron: {inquiry.name}"[:200]))
    if wedding is not None:
        inquiry.wedding_id = wedding.id
        row = await db.scalar(select(WeddingVendor).where(WeddingVendor.wedding_id == wedding.id,
                                                          WeddingVendor.vendor_id == vendor.id))
        if row is None:
            row = WeddingVendor(wedding_id=wedding.id, vendor_id=vendor.id, category_id=vendor.category_id,
                                name=vendor.name, phone=vendor.phone)
            db.add(row)
        row.status = WeddingVendorStatus.booked
        row.booking_offer_id = offer.id
        await db.flush()
        await wv_service.apply_budget(db, wedding.id, row, offer.price_total,
                                      None if row.expense_id else await _budget_category(db, wedding.id, cat.slug))
        # Shu bo'limga bog'liq ishlar o'zi bajariladi
        for task in await db.scalars(select(Task).where(Task.wedding_id == wedding.id, Task.is_done.is_(False),
                                                        Task.vendor_categories.is_not(None))):
            if cat.slug in task.vendor_categories.split(","):
                task.is_done, task.done_at, task.done_by_booking = True, now, True
    _touch(inquiry, role)
    _system(db, inquiry, user, "offer_accepted", offer.title, offer)
    notifications.notify(db, [vendor.owner_user_id, *([inquiry.user_id] if inquiry.user_id else [])],
                         "booking_confirmed", {"inquiryId": str(inquiry.id), "vendorName": vendor.name,
                                               "eventDate": offer.event_date.isoformat(),
                                               "weddingId": str(wedding.id) if wedding else None})
    await db.commit()
    return await thread(db, inquiry.id, user)


async def decline_offer(db: AsyncSession, inquiry_id: uuid.UUID, offer_id: uuid.UUID, user: User,
                        data: S.ReasonIn) -> S.ThreadOut:
    inquiry, vendor, role = await _load(db, inquiry_id, user)
    offer = await _pending_offer(db, inquiry, offer_id)
    if offer.author == role:
        raise Conflict("OFFER_OWN")
    offer.status, offer.responded_at = OfferStatus.declined, utcnow()
    inquiry.status = InquiryStatus.replied
    _touch(inquiry, role)
    _system(db, inquiry, user, "offer_declined", (data.reason or "").strip(), offer)
    notifications.notify(db, _recipient(inquiry, vendor, role), "offer_declined",
                         {"inquiryId": str(inquiry.id), "vendorName": vendor.name})
    await db.commit()
    return await thread(db, inquiry.id, user)


async def withdraw_offer(db: AsyncSession, inquiry_id: uuid.UUID, offer_id: uuid.UUID, user: User) -> S.ThreadOut:
    inquiry, _, role = await _load(db, inquiry_id, user)
    offer = await _pending_offer(db, inquiry, offer_id)
    if offer.author != role:
        raise Conflict("OFFER_NOT_OWN")
    offer.status, offer.responded_at = OfferStatus.withdrawn, utcnow()
    inquiry.status = InquiryStatus.replied
    _touch(inquiry, role)
    _system(db, inquiry, user, "offer_withdrawn", offer.title, offer)
    await db.commit()
    return await thread(db, inquiry.id, user)


async def cancel(db: AsyncSession, inquiry_id: uuid.UUID, user: User, data: S.ReasonIn) -> S.ThreadOut:
    """Bron bekor qilinsa hammasi orqaga qaytadi (band kun, holat, ishlar). Bron bo'lmasa — kelishuv yopiladi."""
    inquiry, vendor, role = await _load(db, inquiry_id, user)
    if inquiry.status in (InquiryStatus.cancelled, InquiryStatus.lost):
        raise Conflict("INQUIRY_CLOSED")
    reason = (data.reason or "").strip()
    if inquiry.status == InquiryStatus.booked:
        offer = await db.scalar(select(Offer).where(Offer.inquiry_id == inquiry.id,
                                                    Offer.status == OfferStatus.accepted))
        if offer is not None:
            offer.status, offer.responded_at = OfferStatus.cancelled, utcnow()
            if offer.slot is not None:
                busy = await db.get(VendorBusyDate, (vendor.id, offer.event_date, offer.slot))
                if busy is not None:
                    await db.delete(busy)
            for row in await db.scalars(select(WeddingVendor).where(WeddingVendor.booking_offer_id == offer.id)):
                row.status = WeddingVendorStatus.considering
                row.booking_offer_id = None
                await _undo_tasks(db, row.wedding_id, vendor)
        inquiry.status = InquiryStatus.cancelled
        event = "booking_cancelled"
        notifications.notify(db, _recipient(inquiry, vendor, role), "booking_cancelled",
                             {"inquiryId": str(inquiry.id), "vendorName": vendor.name, "reason": reason})
    else:
        for o in await db.scalars(select(Offer).where(Offer.inquiry_id == inquiry.id,
                                                      Offer.status == OfferStatus.pending)):
            o.status, o.responded_at = OfferStatus.withdrawn, utcnow()
        inquiry.status = InquiryStatus.lost
        event = "closed"
    _touch(inquiry, role)
    _system(db, inquiry, user, event, reason)
    await db.commit()
    return await thread(db, inquiry.id, user)


async def _undo_tasks(db: AsyncSession, wedding_id: uuid.UUID, vendor: Vendor) -> None:
    """Bron bilan bajarilgan ishlar qaytadi — agar shu bo'limda boshqa band qilingan mutaxassis bo'lmasa."""
    await db.flush()
    cat = await db.get(Category, vendor.category_id)
    booked_cats = set(await db.scalars(
        select(Category.slug).join(WeddingVendor, WeddingVendor.category_id == Category.id)
        .where(WeddingVendor.wedding_id == wedding_id,
               WeddingVendor.status.in_([WeddingVendorStatus.booked, WeddingVendorStatus.paid]))))
    for task in await db.scalars(select(Task).where(Task.wedding_id == wedding_id, Task.done_by_booking.is_(True))):
        cats = set((task.vendor_categories or "").split(","))
        if cat.slug in cats and not (cats & booked_cats):
            task.is_done, task.done_at, task.done_by_booking = False, None, False


async def unread_summary(db: AsyncSession, user: User) -> S.UnreadSummary:
    """Menyu uchun: mijoz sifatida va vendor sifatida o'qilmagan kelishuvlar soni (oxirgi 200 tasi)."""
    client_rows = list(await db.scalars(select(Inquiry).where(Inquiry.user_id == user.id)
                                        .order_by(Inquiry.last_activity_at.desc()).limit(200)))
    vendor_id = await db.scalar(select(Vendor.id).where(Vendor.owner_user_id == user.id))
    vendor_rows = list(await db.scalars(select(Inquiry).where(Inquiry.vendor_id == vendor_id)
                                        .order_by(Inquiry.last_activity_at.desc()).limit(200))) if vendor_id else []
    client = await unread_counts(db, client_rows, user.id, Party.client)
    vendor = await unread_counts(db, vendor_rows, user.id, Party.vendor)
    return S.UnreadSummary(client=sum(1 for v in client.values() if v), vendor=sum(1 for v in vendor.values() if v))
