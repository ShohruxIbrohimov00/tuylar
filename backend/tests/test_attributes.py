from app.modules.users.models import UserRole
from tests.conftest import auth, login
from tests.test_admin import _with_role
from tests.test_vendors import _category, _set_status, _upload_image


async def _seed_attrs(client):
    """Test bazasi seed'siz: kerakli xususiyatlarni admin API orqali qo'shamiz (haqiqiy oqim)."""
    admin = await _with_role(client, UserRole.admin)
    singer = await _category(client, "photographer")  # testda bor bo'lim
    base = f"/api/v1/admin/categories/{singer['id']}/attributes"
    r = await client.post(base, headers=auth(admin), json={
        "key": "genres", "type": "multiselect", "labelUz": "Janrlar", "labelRu": "Жанры", "required": True,
        "filterable": True, "options": [{"value": "pop", "uz": "Pop", "ru": "Поп"},
                                        {"value": "folk", "uz": "Xalq", "ru": "Народные"}]})
    assert r.status_code == 201, r.text
    await client.post(base, headers=auth(admin), json={
        "key": "videos", "type": "links", "labelUz": "Videolar", "labelRu": "Видео"})
    await client.post(base, headers=auth(admin), json={
        "key": "seats", "type": "number", "scope": "service", "labelUz": "O'rindiq", "labelRu": "Места",
        "filterable": True})
    await client.post(base, headers=auth(admin), json={
        "key": "brand", "type": "select", "scope": "service", "labelUz": "Marka", "labelRu": "Марка",
        "filterable": True, "options": [{"value": "bmw", "uz": "BMW", "ru": "BMW"}]})
    return admin, singer, base


async def test_category_attributes_vendor_values_and_filters(client):
    admin, cat, base = await _seed_attrs(client)
    # Takroriy kalit va variantsiz select rad etiladi
    dup = await client.post(base, headers=auth(admin), json={
        "key": "genres", "type": "text", "labelUz": "X", "labelRu": "X"})
    assert dup.status_code == 409 and dup.json()["error"]["code"] == "ATTRIBUTE_EXISTS"
    bad = await client.post(base, headers=auth(admin), json={
        "key": "mood", "type": "select", "labelUz": "X", "labelRu": "X"})
    assert bad.status_code == 422

    pub = next(c for c in (await client.get("/api/v1/categories")).json() if c["id"] == cat["id"])
    keys = {(a["scope"], a["key"]) for a in pub["attributes"]}
    assert {("vendor", "genres"), ("vendor", "videos"), ("service", "seats")} <= keys
    assert pub["profileLayout"] in ("service", "visual")

    h = await login(client)
    v = (await client.post("/api/v1/me/vendor", headers=auth(h),
                           json={"categoryId": cat["id"], "name": "Navo Studio"})).json()
    assert "attr:genres" in v["missing"]  # majburiy xususiyat
    # Noto'g'ri qiymatlar
    for values in ({"genres": ["rock"]}, {"unknown": 1}, {"videos": ["http://x.uz"]}, {"genres": "pop"}):
        r = await client.put("/api/v1/me/vendor/attributes", headers=auth(h), json={"values": values})
        assert r.status_code == 422, values
    r = await client.put("/api/v1/me/vendor/attributes", headers=auth(h), json={
        "values": {"genres": ["pop", "pop", "folk"], "videos": ["https://youtu.be/x"]}})
    assert r.status_code == 200, r.text
    assert r.json()["attributes"] == {"genres": ["pop", "folk"], "videos": ["https://youtu.be/x"]}
    assert "attr:genres" not in r.json()["missing"]

    # Xizmat xususiyatlari (mashina: marka, o'rindiq)
    r = await client.post("/api/v1/me/vendor/services", headers=auth(h), json={
        "nameUz": "BMW 7", "price": 400000, "priceUnit": "hour", "attributes": {"brand": "audi"}})
    assert r.status_code == 422
    r = await client.post("/api/v1/me/vendor/services", headers=auth(h), json={
        "nameUz": "BMW 7", "price": 400000, "priceUnit": "hour", "attributes": {"brand": "bmw", "seats": 4}})
    assert r.status_code == 201 and r.json()["attributes"] == {"brand": "bmw", "seats": 4}
    sid = r.json()["id"]
    r = await client.patch(f"/api/v1/me/vendor/services/{sid}", headers=auth(h), json={"attributes": {"seats": 7}})
    assert r.json()["attributes"] == {"seats": 7}

    await client.patch("/api/v1/me/vendor", headers=auth(h), json={"descriptionUz": "Tavsif", "regionId": 1})
    await client.post("/api/v1/me/vendor/portfolio", headers=auth(h), json={"mediaId": await _upload_image(client, h)})
    await _set_status(v["id"], "active")

    def ids(resp):
        return {i["id"] for i in resp.json()["items"]}

    q = f"/api/v1/vendors?category={cat['slug']}"
    assert v["id"] in ids(await client.get(q + "&attrs=genres:pop"))
    assert v["id"] not in ids(await client.get(q + "&attrs=genres:jazz"))
    assert v["id"] in ids(await client.get(q + "&attrs=seats>=6"))
    assert v["id"] not in ids(await client.get(q + "&attrs=seats>=8"))
    assert v["id"] in ids(await client.get(q + "&attrs=genres:folk&attrs=seats<=7"))
    assert (await client.get(q + "&attrs=nokey:1")).status_code == 422
    assert (await client.get(q + "&attrs=genres>=1")).status_code == 422  # son emas
    assert (await client.get(q + "&attrs=bad")).status_code == 422
    card = next(i for i in (await client.get(q)).json()["items"] if i["id"] == v["id"])
    assert card["attributes"]["genres"] == ["pop", "folk"]

    # Admin: tahrirlash va o'chirish
    attrs = (await client.get(base, headers=auth(admin))).json()
    genres = next(a for a in attrs if a["key"] == "genres")
    r = await client.patch(f"/api/v1/admin/category-attributes/{genres['id']}", headers=auth(admin),
                           json={"labelUz": "Musiqa janrlari", "required": False})
    assert r.status_code == 200 and r.json()["label"]["uz"] == "Musiqa janrlari" and not r.json()["required"]
    assert (await client.delete(f"/api/v1/admin/category-attributes/{genres['id']}",
                                headers=auth(admin))).status_code == 204
    assert (await client.get(base, headers=auth(h))).status_code == 403
