"""Telegram bot: webhook (yoki lokal polling) orqali kelgan yangilanishlarni qayta ishlash.

Imkoniyatlar:
- /start — ro'yxatdan o'tish (Telegram ID), telefonni ulashish (request_contact), saytga kirishni tasdiqlash;
- rolga qarab pastki menyu: mijoz (to'y, ishlar, mutaxassislar, kelishuvlar), vendor (so'rovlar, band kunlar,
  statistika), moderator/admin (moderatsiya);
- xabarnoma tugmalari: taklifni qabul/rad, kelishuvga javob yozish, profil/sharhni tasdiqlash/rad etish;
- bot xabariga "reply" qilib yozilgan matn kelishuvga xabar bo'lib tushadi.
"""

from __future__ import annotations

import logging
import re
import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import MESSAGES, AppError
from app.core.kv import get_store
from app.core.tasks import enqueue
from app.core.types import local_today
from app.integrations import telegram
from app.modules.auth import service as auth_service
from app.modules.telegram import push as tg_push
from app.modules.telegram.texts import button_key, esc, fmt_date, fmt_money, t
from app.modules.telegram.ui import STAFF, cb, force_reply, inline, main_menu, open_btn, phone_keyboard
from app.modules.users.models import User
from app.shared.permissions import has_permission

log = logging.getLogger("app.telegram.bot")

STATE_TTL = 3600


def _state_key(tg_id: int) -> str:
    return f"tg:state:{tg_id}"


def _uuid(s: str) -> uuid.UUID | None:
    try:
        return uuid.UUID(s)
    except ValueError:
        return None


def _err(user: User, e: AppError) -> str:
    msg = MESSAGES.get(e.code, MESSAGES["INTERNAL_ERROR"])
    return msg["ru" if user.locale == "ru" else "uz"]


async def _send(user: User, text: str, markup: dict | None = None, **extra) -> dict | None:
    try:
        return await telegram.send_message(user.telegram_id, text, markup, **extra)
    except telegram.TelegramError as e:
        log.warning("Bot javobi yuborilmadi: %s", e)
        return None


# ─── Kirish nuqtasi ───────────────────────────

async def handle_update(db: AsyncSession, update: dict) -> None:
    if "message" in update:
        await _on_message(db, update["message"])
    elif "callback_query" in update:
        await _on_callback(db, update["callback_query"])


async def _user(db: AsyncSession, tg: dict) -> tuple[User | None, bool]:
    try:
        user, is_new = await auth_service.upsert_telegram_user(db, tg)
    except AppError:
        return None, False
    user.bot_blocked_at = None
    await db.commit()
    if is_new:
        await enqueue("telegram_avatar_task", user_id=str(user.id))
    return user, is_new


async def _on_message(db: AsyncSession, msg: dict) -> None:
    chat, frm = msg.get("chat", {}), msg.get("from")
    if chat.get("type") != "private" or not frm or frm.get("is_bot"):
        return
    user, is_new = await _user(db, frm)
    if user is None:
        await telegram.send_message(frm["id"], t(None, "blocked"))
        return
    if "contact" in msg:
        await _on_contact(db, user, msg["contact"])
        return
    text = (msg.get("text") or "").strip()
    if not text:
        return
    if text.startswith("/start"):
        await _on_start(db, user, text[6:].strip())
        return
    if text in ("/menu", "/help"):
        await _menu(user)
        return
    if text == "/cancel":
        await get_store().delete(_state_key(user.telegram_id))
        await _send(user, t(user.locale, "cancelled"), main_menu(user))
        return
    key = button_key(text)
    if key:
        await get_store().delete(_state_key(user.telegram_id))
        await _on_button(db, user, key)
        return
    state = await get_store().get_value(_state_key(user.telegram_id))
    if state:
        await get_store().delete(_state_key(user.telegram_id))
        await _on_state(db, user, state, text)
        return
    reply = msg.get("reply_to_message")
    if reply:
        inquiry_id = await get_store().get_value(tg_push.reply_key(user.telegram_id, reply["message_id"]))
        if inquiry_id:
            await _send_deal_message(db, user, uuid.UUID(inquiry_id), text)
            return
    await _send(user, t(user.locale, "help"), main_menu(user))


