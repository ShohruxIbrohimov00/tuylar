import uuid

from fastapi import APIRouter, Depends, Query, Request, Response

from app.core.schemas import Page, PageParams
from app.modules.admin import schemas as A
from app.modules.admin import service
from app.modules.reference.schemas import CategoryAttributeOut
from app.modules.users.models import UserRole
from app.modules.vendors import service as vendors_service
from app.modules.vendors.models import ReviewStatus, VendorStatus
from app.modules.vendors.schemas import VendorOwnerOut
from app.shared.deps import DbSession, client_ip, require_permission

router = APIRouter(prefix="/admin", tags=["Admin"])


def _page(items, total, page: PageParams) -> Page:
    return Page(items=items, total=total, page=page.page, page_size=page.page_size)


@router.get("/stats", response_model=A.AdminStats, dependencies=[require_permission("audit:read")])
async def stats(db: DbSession):
    return await service.stats(db)


@router.get("/users", response_model=Page[A.AdminUser], dependencies=[require_permission("users:read")])
async def list_users(db: DbSession, page: PageParams = Depends(), q: str | None = Query(None, max_length=100),
                     role: UserRole | None = None):
    items, total = await service.list_users(db, q, role, page.offset, page.page_size)
    return _page(items, total, page)


@router.patch("/users/{user_id}", response_model=A.AdminUser)
async def update_user(user_id: uuid.UUID, body: A.AdminUserUpdate, request: Request, db: DbSession,
                      actor=require_permission("users:manage")):
    return await service.update_user(db, actor, user_id, body, client_ip(request))


@router.get("/vendors", response_model=Page[A.AdminVendorRow], dependencies=[require_permission("vendors:moderate")])
async def list_vendors(db: DbSession, page: PageParams = Depends(), status: VendorStatus | None = None,
                       q: str | None = Query(None, max_length=100)):
    items, total = await service.list_vendors(db, status, q, page.offset, page.page_size)
    return _page(items, total, page)


@router.get("/vendors/{vendor_id}", response_model=VendorOwnerOut,
            dependencies=[require_permission("vendors:moderate")])
async def get_vendor(vendor_id: uuid.UUID, db: DbSession):
    return await vendors_service.owner_out(db, await service.get_vendor(db, vendor_id))


@router.post("/vendors/{vendor_id}/approve", response_model=VendorOwnerOut)
async def approve_vendor(vendor_id: uuid.UUID, request: Request, db: DbSession,
                         actor=require_permission("vendors:moderate")):
    return await vendors_service.owner_out(db, await service.approve(db, actor, vendor_id, client_ip(request)))


@router.post("/vendors/{vendor_id}/reject", response_model=VendorOwnerOut)
async def reject_vendor(vendor_id: uuid.UUID, body: A.Reason, request: Request, db: DbSession,
                        actor=require_permission("vendors:moderate")):
    vendor = await service.reject(db, actor, vendor_id, body.reason, client_ip(request))
    return await vendors_service.owner_out(db, vendor)


@router.post("/vendors/{vendor_id}/suspend", response_model=VendorOwnerOut)
async def suspend_vendor(vendor_id: uuid.UUID, body: A.Reason, request: Request, db: DbSession,
                         actor=require_permission("vendors:moderate")):
    vendor = await service.suspend(db, actor, vendor_id, body.reason, client_ip(request))
    return await vendors_service.owner_out(db, vendor)


@router.patch("/vendors/{vendor_id}/flags", response_model=VendorOwnerOut)
async def vendor_flags(vendor_id: uuid.UUID, body: A.VendorFlags, request: Request, db: DbSession,
                       actor=require_permission("vendors:moderate")):
    vendor = await service.set_flags(db, actor, vendor_id, body, client_ip(request))
    return await vendors_service.owner_out(db, vendor)


@router.get("/reviews", response_model=Page[A.AdminReview], dependencies=[require_permission("reviews:moderate")])
async def list_reviews(db: DbSession, page: PageParams = Depends(), status: ReviewStatus = ReviewStatus.pending):
    items, total = await service.list_reviews(db, status, page.offset, page.page_size)
    return _page(items, total, page)


@router.post("/reviews/{review_id}/approve", response_model=A.AdminReview)
async def approve_review(review_id: uuid.UUID, request: Request, db: DbSession,
                         actor=require_permission("reviews:moderate")):
    return await service.moderate_review(db, actor, review_id, True, client_ip(request))


@router.post("/reviews/{review_id}/reject", response_model=A.AdminReview)
async def reject_review(review_id: uuid.UUID, request: Request, db: DbSession,
                        actor=require_permission("reviews:moderate")):
    return await service.moderate_review(db, actor, review_id, False, client_ip(request))


@router.get("/audit-logs", response_model=Page[A.AuditEntry], dependencies=[require_permission("audit:read")])
async def audit_logs(db: DbSession, page: PageParams = Depends(), action: str | None = Query(None, max_length=100),
                     entity_type: str | None = Query(None, alias="entityType", max_length=50)):
    items, total = await service.audit_logs(db, action, entity_type, page.offset, page.page_size)
    return _page(items, total, page)


@router.get("/categories", response_model=list[A.AdminCategory], dependencies=[require_permission("catalog:manage")])
async def list_categories(db: DbSession):
    return await service.list_categories(db)


@router.post("/categories", response_model=A.AdminCategory, status_code=201)
async def create_category(body: A.AdminCategoryIn, request: Request, db: DbSession,
                          actor=require_permission("catalog:manage")):
    return await service.create_category(db, actor, body, client_ip(request))


@router.patch("/categories/{category_id}", response_model=A.AdminCategory)
async def update_category(category_id: int, body: A.AdminCategoryUpdate, request: Request, db: DbSession,
                          actor=require_permission("catalog:manage")):
    return await service.update_category(db, actor, category_id, body, client_ip(request))


@router.delete("/categories/{category_id}", status_code=204)
async def delete_category(category_id: int, request: Request, db: DbSession,
                          actor=require_permission("catalog:manage")):
    await service.delete_category(db, actor, category_id, client_ip(request))
    return Response(status_code=204)


@router.get("/categories/{category_id}/attributes", response_model=list[CategoryAttributeOut],
            dependencies=[require_permission("catalog:manage")])
async def list_attributes(category_id: int, db: DbSession):
    return await service.list_attributes(db, category_id)


@router.post("/categories/{category_id}/attributes", response_model=CategoryAttributeOut, status_code=201)
async def create_attribute(category_id: int, body: A.AdminAttributeIn, request: Request, db: DbSession,
                           actor=require_permission("catalog:manage")):
    return await service.create_attribute(db, actor, category_id, body, client_ip(request))


@router.patch("/category-attributes/{attribute_id}", response_model=CategoryAttributeOut)
async def update_attribute(attribute_id: int, body: A.AdminAttributeUpdate, request: Request, db: DbSession,
                           actor=require_permission("catalog:manage")):
    return await service.update_attribute(db, actor, attribute_id, body, client_ip(request))


@router.delete("/category-attributes/{attribute_id}", status_code=204)
async def delete_attribute(attribute_id: int, request: Request, db: DbSession,
                           actor=require_permission("catalog:manage")):
    await service.delete_attribute(db, actor, attribute_id, client_ip(request))
    return Response(status_code=204)
