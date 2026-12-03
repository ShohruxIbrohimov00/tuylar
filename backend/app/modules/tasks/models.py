import uuid
from datetime import date, datetime, time

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, String, Text, Time
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk


class TaskTemplate(Base):
    __tablename__ = "task_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title_uz: Mapped[str] = mapped_column(String(300))
    title_ru: Mapped[str] = mapped_column(String(300))
    category_uz: Mapped[str] = mapped_column(String(100))
    category_ru: Mapped[str] = mapped_column(String(100))
    weeks_before: Mapped[int] = mapped_column(Integer)
    # Qaysi mutaxassis bo'limlari bilan bog'liq (vergul bilan slug'lar): bron tasdiqlansa ish o'zi bajariladi
    vendor_categories: Mapped[str | None] = mapped_column(String(200))
    # Saytdagi qaysi amal bajarilganda ish o'zi bajariladi (tasks/auto.py: Action)
    action: Mapped[str | None] = mapped_column(String(30))
    sort: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Task(UUIDPk, Timestamps, Base):
    __tablename__ = "tasks"
    __table_args__ = (Index("ix_tasks_wedding_due", "wedding_id", "is_done", "due_date"),)

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(String(300))
    category: Mapped[str | None] = mapped_column(String(100))
    due_date: Mapped[date | None] = mapped_column(Date)
    # Foydalanuvchi muddatni qo'lda o'zgartirgan — to'y sanasi o'zgarsa qayta hisoblanmaydi
    due_date_locked: Mapped[bool] = mapped_column(Boolean, default=False)
    is_done: Mapped[bool] = mapped_column(Boolean, default=False)
    done_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    assignee_user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    note: Mapped[str | None] = mapped_column(Text)
    sort: Mapped[int] = mapped_column(Integer, default=0)
    source_template_id: Mapped[int | None] = mapped_column(ForeignKey("task_templates.id", ondelete="SET NULL"))
    vendor_categories: Mapped[str | None] = mapped_column(String(200))
    # None — foydalanuvchi qo'shgan ish (qo'lda belgilanadi); aks holda o'zi bajariladi
    action: Mapped[str | None] = mapped_column(String(30))
    done_by_booking: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")


class TimelineEvent(UUIDPk, Base):
    __tablename__ = "timeline_events"

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), index=True)
    starts_at: Mapped[time] = mapped_column(Time)
    ends_at: Mapped[time | None] = mapped_column(Time)
    title: Mapped[str] = mapped_column(String(200))
    location: Mapped[str | None] = mapped_column(String(200))
    note: Mapped[str | None] = mapped_column(Text)
    sort: Mapped[int] = mapped_column(Integer, default=0)
