"""Bo'limga xos xususiyatlar: tekshirish va chiqish shakli."""

from __future__ import annotations

from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError
from app.modules.reference.models import AttrScope, AttrType, CategoryAttribute
from app.modules.reference.schemas import AttributeOptionOut, CategoryAttributeOut, LocalizedName

MAX_MULTI = 30
MAX_LINKS = 10
MAX_TEXT = 1000
MAX_NUMBER = 1_000_000_000


async def defs_for(db: AsyncSession, category_id: int, scope: AttrScope) -> dict[str, CategoryAttribute]:
    rows = await db.scalars(select(CategoryAttribute).where(
        CategoryAttribute.category_id == category_id, CategoryAttribute.scope == scope))
    return {d.key: d for d in rows}


def _fail(field: str, message: str) -> AppError:
    return AppError("VALIDATION_ERROR", status_code=422, details=[{"field": field, "message": message}])


def clean(defs: dict[str, CategoryAttribute], values: dict[str, Any], field: str = "attributes") -> dict[str, Any]:
    """Qiymatlarni ta'rifga qarab tekshiradi va tozalaydi. Bo'sh qiymatlar olib tashlanadi."""
    out: dict[str, Any] = {}
    for key, raw in (values or {}).items():
        d = defs.get(key)
        f = f"{field}.{key}"
        if d is None:
            raise _fail(f, "unknown attribute")
        if raw is None or raw == "" or raw == []:
            continue
        allowed = {o.get("value") for o in (d.options or [])}
        if d.type == AttrType.select:
            if not isinstance(raw, str) or raw not in allowed:
                raise _fail(f, "invalid option")
            out[key] = raw
        elif d.type == AttrType.multiselect:
            if not isinstance(raw, list) or len(raw) > MAX_MULTI or any(v not in allowed for v in raw):
                raise _fail(f, "invalid options")
            out[key] = [v for v in dict.fromkeys(raw)]  # tartib saqlanadi, takrorlar olinadi
        elif d.type == AttrType.number:
            if isinstance(raw, bool) or not isinstance(raw, int | float) or not (0 <= raw <= MAX_NUMBER):
                raise _fail(f, "invalid number")
            out[key] = int(raw) if float(raw).is_integer() else round(float(raw), 2)
        elif d.type == AttrType.bool:
            if not isinstance(raw, bool):
                raise _fail(f, "invalid boolean")
            out[key] = raw
        elif d.type == AttrType.text:
            if not isinstance(raw, str) or len(raw) > MAX_TEXT:
                raise _fail(f, "invalid text")
            if raw.strip():
                out[key] = raw.strip()
        elif d.type == AttrType.links:
            if not isinstance(raw, list) or len(raw) > MAX_LINKS:
                raise _fail(f, "invalid links")
            links = []
            for url in raw:
                if not isinstance(url, str) or not url.startswith("https://") or len(url) > 300 or " " in url:
                    raise _fail(f, "links must be https://")
                links.append(url)
            if links:
                out[key] = links
    return out


def missing_required(defs: dict[str, CategoryAttribute], values: dict[str, Any]) -> list[str]:
    return [k for k, d in defs.items() if d.required and k not in (values or {})]


def attribute_out(d: CategoryAttribute) -> CategoryAttributeOut:
    return CategoryAttributeOut(
        id=d.id, key=d.key, scope=d.scope, type=d.type,
        label=LocalizedName(uz=d.label_uz, ru=d.label_ru),
        hint=LocalizedName(uz=d.hint_uz, ru=d.hint_ru or d.hint_uz) if d.hint_uz else None,
        unit=LocalizedName(uz=d.unit_uz, ru=d.unit_ru or d.unit_uz) if d.unit_uz else None,
        options=[AttributeOptionOut(value=o["value"], label=LocalizedName(uz=o.get("uz", o["value"]),
                                                                          ru=o.get("ru") or o.get("uz", o["value"])))
                 for o in (d.options or [])],
        required=d.required, filterable=d.filterable, sort=d.sort,
    )
