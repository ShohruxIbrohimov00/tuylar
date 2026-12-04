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


async def test_wedding_vendor_budget_link(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    base = f"/api/v1/weddings/{wid}/vendors"
    item = (await client.post(base, headers=auth(h), json={"name": "Malika tortlari", "phone": "90 111 22 33"})).json()
    assert item["expenseId"] is None and item["plannedAmount"] is None and item["paidAmount"] == 0
    cats = (await client.get(f"/api/v1/weddings/{wid}/budget/categories", headers=auth(h))).json()

    # Budjetga qo'shish: xarajat yaratiladi
    r = await client.put(f"{base}/{item['id']}/budget", headers=auth(h),
                         json={"amount": 360000, "categoryId": cats[0]["id"]})
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["plannedAmount"] == 360000 and out["expenseId"]
    exps = (await client.get(f"/api/v1/weddings/{wid}/expenses", headers=auth(h))).json()
    assert len(exps) == 1 and exps[0]["title"] == "Malika tortlari" and exps[0]["plannedAmount"] == 360000
    assert exps[0]["categoryId"] == cats[0]["id"] and exps[0]["vendorPhone"] == "+998901112233"

    # Qayta chaqirilsa yangi xarajat ochilmaydi, summa yangilanadi
    r = await client.put(f"{base}/{item['id']}/budget", headers=auth(h), json={"amount": 400000})
    assert r.json()["expenseId"] == out["expenseId"] and r.json()["plannedAmount"] == 400000
    exps = (await client.get(f"/api/v1/weddings/{wid}/expenses", headers=auth(h))).json()
    assert len(exps) == 1 and exps[0]["categoryId"] == cats[0]["id"]  # bo'lim saqlandi

    # To'lov budjetda kiritiladi va mutaxassis ro'yxatida ko'rinadi
    await client.post(f"/api/v1/weddings/{wid}/expenses/{out['expenseId']}/payments", headers=auth(h),
                      json={"amount": 100000})
    got = (await client.get(base, headers=auth(h))).json()[0]
    assert got["paidAmount"] == 100000 and got["plannedAmount"] == 400000
    summary = (await client.get(f"/api/v1/weddings/{wid}/budget/summary", headers=auth(h))).json()
    assert summary["expectedTotal"] >= 400000

    # Xarajat budjetdan o'chirilsa bog'lanish uziladi
    await client.delete(f"/api/v1/weddings/{wid}/expenses/{out['expenseId']}", headers=auth(h))
    got = (await client.get(base, headers=auth(h))).json()[0]
    assert got["expenseId"] is None and got["plannedAmount"] is None

    # Ruxsatlar va noto'g'ri bo'lim
    ghost = "00000000-0000-0000-0000-000000000000"
    r = await client.put(f"{base}/{item['id']}/budget", headers=auth(h), json={"amount": 1, "categoryId": ghost})
    assert r.status_code == 404
    stranger = await login(client)
    r = await client.put(f"{base}/{item['id']}/budget", headers=auth(stranger), json={"amount": 1})
    assert r.status_code == 404
