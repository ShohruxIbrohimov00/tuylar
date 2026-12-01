import uuid
from datetime import date, datetime

from sqlalchemy import BigInteger, CheckConstraint, Date, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk


class BudgetCategory(UUIDPk, Base):
    __tablename__ = "budget_categories"
    __table_args__ = (CheckConstraint("planned_amount IS NULL OR planned_amount >= 0", name="planned_nonneg"),)

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(100))
    # Kategoriya uchun ajratilgan limit (so'm)
    planned_amount: Mapped[int | None] = mapped_column(BigInteger)
    sort: Mapped[int] = mapped_column(Integer, default=0)


class Expense(UUIDPk, Timestamps, Base):
    __tablename__ = "expenses"
    __table_args__ = (
        CheckConstraint("planned_amount IS NULL OR planned_amount >= 0", name="planned_nonneg"),
        CheckConstraint("actual_amount IS NULL OR actual_amount >= 0", name="actual_nonneg"),
    )

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), index=True)
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("budget_categories.id", ondelete="SET NULL"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    vendor_name: Mapped[str | None] = mapped_column(String(200))
    vendor_phone: Mapped[str | None] = mapped_column(String(13))
    planned_amount: Mapped[int | None] = mapped_column(BigInteger)
    actual_amount: Mapped[int | None] = mapped_column(BigInteger)
    due_date: Mapped[date | None] = mapped_column(Date)
    note: Mapped[str | None] = mapped_column(Text)


class ExpensePayment(UUIDPk, Base):
    __tablename__ = "expense_payments"
    __table_args__ = (CheckConstraint("amount > 0", name="amount_positive"),)

    expense_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("expenses.id", ondelete="CASCADE"), index=True)
    amount: Mapped[int] = mapped_column(BigInteger)
    paid_at: Mapped[date] = mapped_column(Date)
    method: Mapped[str | None] = mapped_column(String(30))
    note: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
