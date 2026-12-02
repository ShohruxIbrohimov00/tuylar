from app.modules.vendors.models import VendorStatus
from tests.conftest import auth, create_wedding, login
from tests.test_vendors import _make_venue, _set_status


async def test_wedding_vendors_flow(client):
    owner, vendor_id, _ = await _make_venue(client, "Biriktirish zali")
    await client.post("/api/v1/me/vendor/submit", headers=auth(owner))
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    base = f"/api/v1/weddings/{wid}/vendors"

    # Tasdiqlanmagan vendorni qo'shib bo'lmaydi
    assert (await client.post(base, headers=auth(h), json={"vendorId": vendor_id})).status_code == 404
    await _set_status(vendor_id, VendorStatus.active)

    r = await client.post(base, headers=auth(h), json={"vendorId": vendor_id, "status": "considering"})
    assert r.status_code == 201, r.text
    item = r.json()
    assert item["name"] == "Biriktirish zali" and item["vendorSlug"] and item["categoryName"]["uz"]
    dup = await client.post(base, headers=auth(h), json={"vendorId": vendor_id})
    assert dup.json()["error"]["code"] == "VENDOR_ALREADY_ADDED"

    # Qo'lda yozilgan kontakt
    assert (await client.post(base, headers=auth(h), json={"phone": "901234567"})).status_code == 422
    r = await client.post(base, headers=auth(h),
                          json={"name": "Aka-uka fotograf", "phone": "90 123 45 67", "status": "booked"})
    assert r.status_code == 201 and r.json()["phone"] == "+998901234567" and r.json()["vendorId"] is None

    # Holat o'zgartirish, o'chirish
    r = await client.patch(f"{base}/{item['id']}", headers=auth(h), json={"status": "paid", "note": "Avans berildi"})
    assert r.json()["status"] == "paid" and r.json()["note"] == "Avans berildi"
    assert len((await client.get(base, headers=auth(h))).json()) == 2
    assert (await client.delete(f"{base}/{item['id']}", headers=auth(h))).status_code == 204
    assert len((await client.get(base, headers=auth(h))).json()) == 1

    # Ruxsatlar: begona 404, kuzatuvchi faqat ko'radi
    stranger = await login(client)
    assert (await client.get(base, headers=auth(stranger))).status_code == 404
    assert (await client.post(base, headers=auth(stranger), json={"name": "X"})).status_code == 404
