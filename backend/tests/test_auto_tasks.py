"""Ishlar saytdagi amallar bilan o'zi bajariladi va shart buzilsa yana ochiladi."""

from tests.conftest import auth, create_wedding, login


async def _tasks(client, h, wid) -> dict[str, dict]:
    rows = (await client.get(f"/api/v1/weddings/{wid}/tasks", headers=auth(h))).json()
    return {t["action"] if t["action"] != "vendor" else "vendor:" + ",".join(t["vendorCategories"]): t for t in rows}


async def test_tasks_follow_real_progress(client):
    h = await login(client)
    wid = (await create_wedding(client, h, guestEstimate=4))["id"]
    base = f"/api/v1/weddings/{wid}"
    t = await _tasks(client, h, wid)
    assert t["date"]["isDone"] and t["date"]["auto"]
    assert not t["budget"]["isDone"] and t["budget"]["actionPath"] == f"/toylar/{wid}/xarajatlar"
    assert t["guests"]["goal"] == {"current": 0, "target": 3}
    assert t["vendor:venues"]["actionPath"] == f"/katalog?category=venues&wedding={wid}"

    # Budjet: umumiy summa bor + bo'limga ajratilgan
    cat = (await client.get(f"{base}/budget/categories", headers=auth(h))).json()[0]
    await client.patch(f"{base}/budget/categories/{cat['id']}", json={"plannedAmount": 30_000_000}, headers=auth(h))

    # Mehmonlar: kutilgan 4 kishining 70% i (3 kishi)
    guests = []
    for name, size in [("Ali", 2), ("Vali", 1), ("Gani", 1)]:
        r = await client.post(f"{base}/guests", json={"fullName": name, "maxPartySize": size}, headers=auth(h))
        guests.append(r.json()["id"])
    # Taklifnoma e'lon qilindi
    await client.post(f"{base}/invitation", json={"templateId": 1}, headers=auth(h))
    await client.post(f"{base}/invitation/publish", headers=auth(h))
    # Reja: 3 ta tadbir
    for hh, title in [("16:00", "Fotosessiya"), ("18:00", "Kutib olish"), ("19:00", "Ziyofat")]:
        await client.post(f"{base}/timeline", json={"startsAt": hh, "title": title}, headers=auth(h))
    t = await _tasks(client, h, wid)
    for key in ("budget", "guests", "invitation", "timeline"):
        assert t[key]["isDone"], key
    assert t["guests"]["goal"] == {"current": 4, "target": 3}
    assert not t["send_invites"]["isDone"] and t["send_invites"]["goal"] == {"current": 0, "target": 3}

    # Yuborish (90%) va javoblar (80%)
    for gid in guests:
        await client.post(f"{base}/guests/{gid}/mark-sent", headers=auth(h))
    for gid in guests[:2]:
        await client.put(f"{base}/guests/{gid}/rsvp", json={"status": "attending", "partySize": 1}, headers=auth(h))
    t = await _tasks(client, h, wid)
    assert t["send_invites"]["isDone"] and not t["rsvp"]["isDone"]
    await client.put(f"{base}/guests/{guests[2]}/rsvp", json={"status": "declined"}, headers=auth(h))
    assert (await _tasks(client, h, wid))["rsvp"]["isDone"]

    # Taklifnoma olib tashlansa ish yana ochiladi; bosh sahifa ham shu holatni ko'rsatadi
    await client.post(f"{base}/invitation/unpublish", headers=auth(h))
    assert not (await _tasks(client, h, wid))["invitation"]["isDone"]
    dash = (await client.get(f"{base}/dashboard", headers=auth(h))).json()
    assert dash["tasks"]["done"] == 6

    # Mutaxassislarga to'lov: band qilingan (qo'lda kontakt) + budjetdagi summa to'liq to'langan
    assert not t["confirm_vendors"]["isDone"]
    wv = (await client.post(f"{base}/vendors", json={"name": "Foto Studio", "status": "booked"},
                            headers=auth(h))).json()
    wv = (await client.put(f"{base}/vendors/{wv['id']}/budget", json={"amount": 5_000_000}, headers=auth(h))).json()
    t = await _tasks(client, h, wid)
    assert not t["confirm_vendors"]["isDone"] and t["confirm_vendors"]["goal"] == {"current": 0, "target": 1}
    await client.post(f"{base}/expenses/{wv['expenseId']}/payments", json={"amount": 5_000_000}, headers=auth(h))
    assert (await _tasks(client, h, wid))["confirm_vendors"]["isDone"]
