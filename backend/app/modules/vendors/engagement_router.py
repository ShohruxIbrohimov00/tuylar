import uuid

from fastapi import APIRouter, Depends, Query, Request, Response

from app.core.schemas import Page, PageParams
from app.modules.vendors import engagement as eng
from app.modules.vendors import engagement_schemas as E
from app.modules.vendors import schemas as S
from app.modules.vendors import service
from app.modules.vendors.models import InquiryStatus
from app.shared.deps import CurrentUser, DbSession, OptionalUser, client_ip

router = APIRouter(tags=["Vendor engagement"])


# Ommaviy: so'rov va sharhlar
@router.post("/vendors/{slug}/inquiries", response_model=E.InquiryOut, status_code=201)
async def create_inquiry(slug: str, body: E.InquiryCreate, request: Request, user: OptionalUser, db: DbSession):
    """So'rov yuborish. Kirish shart emas; telefon va IP bo'yicha limit bor."""
    return eng.inquiry_out(await eng.create_inquiry(db, slug, body, user, client_ip(request)))


@router.get("/vendors/{slug}/reviews", response_model=Page[E.ReviewOut])
async def list_reviews(slug: str, request: Request, db: DbSession, page: PageParams = Depends()):
    vendor = await service.get_public(db, slug, client_ip(request), count_view=False)
    items, total = await eng.list_reviews(db, vendor.id, page.offset, page.page_size)
    return Page(items=items, total=total, page=page.page, page_size=page.page_size)


@router.get("/vendors/{slug}/reviews/mine", response_model=E.ReviewOut)
async def my_review(slug: str, user: CurrentUser, db: DbSession):
    return await eng.my_review(db, slug, user)


@router.post("/vendors/{slug}/reviews", response_model=E.ReviewOut, status_code=201)
async def create_review(slug: str, body: E.ReviewCreate, request: Request, user: CurrentUser, db: DbSession):
    """Sharh moderatsiyadan keyin chiqadi. Bitta foydalanuvchi — bitta sharh."""
    review = await eng.create_review(db, slug, body, user, client_ip(request))
    return eng.review_out(review, user, with_status=True)


# Mijoz: sevimlilar va o'z so'rovlari
@router.get("/me/favorites", response_model=Page[S.VendorCard])
async def list_favorites(user: CurrentUser, db: DbSession, page: PageParams = Depends()):
    items, total = await eng.favorites(db, user, page.offset, page.page_size)
    return Page(items=items, total=total, page=page.page, page_size=page.page_size)


@router.get("/me/favorites/ids", response_model=list[uuid.UUID])
async def favorite_ids(user: CurrentUser, db: DbSession):
    return await eng.favorite_ids(db, user)


@router.put("/me/favorites/{vendor_id}", status_code=204)
async def add_favorite(vendor_id: uuid.UUID, user: CurrentUser, db: DbSession):
    await eng.add_favorite(db, user, vendor_id)
    return Response(status_code=204)


@router.delete("/me/favorites/{vendor_id}", status_code=204)
async def remove_favorite(vendor_id: uuid.UUID, user: CurrentUser, db: DbSession):
    await eng.remove_favorite(db, user, vendor_id)
    return Response(status_code=204)


@router.get("/me/inquiries", response_model=Page[E.InquiryOut])
async def my_inquiries(user: CurrentUser, db: DbSession, page: PageParams = Depends()):
    items, total = await eng.list_my_inquiries(db, user, page.offset, page.page_size)
    return Page(items=items, total=total, page=page.page, page_size=page.page_size)


# Vendor kabineti
@router.get("/me/vendor/inquiries", response_model=Page[E.InquiryOut])
async def vendor_inquiries(user: CurrentUser, db: DbSession, page: PageParams = Depends(),
                           status: InquiryStatus | None = Query(None)):
    rows, total = await eng.list_vendor_inquiries(db, user, status, page.offset, page.page_size)
    return Page(items=[eng.inquiry_out(i) for i in rows], total=total, page=page.page, page_size=page.page_size)


@router.patch("/me/vendor/inquiries/{inquiry_id}", response_model=E.InquiryOut)
async def update_inquiry(inquiry_id: uuid.UUID, body: E.InquiryStatusUpdate, user: CurrentUser, db: DbSession):
    return eng.inquiry_out(await eng.set_inquiry_status(db, user, inquiry_id, body.status))


@router.post("/me/vendor/reviews/{review_id}/reply", response_model=E.ReviewOut)
async def reply_review(review_id: uuid.UUID, body: E.ReviewReply, user: CurrentUser, db: DbSession):
    return await eng.reply_to_review(db, user, review_id, body.text)


@router.get("/me/vendor/reviews", response_model=Page[E.ReviewOut])
async def vendor_reviews(user: CurrentUser, db: DbSession, page: PageParams = Depends()):
    vendor = await service.get_own(db, user)
    items, total = await eng.list_reviews(db, vendor.id, page.offset, page.page_size)
    return Page(items=items, total=total, page=page.page, page_size=page.page_size)


@router.get("/me/vendor/stats", response_model=E.VendorStats)
async def vendor_stats(user: CurrentUser, db: DbSession):
    return await eng.stats(db, user)
