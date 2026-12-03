import re
import secrets
import uuid
from datetime import date, timedelta

from sqlalchemy import Float, and_, cast, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import AppError, Conflict, NotFound
from app.core.kv import get_store
from app.core.schemas import LocalizedName
from app.core.security import hash_ip, utcnow
from app.modules.audit import service as audit
from app.modules.invitations.service import slugify
from app.modules.media import service as media_service
from app.modules.media.models import MediaKind, MediaStatus
from app.modules.notifications import service as notifications
from app.modules.reference import attributes as attrs
from app.modules.reference.models import (
    AttrScope,
    AttrType,
    Category,
    CategoryAttribute,
    CategoryKind,
    District,
    Feature,
    Region,
    VenueType,
)
from app.modules.users.models import User, UserRole
from app.modules.vendors import schemas as S
from app.modules.vendors.models import (
    ALL_SLOTS,
    BusySlot,
    Vendor,
    VendorBusyDate,
    VendorDeliveryZone,
    VendorFeature,
    VendorPortfolio,
    VendorService,
    VendorStatus,
    VenueDetail,
    VenueHall,
)

VIEW_DEDUP_SECONDS = 30 * 60
MAX_PORTFOLIO = 40
MAX_SERVICES = 30
MAX_HALLS = 20


def _loc(obj) -> LocalizedName:
    return LocalizedName(uz=obj.name_uz, ru=obj.name_ru or obj.name_uz)


# ─── Egasi: profil ────────────────────────────

async def get_own(db: AsyncSession, user: User) -> Vendor:
    vendor = await db.scalar(select(Vendor).where(Vendor.owner_user_id == user.id))
    if vendor is None:
        raise NotFound("VENDOR_NOT_FOUND")
    return vendor


async def _unique_slug(db: AsyncSession, name: str) -> str:
    base = slugify(name) or "vendor"
    if len(base) < 3:
        base = f"vendor-{base}".strip("-")
    slug = base
    while await db.scalar(select(Vendor.id).where(Vendor.slug == slug)) is not None:
        slug = f"{base[:50]}-{secrets.token_hex(2)}"
    return slug


async def _check_place(db: AsyncSession, region_id: int | None, district_id: int | None) -> None:
    if region_id is not None and await db.get(Region, region_id) is None:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "regionId", "message": "not found"}])
    if district_id is not None:
        d = await db.get(District, district_id)
        if d is None or (region_id is not None and d.region_id != region_id):
            raise AppError("VALIDATION_ERROR", status_code=422,
                           details=[{"field": "districtId", "message": "not found"}])


async def create(db: AsyncSession, user: User, data: S.VendorCreate, ip: str | None) -> Vendor:
    if await db.scalar(select(Vendor.id).where(Vendor.owner_user_id == user.id)) is not None:
        raise Conflict("VENDOR_EXISTS")
    category = await db.get(Category, data.category_id)
    if category is None or not category.is_active:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "categoryId", "message": "not found"}])
    await _check_place(db, data.region_id, None)
    vendor = Vendor(owner_user_id=user.id, category_id=category.id, name=data.name.strip(),
                    slug=await _unique_slug(db, data.name), phone=data.phone or user.phone,
                    region_id=data.region_id, status=VendorStatus.draft)
    db.add(vendor)
    if user.role == UserRole.couple:
        user.role = UserRole.vendor
    await db.flush()
    if category.kind == CategoryKind.venue:
        db.add(VenueDetail(vendor_id=vendor.id))
    audit.record(db, user.id, "vendor.create", "vendor", vendor.id, ip=ip)
    await db.commit()
    return vendor


