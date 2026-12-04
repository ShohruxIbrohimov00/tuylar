from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    ENVIRONMENT: Literal["development", "test", "production"] = "development"
    APP_NAME: str = "Tuylar.uz API"

    DATABASE_URL: str
    SECRET_KEY: str

    ACCESS_TOKEN_TTL_MINUTES: int = 15
    REFRESH_TOKEN_TTL_DAYS: int = 30
    REFRESH_COOKIE_NAME: str = "refresh_token"
    COOKIE_SECURE: bool = False

    # Redis bo'lmasa (faqat development/test) xotiradagi saqlash ishlatiladi
    REDIS_URL: str | None = None
    # "inline" — vazifalar shu jarayonda bajariladi, "arq" — Redis navbati orqali worker
    TASKS_MODE: Literal["inline", "arq"] = "inline"

    CORS_ORIGINS: list[str] = ["http://localhost:3000"]
    PUBLIC_SITE_URL: str = "http://localhost:3000"
    API_PUBLIC_URL: str = "http://localhost:8000"

    # Telegram: kirish (Mini App va bot orqali tasdiqlash), xabarnomalar va bot.
    # Token bo'lmasa (development/test) xabarlar yuborilmaydi — logga yoziladi.
    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_BOT_USERNAME: str = ""  # @ belgisisiz, masalan tuylar_bot
    TELEGRAM_WEBHOOK_SECRET: str = ""  # setWebhook secret_token (faqat A-Z a-z 0-9 _ -)
    TELEGRAM_API_URL: str = "https://api.telegram.org"
    # Mini App initData qancha vaqt yaroqli (soniya)
    TELEGRAM_AUTH_MAX_AGE: int = 86400
    TELEGRAM_LOGIN_TTL_SECONDS: int = 300
    # true — Bot API'ga so'rov yuborilmaydi (testlar, internetsiz lokal sinov); imzo tekshiruvi esa ishlaydi
    TELEGRAM_DRY_RUN: bool = False

    # Fayllar: "local" (development) yoki "s3"
    STORAGE_BACKEND: Literal["local", "s3"] = "local"
    STORAGE_LOCAL_DIR: Path = BACKEND_DIR / "storage"
    S3_ENDPOINT_URL: str | None = None
    S3_REGION: str = "us-east-1"
    S3_ACCESS_KEY: str = ""
    S3_SECRET_KEY: str = ""
    S3_BUCKET: str = "tuylar"
    S3_PUBLIC_URL: str = ""
    # Brauzer faylni yuklaydigan (presigned PUT) manzil. Bo'sh bo'lsa S3_ENDPOINT_URL.
    # O'z serverimizdagi MinIO: ichki http://minio:9000, ommaviy https://files.<domen>
    S3_PUBLIC_ENDPOINT_URL: str | None = None

    MEDIA_MAX_IMAGE_MB: int = 10
    MEDIA_MAX_AUDIO_MB: int = 15

    TIMEZONE: str = "Asia/Tashkent"

    @property
    def telegram_configured(self) -> bool:
        """Bot API'ga haqiqiy so'rov yuboriladimi."""
        return bool(self.TELEGRAM_BOT_TOKEN) and not self.TELEGRAM_DRY_RUN

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @model_validator(mode="after")
    def _check_production(self) -> "Settings":
        if self.is_production:
            weak = len(self.SECRET_KEY) < 32 or "change" in self.SECRET_KEY.lower()
            if weak:
                raise ValueError("SECRET_KEY production uchun kamida 32 belgili tasodifiy qiymat bo'lishi kerak")
            if not self.REDIS_URL:
                raise ValueError("REDIS_URL production'da majburiy")
            tg = (self.TELEGRAM_BOT_TOKEN, self.TELEGRAM_BOT_USERNAME, self.TELEGRAM_WEBHOOK_SECRET)
            if self.TELEGRAM_DRY_RUN or not all(tg):
                raise ValueError("Production'da TELEGRAM_BOT_TOKEN, _BOT_USERNAME, _WEBHOOK_SECRET kerak "
                                 "(TELEGRAM_DRY_RUN=false)")
            if self.STORAGE_BACKEND != "s3":
                raise ValueError("Production'da STORAGE_BACKEND=s3 bo'lishi kerak")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]


settings = get_settings()
