import uuid

from fastapi import APIRouter, Response

from app.modules.wedding_vendors import service
from app.modules.wedding_vendors.schemas import (
    WeddingVendorBudgetIn,
    WeddingVendorIn,
    WeddingVendorOut,
    WeddingVendorUpdate,
)
from app.modules.weddings.access import EditAccess, ViewAccess
from app.shared.deps import DbSession

router = APIRouter(prefix="/weddings/{wedding_id}/vendors", tags=["Wedding vendors"])


@router.get("", response_model=list[WeddingVendorOut])
async def list_vendors(access: ViewAccess, db: DbSession):
    return await service.list_for_wedding(db, access.wedding.id)


@router.post("", response_model=WeddingVendorOut, status_code=201)
async def add_vendor(body: WeddingVendorIn, access: EditAccess, db: DbSession):
    """Katalogdan (`vendorId`) yoki qo'lda (`name`) mutaxassis qo'shadi."""
    return await service.add(db, access.wedding.id, body)


@router.patch("/{item_id}", response_model=WeddingVendorOut)
async def update_vendor(item_id: uuid.UUID, body: WeddingVendorUpdate, access: EditAccess, db: DbSession):
    return await service.update(db, access.wedding.id, item_id, body)


@router.put("/{item_id}/budget", response_model=WeddingVendorOut)
async def set_vendor_budget(item_id: uuid.UUID, body: WeddingVendorBudgetIn, access: EditAccess, db: DbSession):
    """Narxni to'y budjetiga xarajat sifatida qo'shadi/yangilaydi (to'lovlar budjet sahifasida)."""
    return await service.set_budget(db, access.wedding.id, item_id, body)


@router.delete("/{item_id}", status_code=204)
async def delete_vendor(item_id: uuid.UUID, access: EditAccess, db: DbSession):
    await service.delete(db, access.wedding.id, item_id)
    return Response(status_code=204)
