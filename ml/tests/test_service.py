import json

import pytest
from fastapi.testclient import TestClient

from service import app as service

SNAP = json.loads(service.live.FALLBACK_FILE.read_text(encoding="utf-8"))


@pytest.fixture
def client(monkeypatch):
    service._cache.update(snapshot=None, until=0.0)
    calls = {"n": 0}

    def fake():
        calls["n"] += 1
        return dict(SNAP, source="live", asOf="2026-01-01T00:00:00.000Z")

    monkeypatch.setattr(service, "fetch_live", fake)
    c = TestClient(service.app)
    c.calls = calls
    return c


def test_health(client):
    body = client.get("/health").json()
    assert body["status"] == "ok" and body["districts"] == 24


def test_scores_are_cached_for_six_hours(client):
    a = client.get("/risk-scores").json()
    b = client.get("/risk-scores").json()
    assert a["source"] == "live" and a == b and client.calls["n"] == 1
    assert len(a["districts"]) == 24


def test_one_district(client):
    body = client.get("/risk-score", params={"district": "kota-bharu"}).json()
    assert body["districtId"] == "kota-bharu" and 0 <= body["score"] <= 100
    assert body["base"] + sum(d["points"] for d in body["drivers"]) == body["score"]
    assert client.get("/risk-score", params={"district": "atlantis"}).status_code == 404


def test_fallback_when_open_meteo_fails(monkeypatch):
    service._cache.update(snapshot=None, until=0.0)

    def broken():
        raise ConnectionError("down")

    monkeypatch.setattr(service, "fetch_live", broken)
    body = TestClient(service.app).get("/risk-scores").json()
    assert body["source"] == "fallback" and body["asOf"] == SNAP["asOf"]


def test_live_parsing_with_fake_answers():
    """live.snapshot_from_answers on hand-made Open-Meteo answers."""
    from datetime import date, timedelta

    import inference as I
    import live
    from features import load_districts

    today = "2026-03-10"
    day = lambda n: (date.fromisoformat(today) + timedelta(days=n)).isoformat()
    districts = load_districts()
    rain = [{"daily": {"time": [day(i) for i in range(-30, 7)], "precipitation_sum": [float(i % 9) for i in range(37)]}}
            for _ in districts]
    flood = [{"daily": {"time": [day(i) for i in range(-5, 2)], "river_discharge": [10.0 + i for i in range(7)]}}
             for _ in districts]
    snap = live.snapshot_from_answers(I.load_model(), districts, rain, flood, today, "now")
    kb = snap["districts"]["kota-bharu"]
    assert kb["days"][7]["date"] == today and kb["days"][7]["forecast"] is True
    assert kb["days"][0]["date"] == day(-7)
    assert [d["rainMm"] for d in kb["days"]] == [float(i % 9) for i in range(23, 37)]
