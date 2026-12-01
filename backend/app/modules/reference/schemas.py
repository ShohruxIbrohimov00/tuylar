from app.core.schemas import CamelModel, LocalizedName
from app.modules.reference.models import CategoryKind, FeatureScope


def localized(obj) -> LocalizedName:
    return LocalizedName(uz=obj.name_uz, ru=obj.name_ru)


class DistrictOut(CamelModel):
    id: int
    slug: str
    name: LocalizedName


class RegionOut(CamelModel):
    id: int
    slug: str
    name: LocalizedName
    districts: list[DistrictOut]


class CategoryOut(CamelModel):
    id: int
    slug: str
    kind: CategoryKind
    name: LocalizedName
    icon: str | None


class VenueTypeOut(CamelModel):
    id: int
    slug: str
    name: LocalizedName


class FeatureOut(CamelModel):
    id: int
    slug: str
    scope: FeatureScope
    name: LocalizedName
