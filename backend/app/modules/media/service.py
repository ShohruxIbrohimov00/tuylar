import io
import time
import uuid
from collections.abc import Iterable

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core import ratelimit
from app.core.config import settings
from app.core.errors import AppError, Forbidden, NotFound
from app.core.security import secrets_equal, sign
from app.core.tasks import enqueue
from app.integrations.storage import get_storage
from app.modules.media.models import Media, MediaKind, MediaStatus
from app.modules.media.schemas import MediaOut, UploadOut, UploadTargetOut
from app.modules.users.models import User

ALLOWED = {
    MediaKind.image: {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"},
    MediaKind.audio: {"audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac", "audio/ogg": "ogg"},
}


def max_bytes(kind: MediaKind) -> int:
    mb = settings.MEDIA_MAX_IMAGE_MB if kind == MediaKind.image else settings.MEDIA_MAX_AUDIO_MB
    return mb * 1024 * 1024


def media_out(m: Media) -> MediaOut:
    storage = get_storage()
    variants = m.variants or {}
    return MediaOut(
        id=m.id, kind=m.kind, status=m.status, mime=m.mime,
        url=storage.public_url(m.storage_key),
        thumb_url=storage.public_url(variants["thumb"]) if "thumb" in variants else None,
        medium_url=storage.public_url(variants["medium"]) if "medium" in variants else None,
        width=m.width, height=m.height,
    )


async def get_many(db: AsyncSession, ids: Iterable[uuid.UUID | None]) -> dict[uuid.UUID, Media]:
    wanted = {i for i in ids if i}
    if not wanted:
        return {}
    rows = await db.scalars(select(Media).where(Media.id.in_(wanted)))
    return {m.id: m for m in rows}


async def ensure_usable(db: AsyncSession, ids: Iterable[uuid.UUID | None],
                        owner_ids: set[uuid.UUID], kind: MediaKind | None = None) -> None:
    """Fayllar mavjud, buzilmagan va ruxsat etilgan egalarga tegishli ekanini tekshiradi."""
    wanted = {i for i in ids if i}
    found = await get_many(db, wanted)
    for mid in wanted:
        m = found.get(mid)
        if (m is None or m.status == MediaStatus.failed or m.owner_user_id not in owner_ids
                or (kind is not None and m.kind != kind)):
            raise AppError("MEDIA_INVALID", details={"mediaId": str(mid)})


async def create_upload(db: AsyncSession, user: User, kind: MediaKind, mime: str,
                        size_bytes: int, filename: str | None) -> UploadOut:
    await ratelimit.hit(f"upload:{user.id}", 200, 3600)
    ext = ALLOWED[kind].get(mime.lower())
    if ext is None or size_bytes > max_bytes(kind):
        raise AppError("MEDIA_INVALID", details={"maxBytes": max_bytes(kind),
                                                 "allowed": sorted(ALLOWED[kind])})
    media = Media(id=uuid.uuid4(), owner_user_id=user.id, kind=kind, mime=mime.lower(),
                  original_name=filename)
    media.storage_key = f"u/{user.id.hex}/{media.id.hex}.{ext}"
    db.add(media)
    await db.commit()
    target = get_storage().upload_target(media.storage_key, media.mime, str(media.id))
    return UploadOut(media=media_out(media),
                     upload=UploadTargetOut(url=target.url, method=target.method, headers=target.headers))


async def _owned(db: AsyncSession, user: User, media_id: uuid.UUID) -> Media:
    media = await db.get(Media, media_id)
    if media is None:
        raise NotFound()
    if media.owner_user_id != user.id:
        raise Forbidden()
    return media


async def get_owned(db: AsyncSession, user: User, media_id: uuid.UUID) -> Media:
    return await _owned(db, user, media_id)


async def receive_local_content(db: AsyncSession, media_id: uuid.UUID, exp: int, sig: str, data: bytes) -> None:
    if settings.STORAGE_BACKEND != "local":
        raise NotFound()
    if exp < time.time() or not secrets_equal(sig, sign(str(media_id), exp)):
        raise Forbidden("TOKEN_INVALID")
    media = await db.get(Media, media_id)
    if media is None or media.status != MediaStatus.pending:
        raise NotFound()
    if not data or len(data) > max_bytes(media.kind):
        raise AppError("MEDIA_INVALID")
    await get_storage().write(media.storage_key, data, media.mime)


async def complete(db: AsyncSession, user: User, media_id: uuid.UUID) -> Media:
    media = await _owned(db, user, media_id)
    if media.status != MediaStatus.pending:
        return media
    size = await get_storage().size(media.storage_key)
    if size is None:
        raise AppError("MEDIA_NOT_UPLOADED")
    media.size_bytes = size
    if size > max_bytes(media.kind):
        media.status = MediaStatus.failed
        await db.commit()
        await get_storage().delete(media.storage_key)
        raise AppError("MEDIA_INVALID")
    await db.commit()
    await enqueue("process_media_task", media_id=str(media.id))
    await db.refresh(media)
    return media


async def delete(db: AsyncSession, user: User, media_id: uuid.UUID) -> None:
    media = await _owned(db, user, media_id)
    storage = get_storage()
    for key in [media.storage_key, *(media.variants or {}).values()]:
        await storage.delete(key)
    await db.delete(media)
    await db.commit()


# ─── Fon vazifasi: rasmni tekshirish, EXIF ni olib tashlash, kichik nusxalar ───

VARIANTS = {"medium": 1600, "thumb": 480}


def _process_image(data: bytes) -> tuple[bytes, dict[str, bytes], int, int, str]:
    from PIL import Image, ImageOps

    Image.MAX_IMAGE_PIXELS = 40_000_000
    with Image.open(io.BytesIO(data)) as probe:
        probe.verify()
    img = Image.open(io.BytesIO(data))
    fmt = (img.format or "").upper()
    if fmt not in {"JPEG", "PNG", "WEBP"}:
        raise ValueError(f"format {fmt}")
    img = ImageOps.exif_transpose(img)
    has_alpha = img.mode in ("RGBA", "LA", "P")
    img = img.convert("RGBA" if has_alpha else "RGB")

    def encode(im, f: str) -> bytes:
        buf = io.BytesIO()
        kwargs = {"quality": 85} if f in ("JPEG", "WEBP") else {}
        im.save(buf, format=f, **kwargs)  # metadata (EXIF, GPS) saqlanmaydi
        return buf.getvalue()

    original = encode(img, fmt if not (fmt == "JPEG" and has_alpha) else "PNG")
    variants = {}
    for name, size in VARIANTS.items():
        copy = img.copy()
        copy.thumbnail((size, size))
        variants[name] = encode(copy, "WEBP")
    return original, variants, img.width, img.height, fmt


async def process_media(db: AsyncSession, media_id: uuid.UUID) -> None:
    import asyncio

    media = await db.get(Media, media_id)
    if media is None or media.status != MediaStatus.pending:
        return
    storage = get_storage()
    if media.kind == MediaKind.audio:
        media.status = MediaStatus.ready
        await db.commit()
        return
    try:
        data = await storage.read(media.storage_key)
        original, variants, w, h, _ = await asyncio.to_thread(_process_image, data)
    except Exception:
        media.status = MediaStatus.failed
        await db.commit()
        await storage.delete(media.storage_key)
        return
    await storage.write(media.storage_key, original, media.mime)
    base = media.storage_key.rsplit(".", 1)[0]
    keys = {}
    for name, content in variants.items():
        key = f"{base}_{name}.webp"
        await storage.write(key, content, "image/webp")
        keys[name] = key
    media.variants = keys
    media.width, media.height = w, h
    media.size_bytes = len(original)
    media.status = MediaStatus.ready
    await db.commit()
