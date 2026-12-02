from sqlalchemy import update

from app.core.db import SessionLocal
from app.modules.vendors import engagement
from app.modules.vendors.models import Review, ReviewStatus, VendorStatus
from tests.conftest import auth, create_wedding, login
from tests.test_vendors import _make_venue, _set_status


async def _active_venue(client, name="Gulshan zali"):
    h, vendor_id, _ = await _make_venue(client, name)
    r = await client.post("/api/v1/me/vendor/submit", headers=auth(h))
    assert r.status_code == 200, r.text
    await _set_status(vendor_id, VendorStatus.active)
    return h, vendor_id, r.json()["slug"]


async def test_inquiries_flow(client):
    owner, vendor_id, slug = await _active_venue(client)
    # Mehmon (tokensiz) so'rov yuboradi
    r = await client.post(f"/api/v1/vendors/{slug}/inquiries", json={
        "name": "Jasur", "phone": "90 111 22 33", "eventDate": "2027-09-20", "guestCount": 250,
        "message": "Narx qancha?"})
    assert r.status_code == 201, r.text
    inq = r.json()
    assert inq["phone"] == "+998901112233" and inq["status"] == "new"
    # Telefon bo'yicha limit: 3/kun
    for _ in range(2):
        assert (await client.post(f"/api/v1/vendors/{slug}/inquiries",
                                  json={"name": "Jasur", "phone": "901112233"})).status_code == 201
    assert (await client.post(f"/api/v1/vendors/{slug}/inquiries",
                              json={"name": "Jasur", "phone": "901112233"})).status_code == 429
    # Noto'g'ri telefon
    assert (await client.post(f"/api/v1/vendors/{slug}/inquiries",
                              json={"name": "Jasur", "phone": "123"})).status_code == 422

    # Vendor ko'radi va holatini o'zgartiradi, xabarnoma oladi
    r = await client.get("/api/v1/me/vendor/inquiries", headers=auth(owner))
    assert r.json()["total"] == 3
    r = await client.patch(f"/api/v1/me/vendor/inquiries/{inq['id']}", headers=auth(owner), json={"status": "replied"})
    assert r.json()["status"] == "replied"
    assert (await client.get("/api/v1/me/vendor/inquiries?status=new", headers=auth(owner))).json()["total"] == 2
    notes = (await client.get("/api/v1/me/notifications", headers=auth(owner))).json()["items"]
    assert any(n["type"] == "inquiry_received" for n in notes)

    # Boshqa vendor ko'ra olmaydi
    other, _, _ = await _active_venue(client, "Boshqa zal")
    assert (await client.patch(f"/api/v1/me/vendor/inquiries/{inq['id']}", headers=auth(other),
                               json={"status": "won"})).status_code == 404
    # O'z profiliga so'rov yubora olmaydi
    assert (await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(owner),
                              json={"name": "Men", "phone": "905556677"})).status_code == 403

    # Kirgan mijoz: to'y bilan bog'lash, o'z so'rovlari ro'yxati
    client_h = await login(client)
    wedding = await create_wedding(client, client_h)
    r = await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(client_h), json={
        "name": "Zuhra", "phone": "907778899", "weddingId": wedding["id"], "contactChannel": "telegram"})
    assert r.status_code == 201 and r.json()["weddingId"] == wedding["id"]
    mine = (await client.get("/api/v1/me/inquiries", headers=auth(client_h))).json()
    assert mine["total"] == 1 and mine["items"][0]["vendor"]["slug"] == slug
    # Begona to'y bilan bog'lab bo'lmaydi
    stranger = await login(client)
    r = await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(stranger), json={
        "name": "X", "phone": "906665544", "weddingId": wedding["id"]})
    assert r.status_code == 422
    # Tasdiqlanmagan vendorga so'rov yo'q
    draft_h, _, _ = await _make_venue(client, "Qoralama zal")
    draft_slug = (await client.get("/api/v1/me/vendor", headers=auth(draft_h))).json()["slug"]
    assert (await client.post(f"/api/v1/vendors/{draft_slug}/inquiries",
                              json={"name": "Jasur", "phone": "901231231"})).status_code == 404


