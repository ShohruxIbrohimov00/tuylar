from app.core.schemas import CamelModel, LocalizedName
from app.modules.reference.models import AttrScope, AttrType, CategoryKind, FeatureScope, ProfileLayout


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


class AttributeOptionOut(CamelModel):
    value: str
    label: LocalizedName


class CategoryAttributeOut(CamelModel):
    id: int
    key: str
    scope: AttrScope
    type: AttrType
    label: LocalizedName
    hint: LocalizedName | None
    unit: LocalizedName | None
    options: list[AttributeOptionOut]
    required: bool
    filterable: bool
    sort: int


class CategoryOut(CamelModel):
    id: int
    slug: str
    kind: CategoryKind
    profile_layout: ProfileLayout
    name: LocalizedName
    icon: str | None
    attributes: list[CategoryAttributeOut]


class VenueTypeOut(CamelModel):
    id: int
    slug: str
    name: LocalizedName


class FeatureOut(CamelModel):
    id: int
    slug: str
    scope: FeatureScope
    name: LocalizedName