async def update(db: AsyncSession, user: User, data: S.VendorUpdate) -> Vendor:
    vendor = await get_own(db, user)
    changes = data.model_dump(exclude_unset=True)
    if "region_id" in changes or "district_id" in changes:
        await _check_place(db, changes.get("region_id", vendor.region_id), changes.get("district_id"))
        if "region_id" in changes and "district_id" not in changes and changes["region_id"] != vendor.region_id:
            vendor.district_id = None
    if "cover_media_id" in changes:
        await media_service.ensure_usable(db, [changes["cover_media_id"]], {user.id}, MediaKind.image)
    for key, value in changes.items():
        if value is None and key in ("name", "team_size", "pickup_available", "delivery_available"):
            continue
        setattr(vendor, key, value)
    if vendor.price_from is not None and vendor.price_to is not None and vendor.price_from > vendor.price_to:
        raise AppError("VALIDATION_ERROR", status_code=422,
                       details=[{"field": "priceTo", "message": "priceTo must be >= priceFrom"}])
    await db.commit()
    return vendor


async def set_attributes(db: AsyncSession, user: User, values: dict) -> Vendor:
    """Bo'limga xos profil xususiyatlari (to'liq almashtiriladi)."""
    vendor = await get_own(db, user)
    vendor.attributes = attrs.clean(await attrs.defs_for(db, vendor.category_id, AttrScope.vendor), values)
    await db.commit()
    return vendor


async def set_delivery_zones(db: AsyncSession, user: User, data: S.DeliveryZonesIn) -> Vendor:
    """Yetkazib berish hududlari to'liq almashtiriladi."""
    vendor = await get_own(db, user)
    seen: set[tuple[int, int | None]] = set()
    for z in data.zones:
        await _check_place(db, z.region_id, z.district_id)
        key = (z.region_id, z.district_id)
        if key in seen:
            raise AppError("VALIDATION_ERROR", status_code=422,
                           details=[{"field": "zones", "message": "duplicate"}])
        seen.add(key)
    for row in await db.scalars(select(VendorDeliveryZone).where(VendorDeliveryZone.vendor_id == vendor.id)):
        await db.delete(row)
    await db.flush()
    for z in data.zones:
        db.add(VendorDeliveryZone(vendor_id=vendor.id, region_id=z.region_id, district_id=z.district_id,
                                  price=z.price))
    await db.commit()
    return vendor


async def set_features(db: AsyncSession, user: User, feature_ids: list[int]) -> Vendor:
    vendor = await get_own(db, user)
    category = await db.get(Category, vendor.category_id)
    scope = "venue" if category.kind == CategoryKind.venue else "vendor"
    ids = set(feature_ids)
    valid: set[int] = set()
    if ids:
        valid = set(await db.scalars(select(Feature.id).where(Feature.id.in_(ids), Feature.scope == scope)))
    if valid != ids:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "featureIds", "message": "invalid"}])
    current = set(await db.scalars(select(VendorFeature.feature_id).where(VendorFeature.vendor_id == vendor.id)))
    for fid in current - ids:
        row = await db.get(VendorFeature, (vendor.id, fid))
        if row:
            await db.delete(row)
    for fid in ids - current:
        db.add(VendorFeature(vendor_id=vendor.id, feature_id=fid))
    await db.commit()
    return vendor


async def set_venue(db: AsyncSession, user: User, data: S.VenueIn) -> Vendor:
    vendor = await get_own(db, user)
    detail = await db.get(VenueDetail, vendor.id)
    if detail is None:
        raise AppError("NOT_A_VENUE", status_code=409)
    if data.venue_type_id is not None and await db.get(VenueType, data.venue_type_id) is None:
        raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "venueTypeId", "message": "not found"}])
    for key, value in data.model_dump().items():
        setattr(detail, key, value)
    await db.commit()
    return vendor


async def _own_venue(db: AsyncSession, user: User) -> Vendor:
    vendor = await get_own(db, user)
    if await db.get(VenueDetail, vendor.id) is None:
        raise AppError("NOT_A_VENUE", status_code=409)
    return vendor


async def add_hall(db: AsyncSession, user: User, data: S.HallIn) -> VenueHall:
    vendor = await _own_venue(db, user)
    count = await db.scalar(select(func.count()).select_from(VenueHall).where(VenueHall.vendor_id == vendor.id))
    if (count or 0) >= MAX_HALLS:
        raise AppError("LIMIT_REACHED", status_code=409)
    hall = VenueHall(vendor_id=vendor.id, sort=count or 0, **data.model_dump())
    db.add(hall)
    await db.commit()
    return hall