async def _menu(user: User) -> None:
    if not user.phone:
        await _send(user, t(user.locale, "ask_phone"), phone_keyboard(user))
        return
    await _send(user, t(user.locale, "help"), main_menu(user))


# ─── /start va telefon ────────────────────────

async def _on_start(db: AsyncSession, user: User, payload: str) -> None:
    loc = user.locale
    if payload.startswith(auth_service.LOGIN_START_PREFIX):
        req = await auth_service.bind_login_request(db, payload[len(auth_service.LOGIN_START_PREFIX):], user)
        if req is None:
            await _send(user, t(loc, "login_expired"))
            return
        device = t(loc, "login_device", ua=esc(_short_ua(req.user_agent))) if req.user_agent else ""
        await _send(user, t(loc, "login_confirm", device=device),
                    inline([cb(t(loc, "btn.login_yes"), f"lg:ok:{req.id}")],
                           [cb(t(loc, "btn.login_no"), f"lg:no:{req.id}")]))
        if not user.phone:
            await _send(user, t(loc, "ask_phone"), phone_keyboard(user))
        return
    if payload == "phone" and user.phone:
        await _send(user, t(loc, "phone_already", phone=esc(user.phone)), main_menu(user))
        return
    await _send(user, t(loc, "welcome", name=esc(user.name or "")),
                inline([open_btn(t(loc, "btn.open_site"), "/kabinet")]))
    await _menu(user)


def _short_ua(ua: str | None) -> str:
    if not ua:
        return ""
    os_ = next((o for o in ("Windows", "Android", "iPhone", "iPad", "Mac OS", "Linux") if o in ua), "")
    br = next((b for b in ("Edg", "OPR", "YaBrowser", "Chrome", "Firefox", "Safari") if b in ua), "")
    names = {"Edg": "Edge", "OPR": "Opera", "YaBrowser": "Yandex"}
    return " · ".join(x for x in (names.get(br, br), os_) if x) or ua[:60]


def _contact_phone(raw: str) -> str | None:
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) == 9:
        digits = "998" + digits
    return "+" + digits if 9 <= len(digits) <= 15 else None


async def _on_contact(db: AsyncSession, user: User, contact: dict) -> None:
    loc = user.locale
    if contact.get("user_id") != user.telegram_id:
        await _send(user, t(loc, "phone_not_own"), phone_keyboard(user))
        return
    phone = _contact_phone(contact.get("phone_number", ""))
    if phone is None:
        await _send(user, t(loc, "phone_not_own"), phone_keyboard(user))
        return
    other = await db.scalar(select(User.id).where(User.phone == phone, User.id != user.id))
    if other is not None:
        await _send(user, t(loc, "phone_taken"))
        return
    user.phone = phone
    await db.commit()
    await _send(user, t(loc, "phone_saved", phone=esc(phone)), main_menu(user))
    await _send(user, t(loc, "help"), inline([open_btn(t(loc, "btn.open_site"), "/kabinet")]))


# ─── Pastki menyu ─────────────────────────────

async def _on_button(db: AsyncSession, user: User, key: str) -> None:
    if key == "share_phone":
        return
    if not user.phone:
        await _menu(user)
        return
    handler = {
        "wedding": _show_weddings, "tasks": _show_tasks, "catalog": _show_catalog, "deals": _show_deals,
        "settings": _show_settings, "inquiries": _show_inquiries, "busy": _show_busy, "stats": _show_stats,
        "cabinet": _show_cabinet, "moderation": _show_moderation,
    }.get(key)
    if handler:
        await handler(db, user)


