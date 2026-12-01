import uuid

from fastapi import APIRouter, Query, Response

from app.modules.budget import service
from app.modules.budget.schemas import (
    BudgetSummaryOut,
    CategoryIn,
    CategoryOut,
    CategoryUpdate,
    ExpenseIn,
    ExpenseOut,
    ExpenseUpdate,
    PaymentIn,
)
from app.modules.weddings.access import EditAccess, ViewAccess
from app.shared.deps import DbSession

router = APIRouter(prefix="/weddings/{wedding_id}", tags=["Budget"])


@router.get("/budget/summary", response_model=BudgetSummaryOut)
async def budget_summary(access: ViewAccess, db: DbSession):
    return await service.summary(db, access.wedding)


@router.get("/budget/categories", response_model=list[CategoryOut])
async def list_categories(access: ViewAccess, db: DbSession):
    return await service.list_categories(db, access.wedding.id)


@router.post("/budget/categories", response_model=CategoryOut, status_code=201)
async def create_category(body: CategoryIn, access: EditAccess, db: DbSession):
    return await service.create_category(db, access.wedding.id, body)


@router.patch("/budget/categories/{category_id}", response_model=CategoryOut)
async def update_category(category_id: uuid.UUID, body: CategoryUpdate, access: EditAccess, db: DbSession):
    return await service.update_category(db, access.wedding.id, category_id, body)


@router.delete("/budget/categories/{category_id}", status_code=204)
async def delete_category(category_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete_category(db, access.wedding.id, category_id)
    return Response(status_code=204)


@router.get("/expenses", response_model=list[ExpenseOut])
async def list_expenses(access: ViewAccess, db: DbSession,
                        category_id: uuid.UUID | None = Query(None, alias="categoryId")):
    return await service.list_expenses(db, access.wedding.id, category_id)


@router.post("/expenses", response_model=ExpenseOut, status_code=201)
async def create_expense(body: ExpenseIn, access: EditAccess, db: DbSession):
    return await service.expense_out(db, await service.create_expense(db, access.wedding.id, body))


@router.patch("/expenses/{expense_id}", response_model=ExpenseOut)
async def update_expense(expense_id: uuid.UUID, body: ExpenseUpdate, access: EditAccess, db: DbSession):
    return await service.expense_out(db, await service.update_expense(db, access.wedding.id, expense_id, body))


@router.delete("/expenses/{expense_id}", status_code=204)
async def delete_expense(expense_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete_expense(db, access.wedding.id, expense_id)
    return Response(status_code=204)


@router.post("/expenses/{expense_id}/payments", response_model=ExpenseOut, status_code=201)
async def add_payment(expense_id: uuid.UUID, body: PaymentIn, access: EditAccess, db: DbSession):
    return await service.expense_out(db, await service.add_payment(db, access.wedding.id, expense_id, body))


@router.delete("/expenses/{expense_id}/payments/{payment_id}", response_model=ExpenseOut)
async def delete_payment(expense_id: uuid.UUID, payment_id: uuid.UUID, access: EditAccess, db: DbSession):
    expense = await service.delete_payment(db, access.wedding.id, expense_id, payment_id)
    return await service.expense_out(db, expense)
