from datetime import datetime

import pytest

from app.core.ratelimit import RateLimiter
from app.domain import rules
from app.domain.errors import InvalidInput, TooManyRequests
from app.domain.rules import Status


def test_resi_format_and_uniqueness():
    r = rules.generate_resi(datetime(2026, 12, 3))
    assert rules.RESI_RE.match(r) and r.startswith("RESI-261203-")
    assert len({rules.generate_resi() for _ in range(200)}) > 190


@pytest.mark.parametrize("raw,out", [("0812-7511-2233", "081275112233"), ("+6281275112233", "081275112233"),
                                     ("6281275112233", "081275112233"), ("0852 6544 8899", "085265448899")])
def test_phone_ok(raw, out):
    assert rules.normalize_phone(raw) == out


@pytest.mark.parametrize("raw", ["", "12345", "0212345678", "08abc", "081"])
def test_phone_bad(raw):
    with pytest.raises(InvalidInput):
        rules.normalize_phone(raw)


def test_mask_nama():
    assert rules.mask_nama("Budi Santoso") == "Budi S."
    assert rules.mask_nama("Siti Aminah Rahma") == "Siti A. R."
    assert rules.mask_nama("Budi") == "Budi"


def test_transitions():
    rules.validate_transition(Status.MENUNGGU, Status.DIPROSES, None)
    rules.validate_transition(Status.DIPROSES, Status.SELESAI, None)
    for dari, ke in [(Status.MENUNGGU, Status.SELESAI), (Status.SELESAI, Status.DIPROSES), (Status.DIPROSES, Status.DIPROSES)]:
        with pytest.raises(InvalidInput):
            rules.validate_transition(dari, ke, "x")
    with pytest.raises(InvalidInput):
        rules.validate_transition(Status.DIPROSES, Status.DITOLAK, "  ")
    rules.validate_transition(Status.DIPROSES, Status.DITOLAK, "Berkas KK tidak terbaca")


def test_sanitize_search():
    assert rules.sanitize_search("a,b)(c*%_") == "a b  c"


def test_rate_limiter():
    rl = RateLimiter(2, 60)
    rl.check("ip"); rl.check("ip")
    with pytest.raises(TooManyRequests):
        rl.check("ip")
    rl.check("lain")
