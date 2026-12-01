from sqlalchemy import update

from app.core.db import SessionLocal
from app.modules.users.models import User, UserRole
from tests.conftest import auth, login
from tests.test_vendors import _make_venue


async def _with_role(client, role: UserRole) -> dict:
    h = await login(client)
    async with SessionLocal() as db:
        await db.execute(update(User).where(User.id == h["_user_id"]).values(role=role))
        await db.commit()
    return h


async def test_permissions(client):
    couple = await login(client)
    mod = await _with_role(client, UserRole.moderator)
    admin = await _with_role(client, UserRole.admin)
    assert (await client.get("/api/v1/admin/stats")).status_code == 401
    assert (await client.get("/api/v1/admin/stats", headers=auth(couple))).status_code == 403
    assert (await client.get("/api/v1/admin/vendors", headers=auth(couple))).status_code == 403
    assert (await client.get("/api/v1/admin/stats", headers=auth(mod))).status_code == 200
    assert (await client.get("/api/v1/admin/users", headers=auth(mod))).status_code == 200
    # Moderator rol bera olmaydi
    r = await client.patch(f"/api/v1/admin/users/{couple['_user_id']}", headers=auth(mod), json={"role": "admin"})
    assert r.status_code == 403
    r = await client.patch(f"/api/v1/admin/users/{couple['_user_id']}", headers=auth(admin), json={"role": "organizer"})
    assert r.status_code == 422
    r = await client.patch(f"/api/v1/admin/users/{couple['_user_id']}", headers=auth(admin), json={"role": "moderator"})
    assert r.status_code == 200 and r.json()["role"] == "moderator"
    # O'zini o'zgartirib bo'lmaydi
    r = await client.patch(f"/api/v1/admin/users/{admin['_user_id']}", headers=auth(admin), json={"role": "couple"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "CANNOT_MODIFY_SELF"
    # Bloklangan foydalanuvchi tokeni darhol ishlamaydi
    victim = await login(client)
    assert (await client.get("/api/v1/me", headers=auth(victim))).status_code == 200
    r = await client.patch(f"/api/v1/admin/users/{victim['_user_id']}", headers=auth(admin), json={"isActive": False})
    assert r.status_code == 200
    assert (await client.get("/api/v1/me", headers=auth(victim))).status_code == 401
    found = (await client.get(f"/api/v1/admin/users?q={victim['_phone'][-6:]}", headers=auth(admin))).json()
    assert found["total"] == 1 and found["items"][0]["isActive"] is False
    logs = (await client.get("/api/v1/admin/audit-logs?action=user.update", headers=auth(admin))).json()
    assert logs["total"] >= 2 and all(i["entityType"] == "user" for i in logs["items"])


async def test_vendor_moderation_flow(client):
    mod = await _with_role(client, UserRole.moderator)
    owner, vendor_id, _ = await _make_venue(client, "Moderatsiya zali")
    slug = (await client.get("/api/v1/me/vendor", headers=auth(owner))).json()["slug"]
    # Qoralamani tasdiqlab bo'lmaydi
    r = await client.post(f"/api/v1/admin/vendors/{vendor_id}/approve", headers=auth(mod))
    assert r.status_code == 409
    assert (await client.post("/api/v1/me/vendor/submit", headers=auth(owner))).status_code == 200
    pending = (await client.get("/api/v1/admin/vendors?status=pending", headers=auth(mod))).json()
    row = next(i for i in pending["items"] if i["id"] == vendor_id)
    assert row["ownerPhone"] == owner["_phone"] and row["status"] == "pending"
    assert (await client.get(f"/api/v1/admin/vendors/{vendor_id}", headers=auth(mod))).json()["status"] == "pending"

    # Rad etish — sabab majburiy
    assert (await client.post(f"/api/v1/admin/vendors/{vendor_id}/reject", headers=auth(mod), json={})).status_code == 422  # noqa: E501
    r = await client.post(f"/api/v1/admin/vendors/{vendor_id}/reject", headers=auth(mod),
                          json={"reason": "Rasmlar sifatsiz"})
    assert r.json()["status"] == "rejected" and r.json()["rejectReason"] == "Rasmlar sifatsiz"
    notes = (await client.get("/api/v1/me/notifications", headers=auth(owner))).json()["items"]
    assert any(n["type"] == "vendor_rejected" and n["payload"]["reason"] == "Rasmlar sifatsiz" for n in notes)
    # Egasi tuzatib qayta yuboradi
    assert (await client.post("/api/v1/me/vendor/submit", headers=auth(owner))).json()["status"] == "pending"
    r = await client.post(f"/api/v1/admin/vendors/{vendor_id}/approve", headers=auth(mod))
    assert r.json()["status"] == "active" and r.json()["rejectReason"] is None and r.json()["publishedAt"]
    assert (await client.get(f"/api/v1/vendors/{slug}")).status_code == 200
    assert any(n["type"] == "vendor_approved"
               for n in (await client.get("/api/v1/me/notifications", headers=auth(owner))).json()["items"])

    # Belgilar (tasdiqlangan, PRO)
    r = await client.patch(f"/api/v1/admin/vendors/{vendor_id}/flags", headers=auth(mod), json={"isVerified": True})
    assert r.json()["isVerified"] is True

    # To'xtatish — katalogdan yo'qoladi, qayta tasdiqlash mumkin
    r = await client.post(f"/api/v1/admin/vendors/{vendor_id}/suspend", headers=auth(mod), json={"reason": "Shikoyatlar"})  # noqa: E501
    assert r.json()["status"] == "suspended"
    assert (await client.get(f"/api/v1/vendors/{slug}")).status_code == 404
    assert (await client.post("/api/v1/me/vendor/submit", headers=auth(owner))).status_code == 409
    assert (await client.post(f"/api/v1/admin/vendors/{vendor_id}/approve", headers=auth(mod))).json()["status"] == "active"  # noqa: E501
    assert (await client.get(f"/api/v1/vendors/{slug}")).status_code == 200
    actions = {i["action"] for i in (await client.get("/api/v1/admin/audit-logs?entityType=vendor",
                                                       headers=auth(mod))).json()["items"]}
    assert {"vendor.approve", "vendor.reject", "vendor.suspend", "vendor.submit"} <= actions


async def test_review_moderation_updates_rating(client):
    mod = await _with_role(client, UserRole.moderator)
    owner, vendor_id, _ = await _make_venue(client, "Sharh zali")
    await client.post("/api/v1/me/vendor/submit", headers=auth(owner))
    await client.post(f"/api/v1/admin/vendors/{vendor_id}/approve", headers=auth(mod))
    slug = (await client.get("/api/v1/me/vendor", headers=auth(owner))).json()["slug"]
    users = [await login(client) for _ in range(3)]
    ids = []
    for h, rating in zip(users, (5, 4, 1), strict=True):
        r = await client.post(f"/api/v1/vendors/{slug}/reviews", headers=auth(h), json={"rating": rating, "text": "ok"})
        ids.append(r.json()["id"])
    queue = (await client.get("/api/v1/admin/reviews", headers=auth(mod))).json()
    assert {i["id"] for i in queue["items"]} >= set(ids) and queue["items"][0]["vendorSlug"] == slug
    for rid in ids[:2]:
        assert (await client.post(f"/api/v1/admin/reviews/{rid}/approve", headers=auth(mod))).json()["status"] == "published"  # noqa: E501
    assert (await client.post(f"/api/v1/admin/reviews/{ids[2]}/reject", headers=auth(mod))).json()["status"] == "rejected"  # noqa: E501
    d = (await client.get(f"/api/v1/vendors/{slug}")).json()
    assert d["ratingAvg"] == 4.5 and d["ratingCount"] == 2
    assert (await client.get(f"/api/v1/vendors/{slug}/reviews")).json()["total"] == 2
    assert any(n["type"] == "review_published"
               for n in (await client.get("/api/v1/me/notifications", headers=auth(owner))).json()["items"])
    s = (await client.get("/api/v1/admin/stats", headers=auth(mod))).json()
    assert s["vendorsByStatus"]["active"] >= 1 and s["usersTotal"] >= 4