async def _my_weddings(db: AsyncSession, user: User, edit_only: bool = False):
    from app.modules.weddings.models import Wedding, WeddingMember, WeddingRole

    stmt = select(Wedding, WeddingMember.role).join(WeddingMember, WeddingMember.wedding_id == Wedding.id) \
        .where(WeddingMember.user_id == user.id)
    if edit_only:
        stmt = stmt.where(WeddingMember.role.in_([WeddingRole.owner, WeddingRole.partner, WeddingRole.organizer]))
    rows = (await db.execute(stmt.order_by(Wedding.event_date.asc().nulls_last(), Wedding.created_at))).all()
    today = local_today()
    # Avval kelayotgan to'ylar, keyin o'tganlari
    return sorted(rows, key=lambda r: (r[0].event_date is not None and r[0].event_date < today,))


def _names(w) -> str:
    return esc(w.title or f"{w.bride_name} & {w.groom_name}")


def _days(loc: str, w) -> str:
    if w.event_date is None:
        return ""
    n = (w.event_date - local_today()).days
    if n == 0:
        return t(loc, "today")
    return t(loc, "days_left", n=n) if n > 0 else ""


async def _show_weddings(db: AsyncSession, user: User) -> None:
    from app.modules.budget import service as budget_service
    from app.modules.guests import service as guests_service
    from app.modules.tasks import service as tasks_service

    loc = user.locale
    rows = await _my_weddings(db, user)
    if not rows:
        await _send(user, t(loc, "no_wedding"), inline([open_btn(t(loc, "btn.create_wedding"), "/toylar/yangi")]))
        return
    for w, _role in rows[:3]:
        await tasks_service.sync_wedding(db, w.id)
        total, done, overdue = await tasks_service.task_stats(db, w.id)
        budget = await budget_service.summary(db, w)
        guests = await guests_service.stats(db, w.id)
        text = t(loc, "wedding_card", names=_names(w),
                 date=fmt_date(loc, w.event_date) if w.event_date else t(loc, "no_date"), days=_days(loc, w),
                 spent=fmt_money(loc, budget.expected_total),
                 budget=fmt_money(loc, w.budget_total) if w.budget_total else t(loc, "not_set"),
                 done=done, total=total, overdue=t(loc, "overdue", n=overdue) if overdue else "",
                 attending=guests.attending_people, invited=guests.total_invited_people)
        await _send(user, text, inline([open_btn(t(loc, "btn.open"), f"/toylar/{w.id}"),
                                        open_btn(t(loc, "btn.guests"), f"/toylar/{w.id}/mehmonlar")],
                                       [open_btn(t(loc, "btn.all_tasks"), f"/toylar/{w.id}/ishlar")]))


async def _show_tasks(db: AsyncSession, user: User) -> None:
    from app.modules.tasks import auto
    from app.modules.tasks import service as tasks_service
    from app.modules.tasks.models import Task

    loc = user.locale
    rows = await _my_weddings(db, user)
    if not rows:
        await _send(user, t(loc, "no_wedding"), inline([open_btn(t(loc, "btn.create_wedding"), "/toylar/yangi")]))
        return
    w = rows[0][0]
    states = await tasks_service.sync_wedding(db, w.id)
    tasks = list(await db.scalars(select(Task).where(Task.wedding_id == w.id, Task.is_done.is_(False))
                                  .order_by(Task.due_date.asc().nulls_last(), Task.sort).limit(8)))
    if not tasks:
        await _send(user, t(loc, "tasks_none"), inline([open_btn(t(loc, "btn.all_tasks"), f"/toylar/{w.id}/ishlar")]))
        return
    progress = await tasks_service.vendor_progress(db, w.id)
    today = local_today()
    lines = [t(loc, "tasks_head", names=_names(w))]
    buttons = []
    for i, task in enumerate(tasks, 1):
        icon = "⚠️" if task.due_date and task.due_date < today else "▫️"
        extra = ""
        st = states.get(task.id)
        if st and st.goal:
            extra = f" ({st.goal.current}/{st.goal.target})"
        cats = auto.cats(task)
        if cats:
            stage = max((progress[c].stage for c in cats if c in progress),
                        key=tasks_service.STAGES.index, default="none")
            if stage in ("none", "inquiry", "offer"):
                extra = f" ({t(loc, f'task_stage.{stage}')})"
        due = t(loc, "task_due", date=fmt_date(loc, task.due_date)) if task.due_date else ""
        lines.append(f"{i}. " + t(loc, "task_line", icon=icon, title=esc(task.title) + extra, due=due))
        if task.action and len(buttons) < 6:
            buttons.append([open_btn(f"{i}. {task.title[:40]}", auto.action_path(task, w.id))])
    buttons.append([open_btn(t(loc, "btn.all_tasks"), f"/toylar/{w.id}/ishlar")])
    await _send(user, "\n".join(lines), inline(*buttons))


