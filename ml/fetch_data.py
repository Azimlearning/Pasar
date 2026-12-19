"""Download the training data from Open-Meteo (free, no key, CC BY 4.0).

    python ml/fetch_data.py rivers   # find the main river cell near each district
    python ml/fetch_data.py rain     # daily rain, 2013 to 2025
    python ml/fetch_data.py flow     # daily river flow, 2013 to 2025
    python ml/fetch_data.py runs     # rain forecasts as they were issued, 2024 to 2025

Every raw answer is kept in ml/data/raw and never downloaded twice.
"""

import json
import math
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
RAW = Path(__file__).resolve().parent / "data" / "raw"
DISTRICTS_FILE = ROOT / "src" / "data" / "districts.json"

START, END = "2013-01-01", "2025-12-31"
RUNS_START = "2024-01-15"

RAIN_URL = "https://archive-api.open-meteo.com/v1/archive"
FLOW_URL = "https://flood-api.open-meteo.com/v1/flood"
RUNS_URL = "https://previous-runs-api.open-meteo.com/v1/forecast"

GRID = 0.05  # size of a GloFAS cell in degrees
SEARCH_KM = 15


def load_districts():
    return json.loads(DISTRICTS_FILE.read_text(encoding="utf-8"))


def save_districts(districts):
    lines = ",\n  ".join(json.dumps(d, ensure_ascii=False) for d in districts)
    DISTRICTS_FILE.write_text(f"[\n  {lines}\n]\n", encoding="utf-8")


def wait_after_429(reason):
    reason = reason.lower()
    if "minute" in reason:
        return 62
    if "hour" in reason:
        return 600
    if "daily" in reason or "tomorrow" in reason:
        return 3600
    return 120


def get(url, params, cache_name):
    """Return the JSON for a request, from the cache when we already have it."""
    path = RAW / f"{cache_name}.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    for attempt in range(60):
        try:
            res = requests.get(url, params=params, timeout=300)
        except requests.RequestException as err:
            print(f"  {cache_name}: {type(err).__name__}, trying again", flush=True)
            time.sleep(20)
            continue
        if res.status_code == 429:
            reason = res.json().get("reason", "")
            pause = wait_after_429(reason)
            print(f"  {cache_name}: 429 {reason} Waiting {pause}s", flush=True)
            time.sleep(pause)
            continue
        if res.status_code >= 500:
            time.sleep(20)
            continue
        res.raise_for_status()
        RAW.mkdir(parents=True, exist_ok=True)
        path.write_text(res.text, encoding="utf-8")
        cost = float(res.headers.get("X-RateLimit-Cost", 1))
        print(f"  {cache_name}: ok, cost {cost:.0f}", flush=True)
        # Stay under 600 weighted calls a minute.
        time.sleep(cost / 600 * 60 * 1.05)
        return res.json()
    raise RuntimeError(f"gave up on {cache_name}")


def km_between(lat1, lon1, lat2, lon2):
    dy = (lat2 - lat1) * 111.2
    dx = (lon2 - lon1) * 111.2 * math.cos(math.radians((lat1 + lat2) / 2))
    return math.hypot(dx, dy)


def candidate_cells(lat, lon):
    """Centres of the river cells within SEARCH_KM of a point."""
    row, col = math.floor(lat / GRID), math.floor(lon / GRID)
    cells = []
    for i in range(row - 4, row + 5):
        for j in range(col - 4, col + 5):
            cell = (round((i + 0.5) * GRID, 3), round((j + 0.5) * GRID, 3))
            if km_between(lat, lon, *cell) <= SEARCH_KM:
                cells.append(cell)
    return cells


def fetch_rivers():
    districts = load_districts()
    for d in districts:
        cells = candidate_cells(d["lat"], d["lon"])
        data = get(
            FLOW_URL,
            {
                "latitude": ",".join(str(c[0]) for c in cells),
                "longitude": ",".join(str(c[1]) for c in cells),
                "daily": "river_discharge",
                "start_date": "2022-12-10",
                "end_date": "2022-12-23",
            },
            f"probe_{d['id']}",
        )
        best = None
        for cell, res in zip(cells, data):
            flows = [v for v in res["daily"]["river_discharge"] if v is not None]
            mean = sum(flows) / len(flows) if flows else -1
            if best is None or mean > best[0]:
                best = (mean, cell)
        mean, (lat, lon) = best
        d["riverLat"], d["riverLon"] = lat, lon
        print(f"{d['id']:24s} {lat:7.3f} {lon:8.3f}  {mean:8.1f} m3/s  "
              f"{km_between(d['lat'], d['lon'], lat, lon):4.1f} km away", flush=True)
    save_districts(districts)


def fetch_rain():
    for d in load_districts():
        get(RAIN_URL, {
            "latitude": d["lat"], "longitude": d["lon"], "daily": "precipitation_sum",
            "start_date": START, "end_date": END, "timezone": "Asia/Kuala_Lumpur",
        }, f"rain_{d['id']}_{START}_{END}")


def fetch_flow():
    for d in load_districts():
        get(FLOW_URL, {
            "latitude": d["riverLat"], "longitude": d["riverLon"], "daily": "river_discharge",
            "start_date": START, "end_date": END,
        }, f"flow_{d['id']}_{d['riverLat']}_{d['riverLon']}_{START}_{END}")


def fetch_runs():
    hourly = ",".join(["precipitation"] + [f"precipitation_previous_day{n}" for n in range(1, 8)])
    districts = load_districts()
    if "--reverse" in sys.argv:  # lets a second process work from the other end
        districts.reverse()
    if "--middle" in sys.argv:  # and a third from the middle
        districts = districts[len(districts) // 2:] + districts[:len(districts) // 2]
    for d in districts:
        get(RUNS_URL, {
            "latitude": d["lat"], "longitude": d["lon"], "hourly": hourly,
            "start_date": RUNS_START, "end_date": END, "timezone": "Asia/Kuala_Lumpur",
        }, f"runs_{d['id']}_{RUNS_START}_{END}")


if __name__ == "__main__":
    jobs = {"rivers": fetch_rivers, "rain": fetch_rain, "flow": fetch_flow, "runs": fetch_runs}
    if len(sys.argv) < 2 or sys.argv[1] not in jobs:
        sys.exit(__doc__)
    jobs[sys.argv[1]]()
