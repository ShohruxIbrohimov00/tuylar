from sqlalchemy import select

from app.core.db import SessionLocal
from app.modules.users.models import UserRole
from app.modules.vendors.models import Vendor
from tests.conftest import auth, login
from tests.test_admin import _with_role
from tests.test_vendors import _category, _set_status, _upload_image


async def _views(vendor_id: str) -> int:
    async with SessionLocal() as db:
        return await db.scalar(select(Vendor.view_count).where(Vendor.id == vendor_id))


async def test_product_vendor_flow_with_delivery_zones(client):
    h = await login(client)
    cat = await _category(client, "confectioner")
    assert cat["kind"] == "product"
    region = (await client.get("/api/v1/regions")).json()[0]
    district = region["districts"][0]
    r = await client.post("/api/v1/me/vendor", headers=auth(h),
                          json={"categoryId": cat["id"], "name": "Shirin tortlar"})
    assert r.status_code == 201, r.text
    # Mahsulot: mahsulot va yetkazish/olib ketish usuli ham majburiy
    assert {"services", "delivery"} <= set(r.json()["missing"])
    # Jamoa, buyurtma muddati, olib ketish + yetkazish
    r = await client.patch("/api/v1/me/vendor", headers=auth(h), json={
        "descriptionUz": "Buyurtma tortlari", "regionId": region["id"], "teamSize": 4, "leadTimeDays": 3,
        "pickupAvailable": True, "deliveryAvailable": True, "deliveryNote": "Katta buyurtmada bepul"})
    assert r.status_code == 200, r.text
    # Mahsulot: kg bo'yicha narx, minimal buyurtma
    r = await client.post("/api/v1/me/vendor/services", headers=auth(h), json={
        "nameUz": "Klassik tort", "price": 180000, "priceUnit": "kg", "minQuantity": 2})
    assert r.status_code == 201, r.text
    assert r.json()["priceUnit"] == "kg" and r.json()["minQuantity"] == 2
    # Hududlar: tuman bo'yicha narx va "kelishiladi"
    r = await client.put("/api/v1/me/vendor/delivery-zones", headers=auth(h), json={"zones": [
        {"regionId": region["id"], "districtId": district["id"], "price": 20000},
        {"regionId": region["id"], "price": None}]})
    assert r.status_code == 200, r.text
    v = r.json()
    assert v["teamSize"] == 4 and v["leadTimeDays"] == 3 and v["pickupAvailable"] and v["deliveryAvailable"]
    zones = {(z["district"] or {}).get("id"): z["price"] for z in v["deliveryZones"]}
    assert zones == {district["id"]: 20000, None: None}
    assert "services" not in v["missing"] and "delivery" not in v["missing"]
    # Takroriy hudud va noto'g'ri tuman rad etiladi
    bad = await client.put("/api/v1/me/vendor/delivery-zones", headers=auth(h), json={"zones": [
        {"regionId": region["id"]}, {"regionId": region["id"]}]})
    assert bad.status_code == 422
    # Almashtirish: bo'sh ro'yxat hammasini o'chiradi
    r = await client.put("/api/v1/me/vendor/delivery-zones", headers=auth(h), json={"zones": []})
    assert r.json()["deliveryZones"] == []
    await client.put("/api/v1/me/vendor/delivery-zones", headers=auth(h), json={"zones": [
        {"regionId": region["id"], "districtId": district["id"], "price": 25000}]})
    # Ommaviy sahifada ko'rinadi
    await client.post("/api/v1/me/vendor/portfolio", headers=auth(h), json={"mediaId": await _upload_image(client, h)})
    # Bo'limga xos majburiy xususiyatlar (seed bo'lsa) — tort turlari
    cats = {c["slug"]: c for c in (await client.get("/api/v1/categories")).json()}
    required = {a["key"]: a for a in cats["confectioner"]["attributes"] if a["required"] and a["scope"] == "vendor"}
    if required:
        values = {k: [a["options"][0]["value"]] if a["type"] == "multiselect" else a["options"][0]["value"]
                  for k, a in required.items()}
        assert (await client.put("/api/v1/me/vendor/attributes", headers=auth(h),
                                 json={"values": values})).status_code == 200
    r = await client.post("/api/v1/me/vendor/submit", headers=auth(h))
    assert r.status_code == 200, r.text
    await _set_status(v["id"], "active")
    # SSR (metadata) so'rovi ko'rishni sanamaydi, oddiy ochish sanaydi
    assert (await client.get(f"/api/v1/vendors/{v['slug']}?countView=false")).status_code == 200
    assert await _views(v["id"]) == 0
    pub = (await client.get(f"/api/v1/vendors/{v['slug']}")).json()
    assert await _views(v["id"]) == 1
    assert pub["deliveryZones"][0]["price"] == 25000 and pub["teamSize"] == 4
    assert pub["services"][0]["priceUnit"] == "kg"
    # Katalog kartasi: narx eng arzon mahsulotdan, birligi bilan
    card = next(i for i in (await client.get("/api/v1/vendors?category=confectioner")).json()["items"]
                if i["id"] == v["id"])
    assert card["priceFrom"] == 180000 and card["priceUnit"] == "kg"
    # Yetkazish/olib ketish ham yo'q bo'lsa — yuborib bo'lmaydi
    h2 = await login(client)
    r = await client.post("/api/v1/me/vendor", headers=auth(h2), json={"categoryId": cat["id"], "name": "Boshqa tort"})
    assert "delivery" in r.json()["missing"]


