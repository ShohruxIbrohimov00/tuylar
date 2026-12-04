import io

from PIL import Image
from sqlalchemy import select, update

from app.core.db import SessionLocal
from app.modules.vendors.models import Vendor, VendorStatus
from tests.conftest import auth, login


async def _category(client, slug: str) -> dict:
    cats = (await client.get("/api/v1/categories")).json()
    return next(c for c in cats if c["slug"] == slug)


async def _upload_image(client, h) -> str:
    buf = io.BytesIO()
    Image.new("RGB", (800, 600), (30, 120, 200)).save(buf, format="PNG")
    data = buf.getvalue()
    up = (await client.post("/api/v1/media/uploads", headers=auth(h),
                            json={"kind": "image", "mime": "image/png", "sizeBytes": len(data)})).json()
    await client.put(up["upload"]["url"].replace("http://test", ""), content=data, headers=up["upload"]["headers"])
    media = (await client.post(f"/api/v1/media/{up['media']['id']}/complete", headers=auth(h))).json()
    assert media["status"] == "ready"
    return media["id"]


async def _set_status(vendor_id: str, status: VendorStatus) -> None:
    async with SessionLocal() as db:
        await db.execute(update(Vendor).where(Vendor.id == vendor_id).values(status=status))
        await db.commit()


async def _make_venue(client, name="Oqsaroy to'yxonasi", capacity=(100, 400), region_index=0):
    h = await login(client)
    cat = await _category(client, "venues")
    regions = (await client.get("/api/v1/regions")).json()
    region = regions[region_index]
    r = await client.post("/api/v1/me/vendor", headers=auth(h), json={"categoryId": cat["id"], "name": name})
    assert r.status_code == 201, r.text
    vendor = r.json()
    vt = (await client.get("/api/v1/venue-types")).json()[0]
    await client.patch("/api/v1/me/vendor", headers=auth(h), json={
        "descriptionUz": "Katta va qulay zal", "regionId": region["id"], "priceFrom": 50000})
    await client.put("/api/v1/me/vendor/venue", headers=auth(h), json={
        "venueTypeId": vt["id"], "capacityMin": capacity[0], "capacityMax": capacity[1],
        "pricePerPersonFrom": 120000})
    await client.post("/api/v1/me/vendor/portfolio", headers=auth(h), json={"mediaId": await _upload_image(client, h)})
    return h, vendor["id"], region


