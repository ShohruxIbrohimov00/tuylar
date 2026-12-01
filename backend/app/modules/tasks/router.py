import uuid

from fastapi import APIRouter, Query, Response

from app.modules.tasks import service
from app.modules.tasks.schemas import TaskIn, TaskOut, TaskUpdate, TimelineIn, TimelineOut, TimelineUpdate
from app.modules.weddings.access import EditAccess, ViewAccess
from app.shared.deps import DbSession

router = APIRouter(prefix="/weddings/{wedding_id}", tags=["Tasks"])


@router.get("/tasks", response_model=list[TaskOut])
async def list_tasks(access: ViewAccess, db: DbSession, done: bool | None = None,
                     category: str | None = Query(None, max_length=100)):
    return await service.list_tasks(db, access.wedding.id, done, category)


@router.post("/tasks", response_model=TaskOut, status_code=201)
async def create_task(body: TaskIn, access: EditAccess, db: DbSession):
    return service.task_out(await service.create_task(db, access.wedding.id, body))


@router.patch("/tasks/{task_id}", response_model=TaskOut)
async def update_task(task_id: uuid.UUID, body: TaskUpdate, access: EditAccess, db: DbSession):
    return service.task_out(await service.update_task(db, access.wedding.id, task_id, body))


@router.delete("/tasks/{task_id}", status_code=204)
async def delete_task(task_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete_task(db, access.wedding.id, task_id)
    return Response(status_code=204)


@router.get("/timeline", response_model=list[TimelineOut])
async def list_timeline(access: ViewAccess, db: DbSession):
    return await service.list_timeline(db, access.wedding.id)


@router.post("/timeline", response_model=TimelineOut, status_code=201)
async def create_event(body: TimelineIn, access: EditAccess, db: DbSession):
    return await service.create_event(db, access.wedding.id, body)


@router.patch("/timeline/{event_id}", response_model=TimelineOut)
async def update_event(event_id: uuid.UUID, body: TimelineUpdate, access: EditAccess, db: DbSession):
    return await service.update_event(db, access.wedding.id, event_id, body)


@router.delete("/timeline/{event_id}", status_code=204)
async def delete_event(event_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete_event(db, access.wedding.id, event_id)
    return Response(status_code=204)