async def _hall(db: AsyncSession, user: User, hall_id: uuid.UUID) -> VenueHall:
    vendor = await _own_venue(db, user)
    hall = await db.get(VenueHall, hall_id)
    if hall is None or hall.vendor_id != vendor.id:
        raise NotFound()
    return hall


async def update_hall(db: AsyncSession, user: User, hall_id: uuid.UUID, data: S.HallIn) -> VenueHall:
    hall = await _hall(db, user, hall_id)
    for key, value in data.model_dump().items():
        setattr(hall, key, value)
    await db.commit()
    return hall


async def delete_hall(db: AsyncSession, user: User, hall_id: uuid.UUID) -> None:
    hall = await _hall(db, user, hall_id)
    await db.delete(hall)
    await db.commit()


async def add_service(db: AsyncSession, user: User, data: S.ServiceIn) -> VendorService:
    vendor = await get_own(db, user)
    count = await db.scalar(select(func.count()).select_from(VendorService).where(VendorService.vendor_id == vendor.id))
    if (count or 0) >= MAX_SERVICES:
        raise AppError("LIMIT_REACHED", status_code=409)
    payload = data.model_dump()
    payload["attributes"] = attrs.clean(await attrs.defs_for(db, vendor.category_id, AttrScope.service),
                                        payload.get("attributes") or {})
    svc = VendorService(vendor_id=vendor.id, sort=count or 0, **payload)
    db.add(svc)
    await db.commit()
    return svc


async def _service(db: AsyncSession, user: User, service_id: uuid.UUID) -> VendorService:
    vendor = await get_own(db, user)
    svc = await db.get(VendorService, service_id)
    if svc is None or svc.vendor_id != vendor.id:
        raise NotFound()
    return svc


async def update_service(db: AsyncSession, user: User, service_id: uuid.UUID, data: S.ServiceUpdate) -> VendorService:
    svc = await _service(db, user, service_id)
    changes = data.model_dump(exclude_unset=True)
    if changes.get("attributes") is not None:
        vendor = await db.get(Vendor, svc.vendor_id)
        changes["attributes"] = attrs.clean(await attrs.defs_for(db, vendor.category_id, AttrScope.service),
                                            changes["attributes"])
    for key, value in changes.items():
        if value is None and key in ("name_uz", "price_unit", "is_active", "attributes"):
            continue
        setattr(svc, key, value)
    await db.commit()
    return svc


async def delete_service(db: AsyncSession, user: User, service_id: uuid.UUID) -> None:
    svc = await _service(db, user, service_id)
    await db.delete(svc)
    await db.commit()


async def add_portfolio(db: AsyncSession, user: User, data: S.PortfolioIn) -> VendorPortfolio:
    vendor = await get_own(db, user)
    await media_service.ensure_usable(db, [data.media_id], {user.id}, MediaKind.image)
    count = await db.scalar(
        select(func.count()).select_from(VendorPortfolio).where(VendorPortfolio.vendor_id == vendor.id)) or 0
    if count >= MAX_PORTFOLIO:
        raise AppError("LIMIT_REACHED", status_code=409)
    if await db.scalar(select(VendorPortfolio.id).where(
            VendorPortfolio.vendor_id == vendor.id, VendorPortfolio.media_id == data.media_id)):
        raise Conflict("CONFLICT")
    item = VendorPortfolio(vendor_id=vendor.id, media_id=data.media_id, caption=data.caption, sort=count)
    db.add(item)
    await db.commit()
    return item


async def delete_portfolio(db: AsyncSession, user: User, item_id: uuid.UUID) -> None:
    vendor = await get_own(db, user)
    item = await db.get(VendorPortfolio, item_id)
    if item is None or item.vendor_id != vendor.id:
        raise NotFound()
    await db.delete(item)
    await db.commit()