async def _show_catalog(db: AsyncSession, user: User) -> None:
    from app.modules.reference.models import Category

    loc = user.locale
    cats = list(await db.scalars(select(Category).where(Category.is_active.is_(True)).order_by(Category.sort)))
    rows, row = [], []
    for c in cats:
        row.append(open_btn(c.name_ru if loc == "ru" else c.name_uz, f"/katalog?category={c.slug}"))
        if len(row) == 2:
            rows.append(row)
            row = []
    if row:
        rows.append(row)
    await _send(user, t(loc, "catalog_head"), inline(*rows))


def _deal_line(loc: str, name: str, status, unread: bool) -> str:
    return t(loc, "deal_line", unread="🔴 " if unread else "", name=esc(name), status=t(loc, f"status.{status.value}"))


async def _show_deals(db: AsyncSession, user: User) -> None:
    from app.modules.bookings import service as bookings
    from app.modules.bookings.models import Party
    from app.modules.vendors.models import Inquiry, Vendor

    loc = user.locale
    rows = (await db.execute(select(Inquiry, Vendor).join(Vendor, Vendor.id == Inquiry.vendor_id)
                             .where(Inquiry.user_id == user.id)
                             .order_by(Inquiry.last_activity_at.desc()).limit(8))).all()
    if not rows:
        await _send(user, t(loc, "deals_none"), inline([open_btn(t(loc, "btn.catalog"), "/katalog")]))
        return
    unread = await bookings.unread_counts(db, [r[0] for r in rows], user.id, Party.client)
    lines = [t(loc, "deals_head")]
    buttons = []
    for inq, vendor in rows:
        lines.append(_deal_line(loc, vendor.name, inq.status, bool(unread.get(inq.id))))
        buttons.append([open_btn(vendor.name[:40], f"/kelishuv/{inq.id}"), cb("✍️", f"rp:{inq.id}")])
    await _send(user, "\n".join(lines), inline(*buttons))


async def _own_vendor(db: AsyncSession, user: User):
    from app.modules.vendors.models import Vendor

    vendor = await db.scalar(select(Vendor).where(Vendor.owner_user_id == user.id))
    if vendor is None:
        await _send(user, t(user.locale, "no_vendor"), inline([open_btn(t(user.locale, "btn.cabinet"), "/biznes")]))
    return vendor


