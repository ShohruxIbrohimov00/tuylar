import uuid
from collections import defaultdict

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFound
from app.core.phone import normalize_phone
from app.core.types import local_today
from app.modules.budget.models import BudgetCategory, Expense, ExpensePayment
from app.modules.budget.schemas import (
    BudgetSummaryOut,
    CategoryIn,
    CategorySummary,
    CategoryUpdate,
    ExpenseIn,
    ExpenseOut,
    ExpenseUpdate,
    PaymentIn,
    PaymentOut,
)
from app.modules.weddings.models import Wedding

DEFAULT_CATEGORIES = {
    "uz": ["To'yxona va banket", "Foto va video", "Libos va kostyum", "Boshlovchi va musiqa",
           "Dekor va gullar", "Go'zallik (stilist)", "Uzuk va taqinchoqlar", "Taklifnomalar",
           "Transport", "Boshqa xarajatlar"],
    "ru": ["Площадка и банкет", "Фото и видео", "Платье и костюм", "Ведущий и музыка",
           "Декор и цветы", "Красота (стилист)", "Кольца и украшения", "Приглашения",
           "Транспорт", "Прочие расходы"],
}


def seed_defaults(db: AsyncSession, wedding: Wedding) -> None:
    names = DEFAULT_CATEGORIES.get(wedding.locale, DEFAULT_CATEGORIES["uz"])
    for i, name in enumerate(names):
        db.add(BudgetCategory(wedding_id=wedding.id, name=name, sort=i))


# ─── Kategoriyalar ─────────────────────────────

async def list_categories(db: AsyncSession, wedding_id: uuid.UUID) -> list[BudgetCategory]:
    rows = await db.scalars(select(BudgetCategory).where(BudgetCategory.wedding_id == wedding_id)
                            .order_by(BudgetCategory.sort, BudgetCategory.name))
    return list(rows)


async def _category(db: AsyncSession, wedding_id: uuid.UUID, category_id: uuid.UUID) -> BudgetCategory:
    cat = await db.get(BudgetCategory, category_id)
    if cat is None or cat.wedding_id != wedding_id:
        raise NotFound()
    return cat


async def create_category(db: AsyncSession, wedding_id: uuid.UUID, data: CategoryIn) -> BudgetCategory:
    sort = data.sort
    if sort is None:
        sort = (await db.scalar(select(func.coalesce(func.max(BudgetCategory.sort), -1))
                                .where(BudgetCategory.wedding_id == wedding_id))) + 1
    cat = BudgetCategory(wedding_id=wedding_id, name=data.name, planned_amount=data.planned_amount, sort=sort)
    db.add(cat)
    await db.commit()
    return cat


