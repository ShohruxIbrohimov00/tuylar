import io
from datetime import timedelta

from PIL import Image

from app.core.types import local_today
from tests.conftest import auth, create_wedding, login


async def _guest(client, h, wid, **body):
    r = await client.post(f"/api/v1/weddings/{wid}/guests", json={"fullName": "Mehmon", **body}, headers=auth(h))
    assert r.status_code == 201, r.text
    return r.json()


async def _publish(client, h, wid, **create):
    r = await client.post(f"/api/v1/weddings/{wid}/invitation", json={"templateId": 1, **create}, headers=auth(h))
    assert r.status_code == 201, r.text
    r = await client.post(f"/api/v1/weddings/{wid}/invitation/publish", headers=auth(h))
    assert r.json()["status"] == "published"
    return r.json()


async def test_invitation_rsvp_flow(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    guest = await _guest(client, h, wid, fullName="Aziz aka", maxPartySize=2)
    link = (await client.get(f"/api/v1/weddings/{wid}/guests/{guest['id']}/invite-link", headers=auth(h))).json()
    assert link["invitationPublished"] is False and link["qrCode"].startswith("data:image/png;base64,")

    r = await client.post(f"/api/v1/weddings/{wid}/invitation", json={"templateId": 1}, headers=auth(h))
    assert r.status_code == 201
    site = r.json()
    assert site["slug"] == "zuhra-shohrux" or site["slug"].startswith("zuhra-shohrux-")
    assert site["status"] == "draft"
    types = [b["type"] for b in site["blocks"]]
    assert types[0] == "cover" and "rsvp" in types
    assert site["blocks"][0]["data"]["title"] == "Zuhra & Shohrux"

    # Nashr qilinmagan — ommaviy sahifa yopiq, lekin egasi ko'ra oladi
    assert (await client.get(f"/api/v1/public/invitations/{site['slug']}")).status_code == 404
    assert (await client.get(f"/api/v1/weddings/{wid}/invitation/preview", headers=auth(h))).json()["isPreview"]

    await client.post(f"/api/v1/weddings/{wid}/invitation/publish", headers=auth(h))
    link = (await client.get(f"/api/v1/weddings/{wid}/guests/{guest['id']}/invite-link", headers=auth(h))).json()
    token = link["url"].split("?g=")[1]
    assert f"/i/{site['slug']}?g=" in link["url"]

    page = (await client.get(f"/api/v1/public/invitations/{site['slug']}?g={token}")).json()
    assert page["guest"]["fullName"] == "Aziz aka" and page["guest"]["rsvp"] is None
    assert page["couple"] == {"brideName": "Zuhra", "groomName": "Shohrux"}
    assert page["event"]["date"] == "2027-09-20" and page["rsvp"]["isOpen"] is True
    assert "phone" not in str(page["guest"]).lower()

    g = (await client.get(f"/api/v1/weddings/{wid}/guests/{guest['id']}", headers=auth(h))).json()
    assert g["inviteStatus"] == "opened" and g["firstOpenedAt"]

    # Ko'rish takrorlanganda hisob oshmaydi
    await client.get(f"/api/v1/public/invitations/{site['slug']}?g={token}")
    views = (await client.get(f"/api/v1/weddings/{wid}/invitation/views", headers=auth(h))).json()
    assert views["viewCount"] == 1 and views["uniqueGuestsOpened"] == 1

    url = f"/api/v1/public/invitations/{site['slug']}/rsvp"
    r = await client.post(url, json={"guestToken": token, "status": "attending", "partySize": 3})
    assert r.status_code == 422 and r.json()["error"]["code"] == "PARTY_SIZE_INVALID"
    r = await client.post(url, json={"guestToken": token, "status": "attending", "partySize": 2,
                                     "message": "Albatta boramiz!"})
    assert r.status_code == 200 and r.json()["rsvp"]["partySize"] == 2
    r = await client.post(url, json={"guestToken": "x" * 32, "status": "attending", "partySize": 1})
    assert r.status_code == 404

    stats = (await client.get(f"/api/v1/weddings/{wid}/guests/stats", headers=auth(h))).json()
    assert stats["attendingGuests"] == 1 and stats["attendingPeople"] == 2 and stats["noResponse"] == 0

    notes = (await client.get("/api/v1/me/notifications?unreadOnly=true", headers=auth(h))).json()
    assert notes["items"][0]["type"] == "rsvp_received"
    assert notes["items"][0]["payload"]["guestName"] == "Aziz aka"
    await client.post("/api/v1/me/notifications/read", json={}, headers=auth(h))
    assert (await client.get("/api/v1/me/notifications/unread-count", headers=auth(h))).json()["count"] == 0

    # Rad etish → kishilar soni 0
    r = await client.post(url, json={"guestToken": token, "status": "declined", "partySize": 2})
    assert r.json()["rsvp"]["partySize"] == 0

    filtered = (await client.get(f"/api/v1/weddings/{wid}/guests?rsvp=declined", headers=auth(h))).json()
    assert filtered["total"] == 1


async def test_rsvp_deadline_and_other_wedding_token(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    site = await _publish(client, h, wid)
    guest = await _guest(client, h, wid)
    token = (await client.get(f"/api/v1/weddings/{wid}/guests/{guest['id']}/invite-link",
                              headers=auth(h))).json()["url"].split("?g=")[1]

    yesterday = (local_today() - timedelta(days=1)).isoformat()
    await client.patch(f"/api/v1/weddings/{wid}/invitation", json={"rsvpDeadline": yesterday}, headers=auth(h))
    r = await client.post(f"/api/v1/public/invitations/{site['slug']}/rsvp",
                          json={"guestToken": token, "status": "attending", "partySize": 1})
    assert r.json()["error"]["code"] == "RSVP_CLOSED"

    # Boshqa to'yning mehmon tokeni bu taklifnomada ishlamaydi
    wid2 = (await create_wedding(client, h, brideName="Lola", groomName="Bek"))["id"]
    site2 = await _publish(client, h, wid2)
    page = (await client.get(f"/api/v1/public/invitations/{site2['slug']}?g={token}")).json()
    assert page["guest"] is None


async def test_slug_rules_and_blocks_validation(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    r = await client.post(f"/api/v1/weddings/{wid}/invitation", json={"templateId": 1, "slug": "admin"},
                          headers=auth(h))
    assert r.json()["error"]["code"] == "SLUG_INVALID"
    await client.post(f"/api/v1/weddings/{wid}/invitation", json={"templateId": 1, "slug": "bizning-toy"},
                      headers=auth(h))
    assert (await client.post(f"/api/v1/weddings/{wid}/invitation", json={"templateId": 1},
                              headers=auth(h))).json()["error"]["code"] == "INVITATION_EXISTS"

    wid2 = (await create_wedding(client, h))["id"]
    r = await client.post(f"/api/v1/weddings/{wid2}/invitation", json={"templateId": 1, "slug": "bizning-toy"},
                          headers=auth(h))
    assert r.status_code == 409 and r.json()["error"]["code"] == "SLUG_TAKEN"

    blocks = [
        {"type": "cover", "data": {"title": "Z & S"}},
        {"type": "schedule", "data": {"items": [{"time": "25:00", "title": "x"}]}},
    ]
    r = await client.patch(f"/api/v1/weddings/{wid}/invitation", json={"blocks": blocks}, headers=auth(h))
    assert r.status_code == 422
    blocks[1]["data"]["items"][0]["time"] = "18:30"
    blocks.append({"type": "dress_code", "enabled": False, "data": {"colors": ["#FFFFFF", "#B8860B"]}})
    r = await client.patch(f"/api/v1/weddings/{wid}/invitation",
                           json={"blocks": blocks, "themeOverrides": {"primary": "#123456", "headingFont": "Lora"}},
                           headers=auth(h))
    assert r.status_code == 200, r.text
    body = r.json()
    assert [b["type"] for b in body["blocks"]] == ["cover", "schedule", "dress_code"]
    assert body["theme"]["primary"] == "#123456" and body["theme"]["headingFont"] == "Lora"
    preview = (await client.get(f"/api/v1/weddings/{wid}/invitation/preview", headers=auth(h))).json()
    assert [b["type"] for b in preview["blocks"]] == ["cover", "schedule"]


def _png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (1200, 800), (184, 134, 11)).save(buf, format="PNG")
    return buf.getvalue()


async def test_media_upload_and_ownership(client):
    h = await login(client)
    other = await login(client)
    wid = (await create_wedding(client, h))["id"]
    await client.post(f"/api/v1/weddings/{wid}/invitation", json={"templateId": 2}, headers=auth(h))

    data = _png()
    r = await client.post("/api/v1/media/uploads", headers=auth(h),
                          json={"kind": "image", "mime": "image/png", "sizeBytes": len(data)})
    assert r.status_code == 201, r.text
    up = r.json()
    put_url = up["upload"]["url"].replace("http://test", "")
    assert (await client.put(put_url, content=data, headers=up["upload"]["headers"])).status_code == 204
    # Imzo buzilgan bo'lsa yuklab bo'lmaydi
    assert (await client.put(put_url[:-4] + "0000", content=data)).status_code == 403

    r = await client.post(f"/api/v1/media/{up['media']['id']}/complete", headers=auth(h))
    media = r.json()
    assert media["status"] == "ready" and media["width"] == 1200 and media["thumbUrl"]

    r = await client.patch(f"/api/v1/weddings/{wid}/invitation", json={"coverMediaId": media["id"]}, headers=auth(h))
    assert r.json()["coverMedia"]["id"] == media["id"]
    assert r.json()["media"] == {}  # blokda hali rasm yo'q

    # Blokdagi rasm `media` lug'atida (konstruktor uchun) va ommaviy sahifada ham chiqadi
    site = (await client.get(f"/api/v1/weddings/{wid}/invitation", headers=auth(h))).json()
    blocks = [dict(b) for b in site["blocks"]]
    gallery = next(b for b in blocks if b["type"] == "gallery")
    gallery["data"] = {**gallery["data"], "mediaIds": [media["id"]]}
    r = await client.patch(f"/api/v1/weddings/{wid}/invitation", json={"blocks": blocks}, headers=auth(h))
    assert r.status_code == 200, r.text
    assert r.json()["media"][media["id"]]["status"] == "ready"
    await client.post(f"/api/v1/weddings/{wid}/invitation/publish", headers=auth(h))
    pub = (await client.get(f"/api/v1/public/invitations/{r.json()['slug']}")).json()
    assert pub["locale"] in ("uz", "ru") and media["id"] in pub["media"]

    # Boshqa foydalanuvchining fayli ishlatilmaydi
    up2 = (await client.post("/api/v1/media/uploads", headers=auth(other),
                             json={"kind": "image", "mime": "image/png", "sizeBytes": len(data)})).json()
    await client.put(up2["upload"]["url"].replace("http://test", ""), content=data)
    await client.post(f"/api/v1/media/{up2['media']['id']}/complete", headers=auth(other))
    r = await client.patch(f"/api/v1/weddings/{wid}/invitation", json={"coverMediaId": up2["media"]["id"]},
                           headers=auth(h))
    assert r.json()["error"]["code"] == "MEDIA_INVALID"

    # Noto'g'ri tur va hajm
    r = await client.post("/api/v1/media/uploads", headers=auth(h),
                          json={"kind": "image", "mime": "image/gif", "sizeBytes": 10})
    assert r.json()["error"]["code"] == "MEDIA_INVALID"

    # Rasm bo'lmagan fayl "failed" bo'ladi
    up3 = (await client.post("/api/v1/media/uploads", headers=auth(h),
                             json={"kind": "image", "mime": "image/jpeg", "sizeBytes": 20})).json()
    await client.put(up3["upload"]["url"].replace("http://test", ""), content=b"not an image at all!")
    assert (await client.post(f"/api/v1/media/{up3['media']['id']}/complete",
                              headers=auth(h))).json()["status"] == "failed"


async def test_guest_import_export(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    csv_text = ("Ism;Telefon;Guruh;Tomon;Kishi\n"
                "Aziz Karimov;90 111 22 33;Qarindoshlar;kuyov;3\n"
                "Malika;;Dugonalar;kelin;1\n"
                ";;;;\n"
                "Xato;123;;;1\n")
    r = await client.post(f"/api/v1/weddings/{wid}/guests/import", headers=auth(h),
                          files={"file": ("guests.csv", csv_text.encode("utf-8"), "text/csv")})
    assert r.status_code == 200, r.text
    assert r.json()["created"] == 2 and r.json()["skipped"] == 1 and len(r.json()["errors"]) == 1

    groups = (await client.get(f"/api/v1/weddings/{wid}/guest-groups", headers=auth(h))).json()
    assert sorted(g["name"] for g in groups) == ["Dugonalar", "Qarindoshlar"]
    assert sum(g["guestCount"] for g in groups) == 2

    page = (await client.get(f"/api/v1/weddings/{wid}/guests?q=aziz", headers=auth(h))).json()
    assert page["total"] == 1 and page["items"][0]["phone"] == "+998901112233"
    assert page["items"][0]["side"] == "groom" and page["items"][0]["maxPartySize"] == 3

    r = await client.get(f"/api/v1/weddings/{wid}/guests/export", headers=auth(h))
    assert r.headers["content-type"].startswith("text/csv")
    assert "Aziz Karimov" in r.text and "full_name" in r.text


async def test_regenerated_link_invalidates_old(client):
    h = await login(client)
    wid = (await create_wedding(client, h))["id"]
    site = await _publish(client, h, wid)
    guest = await _guest(client, h, wid)
    old = (await client.get(f"/api/v1/weddings/{wid}/guests/{guest['id']}/invite-link",
                            headers=auth(h))).json()["url"].split("?g=")[1]
    await client.post(f"/api/v1/weddings/{wid}/guests/{guest['id']}/regenerate-link", headers=auth(h))
    page = (await client.get(f"/api/v1/public/invitations/{site['slug']}?g={old}")).json()
    assert page["guest"] is None
