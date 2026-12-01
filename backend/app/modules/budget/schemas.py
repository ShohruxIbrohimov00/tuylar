import uuid
from datetime import date
from typing import Literal

from pydantic import Field

from app.core.schemas import CamelModel

MAX_AMOUNT = 10**13
Amount = Field(None, ge=0, le=MAX_AMOUNT)


class CategoryIn(CamelModel):
    name: str = Field(..., min_length=1, max_length=100)
    planned_amount: int | None = Amount
    sort: int | None = None


class CategoryUpdate(CamelModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    planned_amount: int | None = Amount
    sort: int | None = None


class CategoryOut(CamelModel):
    id: uuid.UUID
    name: str
    planned_amount: int | None
    sort: int


class PaymentIn(CamelModel):
    amount: int = Field(..., gt=0, le=MAX_AMOUNT)
    paid_at: date | None = None
    method: Literal["cash", "card", "transfer", "other"] | None = None
    note: str | None = Field(None, max_length=300)


class PaymentOut(CamelModel):
    id: uuid.UUID
    amount: int
    paid_at: date
    method: str | None
    note: str | None


class ExpenseIn(CamelModel):
    category_id: uuid.UUID | None = None
    title: str = Field(..., min_length=1, max_length=200)
    vendor_name: str | None = Field(None, max_length=200)
    vendor_phone: str | None = None
    planned_amount: int | None = Amount
    actual_amount: int | None = Amount
    due_date: date | None = None
    note: str | None = Field(None, max_length=2000)


class ExpenseUpdate(CamelModel):
    category_id: uuid.UUID | None = None
    title: str | None = Field(None, min_length=1, max_length=200)
    vendor_name: str | None = Field(None, max_length=200)
    vendor_phone: str | None = None
    planned_amount: int | None = Amount
    actual_amount: int | None = Amount
    due_date: date | None = None
    note: str | None = Field(None, max_length=2000)


class ExpenseOut(CamelModel):
    id: uuid.UUID
    category_id: uuid.UUID | None
    title: str
    vendor_name: str | None
    vendor_phone: str | None
    planned_amount: int | None
    actual_amount: int | None
    due_date: date | None
    note: str | None
    payments: list[PaymentOut]
    paid_amount: int
    remaining_amount: int
    is_overpaid: bool


class CategorySummary(CamelModel):
    category_id: uuid.UUID | None
    name: str | None
    allocated: int | None
    planned: int
    actual: int
    paid: int


class BudgetSummaryOut(CamelModel):
    budget_total: int | None
    allocated_total: int
    planned_total: int
    actual_total: int
    # Kutilayotgan jami xarajat: har bir xarajat uchun haqiqiy, bo'lmasa rejadagi summa
    expected_total: int
    paid_total: int
    remaining_to_pay: int
    is_over_budget: bool
    categories: list[CategorySummary]
