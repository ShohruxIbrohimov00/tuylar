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

    OTP_TTL_SECONDS: int = 300
    OTP_MAX_ATTEMPTS: int = 5

    # Redis bo'lmasa (faqat development/test) xotiradagi saqlash ishlatiladi
    REDIS_URL: str | None = None
    # "inline" — vazifalar shu jarayonda bajariladi, "arq" — Redis navbati orqali worker
    TASKS_MODE: Literal["inline", "arq"] = "inline"

    CORS_ORIGINS: list[str] = ["http://localhost:3000"]
    PUBLIC_SITE_URL: str = "http://localhost:3000"
    API_PUBLIC_URL: str = "http://localhost:8000"

    # SMS (Eskiz.uz). SMS_ENABLED=false bo'lsa SMS yuborilmaydi, kod logga chiqadi (production'dan tashqari).
    # Development'da tasodifan haqiqiy raqamlarga SMS ketmasligi uchun alohida yoqiladi.
    SMS_ENABLED: bool = False
    ESKIZ_EMAIL: str = ""
    ESKIZ_PASSWORD: str = ""
    ESKIZ_FROM: str = "4546"

    # Fayllar: "local" (development) yoki "s3"
    STORAGE_BACKEND: Literal["local", "s3"] = "local"
    STORAGE_LOCAL_DIR: Path = BACKEND_DIR / "storage"
    S3_ENDPOINT_URL: str | None = None
    S3_REGION: str = "us-east-1"
    S3_ACCESS_KEY: str = ""
    S3_SECRET_KEY: str = ""
    S3_BUCKET: str = "tuylar"
    S3_PUBLIC_URL: str = ""

    MEDIA_MAX_IMAGE_MB: int = 10
    MEDIA_MAX_AUDIO_MB: int = 15

    TIMEZONE: str = "Asia/Tashkent"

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
            if not (self.SMS_ENABLED and self.ESKIZ_EMAIL and self.ESKIZ_PASSWORD):
                raise ValueError("Production'da SMS_ENABLED=true va Eskiz login/paroli kerak")
            if self.STORAGE_BACKEND != "s3":
                raise ValueError("Production'da STORAGE_BACKEND=s3 bo'lishi kerak")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]


settings = get_settings()
