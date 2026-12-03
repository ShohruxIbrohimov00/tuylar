"""Ishlar o'zi bajariladi: har bir shablon ishi saytdagi haqiqiy holatga bog'langan (`Task.action`).

Qo'lda "bajarildi" belgilash faqat foydalanuvchi o'zi qo'shgan ishlarda (action = None).
Holat har safar o'qilganda qayta hisoblanadi (`sync`), shuning uchun shart bajarilmay qolsa
(masalan bron bekor qilinsa yoki taklifnoma olib tashlansa) ish yana ochiladi.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import utcnow
from app.modules.tasks.models import Task, TimelineEvent
from app.modules.weddings.models import Wedding


class Action:
    date = "date"                      # to'y sanasi belgilangan
    budget = "budget"                  # umumiy budjet + bo'limlarga taqsimlangan
    guests = "guests"                  # mehmonlar ro'yxati (kutilganning 70%)
    vendor = "vendor"                  # shu bo'limdagi mutaxassis bilan kelishuv qabul qilingan
    invitation = "invitation"          # taklifnoma e'lon qilingan
    send_invites = "send_invites"      # mehmonlarning 90% iga yuborilgan
    rsvp = "rsvp"                      # mehmonlarning 80% i javob bergan
    timeline = "timeline"              # to'y kuni rejasida kamida 3 tadbir
    confirm_vendors = "confirm_vendors"  # band qilingan barcha mutaxassislarga to'langan


ALL = {v for k, v in vars(Action).items() if not k.startswith("_")}

GUESTS_MIN = 20
GUESTS_SHARE = 0.7
SENT_SHARE = 0.9
RSVP_SHARE = 0.8
TIMELINE_MIN = 3


@dataclass
class Goal:
    current: int
    target: int


@dataclass
class State:
    done: bool
    goal: Goal | None = None


def _share(n: int, share: float) -> int:
    return max(1, -(-int(n * share * 100) // 100))  # yuqoriga yaxlitlash


async def evaluate(db: AsyncSession, wedding: Wedding) -> tuple[dict[str, State], set[str]]:
    """(action → holat, band qilingan mutaxassis bo'limlari slug'lari)."""
    from app.modules.budget.models import BudgetCategory, Expense, ExpensePayment
    from app.modules.guests.models import Guest, InviteStatus, RsvpResponse
    from app.modules.invitations.models import InvitationSite, SiteStatus
    from app.modules.reference.models import Category
    from app.modules.wedding_vendors.models import WeddingVendor, WeddingVendorStatus

    wid = wedding.id
    out: dict[str, State] = {Action.date: State(wedding.event_date is not None)}

    allocated = await db.scalar(select(func.coalesce(func.sum(BudgetCategory.planned_amount), 0))
                                .where(BudgetCategory.wedding_id == wid)) or 0
    out[Action.budget] = State(bool(wedding.budget_total) and allocated > 0)

    g = (await db.execute(select(
        func.count(Guest.id),
        func.coalesce(func.sum(Guest.max_party_size), 0),
        func.count(Guest.id).filter(Guest.invite_status != InviteStatus.not_sent),
    ).where(Guest.wedding_id == wid))).one()
    guests, people, sent = int(g[0]), int(g[1]), int(g[2])
    responded = await db.scalar(select(func.count()).select_from(RsvpResponse)
                                .join(Guest, Guest.id == RsvpResponse.guest_id)
                                .where(Guest.wedding_id == wid)) or 0
    target = _share(wedding.guest_estimate, GUESTS_SHARE) if wedding.guest_estimate else GUESTS_MIN
    out[Action.guests] = State(people >= target, Goal(people, target))
    t_sent = _share(guests, SENT_SHARE) if guests else 1
    out[Action.send_invites] = State(guests > 0 and sent >= t_sent, Goal(sent, max(guests, 1)))
    t_rsvp = _share(guests, RSVP_SHARE) if guests else 1
    out[Action.rsvp] = State(guests > 0 and responded >= t_rsvp, Goal(responded, max(guests, 1)))

    published = await db.scalar(select(InvitationSite.id).where(
        InvitationSite.wedding_id == wid, InvitationSite.status == SiteStatus.published))
    out[Action.invitation] = State(published is not None)

    events = await db.scalar(select(func.count()).select_from(TimelineEvent)
                             .where(TimelineEvent.wedding_id == wid)) or 0
    out[Action.timeline] = State(events >= TIMELINE_MIN, Goal(events, TIMELINE_MIN))

    rows = (await db.execute(select(WeddingVendor.status, WeddingVendor.expense_id, Category.slug)
                             .outerjoin(Category, Category.id == WeddingVendor.category_id)
                             .where(WeddingVendor.wedding_id == wid))).all()
    booked = [r for r in rows if r.status in (WeddingVendorStatus.booked, WeddingVendorStatus.paid)]
    booked_cats = {r.slug for r in booked if r.slug}
    paid = 0
    for r in booked:
        if r.status == WeddingVendorStatus.paid:
            paid += 1
            continue
        if r.expense_id is None:
            continue
        exp = await db.get(Expense, r.expense_id)
        total = (exp.actual_amount if exp.actual_amount is not None else exp.planned_amount) if exp else None
        got = await db.scalar(select(func.coalesce(func.sum(ExpensePayment.amount), 0))
                              .where(ExpensePayment.expense_id == r.expense_id)) or 0
        if total and got >= total:
            paid += 1
    out[Action.confirm_vendors] = State(bool(booked) and paid == len(booked), Goal(paid, max(len(booked), 1)))
    return out, booked_cats


def cats(t: Task) -> list[str]:
    return [c for c in (t.vendor_categories or "").split(",") if c]


def task_state(t: Task, states: dict[str, State], booked_cats: set[str]) -> State | None:
    if t.action is None:
        return None
    if t.action == Action.vendor:
        return State(bool(set(cats(t)) & booked_cats))
    return states.get(t.action)


async def sync(db: AsyncSession, wedding: Wedding, commit: bool = True) -> dict[uuid.UUID, State]:
    """Avtomatik ishlarning holatini yangilaydi va ish id → holat qaytaradi."""
    states, booked_cats = await evaluate(db, wedding)
    result: dict[uuid.UUID, State] = {}
    changed = False
    for t in await db.scalars(select(Task).where(Task.wedding_id == wedding.id, Task.action.is_not(None))):
        st = task_state(t, states, booked_cats)
        if st is None:
            continue
        result[t.id] = st
        if st.done != t.is_done:
            t.is_done = st.done
            t.done_at = utcnow() if st.done else None
            t.done_by_booking = st.done and t.action == Action.vendor
            changed = True
    if changed and commit:
        await db.commit()
    elif changed:
        await db.flush()
    return result


def action_path(t: Task, wedding_id: uuid.UUID) -> str:
    """Ishni bajarish uchun ilovadagi sahifa."""
    base = f"/toylar/{wedding_id}"
    match t.action:
        case Action.date:
            return f"{base}/toy"
        case Action.budget:
            return f"{base}/xarajatlar"
        case Action.guests:
            return f"{base}/mehmonlar"
        case Action.send_invites:
            return f"{base}/mehmonlar?invite=not_sent"
        case Action.rsvp:
            return f"{base}/mehmonlar?rsvp=none"
        case Action.invitation:
            return f"{base}/taklifnoma"
        case Action.timeline:
            return f"{base}/reja"
        case Action.confirm_vendors:
            return f"{base}/mutaxassislar"
        case Action.vendor:
            c = cats(t)
            return f"/katalog?category={c[0]}&wedding={wedding_id}" if c else "/katalog"
    return f"{base}/ishlar"
