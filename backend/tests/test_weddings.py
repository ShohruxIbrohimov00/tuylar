from datetime import date, timedelta

from app.core.types import local_today
from app.seed import TASKS
from tests.conftest import auth, create_wedding, login


async def test_create_wedding_seeds_defaults(client):
    h = await login(client)
    w = await create_wedding(client, h)
    assert w["myRole"] == "owner"
    assert w["daysLeft"] == (date(2027, 9, 20) - local_today()).days
    wid = w["id"]

    cats = (await client.get(f"/api/v1/weddings/{wid}/budget/categories", headers=auth(h))).json()
    assert len(cats) == 10 and cats[0]["name"] == "To'yxona va banket"

    tasks = (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()
    assert len(tasks) == len(TASKS)
    assert all(t["dueDate"] for t in tasks)
    # Bajarilmaganlar avval, muddat bo'yicha; sana kiritilgani uchun "sanani belgilang" o'zi bajarilgan
    assert tasks == sorted(tasks, key=lambda t: (t["isDone"], t["dueDate"]))
    assert [t["action"] for t in tasks if t["isDone"]] == ["date"]

    dash = (await client.get(f"/api/v1/weddings/{wid}/dashboard", headers=auth(h))).json()
    assert dash["tasks"]["total"] == len(TASKS) and len(dash["tasks"]["upcoming"]) == 5
    assert dash["budget"]["budgetTotal"] == 100_000_000
    assert dash["guests"]["totalGuests"] == 0
    assert dash["invitation"] is None

    mine = (await client.get("/api/v1/weddings", headers=auth(h))).json()
    assert [x["id"] for x in mine] == [wid]


async def test_validation_errors_are_structured(client):
    h = await login(client)
    r = await client.post("/api/v1/weddings", json={"brideName": "", "groomName": "A", "budgetTotal": -1},
                          headers=auth(h))
    assert r.status_code == 422
    fields = {d["field"] for d in r.json()["error"]["details"]}
    assert {"brideName", "budgetTotal"} <= fields


async def test_access_control_and_member_invites(client):
    owner = await login(client)
    other = await login(client)
    wid = (await create_wedding(client, owner))["id"]

    # Begona foydalanuvchi loyiha borligini ham bilmaydi
    assert (await client.get(f"/api/v1/weddings/{wid}", headers=auth(other))).status_code == 404
    assert (await client.get(f"/api/v1/weddings/{wid}/guests", headers=auth(other))).status_code == 404

    # Viewer sifatida taklif
    r = await client.post(f"/api/v1/weddings/{wid}/member-invites", json={"role": "viewer"}, headers=auth(owner))
    assert r.status_code == 201
    token = r.json()["url"].rsplit("/", 1)[1]
    assert (await client.get(f"/api/v1/wedding-invites/{token}")).json()["role"] == "viewer"
    r = await client.post(f"/api/v1/wedding-invites/{token}/accept", headers=auth(other))
    assert r.status_code == 200 and r.json()["myRole"] == "viewer"
    # Havola bir martalik
    assert (await client.post(f"/api/v1/wedding-invites/{token}/accept", headers=auth(other))).status_code == 404

    assert (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(other))).status_code == 200
    r = await client.post(f"/api/v1/weddings/{wid}/tasks", json={"title": "x"}, headers=auth(other))
    assert r.status_code == 403
    assert (await client.delete(f"/api/v1/weddings/{wid}", headers=auth(other))).status_code == 403

    # Egasi rolini oshiradi
    r = await client.patch(f"/api/v1/weddings/{wid}/members/{other['_user_id']}", json={"role": "partner"},
                           headers=auth(owner))
    assert r.json()["role"] == "partner"
    r = await client.post(f"/api/v1/weddings/{wid}/tasks", json={"title": "Sherik vazifasi"}, headers=auth(other))
    assert r.status_code == 201

    # Yagona egasini olib tashlab bo'lmaydi
    r = await client.delete(f"/api/v1/weddings/{wid}/members/{owner['_user_id']}", headers=auth(owner))
    assert r.status_code == 409 and r.json()["error"]["code"] == "OWNER_REQUIRED"

    # Egasiga bildirishnoma keldi
    notes = (await client.get("/api/v1/me/notifications", headers=auth(owner))).json()
    assert notes["items"][0]["type"] == "member_joined"

    # Sherik o'zi chiqib ketishi mumkin
    r = await client.delete(f"/api/v1/weddings/{wid}/members/{other['_user_id']}", headers=auth(other))
    assert r.status_code == 204
    assert (await client.get(f"/api/v1/weddings/{wid}", headers=auth(other))).status_code == 404


async def test_phone_bound_invite(client):
    owner = await login(client)
    stranger = await login(client)
    wid = (await create_wedding(client, owner))["id"]
    r = await client.post(f"/api/v1/weddings/{wid}/member-invites",
                          json={"role": "partner", "phone": "+998 91 000 00 00"}, headers=auth(owner))
    token = r.json()["url"].rsplit("/", 1)[1]
    r = await client.post(f"/api/v1/wedding-invites/{token}/accept", headers=auth(stranger))
    assert r.status_code == 404


