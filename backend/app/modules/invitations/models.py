import uuid
from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import BigInteger, Boolean, Date, DateTime, ForeignKey, Integer, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Timestamps, UUIDPk
from app.core.types import str_enum


class InvitationTemplate(Base):
    __tablename__ = "invitation_templates"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    name_uz: Mapped[str] = mapped_column(String(100))
    name_ru: Mapped[str] = mapped_column(String(100))
    preview_image_url: Mapped[str | None] = mapped_column(String(500))
    # {"primary": "#B8860B", "background": "...", "text": "...", "accent": "...",
    #  "headingFont": "...", "bodyFont": "..."}
    theme: Mapped[dict] = mapped_column(JSONB, default=dict)
    # Yangi taklifnomada ishlatiladigan bloklar tartibi: ["cover", "countdown", ...]
    default_blocks: Mapped[list] = mapped_column(JSONB, default=list)
    is_premium: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    sort: Mapped[int] = mapped_column(Integer, default=0)


class SiteStatus(StrEnum):
    draft = "draft"
    published = "published"


class InvitationSite(UUIDPk, Timestamps, Base):
    __tablename__ = "invitation_sites"

    wedding_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("weddings.id", ondelete="CASCADE"), unique=True)
    template_id: Mapped[int] = mapped_column(ForeignKey("invitation_templates.id", ondelete="RESTRICT"))
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    theme_overrides: Mapped[dict] = mapped_column(JSONB, default=dict)
    # [{"id": "...", "type": "cover", "enabled": true, "data": {...}}] — sxema: invitations/blocks.py
    blocks: Mapped[list] = mapped_column(JSONB, default=list)
    cover_media_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("media.id", ondelete="SET NULL"))
    music_media_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("media.id", ondelete="SET NULL"))
    rsvp_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    # Shu sana (Asia/Tashkent) oxirigacha javob qabul qilinadi
    rsvp_deadline: Mapped[date | None] = mapped_column(Date)
    status: Mapped[SiteStatus] = mapped_column(str_enum(SiteStatus), default=SiteStatus.draft)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    view_count: Mapped[int] = mapped_column(Integer, default=0)


class InvitationView(Base):
    __tablename__ = "invitation_views"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    site_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("invitation_sites.id", ondelete="CASCADE"), index=True)
    guest_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("guests.id", ondelete="SET NULL"))
    ip_hash: Mapped[str | None] = mapped_column(String(32))
    user_agent: Mapped[str | None] = mapped_column(String(255))
    viewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