async def set_busy_dates(db: AsyncSession, user: User, data: S.BusyDatesIn) -> list[date]:
    vendor = await get_own(db, user)
    wanted: set[tuple[date, BusySlot]] = {(d, sl) for d in data.dates for sl in ALL_SLOTS}
    wanted |= {(x.date, sl) for x in data.days for sl in x.slots}
    rows = await db.scalars(select(VendorBusyDate).where(
        VendorBusyDate.vendor_id == vendor.id, VendorBusyDate.date.between(data.start, data.end)))
    existing = {(r.date, r.slot): r for r in rows}
    for key, row in existing.items():
        if key not in wanted:
            await db.delete(row)
    for d, sl in wanted - set(existing):
        db.add(VendorBusyDate(vendor_id=vendor.id, date=d, slot=sl))
    await db.commit()
    return sorted({d for d, _ in wanted})


def _busy_days(rows) -> tuple[list[date], list[S.BusyDay]]:
    """(butun kun band sanalar, qismlari bilan band kunlar)"""
    by_date: dict[date, set[BusySlot]] = {}
    for d, sl in rows:
        by_date.setdefault(d, set()).add(sl)
    days = [S.BusyDay(date=d, slots=[x for x in ALL_SLOTS if x in sl]) for d, sl in sorted(by_date.items())]
    full = [d for d, sl in sorted(by_date.items()) if len(sl) == len(ALL_SLOTS)]
    return full, days


async def missing_fields(db: AsyncSession, vendor: Vendor) -> list[str]:
    missing: list[str] = []
    if not (vendor.description_uz or vendor.description_ru):
        missing.append("description")
    if not vendor.phone:
        missing.append("phone")
    if vendor.region_id is None:
        missing.append("regionId")
    photos = await db.scalar(
        select(func.count()).select_from(VendorPortfolio).where(VendorPortfolio.vendor_id == vendor.id)) or 0
    if photos == 0:
        missing.append("portfolio")
    category = await db.get(Category, vendor.category_id)
    if category is not None:
        defs = await attrs.defs_for(db, category.id, AttrScope.vendor)
        missing += [f"attr:{k}" for k in attrs.missing_required(defs, vendor.attributes or {})]
    if category is not None and category.kind == CategoryKind.product:
        # Mahsulot: kamida bitta faol mahsulot va olib ketish yoki yetkazib berish usuli
        active = await db.scalar(select(func.count()).select_from(VendorService).where(
            VendorService.vendor_id == vendor.id, VendorService.is_active)) or 0
        if active == 0:
            missing.append("services")
        if not (vendor.pickup_available or vendor.delivery_available):
            missing.append("delivery")
    detail = await db.get(VenueDetail, vendor.id)
    if detail is not None:
        if detail.venue_type_id is None:
            missing.append("venueTypeId")
        if detail.capacity_max is None:
            missing.append("capacityMax")
    return missing


async def submit(db: AsyncSession, user: User, ip: str | None) -> Vendor:
    vendor = await get_own(db, user)
    if vendor.status not in (VendorStatus.draft, VendorStatus.rejected):
        raise Conflict("VENDOR_STATUS_INVALID")
    missing = await missing_fields(db, vendor)
    if missing:
        raise AppError("VENDOR_INCOMPLETE", status_code=422, details=[{"field": m} for m in missing])
    vendor.status = VendorStatus.pending
    vendor.reject_reason = None
    audit.record(db, user.id, "vendor.submit", "vendor", vendor.id, ip=ip)
    notifications.notify(db, await notifications.staff_ids(db), "vendor_submitted",
                         {"vendorId": str(vendor.id), "name": vendor.name})
    await db.commit()
    return vendor


# ─── Chiqish sxemalari ────────────────────────