async def test_admin_category_crud(client):
    admin = await _with_role(client, UserRole.admin)
    mod = await _with_role(client, UserRole.moderator)
    assert (await client.get("/api/v1/admin/categories", headers=auth(mod))).status_code == 403
    body = {"slug": "salads-x", "kind": "product", "nameUz": "Salatlar", "nameRu": "Салаты", "icon": "salad"}
    r = await client.post("/api/v1/admin/categories", headers=auth(admin), json=body)
    assert r.status_code == 201, r.text
    cid = r.json()["id"]
    assert r.json()["vendorsCount"] == 0 and r.json()["isActive"]
    assert (await client.post("/api/v1/admin/categories", headers=auth(admin), json=body)).status_code == 409
    assert (await client.post("/api/v1/admin/categories", headers=auth(admin),
                              json={**body, "slug": "Bad Slug"})).status_code == 422
    # Ommaviy ro'yxatda ko'rinadi, o'chirilgach (faolsiz) ko'rinmaydi
    pub = (await client.get("/api/v1/categories")).json()
    assert any(c["slug"] == "salads-x" and c["kind"] == "product" for c in pub)
    r = await client.patch(f"/api/v1/admin/categories/{cid}", headers=auth(admin),
                           json={"nameUz": "Salat va gazaklar", "isActive": False})
    assert r.status_code == 200 and r.json()["nameUz"] == "Salat va gazaklar" and not r.json()["isActive"]
    assert not any(c["slug"] == "salads-x" for c in (await client.get("/api/v1/categories")).json())
    # Mutaxassisi bor bo'lim o'chmaydi va turi o'zgarmaydi
    cat = await _category(client, "photographer")
    h = await login(client)
    await client.post("/api/v1/me/vendor", headers=auth(h), json={"categoryId": cat["id"], "name": "Foto Studio X"})
    r = await client.delete(f"/api/v1/admin/categories/{cat['id']}", headers=auth(admin))
    assert r.status_code == 409 and r.json()["error"]["code"] == "CATEGORY_IN_USE"
    r = await client.patch(f"/api/v1/admin/categories/{cat['id']}", headers=auth(admin), json={"kind": "product"})
    assert r.status_code == 409
    assert (await client.delete(f"/api/v1/admin/categories/{cid}", headers=auth(admin))).status_code == 204
    assert (await client.delete(f"/api/v1/admin/categories/{cid}", headers=auth(admin))).status_code == 404
