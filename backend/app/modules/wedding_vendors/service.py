import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, Conflict, NotFound
from app.core.schemas import LocalizedName
from app.modules.budget import service as budget
from app.modules.budget.models import Expense, ExpensePayment
from app.modules.reference.models import Category
from app.modules.vendors.models import Vendor, VendorStatus
from app.modules.wedding_vendors import schemas as S
from app.modules.wedding_vendors.models import WeddingVendor

MAX_PER_WEDDING = 100


async def _out(db: AsyncSession, rows: list[WeddingVendor]) -> list[S.WeddingVendorOut]:
    vendor_ids = {r.vendor_id for r in rows if r.vendor_id}
    cat_ids = {r.category_id for r in rows if r.category_id}
    vendors = {v.id: v for v in await db.scalars(select(Vendor).where(Vendor.id.in_(vendor_ids)))} if vendor_ids else {}
    cats = {c.id: c for c in await db.scalars(select(Category).where(Category.id.in_(cat_ids)))} if cat_ids else {}
    exp_ids = {r.expense_id for r in rows if r.expense_id}
    expenses = {e.id: e for e in await db.scalars(select(Expense).where(Expense.id.in_(exp_ids)))} if exp_ids else {}
    paid = dict((await db.execute(select(ExpensePayment.expense_id, func.coalesce(func.sum(ExpensePayment.amount), 0))
                                  .where(ExpensePayment.expense_id.in_(exp_ids))
                                  .group_by(ExpensePayment.expense_id))).all()) if exp_ids else {}
    from app.modules.bookings.models import Offer

    offer_ids = {r.booking_offer_id for r in rows if r.booking_offer_id}
    offers = {o.id: o for o in await db.scalars(select(Offer).where(Offer.id.in_(offer_ids)))} if offer_ids else {}
    out = []
    for r in rows:
        exp = expenses.get(r.expense_id)
        v = vendors.get(r.vendor_id)
        c = cats.get(r.category_id)
        out.append(S.WeddingVendorOut(
            id=r.id, vendor_id=r.vendor_id, vendor_slug=v.slug if v and v.status == VendorStatus.active else None,
            category_id=r.category_id, category_name=LocalizedName(uz=c.name_uz, ru=c.name_ru) if c else None,
            name=r.name, phone=r.phone, status=r.status, note=r.note, created_at=r.created_at,
            expense_id=r.expense_id if exp else None, planned_amount=exp.planned_amount if exp else None,
            paid_amount=int(paid.get(r.expense_id, 0)) if exp else 0,
            booking=S.BookingBrief(inquiry_id=o.inquiry_id, event_date=o.event_date, slot=o.slot,
                                   start_time=o.start_time, title=o.title, quantity=o.quantity,
                                   price_total=o.price_total,
                                   prepayment=o.prepayment) if (o := offers.get(r.booking_offer_id)) else None))
    return out


async def list_for_wedding(db: AsyncSession, wedding_id: uuid.UUID) -> list[S.WeddingVendorOut]:
    rows = await db.scalars(select(WeddingVendor).where(WeddingVendor.wedding_id == wedding_id)
                            .order_by(WeddingVendor.created_at))
    return await _out(db, list(rows))


async def _check_category(db: AsyncSession, category_id: int | None) -> None:
    if category_id is not None and await db.get(Category, category_id) is None:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "categoryId", "message": "not found"}])


async def add(db: AsyncSession, wedding_id: uuid.UUID, data: S.WeddingVendorIn) -> S.WeddingVendorOut:
    count = len(list(await db.scalars(select(WeddingVendor.id).where(WeddingVendor.wedding_id == wedding_id))))
    if count >= MAX_PER_WEDDING:
        raise AppError("LIMIT_REACHED", status_code=409)
    name, phone, category_id = data.name, data.phone, data.category_id
    if data.vendor_id is not None:
        vendor = await db.get(Vendor, data.vendor_id)
        if vendor is None or vendor.status != VendorStatus.active:
            raise NotFound("VENDOR_NOT_FOUND")
        if await db.scalar(select(WeddingVendor.id).where(
                WeddingVendor.wedding_id == wedding_id, WeddingVendor.vendor_id == vendor.id)):
            raise Conflict("VENDOR_ALREADY_ADDED")
        name, phone, category_id = vendor.name, phone or vendor.phone, category_id or vendor.category_id
    await _check_category(db, category_id)
    row = WeddingVendor(wedding_id=wedding_id, vendor_id=data.vendor_id, category_id=category_id,
                        name=(name or "").strip(), phone=phone, status=data.status, note=data.note)
    db.add(row)
    await db.commit()
    return (await _out(db, [row]))[0]


async def _get(db: AsyncSession, wedding_id: uuid.UUID, item_id: uuid.UUID) -> WeddingVendor:
    row = await db.get(WeddingVendor, item_id)
    if row is None or row.wedding_id != wedding_id:
        raise NotFound()
    return row


async def update(db: AsyncSession, wedding_id: uuid.UUID, item_id: uuid.UUID,
                 data: S.WeddingVendorUpdate) -> S.WeddingVendorOut:
    row = await _get(db, wedding_id, item_id)
    changes = data.model_dump(exclude_unset=True)
    if "category_id" in changes:
        await _check_category(db, changes["category_id"])
    for key, value in changes.items():
        if value is None and key in ("name", "status"):
            continue
        setattr(row, key, value)
    await db.commit()
    return (await _out(db, [row]))[0]


async def delete(db: AsyncSession, wedding_id: uuid.UUID, item_id: uuid.UUID) -> None:
    row = await _get(db, wedding_id, item_id)
    await db.delete(row)
    await db.commit()


async def apply_budget(db: AsyncSession, wedding_id: uuid.UUID, row: WeddingVendor, amount: int,
                       category_id: uuid.UUID | None) -> Expense:
    """Budjetdagi xarajatni yaratadi yoki yangilaydi (commit qilmaydi): reja = kelishilgan summa."""
    expense = await db.get(Expense, row.expense_id) if row.expense_id else None
    if expense is None or expense.wedding_id != wedding_id:
        expense = Expense(wedding_id=wedding_id)
        db.add(expense)
        row.expense_id = None
    # Bo'lim berilmasa mavjud bo'lim saqlanadi; berilsa tekshiriladi (budget.service)
    changes: dict = {"title": row.name, "vendor_name": row.name, "vendor_phone": row.phone,
                     "planned_amount": amount}
    if category_id is not None:
        changes["category_id"] = category_id
    await budget._apply_expense(db, wedding_id, expense, changes)
    await db.flush()
    row.expense_id = expense.id
    return expense


async def set_budget(db: AsyncSession, wedding_id: uuid.UUID, item_id: uuid.UUID,
                     data: S.WeddingVendorBudgetIn) -> S.WeddingVendorOut:
    row = await _get(db, wedding_id, item_id)
    await apply_budget(db, wedding_id, row, data.amount, data.category_id)
    await db.commit()
    return (await _out(db, [row]))[0]