async def _lookup(db: AsyncSession, vendors: list[Vendor]) -> dict:
    cat_ids = {v.category_id for v in vendors}
    region_ids = {v.region_id for v in vendors if v.region_id}
    district_ids = {v.district_id for v in vendors if v.district_id}
    vendor_ids = [v.id for v in vendors]
    categories = {c.id: c for c in await db.scalars(select(Category).where(Category.id.in_(cat_ids)))}
    regions = {r.id: r for r in await db.scalars(select(Region).where(Region.id.in_(region_ids)))} if region_ids else {}
    districts = {d.id: d for d in await db.scalars(
        select(District).where(District.id.in_(district_ids)))} if district_ids else {}
    details = {d.vendor_id: d for d in await db.scalars(
        select(VenueDetail).where(VenueDetail.vendor_id.in_(vendor_ids)))} if vendor_ids else {}
    type_ids = {d.venue_type_id for d in details.values() if d.venue_type_id}
    types = {t.id: t for t in await db.scalars(select(VenueType).where(VenueType.id.in_(type_ids)))} if type_ids else {}
    # Muqova: tanlangan yoki birinchi portfolio rasmi
    first: dict[uuid.UUID, uuid.UUID] = {}
    if vendor_ids:
        rows = await db.execute(select(VendorPortfolio.vendor_id, VendorPortfolio.media_id)
                                .where(VendorPortfolio.vendor_id.in_(vendor_ids))
                                .order_by(VendorPortfolio.sort, VendorPortfolio.id))
        for vid, mid in rows:
            first.setdefault(vid, mid)
    cover_ids = {v.cover_media_id or first.get(v.id) for v in vendors}
    media = await media_service.get_many(db, cover_ids)
    # Eng arzon narxli faol xizmat/mahsulot: kartada "dan" narxi va birligi uchun
    cheapest: dict[uuid.UUID, VendorService] = {}
    if vendor_ids:
        for svc in await db.scalars(select(VendorService).where(
                VendorService.vendor_id.in_(vendor_ids), VendorService.is_active, VendorService.price.is_not(None))
                .order_by(VendorService.price, VendorService.sort)):
            cheapest.setdefault(svc.vendor_id, svc)
    return {"categories": categories, "regions": regions, "districts": districts, "details": details,
            "types": types, "first": first, "media": media, "cheapest": cheapest}


def _card(v: Vendor, ctx: dict) -> S.VendorCard:
    cat = ctx["categories"][v.category_id]
    region = ctx["regions"].get(v.region_id)
    district = ctx["districts"].get(v.district_id)
    detail = ctx["details"].get(v.id)
    vt = ctx["types"].get(detail.venue_type_id) if detail and detail.venue_type_id else None
    cover = ctx["media"].get(v.cover_media_id or ctx["first"].get(v.id))
    cover_out = media_service.media_out(cover) if cover and cover.status == MediaStatus.ready else None
    # Narx birligi faqat "dan" narxi eng arzon xizmatdan olingan yoki unga teng bo'lsa aniq
    svc = ctx["cheapest"].get(v.id)
    price_from = v.price_from if v.price_from is not None else (svc.price if svc else None)
    price_unit = svc.price_unit if svc and svc.price == price_from and cat.kind != CategoryKind.venue else None
    return S.VendorCard(
        id=v.id, slug=v.slug, name=v.name,
        category=S.CategoryRef(id=cat.id, slug=cat.slug, kind=cat.kind, name=_loc(cat)),
        region=S.PlaceRef(id=region.id, name=_loc(region)) if region else None,
        district=S.PlaceRef(id=district.id, name=_loc(district)) if district else None,
        address=v.address, price_from=price_from, price_unit=price_unit, price_to=v.price_to,
        rating_avg=round(v.rating_avg or 0, 1), rating_count=v.rating_count or 0,
        is_verified=v.is_verified, is_pro=v.is_pro, home_visit=v.home_visit, cover=cover_out,
        attributes=v.attributes or {},
        venue=S.VenueSummary(venue_type=S.PlaceRef(id=vt.id, name=_loc(vt)) if vt else None,
                             capacity_min=detail.capacity_min, capacity_max=detail.capacity_max,
                             price_per_person_from=detail.price_per_person_from) if detail else None,
    )


async def cards(db: AsyncSession, vendors: list[Vendor]) -> list[S.VendorCard]:
    if not vendors:
        return []
    ctx = await _lookup(db, vendors)
    return [_card(v, ctx) for v in vendors]


