import uuid
from datetime import date, datetime, time

from pydantic import Field

from app.core.schemas import CamelModel


class TaskIn(CamelModel):
    title: str = Field(..., min_length=1, max_length=300)
    category: str | None = Field(None, max_length=100)
    due_date: date | None = None
    assignee_user_id: uuid.UUID | None = None
    note: str | None = Field(None, max_length=2000)


class TaskUpdate(CamelModel):
    title: str | None = Field(None, min_length=1, max_length=300)
    category: str | None = Field(None, max_length=100)
    due_date: date | None = None
    is_done: bool | None = None
    assignee_user_id: uuid.UUID | None = None
    note: str | None = Field(None, max_length=2000)
    sort: int | None = None


class TaskProgress(CamelModel):
    """Mutaxassisga bog'liq ish holati: none → considering → inquiry → offer → booked."""

    stage: str
    vendor_name: str | None = None
    count: int = 0  # shu bosqichdagi mutaxassislar soni


class TaskGoal(CamelModel):
    """Raqamli maqsad: masalan 120/300 mehmon kiritilgan."""

    current: int
    target: int


class TaskOut(CamelModel):
    id: uuid.UUID
    title: str
    category: str | None
    due_date: date | None
    is_done: bool
    done_at: datetime | None
    assignee_user_id: uuid.UUID | None
    note: str | None
    sort: int
    is_overdue: bool = False
    vendor_categories: list[str] = []
    done_by_booking: bool = False
    progress: TaskProgress | None = None
    action: str | None = None
    # true — saytdagi amal bilan o'zi bajariladi (qo'lda belgilanmaydi)
    auto: bool = False
    # Ishni bajarish uchun ilovadagi sahifa
    action_path: str | None = None
    goal: TaskGoal | None = None


class TimelineIn(CamelModel):
    starts_at: time
    ends_at: time | None = None
    title: str = Field(..., min_length=1, max_length=200)
    location: str | None = Field(None, max_length=200)
    note: str | None = Field(None, max_length=2000)
    sort: int | None = None


class TimelineUpdate(CamelModel):
    starts_at: time | None = None
    ends_at: time | None = None
    title: str | None = Field(None, min_length=1, max_length=200)
    location: str | None = Field(None, max_length=200)
    note: str | None = Field(None, max_length=2000)
    sort: int | None = None


class TimelineOut(CamelModel):
    id: uuid.UUID
    starts_at: time
    ends_at: time | None
    title: str
    location: str | None
    note: str | None
    sort: int