async def test_budget_flow(client):
    h = await login(client)
    wid = (await create_wedding(client, h, budgetTotal=10_000_000))["id"]
    cat = (await client.get(f"/api/v1/weddings/{wid}/budget/categories", headers=auth(h))).json()[0]
    await client.patch(f"/api/v1/weddings/{wid}/budget/categories/{cat['id']}",
                       json={"plannedAmount": 8_000_000}, headers=auth(h))

    r = await client.post(f"/api/v1/weddings/{wid}/expenses", headers=auth(h), json={
        "categoryId": cat["id"], "title": "To'yxona avansi", "plannedAmount": 9_000_000,
        "actualAmount": 12_000_000, "vendorPhone": "90 123 45 67"})
    assert r.status_code == 201, r.text
    exp = r.json()
    assert exp["vendorPhone"] == "+998901234567" and exp["remainingAmount"] == 12_000_000

    r = await client.post(f"/api/v1/weddings/{wid}/expenses/{exp['id']}/payments",
                          json={"amount": 5_000_000, "method": "cash"}, headers=auth(h))
    assert r.json()["paidAmount"] == 5_000_000 and r.json()["remainingAmount"] == 7_000_000
    r = await client.post(f"/api/v1/weddings/{wid}/expenses/{exp['id']}/payments",
                          json={"amount": 8_000_000}, headers=auth(h))
    assert r.json()["isOverpaid"] is True and r.json()["remainingAmount"] == 0

    await client.post(f"/api/v1/weddings/{wid}/expenses", json={"title": "Taksi", "plannedAmount": 500_000},
                      headers=auth(h))
    s = (await client.get(f"/api/v1/weddings/{wid}/budget/summary", headers=auth(h))).json()
    assert s["expectedTotal"] == 12_500_000
    assert s["paidTotal"] == 13_000_000
    assert s["isOverBudget"] is True
    assert s["allocatedTotal"] == 8_000_000
    uncategorized = next(c for c in s["categories"] if c["categoryId"] is None)
    assert uncategorized["planned"] == 500_000

    # Boshqa to'yning kategoriyasi qabul qilinmaydi
    other_wid = (await create_wedding(client, h))["id"]
    r = await client.post(f"/api/v1/weddings/{other_wid}/expenses",
                          json={"title": "x", "categoryId": cat["id"]}, headers=auth(h))
    assert r.status_code == 404

    # Kategoriya o'chirilsa xarajat qoladi
    await client.delete(f"/api/v1/weddings/{wid}/budget/categories/{cat['id']}", headers=auth(h))
    expenses = (await client.get(f"/api/v1/weddings/{wid}/expenses", headers=auth(h))).json()
    assert len(expenses) == 2 and all(e["categoryId"] is None for e in expenses)


async def test_task_due_dates_follow_wedding_date(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    tasks = {t["action"] + ":" + t["title"]: t
             for t in (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()}
    by_action = {k.split(":", 1)[0]: v for k, v in tasks.items()}
    locked = by_action["timeline"]
    await client.patch(f"/api/v1/weddings/{wid}/tasks/{locked['id']}", json={"dueDate": "2027-01-01"},
                       headers=auth(h))
    # Shablon ishi qo'lda belgilanmaydi — saytdagi amal bilan o'zi bajariladi
    r = await client.patch(f"/api/v1/weddings/{wid}/tasks/{by_action['guests']['id']}", json={"isDone": True},
                           headers=auth(h))
    assert r.status_code == 409 and r.json()["error"]["code"] == "TASK_AUTO"
    # O'zi qo'shgan ish esa qo'lda belgilanadi
    own = (await client.post(f"/api/v1/weddings/{wid}/tasks", json={"title": "Sovchilarni kutib olish"},
                             headers=auth(h))).json()
    assert own["auto"] is False and own["actionPath"] is None
    r = await client.patch(f"/api/v1/weddings/{wid}/tasks/{own['id']}", json={"isDone": True}, headers=auth(h))
    assert r.json()["isDone"] is True and r.json()["doneAt"]

    new_date = local_today() + timedelta(weeks=100)
    await client.patch(f"/api/v1/weddings/{wid}", json={"eventDate": new_date.isoformat()}, headers=auth(h))
    after = {t["id"]: t for t in (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()}
    assert after[locked["id"]]["dueDate"] == "2027-01-01"
    assert after[by_action["budget"]["id"]]["dueDate"] == (new_date - timedelta(weeks=50)).isoformat()

    # Sana bor — "sanani belgilang" o'zi bajarilgan; qolgan shablon ishlari ochiq
    open_only = (await client.get(f"/api/v1/weddings/{wid}/tasks?done=false", headers=auth(h))).json()
    assert len(open_only) == len(TASKS) - 1
    assert after[by_action["date"]["id"]]["isDone"] and after[by_action["date"]["id"]]["auto"]


async def test_timeline(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    for t, title in [("19:00", "Ziyofat"), ("16:00", "Fotosessiya")]:
        r = await client.post(f"/api/v1/weddings/{wid}/timeline", json={"startsAt": t, "title": title},
                              headers=auth(h))
        assert r.status_code == 201
    items = (await client.get(f"/api/v1/weddings/{wid}/timeline", headers=auth(h))).json()
    assert [i["title"] for i in items] == ["Fotosessiya", "Ziyofat"]


async def test_delete_wedding(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    assert (await client.delete(f"/api/v1/weddings/{wid}", headers=auth(h))).status_code == 204
    assert (await client.get(f"/api/v1/weddings/{wid}", headers=auth(h))).status_code == 404