async def _show_inquiries(db: AsyncSession, user: User) -> None:
    from app.modules.bookings import service as bookings
    from app.modules.bookings.models import Party
    from app.modules.vendors.models import Inquiry, InquiryStatus

    loc = user.locale
    vendor = await _own_vendor(db, user)
    if vendor is None:
        return
    open_statuses = [InquiryStatus.new, InquiryStatus.viewed, InquiryStatus.replied, InquiryStatus.offered]
    rows = list(await db.scalars(select(Inquiry).where(Inquiry.vendor_id == vendor.id,
                                                       Inquiry.status.in_(open_statuses))
                                 .order_by(Inquiry.last_activity_at.desc()).limit(8)))
    if not rows:
        await _send(user, t(loc, "inquiries_none"),
                    inline([open_btn(t(loc, "btn.cabinet"), "/biznes?tab=inquiries")]))
        return
    unread = await bookings.unread_counts(db, rows, user.id, Party.vendor)
    lines = [t(loc, "inquiries_head")]
    buttons = []
    for inq in rows:
        line = _deal_line(loc, inq.name, inq.status, bool(unread.get(inq.id)))
        if inq.event_date:
            line += f" · {fmt_date(loc, inq.event_date)}"
        lines.append(line)
        row = [open_btn(inq.name[:40], f"/kelishuv/{inq.id}")]
        if inq.user_id:
            row.append(cb("✍️", f"rp:{inq.id}"))
        buttons.append(row)
    await _send(user, "\n".join(lines), inline(*buttons))


async def _show_busy(db: AsyncSession, user: User) -> None:
    from app.modules.vendors.models import VendorBusyDate

    loc = user.locale
    vendor = await _own_vendor(db, user)
    if vendor is None:
        return
    today = local_today()
    rows = (await db.execute(select(VendorBusyDate.date, VendorBusyDate.slot, VendorBusyDate.note)
                             .where(VendorBusyDate.vendor_id == vendor.id, VendorBusyDate.date >= today,
                                    VendorBusyDate.date <= today + timedelta(days=60))
                             .order_by(VendorBusyDate.date))).all()
    btn = inline([open_btn(t(loc, "btn.busy_edit"), "/biznes?tab=busy")])
    if not rows:
        await _send(user, t(loc, "busy_none"), btn)
        return
    days: dict = {}
    for d, slot, note in rows:
        days.setdefault(d, []).append((slot, note))
    lines = [t(loc, "busy_head")]
    for d, items in list(days.items())[:25]:
        slots = t(loc, "slot.all") if len(items) == 3 else ", ".join(t(loc, f"slot.{s.value}") for s, _ in items)
        note = next((n for _, n in items if n), None)
        lines.append(f"• {fmt_date(loc, d)} — {slots}" + (f" · {esc(note)}" if note else ""))
    await _send(user, "\n".join(lines), btn)


async def _show_stats(db: AsyncSession, user: User) -> None:
    from app.modules.vendors import engagement

    loc = user.locale
    vendor = await _own_vendor(db, user)
    if vendor is None:
        return
    s = await engagement.stats(db, user)
    text = t(loc, "stats", name=esc(vendor.name), views=s.view_count, favs=s.favorites, rating=s.rating_avg,
             reviews=s.rating_count, inq=s.inquiries_total, booked=s.inquiries_by_status.get("booked", 0))
    await _send(user, text + "\n" + t(loc, f"vendor_status.{vendor.status.value}"),
                inline([open_btn(t(loc, "btn.cabinet"), "/biznes")]))


async def _show_cabinet(db: AsyncSession, user: User) -> None:
    vendor = await _own_vendor(db, user)
    if vendor is not None:
        await _send(user, f"🏪 <b>{esc(vendor.name)}</b>\n" + t(user.locale, f"vendor_status.{vendor.status.value}"),
                    inline([open_btn(t(user.locale, "btn.cabinet"), "/biznes")]))


async def _show_settings(db: AsyncSession, user: User) -> None:
    loc = user.locale
    other = "ru" if loc == "uz" else "uz"
    await _send(user, t(loc, "settings", phone=esc(user.phone or "—")), inline(
        [cb(t(loc, "btn.notify_on" if user.telegram_notify else "btn.notify_off"), "st:ntf")],
        [cb(t(other, "btn.lang"), f"st:lang:{other}")],
        [open_btn(t(loc, "btn.open_site"), "/profil")]))


