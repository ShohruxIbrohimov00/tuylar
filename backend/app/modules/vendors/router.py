import uuid
from datetime import date

from fastapi import APIRouter, Depends, Query, Request, Response

from app.core import ratelimit
from app.core.schemas import Page, PageParams
from app.modules.vendors import schemas as S
from app.modules.vendors import service
from app.modules.vendors.models import BusySlot
from app.shared.deps import CurrentUser, DbSession, client_ip

me_router = APIRouter(prefix="/me/vendor", tags=["Vendor cabinet"])
public_router = APIRouter(prefix="/vendors", tags=["Vendors"])


async def _own(db, user) -> S.VendorOwnerOut:
    return await service.owner_out(db, await service.get_own(db, user))


@me_router.post("", response_model=S.VendorOwnerOut, status_code=201)
async def create_vendor(body: S.VendorCreate, request: Request, user: CurrentUser, db: DbSession):
    """Xizmat ko'rsatuvchi profilini yaratadi (qoralama). Rol `vendor` ga o'tadi."""
    await ratelimit.hit(f"vendor:create:{user.id}", 5, 86400)
    return await service.owner_out(db, await service.create(db, user, body, client_ip(request)))


@me_router.get("", response_model=S.VendorOwnerOut)
async def get_vendor(user: CurrentUser, db: DbSession):
    return await _own(db, user)


@me_router.patch("", response_model=S.VendorOwnerOut)
async def update_vendor(body: S.VendorUpdate, user: CurrentUser, db: DbSession):
    return await service.owner_out(db, await service.update(db, user, body))


@me_router.post("/submit", response_model=S.VendorOwnerOut)
async def submit_vendor(request: Request, user: CurrentUser, db: DbSession):
    """Profilni moderatsiyaga yuboradi. To'ldirilmagan majburiy maydonlar bo'lsa 422 `VENDOR_INCOMPLETE`."""
    return await service.owner_out(db, await service.submit(db, user, client_ip(request)))


@me_router.put("/attributes", response_model=S.VendorOwnerOut)
async def set_attributes(body: S.AttributesIn, user: CurrentUser, db: DbSession):
    """Bo'limga xos xususiyatlar (janr, tillar, avtopark...). Ta'riflar: `GET /categories` → `attributes`."""
    return await service.owner_out(db, await service.set_attributes(db, user, body.values))


@me_router.put("/features", response_model=S.VendorOwnerOut)
async def set_features(body: S.FeaturesIn, user: CurrentUser, db: DbSession):
    return await service.owner_out(db, await service.set_features(db, user, body.feature_ids))


@me_router.put("/venue", response_model=S.VendorOwnerOut)
async def set_venue(body: S.VenueIn, user: CurrentUser, db: DbSession):
    return await service.owner_out(db, await service.set_venue(db, user, body))


@me_router.post("/halls", response_model=S.HallOut, status_code=201)
async def add_hall(body: S.HallIn, user: CurrentUser, db: DbSession):
    h = await service.add_hall(db, user, body)
    return S.HallOut(id=h.id, **body.model_dump())


@me_router.put("/halls/{hall_id}", response_model=S.HallOut)
async def update_hall(hall_id: uuid.UUID, body: S.HallIn, user: CurrentUser, db: DbSession):
    await service.update_hall(db, user, hall_id, body)
    return S.HallOut(id=hall_id, **body.model_dump())


@me_router.delete("/halls/{hall_id}", status_code=204)
async def delete_hall(hall_id: uuid.UUID, user: CurrentUser, db: DbSession):
    await service.delete_hall(db, user, hall_id)
    return Response(status_code=204)


@me_router.post("/services", response_model=S.ServiceOut, status_code=201)
async def add_service(body: S.ServiceIn, user: CurrentUser, db: DbSession):
    return await service.add_service(db, user, body)


@me_router.patch("/services/{service_id}", response_model=S.ServiceOut)
async def update_service(service_id: uuid.UUID, body: S.ServiceUpdate, user: CurrentUser, db: DbSession):
    return await service.update_service(db, user, service_id, body)


