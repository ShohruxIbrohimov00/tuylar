"""Xabarnomalarni Telegram'ga yuborish (ilovadagi xabarnoma turlari bilan bir xil)."""

from __future__ import annotations

import logging
import uuid
from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.kv import get_store
from app.core.security import utcnow
from app.integrations import telegram
from app.integrations.telegram import TelegramError
from app.modules.telegram.texts import esc, fmt_date, fmt_money, t
from app.modules.telegram.ui import cb, inline, open_btn
from app.modules.users.models import User

log = logging.getLogger("app.telegram.push")

# Bot xabari → kelishuv: foydalanuvchi shu xabarga "reply" qilsa, matn kelishuvga yoziladi
REPLY_TTL = 30 * 86400


def reply_key(chat_id: int, message_id: int) -> str:
    return f"tg:reply:{chat_id}:{message_id}"


def _d(s: str | None) -> date | None:
    return date.fromisoformat(s) if s else None


def _uid(s) -> uuid.UUID | None:
    try:
        return uuid.UUID(str(s))
    except (ValueError, TypeError):
        return None


async def offer_details(db: AsyncSession, loc: str, offer) -> str:
    from app.modules.vendors.models import VendorService

    lines = [f"<b>{esc(offer.title)}</b>", t(loc, "d.date", v=fmt_date(loc, offer.event_date))]
    if offer.slot:
        lines.append(t(loc, "d.time", v=t(loc, f"slot.{offer.slot.value}")
                       + (f", {offer.start_time.strftime('%H:%M')}" if offer.start_time else "")))
    elif offer.start_time:
        lines.append(t(loc, "d.time", v=offer.start_time.strftime("%H:%M")))
    if offer.service_id:
        svc = await db.get(VendorService, offer.service_id)
        if svc:
            lines.append("🎁 " + esc(svc.name_ru if loc == "ru" and svc.name_ru else svc.name_uz))
    if offer.quantity:
        lines.append(t(loc, "d.qty", v=offer.quantity))
    lines.append(t(loc, "d.price", v=fmt_money(loc, offer.price_total)))
    if offer.prepayment:
        lines.append(t(loc, "d.prepay", v=fmt_money(loc, offer.prepayment)))
    if offer.valid_until:
        lines.append(t(loc, "d.valid", v=fmt_date(loc, offer.valid_until)))
    if offer.terms:
        lines.append("\n" + esc(offer.terms[:500]))
    return "\n".join(lines)


async def inquiry_details(loc: str, inq) -> str:
    parts = []
    if inq.event_date:
        d = fmt_date(loc, inq.event_date)
        if inq.slot:
            d += f" ({t(loc, f'slot.{inq.slot.value}')})"
        parts.append(t(loc, "d.date", v=d))
    if inq.guest_count:
        parts.append(t(loc, "d.guests", v=inq.guest_count))
    if inq.phone:
        parts.append(t(loc, "d.phone", v=inq.phone))
    if inq.message:
        parts.append("\n💬 " + esc(inq.message[:700]))
    return ("\n" + "\n".join(parts)) if parts else ""