async def _show_moderation(db: AsyncSession, user: User) -> None:
    from app.modules.reference.models import Category
    from app.modules.vendors.models import Review, ReviewStatus, Vendor, VendorStatus

    loc = user.locale
    if user.role not in STAFF:
        await _send(user, t(loc, "no_access"))
        return
    vendors = list(await db.scalars(select(Vendor).where(Vendor.status == VendorStatus.pending)
                                    .order_by(Vendor.updated_at).limit(5)))
    v_total = await db.scalar(select(func.count()).select_from(Vendor).where(Vendor.status == VendorStatus.pending))
    reviews = (await db.execute(select(Review, Vendor.name).join(Vendor, Vendor.id == Review.vendor_id)
                                .where(Review.status == ReviewStatus.pending)
                                .order_by(Review.created_at).limit(5))).all()
    r_total = await db.scalar(select(func.count()).select_from(Review).where(Review.status == ReviewStatus.pending))
    await _send(user, t(loc, "mod_head", vendors=v_total or 0, reviews=r_total or 0),
                inline([open_btn(t(loc, "btn.admin"), "/admin")]))
    for v in vendors:
        cat = await db.get(Category, v.category_id)
        cat_name = cat.name_ru if loc == "ru" else cat.name_uz
        await _send(user, t(loc, "mod_vendor", name=esc(v.name), category=esc(cat_name), region="",
                            phone=esc(v.phone or "")),
                    inline([cb(t(loc, "btn.approve"), f"vd:ok:{v.id}"), cb(t(loc, "btn.reject"), f"vd:no:{v.id}")],
                           [open_btn(t(loc, "btn.open"), "/admin?tab=vendors")]))
    for r, vname in reviews:
        await _send(user, t(loc, "mod_review", rating=r.rating, vendor=esc(vname), text=esc(r.text or "")),
                    inline([cb(t(loc, "btn.approve"), f"rv:ok:{r.id}"), cb(t(loc, "btn.reject"), f"rv:no:{r.id}")]))


# ─── Holatli kiritish (javob, sabab) ──────────

async def _on_state(db: AsyncSession, user: User, state: str, text: str) -> None:
    kind, _, ref = state.partition(":")
    target = _uuid(ref)
    if target is None:
        return
    if kind == "reply":
        await _send_deal_message(db, user, target, text)
    elif kind == "reject_vendor":
        from app.modules.admin import service as admin_service

        if not has_permission(user.role, "vendors:moderate"):
            return
        try:
            await admin_service.reject(db, user, target, text[:500], None)
        except AppError as e:
            await _send(user, t(user.locale, "error", msg=_err(user, e)))
            return
        await _send(user, t(user.locale, "done_rejected"), main_menu(user))


async def _send_deal_message(db: AsyncSession, user: User, inquiry_id: uuid.UUID, text: str) -> None:
    from app.modules.bookings import service as bookings
    from app.modules.bookings.schemas import MessageIn

    try:
        await bookings.add_message(db, inquiry_id, user, MessageIn(text=text[:2000]))
    except AppError as e:
        await _send(user, t(user.locale, "error", msg=_err(user, e)))
        return
    await _send(user, t(user.locale, "reply_sent"),
                inline([open_btn(t(user.locale, "btn.open"), f"/kelishuv/{inquiry_id}")]))


# ─── Tugmalar (callback) ──────────────────────

async def _on_callback(db: AsyncSession, q: dict) -> None:
    frm, data = q.get("from"), q.get("data") or ""
    msg = q.get("message") or {}
    if not frm:
        return
    user, _ = await _user(db, frm)
    if user is None:
        await telegram.answer_callback(q["id"], t(None, "blocked"), alert=True)
        return
    parts = data.split(":")
    error_text = None
    try:
        done_text = await _dispatch_callback(db, user, parts, q["id"])
    except AppError as e:
        error_text = _err(user, e)  # rollback'dan oldin (keyin user obyekti eskiradi)
        await db.rollback()
    if error_text is not None:
        await telegram.answer_callback(q["id"], error_text, alert=True)
        return
    if done_text and msg.get("message_id"):
        # Tugmalar olib tashlanadi, natija xabar ostiga yoziladi (ikki marta bosilmasin)
        text = esc(msg.get("text") or "") + "\n\n<b>" + done_text + "</b>"
        await telegram.edit_message(msg["chat"]["id"], msg["message_id"], text)


