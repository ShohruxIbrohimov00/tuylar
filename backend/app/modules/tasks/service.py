import uuid
from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, NotFound
from app.core.security import utcnow
from app.core.types import local_today
from app.modules.tasks.models import Task, TaskTemplate, TimelineEvent
from app.modules.tasks.schemas import TaskIn, TaskOut, TaskUpdate, TimelineIn, TimelineUpdate
from app.modules.weddings.models import Wedding, WeddingMember


def compute_due(event_date: date | None, weeks_before: int) -> date | None:
    if event_date is None:
        return None
    # O'tib ketgan muddatlar bugunga suriladi: kech boshlagan juftlikda hamma vazifa "kechikkan" bo'lmasin
    return max(event_date - timedelta(weeks=weeks_before), local_today())


def task_out(t: Task) -> TaskOut:
    out = TaskOut.model_validate(t)
    out.is_overdue = not t.is_done and t.due_date is not None and t.due_date < local_today()
    return out


async def seed_from_templates(db: AsyncSession, wedding: Wedding) -> None:
    templates = await db.scalars(select(TaskTemplate).where(TaskTemplate.is_active)
                                 .order_by(TaskTemplate.sort, TaskTemplate.id))
    ru = wedding.locale == "ru"
    for i, tpl in enumerate(templates):
        db.add(Task(
            wedding_id=wedding.id,
            title=tpl.title_ru if ru else tpl.title_uz,
            category=tpl.category_ru if ru else tpl.category_uz,
            due_date=compute_due(wedding.event_date, tpl.weeks_before),
            sort=i,
            source_template_id=tpl.id,
        ))


async def recompute_due_dates(db: AsyncSession, wedding: Wedding) -> None:
    rows = await db.execute(
        select(Task, TaskTemplate.weeks_before)
        .join(TaskTemplate, Task.source_template_id == TaskTemplate.id)
        .where(Task.wedding_id == wedding.id, Task.is_done.is_(False), Task.due_date_locked.is_(False))
    )
    for task, weeks in rows:
        task.due_date = compute_due(wedding.event_date, weeks)


async def list_tasks(db: AsyncSession, wedding_id: uuid.UUID, done: bool | None,
                     category: str | None) -> list[TaskOut]:
    stmt = select(Task).where(Task.wedding_id == wedding_id)
    if done is not None:
        stmt = stmt.where(Task.is_done.is_(done))
    if category:
        stmt = stmt.where(Task.category == category)
    stmt = stmt.order_by(Task.is_done, Task.due_date.asc().nulls_last(), Task.sort)
    return [task_out(t) for t in await db.scalars(stmt)]


async def _task(db: AsyncSession, wedding_id: uuid.UUID, task_id: uuid.UUID) -> Task:
    t = await db.get(Task, task_id)
    if t is None or t.wedding_id != wedding_id:
        raise NotFound()
    return t


async def _check_assignee(db: AsyncSession, wedding_id: uuid.UUID, user_id: uuid.UUID | None) -> None:
    if user_id and await db.get(WeddingMember, (wedding_id, user_id)) is None:
        raise AppError("VALIDATION_ERROR", status_code=422,
                       details=[{"field": "assigneeUserId", "message": "not a member"}])


async def create_task(db: AsyncSession, wedding_id: uuid.UUID, data: TaskIn) -> Task:
    await _check_assignee(db, wedding_id, data.assignee_user_id)
    sort = (await db.scalar(select(func.coalesce(func.max(Task.sort), -1)).where(Task.wedding_id == wedding_id))) + 1
    t = Task(wedding_id=wedding_id, sort=sort, due_date_locked=data.due_date is not None, **data.model_dump())
    db.add(t)
    await db.commit()
    return t


async def update_task(db: AsyncSession, wedding_id: uuid.UUID, task_id: uuid.UUID, data: TaskUpdate) -> Task:
    t = await _task(db, wedding_id, task_id)
    changes = data.model_dump(exclude_unset=True)
    if "assignee_user_id" in changes:
        await _check_assignee(db, wedding_id, changes["assignee_user_id"])
    if "due_date" in changes:
        t.due_date_locked = True
    if changes.get("is_done") is not None and changes["is_done"] != t.is_done:
        t.done_at = utcnow() if changes["is_done"] else None
    for k, v in changes.items():
        if k in ("title", "is_done", "sort") and v is None:
            continue
        setattr(t, k, v)
    await db.commit()
    return t


async def delete_task(db: AsyncSession, wedding_id: uuid.UUID, task_id: uuid.UUID) -> None:
    await db.delete(await _task(db, wedding_id, task_id))
    await db.commit()


async def task_stats(db: AsyncSession, wedding_id: uuid.UUID) -> tuple[int, int, int]:
    today = local_today()
    row = (await db.execute(select(
        func.count(),
        func.count().filter(Task.is_done),
        func.count().filter(Task.is_done.is_(False), Task.due_date < today),
    ).where(Task.wedding_id == wedding_id))).one()
    return row[0], row[1], row[2]


async def upcoming(db: AsyncSession, wedding_id: uuid.UUID, limit: int = 5) -> list[TaskOut]:
    rows = await db.scalars(select(Task).where(Task.wedding_id == wedding_id, Task.is_done.is_(False))
                            .order_by(Task.due_date.asc().nulls_last(), Task.sort).limit(limit))
    return [task_out(t) for t in rows]


# ─── To'y kuni tayming ─────────────────────────

async def list_timeline(db: AsyncSession, wedding_id: uuid.UUID) -> list[TimelineEvent]:
    rows = await db.scalars(select(TimelineEvent).where(TimelineEvent.wedding_id == wedding_id)
                            .order_by(TimelineEvent.starts_at, TimelineEvent.sort))
    return list(rows)


async def _event(db: AsyncSession, wedding_id: uuid.UUID, event_id: uuid.UUID) -> TimelineEvent:
    e = await db.get(TimelineEvent, event_id)
    if e is None or e.wedding_id != wedding_id:
        raise NotFound()
    return e


async def create_event(db: AsyncSession, wedding_id: uuid.UUID, data: TimelineIn) -> TimelineEvent:
    values = data.model_dump()
    values["sort"] = values["sort"] or 0
    e = TimelineEvent(wedding_id=wedding_id, **values)
    db.add(e)
    await db.commit()
    return e


async def update_event(db: AsyncSession, wedding_id: uuid.UUID, event_id: uuid.UUID,
                       data: TimelineUpdate) -> TimelineEvent:
    e = await _event(db, wedding_id, event_id)
    for k, v in data.model_dump(exclude_unset=True).items():
        if k in ("starts_at", "title", "sort") and v is None:
            continue
        setattr(e, k, v)
    await db.commit()
    return e


async def delete_event(db: AsyncSession, wedding_id: uuid.UUID, event_id: uuid.UUID) -> None:
    await db.delete(await _event(db, wedding_id, event_id))
    await db.commit()
