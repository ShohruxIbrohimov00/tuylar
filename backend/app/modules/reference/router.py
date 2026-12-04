from fastapi import APIRouter, Response
from sqlalchemy import select

from app.modules.reference.attributes import attribute_out
from app.modules.reference.models import Category, CategoryAttribute, District, Feature, Region, VenueType
from app.modules.reference.schemas import (
    CategoryOut,
    DistrictOut,
    FeatureOut,
    RegionOut,
    VenueTypeOut,
    localized,
)
from app.shared.deps import DbSession

router = APIRouter(tags=["Reference"])

CACHE = "public, max-age=3600"


@router.get("/regions", response_model=list[RegionOut])
async def list_regions(db: DbSession, response: Response):
    response.headers["Cache-Control"] = CACHE
    regions = (await db.scalars(select(Region).order_by(Region.sort, Region.id))).all()
    districts = (await db.scalars(select(District).order_by(District.sort, District.id))).all()
    by_region: dict[int, list[DistrictOut]] = {}
    for d in districts:
        by_region.setdefault(d.region_id, []).append(DistrictOut(id=d.id, slug=d.slug, name=localized(d)))
    return [RegionOut(id=r.id, slug=r.slug, name=localized(r), districts=by_region.get(r.id, []))
            for r in regions]


@router.get("/categories", response_model=list[CategoryOut])
async def list_categories(db: DbSession, response: Response):
    response.headers["Cache-Control"] = CACHE
    response.headers["Cache-Control"] = "public, max-age=300"  # admin bo'lim/xususiyat qo'shsa tez yangilansin
    rows = (await db.scalars(select(Category).where(Category.is_active).order_by(Category.sort, Category.id))).all()
    attrs: dict[int, list] = {}
    for a in await db.scalars(select(CategoryAttribute).order_by(CategoryAttribute.sort, CategoryAttribute.id)):
        attrs.setdefault(a.category_id, []).append(attribute_out(a))
    return [CategoryOut(id=c.id, slug=c.slug, kind=c.kind, profile_layout=c.profile_layout, name=localized(c),
                        icon=c.icon, attributes=attrs.get(c.id, [])) for c in rows]


@router.get("/venue-types", response_model=list[VenueTypeOut])
async def list_venue_types(db: DbSession, response: Response):
    response.headers["Cache-Control"] = CACHE
    rows = await db.scalars(select(VenueType).order_by(VenueType.sort, VenueType.id))
    return [VenueTypeOut(id=v.id, slug=v.slug, name=localized(v)) for v in rows]


@router.get("/features", response_model=list[FeatureOut])
async def list_features(db: DbSession, response: Response):
    response.headers["Cache-Control"] = CACHE
    rows = await db.scalars(select(Feature).order_by(Feature.sort, Feature.id))
    return [FeatureOut(id=f.id, slug=f.slug, scope=f.scope, name=localized(f)) for f in rows]