async def _dispatch_callback(db: AsyncSession, user: User, parts: list[str], qid: str) -> str | None:
    loc = user.locale
    kind = parts[0]
    if kind == "lg" and len(parts) == 3:
        rid = _uuid(parts[2])
        ok = rid is not None and await auth_service.resolve_login_request(db, rid, user, parts[1] == "ok")
        await telegram.answer_callback(qid)
        if not ok:
            return t(loc, "login_expired")
        return t(loc, "login_ok" if parts[1] == "ok" else "login_no")
    if kind == "rp" and len(parts) == 2 and _uuid(parts[1]):
        from app.modules.bookings import service as bookings

        inquiry, vendor, role = await bookings._load(db, _uuid(parts[1]), user)  # noqa: SLF001 — ruxsat tekshiruvi
        await get_store().set_value(_state_key(user.telegram_id), f"reply:{inquiry.id}", STATE_TTL)
        other = inquiry.name if role.value == "vendor" else vendor.name
        await telegram.answer_callback(qid)
        await _send(user, t(loc, "reply_prompt", name=esc(other)), force_reply())
        return None
    if kind == "of" and len(parts) == 3 and _uuid(parts[2]):
        return await _offer_action(db, user, _uuid(parts[2]), parts[1] == "ok", qid)
    if kind == "vd" and len(parts) == 3 and _uuid(parts[2]):
        from app.modules.admin import service as admin_service

        if not has_permission(user.role, "vendors:moderate"):
            await telegram.answer_callback(qid, t(loc, "no_access"), alert=True)
            return None
        if parts[1] == "ok":
            await admin_service.approve(db, user, _uuid(parts[2]), None)
            await telegram.answer_callback(qid)
            return t(loc, "done_approved")
        await get_store().set_value(_state_key(user.telegram_id), f"reject_vendor:{parts[2]}", STATE_TTL)
        await telegram.answer_callback(qid)
        await _send(user, t(loc, "reason_prompt"), force_reply())
        return None
    if kind == "rv" and len(parts) == 3 and _uuid(parts[2]):
        from app.modules.admin import service as admin_service

        if not has_permission(user.role, "reviews:moderate"):
            await telegram.answer_callback(qid, t(loc, "no_access"), alert=True)
            return None
        await admin_service.moderate_review(db, user, _uuid(parts[2]), parts[1] == "ok", None)
        await telegram.answer_callback(qid)
        return t(loc, "done_approved" if parts[1] == "ok" else "done_rejected")
    if kind == "st":
        if parts[1:] == ["ntf"]:
            user.telegram_notify = not user.telegram_notify
            await db.commit()
            await telegram.answer_callback(qid, t(loc, "btn.notify_on" if user.telegram_notify else "btn.notify_off"))
            await _show_settings(db, user)
            return None
        if len(parts) == 3 and parts[1] == "lang" and parts[2] in ("uz", "ru"):
            user.locale = parts[2]
            await db.commit()
            await telegram.answer_callback(qid)
            await _send(user, t(user.locale, "lang_changed"), main_menu(user))
            return None
    await telegram.answer_callback(qid)
    return None


