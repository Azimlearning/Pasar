"""Turn daily rain and river flow into model rows.

Day t is "today". The model sees:
  rain on days t..t+6 (forecast when live), rain on days t-30..t-1,
  river flow on t and t-3, and the calendar month of t.
The target is the highest flow on days t+1..t+7, scored 0-100 against the
river's own history in the statistics period (the training years only).
"""

import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

ML = Path(__file__).resolve().parent
RAW = ML / "data" / "raw"
DISTRICTS_FILE = ML.parent / "src" / "data" / "districts.json"

DATA_START, DATA_END = "2013-01-01", "2025-12-31"

# Percentile of flow -> score. 80th percentile is the edge of MEDIUM, 95th of HIGH.
SCALE = [(0.0, 0.0), (80.0, 34.0), (95.0, 67.0), (100.0, 100.0)]
QUANTILE_LEVELS = [round(x * 0.5, 1) for x in range(201)]  # 0, 0.5, ... 100

FEATURES = [
    "rain_next7", "rain_next3", "rain_max1", "rain_next7_rel",
    "rain_past3", "rain_past7", "rain_past14", "rain_past30", "rain_past30_rel",
    "river_pct", "river_change3",
    "month_high_share", "river_size",
]

PAST_DAYS = 30
NEXT_DAYS = 7


def load_districts():
    return json.loads(DISTRICTS_FILE.read_text(encoding="utf-8"))


def _series(path, key):
    data = json.loads(path.read_text(encoding="utf-8"))["daily"]
    s = pd.Series(data[key], index=pd.to_datetime(data["time"]), dtype=float)
    return s


def load_rain(district):
    path = RAW / f"rain_{district['id']}_{DATA_START}_{DATA_END}.json"
    return _series(path, "precipitation_sum").fillna(0.0)


def load_flow(district):
    d = district
    path = RAW / f"flow_{d['id']}_{d['riverLat']}_{d['riverLon']}_{DATA_START}_{DATA_END}.json"
    return _series(path, "river_discharge").interpolate(limit_direction="both")


# ---------- shared maths (mirrored exactly in src/lib/risk/features.ts) ----------

def percentile_of(x, quantiles, levels=QUANTILE_LEVELS):
    """Where a flow sits in a district's history, 0-100. Ties take the highest level."""
    q = quantiles
    if x < q[0]:
        return float(levels[0])
    if x >= q[-1]:
        return float(levels[-1])
    i = _last_index_le(q, x)
    return levels[i] + (x - q[i]) / (q[i + 1] - q[i]) * (levels[i + 1] - levels[i])


def _last_index_le(q, x):
    lo, hi = 0, len(q) - 1  # q[lo] <= x is known
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if q[mid] <= x:
            lo = mid
        else:
            hi = mid - 1
    return lo


def severity_of(pct):
    """Map a flow percentile to the 0-100 score scale."""
    if pct <= SCALE[0][0]:
        return SCALE[0][1]
    for (p0, s0), (p1, s1) in zip(SCALE, SCALE[1:]):
        if pct <= p1:
            return s0 + (pct - p0) / (p1 - p0) * (s1 - s0)
    return SCALE[-1][1]


def percentile_array(values, quantiles):
    """Vector form of percentile_of."""
    q = np.asarray(quantiles, dtype=float)
    lv = np.asarray(QUANTILE_LEVELS, dtype=float)
    x = np.asarray(values, dtype=float)
    i = np.clip(np.searchsorted(q, x, side="right") - 1, 0, len(q) - 2)
    span = q[i + 1] - q[i]
    safe = np.where(span > 0, span, 1.0)
    out = lv[i] + (x - q[i]) / safe * (lv[i + 1] - lv[i])
    out = np.where(x >= q[-1], lv[-1], out)
    return np.where(x < q[0], lv[0], out)


def severity_array(pct):
    xs = [p for p, _ in SCALE]
    ys = [s for _, s in SCALE]
    return np.interp(np.asarray(pct, dtype=float), xs, ys)


# ---------- district statistics from the training years only ----------