async def test_vendor_onboarding_and_moderation_gate(client):
    h = await login(client)
    cat = await _category(client, "venues")
    r = await client.post("/api/v1/me/vendor", headers=auth(h), json={"categoryId": cat["id"], "name": "Zafar zali"})
    assert r.status_code == 201, r.text
    v = r.json()
    assert v["status"] == "draft" and v["slug"].startswith("zafar-zali") and v["category"]["kind"] == "venue"
    assert set(v["missing"]) >= {"description", "regionId", "portfolio", "venueTypeId", "capacityMax"}
    assert (await client.get("/api/v1/me", headers=auth(h))).json()["role"] == "vendor"
    # Ikkinchi profil yaratib bo'lmaydi
    r = await client.post("/api/v1/me/vendor", headers=auth(h), json={"categoryId": cat["id"], "name": "Boshqa"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "VENDOR_EXISTS"
    # To'liq bo'lmasa yuborib bo'lmaydi
    r = await client.post("/api/v1/me/vendor/submit", headers=auth(h))
    assert r.status_code == 422 and r.json()["error"]["code"] == "VENDOR_INCOMPLETE"
    assert {d["field"] for d in r.json()["error"]["details"]} >= {"description", "portfolio"}
    # Qoralama ommaviy katalogda ko'rinmaydi
    assert (await client.get(f"/api/v1/vendors/{v['slug']}")).status_code == 404
    assert (await client.get("/api/v1/vendors")).json()["total"] >= 0


async def test_vendor_full_flow_and_catalog_filters(client):
    h, vendor_id, region = await _make_venue(client, "Kumush saroy", capacity=(100, 400))
    other_h, other_id, _ = await _make_venue(client, "Kichik oshxona", capacity=(20, 80), region_index=1)
    feats = [f for f in (await client.get("/api/v1/features")).json() if f["scope"] == "venue"]
    r = await client.put("/api/v1/me/vendor/features", headers=auth(h),
                         json={"featureIds": [feats[0]["id"], feats[1]["id"]]})
    assert r.status_code == 200 and len(r.json()["features"]) == 2
    # vendor xususiyati to'yxonaga mos emas
    vfeat = next(f for f in (await client.get("/api/v1/features")).json() if f["scope"] == "vendor")
    r = await client.put("/api/v1/me/vendor/features", headers=auth(h), json={"featureIds": [vfeat["id"]]})
    assert r.status_code == 422

    hall = (await client.post("/api/v1/me/vendor/halls", headers=auth(h),
                              json={"name": "Katta zal", "capacityMin": 200, "capacityMax": 400,
                                    "pricePerPerson": 150000})).json()
    svc = (await client.post("/api/v1/me/vendor/services", headers=auth(h),
                             json={"nameUz": "To'liq paket", "price": 9000000, "priceUnit": "event"})).json()
    assert svc["priceUnit"] == "event"
    await client.patch(f"/api/v1/me/vendor/services/{svc['id']}", headers=auth(h), json={"isActive": False})
    await client.post("/api/v1/me/vendor/services", headers=auth(h), json={"nameUz": "Ovqat", "price": 100000,
                                                                          "priceUnit": "person"})

    # Boshqa foydalanuvchi mening zalimni o'zgartira olmaydi
    r = await client.put(f"/api/v1/me/vendor/halls/{hall['id']}", headers=auth(other_h), json={"name": "Hack"})
    assert r.status_code == 404

    # Moderatsiyaga yuborish
    r = await client.post("/api/v1/me/vendor/submit", headers=auth(h))
    assert r.status_code == 200 and r.json()["status"] == "pending", r.text
    assert (await client.post("/api/v1/me/vendor/submit", headers=auth(h))).status_code == 409
    slug = r.json()["slug"]
    assert (await client.get(f"/api/v1/vendors/{slug}")).status_code == 404  # hali tasdiqlanmagan

    await _set_status(vendor_id, VendorStatus.active)
    await _set_status(other_id, VendorStatus.active)

    d = (await client.get(f"/api/v1/vendors/{slug}")).json()
    assert d["name"] == "Kumush saroy" and d["venue"]["capacityMax"] == 400
    assert [s["nameUz"] for s in d["services"]] == ["Ovqat"]  # nofaol paket ko'rinmaydi
    assert len(d["halls"]) == 1 and len(d["portfolio"]) == 1 and d["cover"]["url"]
    assert d["description"]["uz"] == "Katta va qulay zal" and d["description"]["ru"] == "Katta va qulay zal"

    def ids(resp):
        return {i["id"] for i in resp.json()["items"]}

    base = "/api/v1/vendors?category=venues"
    assert {vendor_id, other_id} <= ids(await client.get(base))
    # Sig'im: 300 kishi faqat Kumush saroyga mos
    got = ids(await client.get(base + "&capacity=300"))
    assert vendor_id in got and other_id not in got
    assert other_id in ids(await client.get(base + "&capacity=50"))
    # Viloyat
    assert ids(await client.get(base + f"&regionId={region['id']}")) >= {vendor_id}
    assert other_id not in ids(await client.get(base + f"&regionId={region['id']}"))
    # Xususiyat
    got = ids(await client.get(base + f"&featureIds={feats[0]['id']}&featureIds={feats[1]['id']}"))
    assert vendor_id in got and other_id not in got
    # Matn qidiruvi (maxsus belgilar xavfsiz)
    assert vendor_id in ids(await client.get("/api/v1/vendors?q=kumush"))
    assert (await client.get("/api/v1/vendors?q=%25_")).status_code == 200
    # Narx
    assert vendor_id in ids(await client.get(base + "&priceMax=60000"))
    assert vendor_id not in ids(await client.get(base + "&priceMax=10"))
    # Saralash va sahifalash
    r = await client.get("/api/v1/vendors?sort=price_asc&pageSize=1")
    assert r.status_code == 200 and len(r.json()["items"]) == 1 and r.json()["pageSize"] == 1
    assert (await client.get("/api/v1/vendors?sort=bad")).status_code == 422

    # Bandlik kalendari
    r = await client.put("/api/v1/me/vendor/busy-dates", headers=auth(h), json={
        "start": "2027-09-01", "end": "2027-09-30", "dates": ["2027-09-20", "2027-09-21"]})
    assert r.status_code == 200 and r.json() == ["2027-09-20", "2027-09-21"]
    assert vendor_id not in ids(await client.get(base + "&date=2027-09-20"))
    assert vendor_id in ids(await client.get(base + "&date=2027-09-22"))
    av = (await client.get(f"/api/v1/vendors/{slug}/availability?month=2027-09")).json()
    assert av["busy"] == ["2027-09-20", "2027-09-21"]
    await client.put("/api/v1/me/vendor/busy-dates", headers=auth(h), json={
        "start": "2027-09-01", "end": "2027-09-30", "dates": ["2027-09-21"]})
    av = (await client.get(f"/api/v1/vendors/{slug}/availability?month=2027-09")).json()
    assert av["busy"] == ["2027-09-21"]
    assert (await client.get(f"/api/v1/vendors/{slug}/availability?month=2027-13")).status_code == 422

    # Kun qismlari: 23-kuni faqat kechki band, 24-kuni nahorgi + abet band
    r = await client.put("/api/v1/me/vendor/busy-dates", headers=auth(h), json={
        "start": "2027-09-01", "end": "2027-09-30", "dates": ["2027-09-21"],
        "days": [{"date": "2027-09-23", "slots": ["evening"]},
                 {"date": "2027-09-24", "slots": ["morning", "afternoon"]}]})
    assert r.status_code == 200
    av = (await client.get(f"/api/v1/vendors/{slug}/availability?month=2027-09")).json()
    assert av["busy"] == ["2027-09-21"]  # faqat butun kun band
    days = {d["date"]: d["slots"] for d in av["days"]}
    assert days["2027-09-23"] == ["evening"] and days["2027-09-24"] == ["morning", "afternoon"]
    assert days["2027-09-21"] == ["morning", "afternoon", "evening"]
    # Sana bo'yicha: qisman band kun hali bo'sh hisoblanadi, butun band — yo'q
    assert vendor_id in ids(await client.get(base + "&date=2027-09-23"))
    assert vendor_id not in ids(await client.get(base + "&date=2027-09-23&slot=evening"))
    assert vendor_id in ids(await client.get(base + "&date=2027-09-23&slot=morning"))
    assert vendor_id in ids(await client.get(base + "&date=2027-09-24&slot=evening"))
    assert vendor_id not in ids(await client.get(base + "&date=2027-09-21&slot=morning"))
    assert vendor_id not in ids(await client.get(base + "&date=2027-09-21"))
    assert (await client.get(base + "&date=2027-09-23&slot=bad")).status_code == 422
    # Kabinet ham kun qismlarini qaytaradi
    mine = (await client.get("/api/v1/me/vendor", headers=auth(h))).json()
    assert mine["busyDates"] == ["2027-09-21"]
    assert {d["date"] for d in mine["busyDays"]} >= {"2027-09-21", "2027-09-23", "2027-09-24"}

    # Ko'rishlar hisoblanadi
    async with SessionLocal() as db:
        views = await db.scalar(select(Vendor.view_count).where(Vendor.id == vendor_id))
    assert views == 1  # bir IP dan takroriy ko'rishlar sanalmaydi

    # Zalni o'chirish
    assert (await client.delete(f"/api/v1/me/vendor/halls/{hall['id']}", headers=auth(h))).status_code == 204


async def test_non_venue_vendor_cannot_use_venue_endpoints_and_media_ownership(client):
    h = await login(client)
    cat = await _category(client, "photographer")
    r = await client.post("/api/v1/me/vendor", headers=auth(h), json={"categoryId": cat["id"], "name": "Foto Studio"})
    assert r.status_code == 201
    assert "venueTypeId" not in r.json()["missing"]
    r = await client.put("/api/v1/me/vendor/venue", headers=auth(h), json={"capacityMax": 100})
    assert r.status_code == 409 and r.json()["error"]["code"] == "NOT_A_VENUE"
    assert (await client.post("/api/v1/me/vendor/halls", headers=auth(h), json={"name": "x"})).status_code == 409
    # Boshqa odamning rasmini portfolioga qo'shib bo'lmaydi
    other = await login(client)
    foreign = await _upload_image(client, other)
    r = await client.post("/api/v1/me/vendor/portfolio", headers=auth(h), json={"mediaId": foreign})
    assert r.status_code == 400 and r.json()["error"]["code"] == "MEDIA_INVALID"
    # Telefon va ijtimoiy tarmoq tozalanadi
    r = await client.patch("/api/v1/me/vendor", headers=auth(h), json={
        "phone": "90 123 45 67", "telegram": "https://t.me/foto_studio", "instagram": "@foto.studio"})
    assert r.json()["phone"] == "+998901234567" and r.json()["telegram"] == "foto_studio"
    assert r.json()["instagram"] == "foto.studio"
    r = await client.patch("/api/v1/me/vendor", headers=auth(h), json={"priceFrom": 500, "priceTo": 100})
    assert r.status_code == 422
    assert (await client.get("/api/v1/me/vendor", headers={})).status_code == 401
