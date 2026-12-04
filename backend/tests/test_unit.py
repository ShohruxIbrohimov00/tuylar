from datetime import date, timedelta

import pytest

from app.core.errors import AppError
from app.core.phone import normalize_phone
from app.core.types import local_today
from app.modules.invitations.blocks import load, media_ids
from app.modules.invitations.service import slugify, validate_slug
from app.modules.tasks.service import compute_due


@pytest.mark.parametrize("raw", ["+998 90 123-45-67", "998901234567", "901234567", "(90) 123 45 67"])
def test_normalize_phone(raw):
    assert normalize_phone(raw) == "+998901234567"


@pytest.mark.parametrize("raw", ["", "+7 999 123 45 67", "12345", "+99890123456789"])
def test_normalize_phone_invalid(raw):
    with pytest.raises(AppError) as e:
        normalize_phone(raw)
    assert e.value.code == "PHONE_INVALID"


def test_slugify():
    assert slugify("Zuhra Shohrux") == "zuhra-shohrux"
    assert slugify("Go'zal O‘g‘iloy") == "gozal-ogiloy"
    assert slugify("Жасур и Мадина") == "jasur-i-madina"


@pytest.mark.parametrize("slug", ["ab", "admin", "-abc", "abc-", "a--b", "ABC DEF", "salom!"])
def test_validate_slug_invalid(slug):
    with pytest.raises(AppError):
        validate_slug(slug)


def test_compute_due():
    event = local_today() + timedelta(weeks=60)
    assert compute_due(event, 52) == event - timedelta(weeks=52)
    # O'tib ketgan muddat bugunga suriladi
    soon = local_today() + timedelta(days=10)
    assert compute_due(soon, 40) == local_today()
    assert compute_due(None, 10) is None
    assert isinstance(compute_due(date(2030, 1, 1), 1), date)


def test_block_media_ids():
    blocks = load([
        {"type": "cover", "data": {"media_id": "11111111-1111-1111-1111-111111111111"}},
        {"type": "gallery", "data": {"media_ids": ["22222222-2222-2222-2222-222222222222"]}},
        {"type": "countdown"},
    ])
    assert {str(i) for i in media_ids(blocks)} == {
        "11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"}


def test_seed_districts_are_complete_and_unique():
    from app.seed import DISTRICTS, REGIONS

    assert {r[0] for r in REGIONS} == set(DISTRICTS)  # har viloyatda tumanlar bor
    total = 0
    for region, items in DISTRICTS.items():
        slugs = [i[0] for i in items]
        assert len(slugs) == len(set(slugs)), region
        for _, uz, ru in items:  # rus nomida lotin harfi qolmasin
            assert uz and ru and not any("a" <= c.lower() <= "z" for c in ru), (region, ru)
        total += len(items)
    assert total > 180


def test_demo_data_specs_match_seed_categories():
    from app.demo_data import SPECS, make_art
    from app.seed import CATEGORIES

    slugs = {c[0] for c in CATEGORIES}
    assert set(SPECS) <= slugs and "venues" in slugs  # demo bo'limlari seed'dagi bo'limlar bilan mos
    for slug, spec in SPECS.items():
        assert spec["n"] > 0 and spec["services"] and len(spec["uz"]) >= 2 and len(spec["ru"]) >= 2, slug
    assert make_art("Test", "Sinov", ("#02a2fe", "#7c4dff"), 1, size=(320, 213))[:2] == b"\xff\xd8"  # JPEG