async def _detail_parts(db: AsyncSession, vendor: Vendor, public: bool) -> dict:
    halls = (await db.scalars(select(VenueHall).where(VenueHall.vendor_id == vendor.id)
                              .order_by(VenueHall.sort, VenueHall.id))).all()
    q = select(VendorService).where(VendorService.vendor_id == vendor.id)
    if public:
        q = q.where(VendorService.is_active)
    services = (await db.scalars(q.order_by(VendorService.sort, VendorService.id))).all()
    items = (await db.scalars(select(VendorPortfolio).where(VendorPortfolio.vendor_id == vendor.id)
                              .order_by(VendorPortfolio.sort, VendorPortfolio.id))).all()
    media = await media_service.get_many(db, [i.media_id for i in items])
    portfolio = [S.PortfolioOut(id=i.id, caption=i.caption, media=media_service.media_out(media[i.media_id]))
                 for i in items
                 if i.media_id in media and (not public or media[i.media_id].status == MediaStatus.ready)]
    features = (await db.scalars(select(Feature).join(VendorFeature, VendorFeature.feature_id == Feature.id)
                                 .where(VendorFeature.vendor_id == vendor.id).order_by(Feature.sort))).all()
    detail = await db.get(VenueDetail, vendor.id)
    zone_rows = (await db.scalars(select(VendorDeliveryZone).where(VendorDeliveryZone.vendor_id == vendor.id)
                                  .order_by(VendorDeliveryZone.id))).all()
    regions = {r.id: r for r in (await db.scalars(select(Region).where(
        Region.id.in_({z.region_id for z in zone_rows})))).all()} if zone_rows else {}
    districts = {d.id: d for d in (await db.scalars(select(District).where(
        District.id.in_({z.district_id for z in zone_rows if z.district_id})))).all()} if zone_rows else {}
    desc = None
    if vendor.description_uz or vendor.description_ru:
        desc = LocalizedName(uz=vendor.description_uz or vendor.description_ru or "",
                             ru=vendor.description_ru or vendor.description_uz or "")
    return {
        "description": desc,
        "team_size": vendor.team_size or 1, "lead_time_days": vendor.lead_time_days,
        "pickup_available": vendor.pickup_available, "delivery_available": vendor.delivery_available,
        "delivery_note": vendor.delivery_note,
        "delivery_zones": [S.DeliveryZoneOut(
            region=S.PlaceRef(id=z.region_id, name=_loc(regions[z.region_id])),
            district=S.PlaceRef(id=z.district_id, name=_loc(districts[z.district_id])) if z.district_id else None,
            price=z.price) for z in zone_rows],
        "phone": vendor.phone, "telegram": vendor.telegram, "instagram": vendor.instagram,
        "lat": vendor.lat, "lng": vendor.lng,
        "features": [S.FeatureRef(id=f.id, slug=f.slug, name=_loc(f)) for f in features],
        "halls": [S.HallOut(id=h.id, name=h.name, capacity_min=h.capacity_min, capacity_max=h.capacity_max,
                            price_per_person=h.price_per_person) for h in halls],
        "services": [S.ServiceOut.model_validate(s) for s in services],
        "portfolio": portfolio,
        "parking_slots": detail.parking_slots if detail else None,
    }


async def detail_out(db: AsyncSession, vendor: Vendor) -> S.VendorDetail:
    card = (await cards(db, [vendor]))[0]
    return S.VendorDetail(**card.model_dump(), **await _detail_parts(db, vendor, public=True))


async def owner_out(db: AsyncSession, vendor: Vendor) -> S.VendorOwnerOut:
    card = (await cards(db, [vendor]))[0]
    parts = await _detail_parts(db, vendor, public=False)
    busy_full, busy_days = _busy_days((await db.execute(select(VendorBusyDate.date, VendorBusyDate.slot).where(
        VendorBusyDate.vendor_id == vendor.id, VendorBusyDate.date >= utcnow().date())
        .order_by(VendorBusyDate.date))).all())
    return S.VendorOwnerOut(
        **card.model_dump(), **parts, status=vendor.status, reject_reason=vendor.reject_reason,
        description_uz=vendor.description_uz, description_ru=vendor.description_ru, view_count=vendor.view_count,
        published_at=vendor.published_at, missing=await missing_fields(db, vendor),
        feature_ids=[f.id for f in parts["features"]], busy_dates=busy_full, busy_days=busy_days,
    )


