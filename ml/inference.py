"""Score districts with the exported forest in src/data/model.json.

The TypeScript engine (src/lib/risk) mirrors this file line for line, so the
web app and the FastAPI service give the same numbers. No pickle: the JSON
file is the model.
"""

import calendar
import json
import math
from pathlib import Path

import numpy as np

from features import FEATURES, features_from_window

MODEL_FILE = Path(__file__).resolve().parents[1] / "src" / "data" / "model.json"

DRIVERS = [
    {"key": "rain_forecast", "label": "Rain forecast for the next 7 days",
     "features": ["rain_next7", "rain_next3", "rain_max1", "rain_next7_rel"]},
    {"key": "rain_recent", "label": "Rain in the past 30 days",
     "features": ["rain_past3", "rain_past7", "rain_past14", "rain_past30", "rain_past30_rel"]},
    {"key": "river_now", "label": "River level today",
     "features": ["river_pct", "river_change3"]},
    {"key": "local_pattern", "label": "Flood history for this month",
     "features": ["month_high_share", "river_size"]},
]


def load_model(path=MODEL_FILE):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def level_for(score):
    if score >= 67:
        return "HIGH"
    if score >= 34:
        return "MEDIUM"
    return "LOW"


def round_half_up(x):
    """Same as JavaScript Math.round."""
    return math.floor(x + 0.5)


# ---------- forest ----------

def predict_matrix(model, X):
    """Raw scores for many rows (numpy, used for evaluation)."""
    X = np.asarray(X, dtype=float)
    total = np.zeros(len(X))
    rows = np.arange(len(X))
    for tree in model["trees"]:
        f = np.asarray(tree["f"])
        t = np.asarray(tree["t"], dtype=float)
        left = np.asarray(tree["l"])
        right = np.asarray(tree["r"])
        v = np.asarray(tree["v"], dtype=float)
        node = np.zeros(len(X), dtype=int)
        while True:
            feat = f[node]
            active = feat >= 0
            if not active.any():
                break
            x = X[rows, np.where(active, feat, 0)]
            nxt = np.where(x <= t[node], left[node], right[node])
            node = np.where(active, nxt, node)
        total += v[node]
    return total / len(model["trees"])


def explain(model, row):
    """Saabas path contributions: base + sum(contributions) == raw score."""
    x = [row[k] for k in model["features"]]
    contrib = [0.0] * len(x)
    base = 0.0
    for tree in model["trees"]:
        f, t, left, right, v = tree["f"], tree["t"], tree["l"], tree["r"], tree["v"]
        node = 0
        base += v[0]
        while f[node] >= 0:
            nxt = left[node] if x[f[node]] <= t[node] else right[node]
            contrib[f[node]] += v[nxt] - v[node]
            node = nxt
    n = len(model["trees"])
    contrib = [c / n for c in contrib]
    base = base / n
    raw = base
    for c in contrib:
        raw += c
    return raw, base, contrib


def driver_points(model, base, contrib, score):
    """Whole-number points per driver that add up exactly: base + points == score."""
    index = {k: i for i, k in enumerate(model["features"])}
    groups = []
    for d in model["drivers"]:
        g = 0.0
        for k in d["features"]:
            g += contrib[index[k]]
        groups.append(g)
    base_r = round_half_up(base)
    points = [round_half_up(g) for g in groups]
    diff = (score - base_r) - sum(points)
    while diff != 0:
        step = 1 if diff > 0 else -1
        best = 0
        for i in range(1, len(points)):
            gap_i = groups[i] - points[i]
            gap_b = groups[best] - points[best]
            if (step > 0 and gap_i > gap_b) or (step < 0 and gap_i < gap_b):
                best = i
        points[best] += step
        diff -= step
    return base_r, points


def driver_value(key, row, month):
    if key == "rain_forecast":
        return f"{round_half_up(row['rain_next7'])} mm"
    if key == "rain_recent":
        return f"{round_half_up(row['rain_past30'])} mm"
    if key == "river_now":
        return f"higher than {round_half_up(row['river_pct'])}% of days"
    share = round_half_up(row["month_high_share"] * 100)
    return f"high on {share}% of days in {calendar.month_name[month]}"


def score_row(model, row, month):
    raw, base, contrib = explain(model, row)
    score = min(100, max(0, round_half_up(raw)))
    base_r, points = driver_points(model, base, contrib, score)
    drivers = [
        {"key": d["key"], "label": d["label"], "value": driver_value(d["key"], row, month), "points": p}
        for d, p in zip(model["drivers"], points)
    ]
    order = sorted(range(len(drivers)), key=lambda i: (-abs(drivers[i]["points"]), i))
    return {
        "raw": raw,
        "score": score,
        "level": level_for(score),
        "base": base_r,
        "drivers": [drivers[i] for i in order],
    }


def district_risk(model, district_id, past_rain, next_rain, flows, dates):
    """DistrictRisk for one district.

    past_rain: 30 days before today, next_rain: today and 6 more days,
    flows: river flow on t-3 and t, dates: the 14 dates shown (7 past, 7 coming).
    """
    stats = model["districts"][district_id]
    month = int(dates[7][5:7])
    row = features_from_window(past_rain, next_rain, flows[1], flows[0], month, stats)
    scored = score_row(model, row, month)
    days = [
        {"date": dates[i], "rainMm": round(float((past_rain[-7:] + next_rain)[i]), 1), "forecast": i >= 7}
        for i in range(14)
    ]
    return {
        "districtId": district_id,
        "score": scored["score"],
        "level": scored["level"],
        "base": scored["base"],
        "drivers": scored["drivers"],
        "days": days,
        "riverPercentile": round_half_up(row["river_pct"]),
    }, row, scored["raw"]


def row_vector(model, row):
    return [row[k] for k in model["features"]]


assert DRIVERS and all(f in FEATURES for d in DRIVERS for f in d["features"])
