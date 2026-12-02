from sqlalchemy import select

from app.core.db import SessionLocal
from app.modules.tasks.models import TaskTemplate
from app.modules.vendors.models import VendorBusyDate, VendorStatus
from tests.conftest import auth, create_wedding, login
from tests.test_vendors import _make_venue, _set_status

DATE = "2027-09-20"


async def _template() -> None:
    async with SessionLocal() as db:
        if not await db.scalar(select(TaskTemplate.id).where(TaskTemplate.title_uz == "To'yxonani band qiling")):
            db.add(TaskTemplate(title_uz="To'yxonani band qiling", title_ru="Забронируйте площадку",
                                category_uz="Muhim", category_ru="Главное", weeks_before=40,
                                vendor_categories="venues"))
            await db.commit()


async def _busy(vendor_id: str) -> set[tuple[str, str]]:
    async with SessionLocal() as db:
        rows = await db.execute(select(VendorBusyDate.date, VendorBusyDate.slot)
                                .where(VendorBusyDate.vendor_id == vendor_id))
        return {(d.isoformat(), s) for d, s in rows}


async def test_negotiation_offer_accept_books_everything(client):
    await _template()
    owner, vendor_id, _ = await _make_venue(client, "Bron saroyi")
    await _set_status(vendor_id, VendorStatus.active)
    slug = (await client.get("/api/v1/me/vendor", headers=auth(owner))).json()["slug"]
    h = await login(client)
    wedding = await create_wedding(client, h, guestEstimate=200)
    wid = wedding["id"]

    # Mijoz so'rov yuboradi (yagona to'yiga o'zi bog'lanadi)
    r = await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(h), json={
        "name": "Zuhra", "phone": "901112233", "eventDate": DATE, "guestCount": 200, "slot": "evening",
        "message": "Kechki to'y uchun"})
    assert r.status_code == 201, r.text
    iid = r.json()["id"]
    assert r.json()["weddingId"] == wid and r.json()["slot"] == "evening"

    # Vendor ro'yxatida o'qilmagan; ochganda "ko'rildi"
    lst = (await client.get("/api/v1/me/vendor/inquiries", headers=auth(owner))).json()["items"]
    assert lst[0]["id"] == iid and lst[0]["unread"] >= 1
    t = (await client.get(f"/api/v1/inquiries/{iid}", headers=auth(owner))).json()
    assert t["myRole"] == "vendor" and t["status"] == "viewed" and t["canWrite"]
    # Begona odam ko'rmaydi
    stranger = await login(client)
    assert (await client.get(f"/api/v1/inquiries/{iid}", headers=auth(stranger))).status_code == 404

    # Yozishma va o'qilmaganlar
    assert (await client.post(f"/api/v1/inquiries/{iid}/messages", headers=auth(owner),
                              json={"text": "Assalomu alaykum! Kechki vaqt bo'sh."})).status_code == 201
    mine = (await client.get("/api/v1/me/inquiries", headers=auth(h))).json()["items"][0]
    assert mine["unread"] == 1 and mine["status"] == "replied"
    assert (await client.get("/api/v1/inquiries/unread", headers=auth(h))).json() == {"client": 1, "vendor": 0}
    await client.get(f"/api/v1/inquiries/{iid}", headers=auth(h))
    assert (await client.get("/api/v1/me/inquiries", headers=auth(h))).json()["items"][0]["unread"] == 0

    # Taklif: noto'g'ri qiymatlar
    bad = await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": "2020-01-01", "title": "X", "priceTotal": 1})
    assert bad.status_code == 422
    bad = await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": DATE, "title": "X", "priceTotal": 10, "prepayment": 20})
    assert bad.status_code == 422
    # Birinchi taklif, keyin yangisi — eskisi o'z kuchini yo'qotadi
    o1 = (await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": DATE, "slot": "evening", "title": "Katta zal, 200 kishi", "quantity": 200,
        "priceTotal": 32_000_000, "prepayment": 5_000_000, "terms": "Avans 3 kun ichida"})).json()
    o2 = (await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": DATE, "slot": "evening", "startTime": "18:00", "title": "Katta zal, 200 kishi",
        "quantity": 200, "priceTotal": 30_000_000, "prepayment": 5_000_000})).json()
    t = (await client.get(f"/api/v1/inquiries/{iid}", headers=auth(h))).json()
    st = {o["id"]: o["status"] for o in t["offers"]}
    assert st[o1["id"]] == "withdrawn" and st[o2["id"]] == "pending" and t["status"] == "offered"
    # Ishlar sahifasi bosqichni ko'rsatadi
    tasks = (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()
    venue_task = next(x for x in tasks if x["vendorCategories"] == ["venues"])
    assert venue_task["progress"]["stage"] == "offer" and not venue_task["isDone"]

    # O'z taklifini qabul qilib bo'lmaydi; eski taklif amalda emas
    r = await client.post(f"/api/v1/inquiries/{iid}/offers/{o2['id']}/accept", headers=auth(owner), json={})
    assert r.json()["error"]["code"] == "OFFER_OWN"
    r = await client.post(f"/api/v1/inquiries/{iid}/offers/{o1['id']}/accept", headers=auth(h), json={})
    assert r.json()["error"]["code"] == "OFFER_NOT_PENDING"

    # Mijoz qabul qiladi → bron
    r = await client.post(f"/api/v1/inquiries/{iid}/offers/{o2['id']}/accept", headers=auth(h), json={})
    assert r.status_code == 200, r.text
    t = r.json()
    assert t["status"] == "booked" and t["booking"]["priceTotal"] == 30_000_000 and t["wedding"]["id"] == wid
    assert (DATE, "evening") in await _busy(vendor_id)
    wv = (await client.get(f"/api/v1/weddings/{wid}/vendors", headers=auth(h))).json()
    assert len(wv) == 1 and wv[0]["status"] == "booked" and wv[0]["plannedAmount"] == 30_000_000
    assert wv[0]["booking"]["eventDate"] == DATE and wv[0]["booking"]["slot"] == "evening"
    expenses = (await client.get(f"/api/v1/weddings/{wid}/expenses", headers=auth(h))).json()
    assert expenses[0]["plannedAmount"] == 30_000_000 and expenses[0]["categoryId"] is not None
    tasks = (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()
    venue_task = next(x for x in tasks if x["vendorCategories"] == ["venues"])
    assert venue_task["isDone"] and venue_task["doneByBooking"] and venue_task["progress"]["stage"] == "booked"
    notes = (await client.get("/api/v1/me/notifications", headers=auth(owner))).json()["items"]
    assert any(n["type"] == "booking_confirmed" for n in notes)

    # Boshqa mijoz shu kechani band qila olmaydi (to'yxona)
    h2 = await login(client)
    iid2 = (await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(h2), json={
        "name": "Malika", "phone": "902223344", "eventDate": DATE})).json()["id"]
    r = await client.post(f"/api/v1/inquiries/{iid2}/offers", headers=auth(owner), json={
        "eventDate": DATE, "slot": "evening", "title": "Zal", "priceTotal": 1})
    assert r.status_code == 409 and r.json()["error"]["code"] == "SLOT_BUSY"
    ok = await client.post(f"/api/v1/inquiries/{iid2}/offers", headers=auth(owner), json={
        "eventDate": DATE, "slot": "morning", "title": "Nahorgi osh", "priceTotal": 8_000_000})
    assert ok.status_code == 201
    # Bron qilingan kelishuvda yangi taklif yo'q; vendor qo'lda "bron" qila olmaydi
    r = await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": DATE, "title": "X", "priceTotal": 1})
    assert r.json()["error"]["code"] == "INQUIRY_CLOSED"
    assert (await client.patch(f"/api/v1/me/vendor/inquiries/{iid2}", headers=auth(owner),
                               json={"status": "booked"})).status_code in (409, 400)

    # Bekor qilish: hammasi orqaga
    r = await client.post(f"/api/v1/inquiries/{iid}/cancel", headers=auth(h), json={"reason": "Sana o'zgardi"})
    assert r.status_code == 200 and r.json()["status"] == "cancelled"
    assert (DATE, "evening") not in await _busy(vendor_id)
    wv = (await client.get(f"/api/v1/weddings/{wid}/vendors", headers=auth(h))).json()
    assert wv[0]["status"] == "considering" and wv[0]["booking"] is None
    tasks = (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()
    assert not next(x for x in tasks if x["vendorCategories"] == ["venues"])["isDone"]
    events = [m["event"] for m in r.json()["messages"] if m["author"] == "system"]
    assert events[-3:] == ["offer_sent", "offer_accepted", "booking_cancelled"]


async def test_counter_offer_by_client_and_anonymous_inquiry(client):
    owner, vendor_id, _ = await _make_venue(client, "Qarshi taklif zali")
    await _set_status(vendor_id, VendorStatus.active)
    slug = (await client.get("/api/v1/me/vendor", headers=auth(owner))).json()["slug"]
    h = await login(client)
    iid = (await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(h), json={
        "name": "Dilshod", "phone": "903334455"})).json()["id"]
    o = (await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(owner), json={
        "eventDate": DATE, "slot": "afternoon", "title": "Abet", "priceTotal": 20_000_000})).json()
    # Mijoz rad etib, o'z taklifini beradi; vendor qabul qiladi (to'yi yo'q — faqat band kun)
    r = await client.post(f"/api/v1/inquiries/{iid}/offers/{o['id']}/decline", headers=auth(h),
                          json={"reason": "Qimmat"})
    assert r.json()["status"] == "replied"
    co = (await client.post(f"/api/v1/inquiries/{iid}/offers", headers=auth(h), json={
        "eventDate": DATE, "slot": "afternoon", "title": "Abet", "priceTotal": 17_000_000})).json()
    assert co["author"] == "client"
    r = await client.post(f"/api/v1/inquiries/{iid}/offers/{co['id']}/accept", headers=auth(owner), json={})
    assert r.status_code == 200 and r.json()["status"] == "booked" and r.json()["wedding"] is None
    assert (DATE, "afternoon") in await _busy(vendor_id)
    # Anonim so'rovda yozishma yo'q
    anon = (await client.post(f"/api/v1/vendors/{slug}/inquiries", json={
        "name": "Mehmon", "phone": "904445566"})).json()["id"]
    t = (await client.get(f"/api/v1/inquiries/{anon}", headers=auth(owner))).json()
    assert not t["canWrite"]
    r = await client.post(f"/api/v1/inquiries/{anon}/messages", headers=auth(owner), json={"text": "Salom"})
    assert r.json()["error"]["code"] == "INQUIRY_ANONYMOUS"
    # Bron bo'lmagan kelishuvni yopish
    iid3 = (await client.post(f"/api/v1/vendors/{slug}/inquiries", headers=auth(h), json={
        "name": "Dilshod", "phone": "903334455"})).json()["id"]
    r = await client.post(f"/api/v1/inquiries/{iid3}/cancel", headers=auth(h), json={})
    assert r.json()["status"] == "lost"
