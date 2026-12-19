"""Live snapshot from Open-Meteo, the same two calls the web app makes.

    python ml/live.py              # print today's levels
    python ml/live.py --fallback   # also save it as src/data/fallback.json
"""

import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import requests

import inference as I
from features import NEXT_DAYS, PAST_DAYS, load_districts

FALLBACK_FILE = Path(__file__).resolve().parents[1] / "src" / "data" / "fallback.json"
RAIN_URL = "https://api.open-meteo.com/v1/forecast"
FLOOD_URL = "https://flood-api.open-meteo.com/v1/flood"
TIMEOUT = 15


def malaysia_today(now=None):
    now = now or datetime.now(timezone.utc)
    return (now + timedelta(hours=8)).date().isoformat()


def _coords(points):
    return ",".join(str(p[0]) for p in points), ",".join(str(p[1]) for p in points)


def fetch_inputs(districts, get=requests.get):
    lat, lon = _coords([(d["lat"], d["lon"]) for d in districts])
    rain = get(RAIN_URL, params={
        "latitude": lat, "longitude": lon, "daily": "precipitation_sum",
        "past_days": 30, "forecast_days": 7, "timezone": "Asia/Kuala_Lumpur",
    }, timeout=TIMEOUT)
    rain.raise_for_status()
    lat, lon = _coords([(d["riverLat"], d["riverLon"]) for d in districts])
    flood = get(FLOOD_URL, params={
        "latitude": lat, "longitude": lon, "daily": "river_discharge",
        "past_days": 5, "forecast_days": 2,
    }, timeout=TIMEOUT)
    flood.raise_for_status()
    r, f = rain.json(), flood.json()
    r = r if isinstance(r, list) else [r]
    f = f if isinstance(f, list) else [f]
    if len(r) != len(districts) or len(f) != len(districts):
        raise ValueError("Open-Meteo answered for the wrong number of places")
    return r, f


def _add(day, n):
    return (date.fromisoformat(day) + timedelta(days=n)).isoformat()


def _pick(daily, key, start, count):
    i = daily["time"].index(start)
    values = daily[key][i:i + count]
    if len(values) != count or any(v is None for v in values):
        raise ValueError(f"missing {key} from {start}")
    return [float(v) for v in values]


def _flows(daily, today):
    times, values = daily["time"], daily["river_discharge"]
    i = len(times) - 1
    while i >= 0 and (times[i] > today or values[i] is None):
        i -= 1
    if i < 3 or values[i - 3] is None:
        raise ValueError("no recent river flow")
    return [float(values[i - 3]), float(values[i])]


def snapshot_from_answers(model, districts, rain, flood, today, read_at):
    out = {}
    for d, r, f in zip(districts, rain, flood):
        past = _pick(r["daily"], "precipitation_sum", _add(today, -PAST_DAYS), PAST_DAYS)
        nxt = _pick(r["daily"], "precipitation_sum", today, NEXT_DAYS)
        dates = [_add(today, k) for k in range(-7, 7)]
        risk, _, _ = I.district_risk(model, d["id"], past, nxt, _flows(f["daily"], today), dates)
        out[d["id"]] = risk
    return {"id": "live", "label": "Live forecast", "asOf": read_at, "source": "live", "districts": out}


def live_snapshot(model=None, get=requests.get):
    model = model or I.load_model()
    districts = load_districts()
    now = datetime.now(timezone.utc)
    rain, flood = fetch_inputs(districts, get)
    read_at = now.isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return snapshot_from_answers(model, districts, rain, flood, malaysia_today(now), read_at)


if __name__ == "__main__":
    snap = live_snapshot()
    for did, r in snap["districts"].items():
        print(f"{did:24s} {r['score']:3d} {r['level']:6s} river {r['riverPercentile']:3d}  "
              + ", ".join(f"{x['key']} {x['points']:+d}" for x in r["drivers"]))
    if "--fallback" in sys.argv:
        FALLBACK_FILE.write_text(json.dumps(snap, separators=(",", ":")), encoding="utf-8")
        print("wrote", FALLBACK_FILE)