async def render(db: AsyncSession, user: User, type_: str, p: dict) -> tuple[str, dict | None, uuid.UUID | None]:
    """(matn, tugmalar, javob yoziladigan kelishuv id) yoki matn bo'sh — yuborilmaydi."""
    from app.modules.bookings.models import Offer, OfferStatus
    from app.modules.reference.models import Category, Region
    from app.modules.vendors.models import Inquiry, Vendor

    loc = user.locale
    open_ = t(loc, "btn.open")
    inquiry_id = _uid(p.get("inquiryId"))
    deal = f"/kelishuv/{inquiry_id}" if inquiry_id else "/sorovlarim"

    match type_:
        case "inquiry_received":
            inq = await db.get(Inquiry, inquiry_id) if inquiry_id else None
            if inq is None:
                return "", None, None
            text = t(loc, "n.inquiry_received", name=esc(inq.name), details=await inquiry_details(loc, inq))
            rows = [open_btn(t(loc, "btn.make_offer"), deal)]
            if inq.user_id:  # ro'yxatdan o'tmagan mijozga faqat telefon orqali
                return text, inline([cb(t(loc, "btn.reply"), f"rp:{inq.id}")], rows), inq.id
            return text, inline(rows), None
        case "message_received":
            sender = p.get("vendorName") if p.get("from") == "vendor" else p.get("clientName")
            text = t(loc, "n.message_received", sender=esc(sender or "—"), text=esc((p.get("text") or "")[:3000]))
            return text, inline([cb(t(loc, "btn.reply"), f"rp:{inquiry_id}"), open_btn(open_, deal)]), inquiry_id
        case "offer_received":
            offer = await db.scalar(select(Offer).where(Offer.inquiry_id == inquiry_id,
                                                        Offer.status == OfferStatus.pending)
                                    .order_by(Offer.created_at.desc()).limit(1)) if inquiry_id else None
            if offer is None:
                return "", None, None
            text = t(loc, "n.offer_received", vendor=esc(p.get("vendorName")),
                     details=await offer_details(db, loc, offer))
            return text, inline([cb(t(loc, "btn.accept"), f"of:ok:{offer.id}"),
                                 cb(t(loc, "btn.decline"), f"of:no:{offer.id}")],
                                [cb(t(loc, "btn.reply"), f"rp:{inquiry_id}"), open_btn(open_, deal)]), inquiry_id
        case "offer_declined":
            return (t(loc, "n.offer_declined", vendor=esc(p.get("vendorName"))),
                    inline([cb(t(loc, "btn.reply"), f"rp:{inquiry_id}"), open_btn(open_, deal)]), inquiry_id)
        case "booking_confirmed":
            text = t(loc, "n.booking_confirmed", vendor=esc(p.get("vendorName")),
                     date=fmt_date(loc, _d(p.get("eventDate"))))
            return text, inline([open_btn(open_, deal)]), None
        case "booking_cancelled":
            reason = t(loc, "reason", reason=esc(p["reason"])) if p.get("reason") else ""
            return (t(loc, "n.booking_cancelled", vendor=esc(p.get("vendorName")), reason=reason),
                    inline([open_btn(open_, deal)]), None)
        case "rsvp_received":
            status = p.get("status")
            st = t(loc, f"rsvp.{status}", n=p.get("partySize") or 1) if status in ("attending", "declined", "maybe") \
                else esc(status)
            return (t(loc, "n.rsvp_received", guest=esc(p.get("guestName")), status=st),
                    inline([open_btn(t(loc, "btn.guests"), f"/toylar/{p.get('weddingId')}/mehmonlar")]), None)
        case "member_joined":
            return (t(loc, "n.member_joined", name=esc(p.get("name") or "—")),
                    inline([open_btn(open_, f"/toylar/{p.get('weddingId')}/yordamchilar")]), None)
        case "vendor_approved" | "vendor_rejected" | "vendor_suspended":
            reason = t(loc, "reason", reason=esc(p["reason"])) if p.get("reason") else ""
            return (t(loc, f"n.{type_}", name=esc(p.get("name")), reason=reason),
                    inline([open_btn(t(loc, "btn.cabinet"), "/biznes")]), None)
        case "review_published":
            return (t(loc, "n.review_published", rating=p.get("rating")),
                    inline([open_btn(open_, "/biznes?tab=reviews")]), None)
        case "vendor_submitted":
            vendor = await db.get(Vendor, _uid(p.get("vendorId")))
            if vendor is None:
                return "", None, None
            cat = await db.get(Category, vendor.category_id)
            region = await db.get(Region, vendor.region_id) if vendor.region_id else None
            body = t(loc, "mod_vendor", name=esc(vendor.name),
                     category=esc(cat.name_ru if loc == "ru" else cat.name_uz) if cat else "—",
                     region=esc((region.name_ru if loc == "ru" else region.name_uz) if region else "—"),
                     phone=esc(vendor.phone or ""))
            return (t(loc, "n.vendor_submitted") + body,
                    inline([cb(t(loc, "btn.approve"), f"vd:ok:{vendor.id}"),
                            cb(t(loc, "btn.reject"), f"vd:no:{vendor.id}")],
                           [open_btn(t(loc, "btn.admin"), "/admin?tab=vendors")]), None)
        case "review_submitted":
            body = t(loc, "mod_review", rating=p.get("rating"), vendor=esc(p.get("vendorName")),
                     text=esc(p.get("text") or ""))
            rid = p.get("reviewId")
            return (t(loc, "n.review_submitted") + body,
                    inline([cb(t(loc, "btn.approve"), f"rv:ok:{rid}"), cb(t(loc, "btn.reject"), f"rv:no:{rid}")]),
                    None)
    return "", None, None


async def deliver(db: AsyncSession, user: User, text: str, markup: dict | None) -> dict | None:
    """Xabar yuborish; bot bloklangan bo'lsa foydalanuvchi belgilanadi (keyin yozilmaydi)."""
    if user.telegram_id is None or user.bot_blocked_at is not None:
        return None
    try:
        return await telegram.send_message(user.telegram_id, text, markup)
    except TelegramError as e:
        if e.blocked:
            user.bot_blocked_at = utcnow()
            await db.commit()
        else:
            log.warning("Telegram xabari yuborilmadi (user=%s): %s", user.id, e)
        return None


async def push(db: AsyncSession, user_id: uuid.UUID, type_: str, payload: dict) -> None:
    user = await db.get(User, user_id)
    if user is None or not user.telegram_notify or user.telegram_id is None or user.bot_blocked_at is not None:
        return
    text, markup, reply_to = await render(db, user, type_, payload)
    if not text:
        return
    sent = await deliver(db, user, text, markup)
    if sent and reply_to:
        await get_store().set_value(reply_key(user.telegram_id, sent["message_id"]), str(reply_to), REPLY_TTL)