def district_stats(rain, flow, stats_end):
    """Everything the features need from history, using days up to stats_end only."""
    end = pd.Timestamp(stats_end)
    f = flow[flow.index <= end]
    r = rain[rain.index <= end]
    quantiles = np.percentile(f.values, QUANTILE_LEVELS).round(4)
    quantiles = np.maximum.accumulate(quantiles)
    sev = _target_severity(flow, quantiles)
    sev = sev[sev.index <= end - pd.Timedelta(days=NEXT_DAYS)].dropna()
    month_share = []
    for m in range(1, 13):
        days = sev[sev.index.month == m]
        month_share.append(round(float((days >= 67).mean()), 4) if len(days) else 0.0)
    return {
        "quantiles": [float(v) for v in quantiles],
        "meanDailyRain": round(float(r.mean()), 4),
        "riverSize": round(math.log10(max(float(np.median(f.values)), 0.01)), 4),
        "monthHighShare": month_share,
    }


def _target_severity(flow, quantiles):
    """Score of the highest flow on days t+1..t+7, indexed by t."""
    peak = flow.rolling(NEXT_DAYS).max().shift(-NEXT_DAYS)
    sev = severity_array(percentile_array(peak.values, quantiles))
    return pd.Series(np.where(peak.isna(), np.nan, sev), index=flow.index)


# ---------- features ----------

def features_from_window(past_rain, next_rain, flow_today, flow_3ago, month, stats):
    """One row of features from raw windows. Used live and in tests.

    past_rain: 30 values for days t-30..t-1 (oldest first)
    next_rain: 7 values for days t..t+6
    """
    assert len(past_rain) == PAST_DAYS and len(next_rain) == NEXT_DAYS
    mean = max(stats["meanDailyRain"], 0.1)
    pr = [float(v) for v in past_rain]
    nr = [float(v) for v in next_rain]
    pct = percentile_of(flow_today, stats["quantiles"])
    pct3 = percentile_of(flow_3ago, stats["quantiles"])
    row = {
        "rain_next7": _sum(nr),
        "rain_next3": _sum(nr[:3]),
        "rain_max1": max(nr),
        "rain_past3": _sum(pr[-3:]),
        "rain_past7": _sum(pr[-7:]),
        "rain_past14": _sum(pr[-14:]),
        "rain_past30": _sum(pr),
        "river_pct": pct,
        "river_change3": pct - pct3,
        "month_high_share": stats["monthHighShare"][month - 1],
        "river_size": stats["riverSize"],
    }
    row["rain_next7_rel"] = row["rain_next7"] / (mean * 7)
    row["rain_past30_rel"] = row["rain_past30"] / (mean * 30)
    return row


def _sum(values):
    """Plain left-to-right sum, the same order as the TypeScript code."""
    total = 0.0
    for v in values:
        total += v
    return total


def build_rows(district, rain, flow, stats):
    """All rows for one district, one per day t, with features and target."""
    idx = flow.index.intersection(rain.index)
    rain = rain.reindex(idx)
    flow = flow.reindex(idx)
    n = len(idx)
    r = rain.values
    fl = flow.values
    pct = percentile_array(fl, stats["quantiles"])
    target = _target_severity(flow, stats["quantiles"]).values
    rows = []
    mean = max(stats["meanDailyRain"], 0.1)
    for t in range(PAST_DAYS, n - NEXT_DAYS):
        past = r[t - PAST_DAYS:t]
        nxt = r[t:t + NEXT_DAYS]
        row = {
            "rain_next7": _sum(nxt),
            "rain_next3": _sum(nxt[:3]),
            "rain_max1": float(nxt.max()),
            "rain_past3": _sum(past[-3:]),
            "rain_past7": _sum(past[-7:]),
            "rain_past14": _sum(past[-14:]),
            "rain_past30": _sum(past),
            "river_pct": float(pct[t]),
            "river_change3": float(pct[t] - pct[t - 3]),
            "month_high_share": stats["monthHighShare"][idx[t].month - 1],
            "river_size": stats["riverSize"],
        }
        row["rain_next7_rel"] = row["rain_next7"] / (mean * 7)
        row["rain_past30_rel"] = row["rain_past30"] / (mean * 30)
        row["district"] = district["id"]
        row["date"] = idx[t]
        row["target"] = float(target[t])
        row["persistence"] = float(severity_of(pct[t]))
        rows.append(row)
    return pd.DataFrame(rows)


def build_all(stats_end, districts=None):
    """Rows for every district plus the statistics used to make them."""
    districts = districts or load_districts()
    frames, stats_all = [], {}
    for d in districts:
        rain, flow = load_rain(d), load_flow(d)
        stats = district_stats(rain, flow, stats_end)
        stats_all[d["id"]] = stats
        frames.append(build_rows(d, rain, flow, stats))
    return pd.concat(frames, ignore_index=True), stats_all