@me_router.delete("/services/{service_id}", status_code=204)
async def delete_service(service_id: uuid.UUID, user: CurrentUser, db: DbSession):
    await service.delete_service(db, user, service_id)
    return Response(status_code=204)


@me_router.post("/portfolio", response_model=S.VendorOwnerOut, status_code=201)
async def add_portfolio(body: S.PortfolioIn, user: CurrentUser, db: DbSession):
    await service.add_portfolio(db, user, body)
    return await _own(db, user)


@me_router.delete("/portfolio/{item_id}", status_code=204)
async def delete_portfolio(item_id: uuid.UUID, user: CurrentUser, db: DbSession):
    await service.delete_portfolio(db, user, item_id)
    return Response(status_code=204)


@me_router.put("/delivery-zones", response_model=S.VendorOwnerOut)
async def set_delivery_zones(body: S.DeliveryZonesIn, user: CurrentUser, db: DbSession):
    vendor = await service.set_delivery_zones(db, user, body)
    return await service.owner_out(db, vendor)


@me_router.put("/busy-dates", response_model=list[date])
async def set_busy_dates(body: S.BusyDatesIn, user: CurrentUser, db: DbSession):
    """Berilgan oraliqdagi band kunlarni to'liq almashtiradi."""
    return await service.set_busy_dates(db, user, body)


@public_router.get("", response_model=Page[S.VendorCard])
async def list_vendors(
    db: DbSession,
    page: PageParams = Depends(),
    category: str | None = Query(None, max_length=50),
    region_id: int | None = Query(None, alias="regionId"),
    district_id: int | None = Query(None, alias="districtId"),
    price_max: int | None = Query(None, alias="priceMax", ge=0),
    capacity: int | None = Query(None, ge=1, le=20000, description="Necha mehmon (to'yxonalar uchun)"),
    venue_type_id: int | None = Query(None, alias="venueTypeId"),
    feature_ids: list[int] = Query([], alias="featureIds", max_length=10),
    home_visit: bool | None = Query(None, alias="homeVisit"),
    on_date: date | None = Query(None, alias="date", description="Shu sanada band bo'lmaganlar"),
    slot: BusySlot | None = Query(None, description="Kun qismi (date bilan): morning/afternoon/evening"),
    attrs: list[str] = Query([], max_length=10,
                             description="Xususiyat filtri: `key:value` yoki `key>=n` / `key<=n`"),
    q: str | None = Query(None, max_length=100),
    min_rating: float | None = Query(None, alias="minRating", ge=0, le=5),
    sort: S.SortKey = "rating",
):
    f = service.Filters(category=category, region_id=region_id, district_id=district_id, price_max=price_max,
                        capacity=capacity, venue_type_id=venue_type_id, feature_ids=feature_ids,
                        home_visit=home_visit, on_date=on_date, slot=slot, attrs=attrs, q=q,
                        min_rating=min_rating, sort=sort)
    vendors, total = await service.search(db, f, page.offset, page.page_size)
    return Page(items=await service.cards(db, vendors), total=total, page=page.page, page_size=page.page_size)


@public_router.get("/{slug}", response_model=S.VendorDetail)
async def get_vendor_public(slug: str, request: Request, db: DbSession,
                            count_view: bool = Query(True, alias="countView",
                                                     description="false — ko'rish sanalmasin (SSR metadata)")):
    vendor = await service.get_public(db, slug, client_ip(request), count_view=count_view)
    return await service.detail_out(db, vendor)


@public_router.get("/{slug}/availability", response_model=S.AvailabilityOut)
async def vendor_availability(slug: str, db: DbSession, request: Request,
                              month: str = Query(..., pattern=r"^\d{4}-(0[1-9]|1[0-2])$")):
    vendor = await service.get_public(db, slug, client_ip(request), count_view=False)
    return await service.availability(db, vendor, month)