async def update_category(db: AsyncSession, wedding_id: uuid.UUID, category_id: uuid.UUID,
                          data: CategoryUpdate) -> BudgetCategory:
    cat = await _category(db, wedding_id, category_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        if k in ("name", "sort") and v is None:
            continue
        setattr(cat, k, v)
    await db.commit()
    return cat


async def delete_category(db: AsyncSession, wedding_id: uuid.UUID, category_id: uuid.UUID) -> None:
    # Xarajatlar o'chmaydi — "kategoriyasiz" bo'lib qoladi (FK ON DELETE SET NULL)
    await db.delete(await _category(db, wedding_id, category_id))
    await db.commit()


# ─── Xarajatlar ────────────────────────────────

def _expense_out(e: Expense, payments: list[ExpensePayment]) -> ExpenseOut:
    paid = sum(p.amount for p in payments)
    target = e.actual_amount if e.actual_amount is not None else e.planned_amount
    return ExpenseOut(
        id=e.id, category_id=e.category_id, title=e.title, vendor_name=e.vendor_name,
        vendor_phone=e.vendor_phone, planned_amount=e.planned_amount, actual_amount=e.actual_amount,
        due_date=e.due_date, note=e.note,
        payments=[PaymentOut.model_validate(p) for p in sorted(payments, key=lambda p: (p.paid_at, p.created_at))],
        paid_amount=paid,
        remaining_amount=max(0, (target or 0) - paid),
        is_overpaid=target is not None and paid > target,
    )


async def _payments_by_expense(db: AsyncSession, expense_ids: list[uuid.UUID]) -> dict:
    result: dict[uuid.UUID, list[ExpensePayment]] = defaultdict(list)
    if expense_ids:
        for p in await db.scalars(select(ExpensePayment).where(ExpensePayment.expense_id.in_(expense_ids))):
            result[p.expense_id].append(p)
    return result


async def list_expenses(db: AsyncSession, wedding_id: uuid.UUID,
                        category_id: uuid.UUID | None = None) -> list[ExpenseOut]:
    stmt = select(Expense).where(Expense.wedding_id == wedding_id)
    if category_id:
        stmt = stmt.where(Expense.category_id == category_id)
    expenses = list(await db.scalars(stmt.order_by(Expense.created_at)))
    payments = await _payments_by_expense(db, [e.id for e in expenses])
    return [_expense_out(e, payments[e.id]) for e in expenses]


async def _expense(db: AsyncSession, wedding_id: uuid.UUID, expense_id: uuid.UUID) -> Expense:
    e = await db.get(Expense, expense_id)
    if e is None or e.wedding_id != wedding_id:
        raise NotFound()
    return e


async def expense_out(db: AsyncSession, e: Expense) -> ExpenseOut:
    return _expense_out(e, (await _payments_by_expense(db, [e.id]))[e.id])


async def _apply_expense(db: AsyncSession, wedding_id: uuid.UUID, e: Expense, changes: dict) -> None:
    if changes.get("category_id") is not None:
        await _category(db, wedding_id, changes["category_id"])
    if changes.get("vendor_phone"):
        changes["vendor_phone"] = normalize_phone(changes["vendor_phone"])
    for k, v in changes.items():
        if k == "title" and v is None:
            continue
        setattr(e, k, v)


async def create_expense(db: AsyncSession, wedding_id: uuid.UUID, data: ExpenseIn) -> Expense:
    e = Expense(wedding_id=wedding_id)
    await _apply_expense(db, wedding_id, e, data.model_dump())
    db.add(e)
    await db.commit()
    return e


async def update_expense(db: AsyncSession, wedding_id: uuid.UUID, expense_id: uuid.UUID,
                         data: ExpenseUpdate) -> Expense:
    e = await _expense(db, wedding_id, expense_id)
    await _apply_expense(db, wedding_id, e, data.model_dump(exclude_unset=True))
    await db.commit()
    return e


async def delete_expense(db: AsyncSession, wedding_id: uuid.UUID, expense_id: uuid.UUID) -> None:
    await db.delete(await _expense(db, wedding_id, expense_id))
    await db.commit()


async def add_payment(db: AsyncSession, wedding_id: uuid.UUID, expense_id: uuid.UUID, data: PaymentIn) -> Expense:
    e = await _expense(db, wedding_id, expense_id)
    db.add(ExpensePayment(expense_id=e.id, amount=data.amount, paid_at=data.paid_at or local_today(),
                          method=data.method, note=data.note))
    await db.commit()
    return e


async def delete_payment(db: AsyncSession, wedding_id: uuid.UUID, expense_id: uuid.UUID,
                         payment_id: uuid.UUID) -> Expense:
    e = await _expense(db, wedding_id, expense_id)
    p = await db.get(ExpensePayment, payment_id)
    if p is None or p.expense_id != e.id:
        raise NotFound()
    await db.delete(p)
    await db.commit()
    return e


# ─── Umumiy hisob ─────────────────────────────

async def summary(db: AsyncSession, wedding: Wedding) -> BudgetSummaryOut:
    categories = await list_categories(db, wedding.id)
    expenses = await list_expenses(db, wedding.id)
    by_cat: dict[uuid.UUID | None, CategorySummary] = {
        c.id: CategorySummary(category_id=c.id, name=c.name, allocated=c.planned_amount,
                              planned=0, actual=0, paid=0)
        for c in categories
    }
    for e in expenses:
        s = by_cat.get(e.category_id)
        if s is None:
            s = by_cat[None] = by_cat.get(None) or CategorySummary(
                category_id=None, name=None, allocated=None, planned=0, actual=0, paid=0)
        s.planned += e.planned_amount or 0
        s.actual += e.actual_amount or 0
        s.paid += e.paid_amount

    expected = sum((e.actual_amount if e.actual_amount is not None else e.planned_amount) or 0 for e in expenses)
    paid = sum(e.paid_amount for e in expenses)
    return BudgetSummaryOut(
        budget_total=wedding.budget_total,
        allocated_total=sum(c.planned_amount or 0 for c in categories),
        planned_total=sum(e.planned_amount or 0 for e in expenses),
        actual_total=sum(e.actual_amount or 0 for e in expenses),
        expected_total=expected,
        paid_total=paid,
        remaining_to_pay=sum(e.remaining_amount for e in expenses),
        is_over_budget=wedding.budget_total is not None and expected > wedding.budget_total,
        categories=list(by_cat.values()),
    )
