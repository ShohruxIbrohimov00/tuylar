"""Fayl saqlash: S3-mos storage (production) yoki lokal papka (development).

Fayllar API server orqali o'tmaydi: mijoz to'g'ridan-to'g'ri imzolangan URL ga PUT qiladi.
Lokal rejimda imzolangan URL API'ning o'zidagi `/api/v1/media/{id}/content` ga ishora qiladi.
"""

import asyncio
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Protocol

from app.core.config import settings
from app.core.security import sign


@dataclass
class UploadTarget:
    url: str
    method: str
    headers: dict[str, str]


class Storage(Protocol):
    def upload_target(self, key: str, mime: str, media_id: str) -> UploadTarget: ...
    def public_url(self, key: str) -> str: ...
    async def size(self, key: str) -> int | None: ...
    async def read(self, key: str) -> bytes: ...
    async def write(self, key: str, data: bytes, mime: str) -> None: ...
    async def delete(self, key: str) -> None: ...


UPLOAD_TTL = 15 * 60


class LocalStorage:
    def __init__(self, root: Path) -> None:
        self.root = root
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        path = (self.root / key).resolve()
        if self.root.resolve() not in path.parents:
            raise ValueError("Noto'g'ri kalit")
        return path

    def upload_target(self, key: str, mime: str, media_id: str) -> UploadTarget:
        exp = int(time.time()) + UPLOAD_TTL
        sig = sign(media_id, exp)
        url = f"{settings.API_PUBLIC_URL}/api/v1/media/{media_id}/content?exp={exp}&sig={sig}"
        return UploadTarget(url=url, method="PUT", headers={"Content-Type": mime})

    def public_url(self, key: str) -> str:
        return f"{settings.API_PUBLIC_URL}/files/{key}"

    async def size(self, key: str) -> int | None:
        path = self._path(key)
        return path.stat().st_size if path.exists() else None

    async def read(self, key: str) -> bytes:
        return await asyncio.to_thread(self._path(key).read_bytes)

    async def write(self, key: str, data: bytes, mime: str) -> None:
        path = self._path(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(path.write_bytes, data)

    async def delete(self, key: str) -> None:
        self._path(key).unlink(missing_ok=True)


class S3Storage:
    def __init__(self) -> None:
        import boto3
        from botocore.config import Config

        self.bucket = settings.S3_BUCKET
        # MinIO va boshqa S3-mos xizmatlar: path-style manzil, SigV4 imzo
        config = Config(signature_version="s3v4", s3={"addressing_style": "path"})

        def make(endpoint: str | None):
            return boto3.client(
                "s3",
                endpoint_url=endpoint,
                region_name=settings.S3_REGION,
                aws_access_key_id=settings.S3_ACCESS_KEY,
                aws_secret_access_key=settings.S3_SECRET_KEY,
                config=config,
            )

        self.client = make(settings.S3_ENDPOINT_URL)
        # Imzo manzil (host) bilan bog'liq: brauzer uchun havola ommaviy manzil bilan imzolanadi
        self.presign_client = (
            make(settings.S3_PUBLIC_ENDPOINT_URL)
            if settings.S3_PUBLIC_ENDPOINT_URL and settings.S3_PUBLIC_ENDPOINT_URL != settings.S3_ENDPOINT_URL
            else self.client
        )

    def upload_target(self, key: str, mime: str, media_id: str) -> UploadTarget:
        url = self.presign_client.generate_presigned_url(
            "put_object",
            Params={"Bucket": self.bucket, "Key": key, "ContentType": mime},
            ExpiresIn=UPLOAD_TTL,
        )
        return UploadTarget(url=url, method="PUT", headers={"Content-Type": mime})

    def public_url(self, key: str) -> str:
        base = settings.S3_PUBLIC_URL or f"{settings.S3_ENDPOINT_URL}/{self.bucket}"
        return f"{base.rstrip('/')}/{key}"

    async def size(self, key: str) -> int | None:
        from botocore.exceptions import ClientError

        try:
            head = await asyncio.to_thread(self.client.head_object, Bucket=self.bucket, Key=key)
        except ClientError:
            return None
        return int(head["ContentLength"])

    async def read(self, key: str) -> bytes:
        obj = await asyncio.to_thread(self.client.get_object, Bucket=self.bucket, Key=key)
        return await asyncio.to_thread(obj["Body"].read)

    async def write(self, key: str, data: bytes, mime: str) -> None:
        await asyncio.to_thread(self.client.put_object, Bucket=self.bucket, Key=key, Body=data,
                                ContentType=mime, CacheControl="public, max-age=31536000, immutable")

    async def delete(self, key: str) -> None:
        await asyncio.to_thread(self.client.delete_object, Bucket=self.bucket, Key=key)


_storage: Storage | None = None


def get_storage() -> Storage:
    global _storage
    if _storage is None:
        _storage = S3Storage() if settings.STORAGE_BACKEND == "s3" else LocalStorage(settings.STORAGE_LOCAL_DIR)
    return _storage