# ─── Ommaviy katalog ──────────────────────────

class Filters:
    def __init__(self, *, category: str | None, region_id: int | None, district_id: int | None,
                 price_max: int | None, capacity: int | None, venue_type_id: int | None,
                 feature_ids: list[int], home_visit: bool | None, on_date: date | None,
                 slot: BusySlot | None = None, q: str | None, min_rating: float | None, sort: str,
                 attrs: list[str] | None = None):
        self.category, self.region_id, self.district_id = category, region_id, district_id
        self.price_max, self.capacity, self.venue_type_id = price_max, capacity, venue_type_id
        self.feature_ids, self.home_visit, self.on_date = feature_ids, home_visit, on_date
        self.q, self.min_rating, self.sort = q, min_rating, sort
        self.slot = slot
        self.attrs = attrs or []


_ATTR_FILTER = re.compile(r"^([a-z0-9_]{1,40})(:|>=|<=)(.{1,100})$")


async def _attr_conds(db: AsyncSession, f: Filters) -> list:
    """`key:value` — tanlov/ro'yxatda bor yoki ha/yo'q; `key>=n`, `key<=n` — son. Faqat `filterable` xususiyatlar."""
    parsed = []
    for raw in f.attrs:
        m = _ATTR_FILTER.match(raw)
        if not m:
            raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "attrs", "message": raw}])
        parsed.append(m.groups())
    if not parsed:
        return []
    q = select(CategoryAttribute).where(CategoryAttribute.key.in_({k for k, _, _ in parsed}),
                                        CategoryAttribute.filterable.is_(True))
    if f.category:
        q = q.where(CategoryAttribute.category_id == select(Category.id).where(
            Category.slug == f.category).scalar_subquery())
    defs: dict[str, CategoryAttribute] = {}
    for d in await db.scalars(q):
        defs.setdefault(d.key, d)
    conds = []
    for key, op, value in parsed:
        d = defs.get(key)
        if d is None:
            raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "attrs", "message": key}])
        col = Vendor.attributes if d.scope == AttrScope.vendor else VendorService.attributes
        if op in (">=", "<="):
            try:
                number = float(value)
            except ValueError:
                raise AppError("VALIDATION_ERROR", status_code=422,
                               details=[{"field": "attrs", "message": f"{key}{op}{value}"}]) from None
            if d.type != AttrType.number:
                raise AppError("VALIDATION_ERROR", status_code=422, details=[{"field": "attrs", "message": key}])
            num = cast(col[key].astext, Float)
            expr = and_(func.jsonb_typeof(col[key]) == "number", num >= number if op == ">=" else num <= number)
        elif d.type == AttrType.bool:
            expr = col.contains({key: value == "true"})
        elif d.type == AttrType.multiselect:
            expr = col.contains({key: [value]})
        else:
            expr = col.contains({key: value})
        if d.scope == AttrScope.service:
            expr = exists().where(and_(VendorService.vendor_id == Vendor.id, VendorService.is_active, expr))
        conds.append(expr)
    return conds


def _like(q: str) -> str:
    return "%" + re.sub(r"([%_\\])", r"\\\1", q.strip()) + "%"