async def _offer_action(db: AsyncSession, user: User, offer_id: uuid.UUID, accept: bool, qid: str) -> str | None:
    from app.modules.bookings import service as bookings
    from app.modules.bookings.models import Offer
    from app.modules.bookings.schemas import AcceptIn, ReasonIn
    from app.modules.vendors.models import Inquiry

    loc = user.locale
    offer = await db.get(Offer, offer_id)
    if offer is None:
        raise AppError("NOT_FOUND", status_code=404)
    inquiry = await db.get(Inquiry, offer.inquiry_id)
    if accept:
        # Mijozda bir nechta to'y bo'lsa va so'rov hech biriga bog'lanmagan bo'lsa — saytda tanlaydi
        if inquiry is not None and inquiry.user_id == user.id and inquiry.wedding_id is None \
                and len(await _my_weddings(db, user, edit_only=True)) > 1:
            await telegram.answer_callback(qid)
            await _send(user, t(loc, "choose_wedding"),
                        inline([open_btn(t(loc, "btn.open"), f"/kelishuv/{offer.inquiry_id}")]))
            return None
        await bookings.accept_offer(db, offer.inquiry_id, offer_id, user, AcceptIn())
        await telegram.answer_callback(qid)
        return t(loc, "done_accepted")
    await bookings.decline_offer(db, offer.inquiry_id, offer_id, user, ReasonIn())
    await telegram.answer_callback(qid)
    return t(loc, "done_declined")


# ─── Kunlik eslatma ───────────────────────────

async def daily_digest(db: AsyncSession) -> int:
    """Har kuni ertalab: to'ygacha qolgan kunlar (muhim sanalarda) va kechikkan/yaqin ishlar.
    Aytadigan narsa bo'lmasa xabar yuborilmaydi. Yuborilgan xabarlar soni qaytadi."""
    from app.modules.tasks import service as tasks_service
    from app.modules.tasks.models import Task
    from app.modules.weddings.models import Wedding, WeddingMember, WeddingRole

    today = local_today()
    milestones = {100, 60, 30, 14, 7, 3, 1}
    users = list(await db.scalars(select(User).where(
        User.telegram_id.is_not(None), User.telegram_notify.is_(True), User.bot_blocked_at.is_(None),
        User.is_active.is_(True))))
    count = 0
    for user in users:
        loc = user.locale
        weddings = list(await db.scalars(
            select(Wedding).join(WeddingMember, WeddingMember.wedding_id == Wedding.id)
            .where(WeddingMember.user_id == user.id,
                   WeddingMember.role.in_([WeddingRole.owner, WeddingRole.partner, WeddingRole.organizer]),
                   Wedding.event_date >= today)))
        blocks, buttons = [], []
        for w in weddings[:3]:
            await tasks_service.sync_wedding(db, w.id)
            days = (w.event_date - today).days
            overdue = list(await db.scalars(select(Task).where(
                Task.wedding_id == w.id, Task.is_done.is_(False), Task.due_date < today)
                .order_by(Task.due_date).limit(5)))
            soon = list(await db.scalars(select(Task).where(
                Task.wedding_id == w.id, Task.is_done.is_(False), Task.due_date >= today,
                Task.due_date <= today + timedelta(days=3)).order_by(Task.due_date).limit(5)))
            if not (overdue or soon or days in milestones or days == 0):
                continue
            lines = [t(loc, "daily_wedding", names=_names(w), days=_days(loc, w))]
            if days in milestones:
                lines.append(t(loc, "milestone", n=days))
            if overdue:
                lines.append(t(loc, "daily_overdue"))
                lines += [f"• {esc(x.title)}" for x in overdue]
            if soon:
                lines.append(t(loc, "daily_soon"))
                lines += [f"• {esc(x.title)} — {fmt_date(loc, x.due_date)}" for x in soon]
            blocks.append("\n".join(lines))
            buttons.append([open_btn(t(loc, "btn.all_tasks") + (f" · {w.bride_name}" if len(weddings) > 1 else ""),
                                     f"/toylar/{w.id}/ishlar")])
        if not blocks:
            continue
        if await tg_push.deliver(db, user, t(loc, "daily_head") + "\n\n" + "\n\n".join(blocks), inline(*buttons)):
            count += 1
    return count

