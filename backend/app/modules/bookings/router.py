import uuid

from fastapi import APIRouter

from app.modules.bookings import schemas as S
from app.modules.bookings import service
from app.shared.deps import CurrentUser, DbSession

router = APIRouter(prefix="/inquiries", tags=["Bookings"])


@router.get("/unread", response_model=S.UnreadSummary)
async def unread(user: CurrentUser, db: DbSession):
    """Menyudagi belgi: o'qilmagan xabarli kelishuvlar soni (mijoz va vendor sifatida alohida)."""
    return await service.unread_summary(db, user)


@router.get("/{inquiry_id}", response_model=S.ThreadOut)
async def get_thread(inquiry_id: uuid.UUID, user: CurrentUser, db: DbSession):
    """Kelishuv: so'rov, yozishma, takliflar. Faqat mijoz va vendor egasi ko'radi (boshqalarga 404)."""
    return await service.thread(db, inquiry_id, user)


@router.post("/{inquiry_id}/messages", response_model=S.MessageOut, status_code=201)
async def post_message(inquiry_id: uuid.UUID, body: S.MessageIn, user: CurrentUser, db: DbSession):
    return await service.add_message(db, inquiry_id, user, body)


@router.post("/{inquiry_id}/offers", response_model=S.OfferOut, status_code=201)
async def post_offer(inquiry_id: uuid.UUID, body: S.OfferIn, user: CurrentUser, db: DbSession):
    """Taklif (sana, vaqt, xizmat, narx, shartlar). Oldingi javob kutayotgan taklif bekor bo'ladi."""
    return await service.make_offer(db, inquiry_id, user, body)


@router.post("/{inquiry_id}/offers/{offer_id}/accept", response_model=S.ThreadOut)
async def accept_offer(inquiry_id: uuid.UUID, offer_id: uuid.UUID, body: S.AcceptIn, user: CurrentUser,
                       db: DbSession):
    """Ikkinchi tomon qabul qiladi → bron: band kun, to'ydagi mutaxassis, budjet va ishlar yangilanadi."""
    return await service.accept_offer(db, inquiry_id, offer_id, user, body)


@router.post("/{inquiry_id}/offers/{offer_id}/decline", response_model=S.ThreadOut)
async def decline_offer(inquiry_id: uuid.UUID, offer_id: uuid.UUID, body: S.ReasonIn, user: CurrentUser,
                        db: DbSession):
    return await service.decline_offer(db, inquiry_id, offer_id, user, body)


@router.post("/{inquiry_id}/offers/{offer_id}/withdraw", response_model=S.ThreadOut)
async def withdraw_offer(inquiry_id: uuid.UUID, offer_id: uuid.UUID, user: CurrentUser, db: DbSession):
    return await service.withdraw_offer(db, inquiry_id, offer_id, user)


@router.post("/{inquiry_id}/cancel", response_model=S.ThreadOut)
async def cancel(inquiry_id: uuid.UUID, body: S.ReasonIn, user: CurrentUser, db: DbSession):
    """Bronni bekor qilish (hammasi orqaga qaytadi) yoki bron bo'lmagan kelishuvni yopish."""
    return await service.cancel(db, inquiry_id, user, body)
