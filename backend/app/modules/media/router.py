import uuid

from fastapi import APIRouter, Query, Request, Response

from app.core.errors import AppError
from app.modules.media import service
from app.modules.media.schemas import MediaOut, UploadIn, UploadOut
from app.shared.deps import CurrentUser, DbSession

router = APIRouter(prefix="/media", tags=["Media"])


@router.post("/uploads", response_model=UploadOut, status_code=201)
async def create_upload(body: UploadIn, user: CurrentUser, db: DbSession):
    """Yuklash uchun imzolangan URL beradi. Fayl shu URL ga PUT qilinadi, so'ng /complete chaqiriladi."""
    return await service.create_upload(db, user, body.kind, body.mime, body.size_bytes, body.filename)


@router.put("/{media_id}/content", status_code=204, include_in_schema=False)
async def upload_local_content(media_id: uuid.UUID, request: Request, db: DbSession,
                               exp: int = Query(...), sig: str = Query(...)):
    """Faqat STORAGE_BACKEND=local: S3 ning imzolangan PUT ini almashtiradi."""
    length = int(request.headers.get("content-length") or 0)
    if length > 50 * 1024 * 1024:
        raise AppError("MEDIA_INVALID")
    await service.receive_local_content(db, media_id, exp, sig, await request.body())
    return Response(status_code=204)


@router.post("/{media_id}/complete", response_model=MediaOut)
async def complete_upload(media_id: uuid.UUID, user: CurrentUser, db: DbSession):
    return service.media_out(await service.complete(db, user, media_id))


@router.get("/{media_id}", response_model=MediaOut)
async def get_media(media_id: uuid.UUID, user: CurrentUser, db: DbSession):
    return service.media_out(await service.get_owned(db, user, media_id))


@router.delete("/{media_id}", status_code=204)
async def delete_media(media_id: uuid.UUID, user: CurrentUser, db: DbSession):
    await service.delete(db, user, media_id)
    return Response(status_code=204)