async def test_reviews_and_rating(client):
    owner, vendor_id, slug = await _active_venue(client, "Sharhli zal")
    a, b = await login(client), await login(client)
    await client.patch("/api/v1/me", headers=auth(a), json={"name": "Aziza Karimova"})
    r = await client.post(f"/api/v1/vendors/{slug}/reviews", headers=auth(a),
                          json={"rating": 5, "text": "Juda yaxshi!", "weddingDate": "2026-05-10"})
    assert r.status_code == 201 and r.json()["status"] == "pending" and r.json()["authorName"] == "Aziza K."
    # Ikkinchi sharh, o'z profili, noto'g'ri baho
    assert (await client.post(f"/api/v1/vendors/{slug}/reviews", headers=auth(a),
                              json={"rating": 4})).json()["error"]["code"] == "REVIEW_EXISTS"
    assert (await client.post(f"/api/v1/vendors/{slug}/reviews", headers=auth(owner),
                              json={"rating": 5})).json()["error"]["code"] == "CANNOT_REVIEW_OWN"
    r = await client.post(f"/api/v1/vendors/{slug}/reviews", headers=auth(b), json={"rating": 6})
    assert r.status_code == 422
    assert (await client.post(f"/api/v1/vendors/{slug}/reviews", json={"rating": 5})).status_code == 401
    rb = (await client.post(f"/api/v1/vendors/{slug}/reviews", headers=auth(b), json={"rating": 3})).json()

    # Moderatsiyagacha ommaviy ro'yxatda yo'q; muallif o'zinikini ko'radi
    assert (await client.get(f"/api/v1/vendors/{slug}/reviews")).json()["total"] == 0
    assert (await client.get(f"/api/v1/vendors/{slug}/reviews/mine", headers=auth(a))).json()["status"] == "pending"
    stats = (await client.get("/api/v1/me/vendor/stats", headers=auth(owner))).json()
    assert stats["pendingReviews"] == 2 and stats["ratingCount"] == 0
    # Pending sharhga javob berib bo'lmaydi
    assert (await client.post(f"/api/v1/me/vendor/reviews/{rb['id']}/reply", headers=auth(owner),
                              json={"text": "Rahmat"})).status_code == 404

    # Moderator qarori (admin API E3 da): bazada nashr qilib, reytingni qayta hisoblaymiz
    async with SessionLocal() as db:
        await db.execute(update(Review).where(Review.id == rb["id"]).values(status=ReviewStatus.published))
        await db.execute(update(Review).where(Review.vendor_id == vendor_id, Review.id != rb["id"])
                         .values(status=ReviewStatus.published))
        await engagement.recalc_rating(db, vendor_id)
        await db.commit()
    page = (await client.get(f"/api/v1/vendors/{slug}/reviews")).json()
    assert page["total"] == 2
    d = (await client.get(f"/api/v1/vendors/{slug}")).json()
    assert d["ratingAvg"] == 4.0 and d["ratingCount"] == 2
    top = (await client.get("/api/v1/vendors?sort=rating&minRating=4.5&pageSize=100")).json()["items"]
    assert vendor_id not in {i["id"] for i in top}
    r = await client.post(f"/api/v1/me/vendor/reviews/{rb['id']}/reply", headers=auth(owner), json={"text": "Rahmat!"})
    assert r.status_code == 200 and r.json()["vendorReply"] == "Rahmat!"
    assert (await client.get(f"/api/v1/vendors/{slug}/reviews")).json()["items"][0]["vendorReply"] in ("Rahmat!", None)


async def test_favorites(client):
    owner, vendor_id, slug = await _active_venue(client, "Sevimli zal")
    h = await login(client)
    assert (await client.put(f"/api/v1/me/favorites/{vendor_id}", headers=auth(h))).status_code == 204
    # takroriy qo'shish xato bermaydi
    assert (await client.put(f"/api/v1/me/favorites/{vendor_id}", headers=auth(h))).status_code == 204
    assert (await client.get("/api/v1/me/favorites/ids", headers=auth(h))).json() == [vendor_id]
    favs = (await client.get("/api/v1/me/favorites", headers=auth(h))).json()
    assert favs["total"] == 1 and favs["items"][0]["slug"] == slug
    assert (await client.get("/api/v1/me/vendor/stats", headers=auth(owner))).json()["favorites"] == 1
    assert (await client.delete(f"/api/v1/me/favorites/{vendor_id}", headers=auth(h))).status_code == 204
    assert (await client.get("/api/v1/me/favorites/ids", headers=auth(h))).json() == []
    # Tasdiqlanmagan yoki yo'q vendorni sevimlilarga qo'shib bo'lmaydi
    draft_h, draft_id, _ = await _make_venue(client, "Qoralama")
    assert (await client.put(f"/api/v1/me/favorites/{draft_id}", headers=auth(h))).status_code == 404
    assert (await client.put("/api/v1/me/favorites/00000000-0000-0000-0000-000000000000",
                             headers=auth(h))).status_code == 404
    assert (await client.get("/api/v1/me/favorites")).status_code == 401