async def search(db: AsyncSession, f: Filters, offset: int, limit: int) -> tuple[list[Vendor], int]:
    cond = [Vendor.status == VendorStatus.active]
    joins_detail = False
    if f.category:
        cond.append(Vendor.category_id == select(Category.id).where(Category.slug == f.category).scalar_subquery())
    if f.region_id:
        cond.append(Vendor.region_id == f.region_id)
    if f.district_id:
        cond.append(Vendor.district_id == f.district_id)
    if f.price_max is not None:
        cond.append(or_(Vendor.price_from.is_(None), Vendor.price_from <= f.price_max))
    if f.home_visit:
        cond.append(Vendor.home_visit.is_(True))
    if f.min_rating:
        cond.append(Vendor.rating_avg >= f.min_rating)
    if f.q and f.q.strip():
        cond.append(Vendor.name.ilike(_like(f.q), escape="\\"))
    if f.capacity is not None:
        joins_detail = True
        # Sig'im ma'lum bo'lmagan to'yxonalar ham chiqadi, lekin aniq sig'imi mos kelmaganlar chiqmaydi
        cond.append(or_(VenueDetail.capacity_max.is_(None), VenueDetail.capacity_max >= f.capacity))
        cond.append(or_(VenueDetail.capacity_min.is_(None), VenueDetail.capacity_min <= f.capacity))
    if f.venue_type_id:
        joins_detail = True
        cond.append(VenueDetail.venue_type_id == f.venue_type_id)
    for fid in f.feature_ids:
        cond.append(exists().where(and_(VendorFeature.vendor_id == Vendor.id, VendorFeature.feature_id == fid)))
    if f.on_date:
        busy_q = select(func.count()).where(VendorBusyDate.vendor_id == Vendor.id, VendorBusyDate.date == f.on_date)
        if f.slot:
            # Tanlangan kun qismi band bo'lmaganlar
            cond.append(busy_q.where(VendorBusyDate.slot == f.slot).scalar_subquery() == 0)
        else:
            # Kunning kamida bir qismi bo'sh bo'lganlar
            cond.append(busy_q.scalar_subquery() < len(ALL_SLOTS))

    cond += await _attr_conds(db, f)

    base = select(Vendor)
    count = select(func.count()).select_from(Vendor)
    if joins_detail:
        base = base.join(VenueDetail, VenueDetail.vendor_id == Vendor.id)
        count = count.join(VenueDetail, VenueDetail.vendor_id == Vendor.id)
    order = {
        "price_asc": [Vendor.price_from.asc().nulls_last()],
        "price_desc": [Vendor.price_from.desc().nulls_last()],
        "new": [Vendor.published_at.desc().nulls_last()],
        "popular": [Vendor.view_count.desc()],
    }.get(f.sort, [Vendor.rating_avg.desc(), Vendor.rating_count.desc()])
    total = await db.scalar(count.where(*cond)) or 0
    rows = await db.scalars(base.where(*cond).order_by(*order, Vendor.id).offset(offset).limit(limit))
    return list(rows), total


async def get_public(db: AsyncSession, slug: str, ip: str | None, count_view: bool = True) -> Vendor:
    vendor = await db.scalar(select(Vendor).where(Vendor.slug == slug.lower()))
    if vendor is None or vendor.status != VendorStatus.active:
        raise NotFound("VENDOR_NOT_FOUND")
    if count_view and await get_store().set_once(f"vview:{vendor.id}:{hash_ip(ip) or 'anon'}", VIEW_DEDUP_SECONDS):
        vendor.view_count = Vendor.view_count + 1
        await db.commit()
        await db.refresh(vendor)
    return vendor


async def availability(db: AsyncSession, vendor: Vendor, month: str) -> S.AvailabilityOut:
    try:
        year, mon = (int(x) for x in month.split("-"))
        start = date(year, mon, 1)
    except ValueError:
        raise AppError("VALIDATION_ERROR", status_code=422,
                       details=[{"field": "month", "message": "YYYY-MM"}]) from None
    end = (start.replace(day=28) + timedelta(days=4)).replace(day=1)
    rows = (await db.execute(select(VendorBusyDate.date, VendorBusyDate.slot).where(
        VendorBusyDate.vendor_id == vendor.id, VendorBusyDate.date >= start, VendorBusyDate.date < end)
        .order_by(VendorBusyDate.date))).all()
    full, days = _busy_days(rows)
    return S.AvailabilityOut(month=month, busy=full, days=days)
