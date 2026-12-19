"""Train the risk forest, export it to src/data/model.json and write the report.

    python ml/train.py

Periods (day t is the forecast day):
  settings chosen on: train 2013-2020, validate 2021-2022
  final model:        train 2013-2022, test 2023-2025
A 30-day gap separates training targets from the first test day, and every
percentile, rain average and monthly flood share comes from training years only.
"""

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, r2_score

import features as F
import inference as I

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
MODEL_FILE = DATA / "model.json"
REPORT_FILE = DATA / "model-report.json"
SAMPLE_FILE = ROOT / "tests" / "risk" / "fixtures" / "parity.json"

TREES = 40
SEED = 7
N_JOBS = 4

VAL_STATS_END, VAL_TRAIN_END, VAL_START, VAL_END = "2020-12-31", "2020-12-24", "2021-01-31", "2022-12-24"
STATS_END, TRAIN_END, TEST_START, TEST_END = "2022-12-31", "2022-12-24", "2023-01-31", "2025-12-24"
GAP_DAYS = 30

GRID = [
    {"max_leaf_nodes": leaves, "min_samples_leaf": msl, "max_features": mf}
    for leaves in (64, 128, 256)
    for msl in (20, 60)
    for mf in (0.4, 0.7)
]

FEATURE_LABELS = {
    "rain_next7": "Rain in the next 7 days",
    "rain_next3": "Rain in the next 3 days",
    "rain_max1": "Wettest day in the next 7 days",
    "rain_next7_rel": "Next 7 days of rain against the local average",
    "rain_past3": "Rain in the past 3 days",
    "rain_past7": "Rain in the past 7 days",
    "rain_past14": "Rain in the past 14 days",
    "rain_past30": "Rain in the past 30 days",
    "rain_past30_rel": "Past 30 days of rain against the local average",
    "river_pct": "River level today",
    "river_change3": "River change over the past 3 days",
    "month_high_share": "How often this river runs high in this month",
    "river_size": "Size of the river",
}


def between(df, start, end):
    return df[(df.date >= pd.Timestamp(start)) & (df.date <= pd.Timestamp(end))]


def forest(params):
    return RandomForestRegressor(
        n_estimators=TREES, random_state=SEED, n_jobs=N_JOBS, **params
    )


def choose_settings():
    rows, _ = F.build_all(VAL_STATS_END)
    train = rows[rows.date <= pd.Timestamp(VAL_TRAIN_END)]
    val = between(rows, VAL_START, VAL_END)
    print(f"validation: train {len(train)} rows, validate {len(val)} rows")
    best = None
    for params in GRID:
        model = forest(params).fit(train[F.FEATURES].values, train.target.values)
        mae = mean_absolute_error(val.target, model.predict(val[F.FEATURES].values))
        print(f"  {params}  MAE {mae:.2f}")
        if best is None or mae < best[0]:
            best = (mae, params)
    print(f"chosen: {best[1]} (validation MAE {best[0]:.2f})")
    return best[1], len(val)


def export_forest(model, stats):
    trees = []
    for est in model.estimators_:
        t = est.tree_
        trees.append({
            "f": [int(v) for v in np.where(t.children_left < 0, -1, t.feature)],
            "t": [round(float(v), 4) if l >= 0 else 0 for v, l in zip(t.threshold, t.children_left)],
            "l": [int(v) for v in t.children_left],
            "r": [int(v) for v in t.children_right],
            "v": [round(float(v), 3) for v in t.value[:, 0, 0]],
        })
    base = sum(tr["v"][0] for tr in trees) / len(trees)
    return {
        "version": 1,
        "createdAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "features": F.FEATURES,
        "drivers": I.DRIVERS,
        "scale": [list(p) for p in F.SCALE],
        "quantileLevels": F.QUANTILE_LEVELS,
        "pastDays": F.PAST_DAYS,
        "nextDays": F.NEXT_DAYS,
        "base": base,
        "districts": stats,
        "trees": trees,
    }


def class_scores(actual, pred, threshold):
    a, p = actual >= threshold, pred >= threshold
    tp = int((a & p).sum())
    prec = tp / p.sum() if p.sum() else None
    rec = tp / a.sum() if a.sum() else None
    f1 = 2 * prec * rec / (prec + rec) if prec and rec else (0.0 if prec is not None and rec is not None else None)
    rnd = lambda v: None if v is None else round(float(v), 3)
    return {"precision": rnd(prec), "recall": rnd(rec), "f1": rnd(f1)}


def method_metrics(mid, name, description, actual, pred):
    actual = np.asarray(actual, dtype=float)
    pred = np.clip(np.asarray(pred, dtype=float), 0, 100)
    whole = np.floor(pred + 0.5)
    return {
        "id": mid, "name": name, "description": description,
        "mae": round(float(mean_absolute_error(actual, pred)), 2),
        "r2": round(float(r2_score(actual, pred)), 3),
        "high": class_scores(actual, whole, 67),
        "mediumPlus": class_scores(actual, whole, 34),
    }


def levels(values):
    v = np.floor(np.asarray(values) + 0.5)
    return np.where(v >= 67, 2, np.where(v >= 34, 1, 0))


def period(df):
    return {"start": str(df.date.min().date()), "end": str(df.date.max().date()), "rows": int(len(df))}


def main():
    params, val_rows = choose_settings()

    rows, stats = F.build_all(STATS_END)
    train = rows[rows.date <= pd.Timestamp(TRAIN_END)]
    test = between(rows, TEST_START, TEST_END).copy()
    print(f"final: train {len(train)} rows, test {len(test)} rows")

    model = forest(params).fit(train[F.FEATURES].values, train.target.values)
    exported = export_forest(model, stats)
    text = json.dumps(exported, separators=(",", ":"))
    MODEL_FILE.write_text(text, encoding="utf-8")
    nodes = sum(len(t["f"]) for t in exported["trees"])
    print(f"model.json: {len(text) / 1024:.0f} KB, {nodes} nodes")

    # Every number below comes from the exported JSON model, the one the app runs.
    test["pred"] = I.predict_matrix(exported, test[F.FEATURES].values)
    sk = model.predict(test[F.FEATURES].values)
    gap = np.abs(sk - test.pred)
    print(f"JSON model vs sklearn: largest difference {gap.max():.4f} points, "
          f"{int((gap > 0.5).sum())} of {len(gap)} rows differ by more than 0.5 (rounded thresholds)")

    clim_table = train.assign(month=train.date.dt.month).groupby(["district", "month"]).target.mean()
    test["clim"] = [clim_table[(d, m)] for d, m in zip(test.district, test.date.dt.month)]
    linear = Ridge(alpha=1.0).fit(train[F.FEATURES].values, train.target.values)
    test["linear"] = linear.predict(test[F.FEATURES].values)

    a = test.target.values
    metrics = [
        method_metrics("forest", "Random forest", "The model Pasar uses", a, test.pred),
        method_metrics("persistence", "Persistence", "Assumes the river stays at today's level", a, test.persistence),
        method_metrics("climatology", "Month average", "The usual score for this district and month", a, test.clim),
        method_metrics("linear", "Linear model", "Same inputs, straight-line fit", a, test.linear),
    ]
    for m in metrics:
        print(f"  {m['name']:14s} MAE {m['mae']:5.2f}  R2 {m['r2']:6.3f}  HIGH {m['high']}  MED+ {m['mediumPlus']}")

    conf = np.zeros((3, 3), dtype=int)
    for i, j in zip(levels(a), levels(test.pred)):
        conf[i, j] += 1
    print("confusion (rows actual LOW/MED/HIGH, cols predicted):\n", conf)

    reliability = []
    for lo in range(0, 100, 10):
        hi = lo + 10
        band = test[(test.pred >= lo) & (test.pred < hi if hi < 100 else test.pred <= 100)]
        if len(band):
            reliability.append({
                "from": lo, "to": hi, "rows": int(len(band)),
                "meanPredicted": round(float(band.pred.mean()), 1),
                "meanActual": round(float(band.target.mean()), 1),
                "highShare": round(float((np.floor(band.target + 0.5) >= 67).mean()), 3),
            })

    districts = {d["id"]: d for d in F.load_districts()}
    per_district = []
    for did, g in test.groupby("district", sort=False):
        actual_high = np.floor(g.target + 0.5) >= 67
        s = class_scores(g.target.values, np.floor(g.pred.values + 0.5), 67)
        per_district.append({
            "districtId": did, "name": districts[did]["name"], "state": districts[did]["state"],
            "rows": int(len(g)),
            "mae": round(float(mean_absolute_error(g.target, g.pred)), 2),
            "r2": round(float(r2_score(g.target, g.pred)), 3),
            "highDays": int(actual_high.sum()),
            "highRecall": s["recall"], "highPrecision": s["precision"],
        })
        print(f"  {did:24s} MAE {per_district[-1]['mae']:5.2f} R2 {per_district[-1]['r2']:6.3f} "
              f"HIGH days {int(actual_high.sum()):4d} recall {s['recall']} precision {s['precision']}")

    importance = model.feature_importances_
    driver_of = {f: d["key"] for d in I.DRIVERS for f in d["features"]}
    feats = sorted(
        ({"key": k, "label": FEATURE_LABELS[k], "driver": driver_of[k], "importance": round(float(v), 4)}
         for k, v in zip(F.FEATURES, importance)),
        key=lambda x: -x["importance"],
    )

    forecast_eval = forecast_rain_check(exported, stats, test)

    report = {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "provisional": False,
        "model": {
            "name": "Random forest",
            "trees": TREES,
            "maxDepth": int(max(e.tree_.max_depth for e in model.estimators_)),
            "nodes": nodes,
            "fileKb": round(len(text) / 1024),
            "baseScore": round(exported["base"], 1),
            "target": "The highest river flow in the next 7 days, scored against the river's own history: "
                      "34 means above 80% of past days, 67 means above 95%, 100 is the highest flow on record.",
            "scale": [{"percentile": p, "score": s} for p, s in F.SCALE],
            "settings": params,
        },
        "periods": {
            "train": period(train),
            "validation": {"start": VAL_START, "end": VAL_END, "rows": int(val_rows)},
            "test": period(test),
            "gapDays": GAP_DAYS,
        },
        "sources": [
            {"name": "Open-Meteo historical weather", "use": "Daily rain, 2013 to 2025",
             "url": "https://open-meteo.com/en/docs/historical-weather-api", "licence": "CC BY 4.0"},
            {"name": "Open-Meteo flood API (GloFAS)", "use": "Daily river flow, history and forecast",
             "url": "https://open-meteo.com/en/docs/flood-api", "licence": "CC BY 4.0"},
            {"name": "Open-Meteo weather forecast", "use": "Live rain, past 30 days and next 7 days",
             "url": "https://open-meteo.com/en/docs", "licence": "CC BY 4.0"},
            {"name": "Open-Meteo previous model runs", "use": "Rain forecasts as issued, to test forecast rain",
             "url": "https://open-meteo.com/en/docs/previous-runs-api", "licence": "CC BY 4.0"},
        ],
        "features": feats,
        "metrics": metrics,
        "forecastRain": forecast_eval,
        "confusion": {"labels": ["LOW", "MEDIUM", "HIGH"], "counts": conf.tolist()},
        "reliability": reliability,
        "districts": per_district,
        "scenarios": [],
        "limitations": [],
    }
    old = json.loads(REPORT_FILE.read_text(encoding="utf-8")) if REPORT_FILE.exists() else {}
    if not old.get("provisional", True):
        report["scenarios"] = old.get("scenarios", [])
    report["limitations"] = limitations(metrics, forecast_eval, per_district)
    REPORT_FILE.write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")
    write_parity_sample(exported, test)
    write_window_sample(exported)
    print("wrote", MODEL_FILE, REPORT_FILE)


def limitations(metrics, forecast_eval, per_district):
    out = [
        "The score predicts river flow from a global flood model (GloFAS), not flooding on the ground. "
        "A small stream, a blocked drain or a coastal tide can flood a farm while the main river stays normal.",
        "River flow comes from a single 5 km model cell chosen as the largest river within about 15 km of the "
        "district centre. It may not be the river nearest a given farm.",
        "Rain is read at one point per district. Big rivers such as the Kelantan and Pahang respond to rain far "
        "upstream, which this point can miss.",
        "The model learned from rain that actually fell. Live scores use a rain forecast, which is less certain, "
        "so live accuracy is lower than the test figures.",
        "We could not obtain GloFAS's own archived flood forecasts, so the model is not compared with them.",
        "Scores are relative to each river's own history: HIGH in a small river and HIGH in a large one are "
        "not the same volume of water.",
        "The bucket edges (80th and 95th percentile) were set by hand before training, not tuned on results.",
    ]
    if forecast_eval is None:
        out[3] += " The size of that drop was not measured."
    else:
        o, f = forecast_eval["observed"], forecast_eval["forecast"]
        out[3] += (f" Over {forecast_eval['period']['rows']:,} district-days in 2024 and 2025 the average miss grew from "
                   f"{o['mae']} to {f['mae']} points and the share of HIGH weeks caught fell from "
                   f"{round(o['high']['recall'] * 100)}% to {round(f['high']['recall'] * 100)}%.")
    weak = [d for d in per_district if d["r2"] < 0.6]
    if weak:
        parts = [f"{d['name']} (R2 {d['r2']})" for d in weak]
        names = parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]
        out.append(f"The model is weakest in {names}, where river flow follows the rain point less closely.")
    forest = metrics[0]
    out.append(f"On the test years the model caught {round(forest['high']['recall'] * 100)}% of HIGH weeks. "
               "It is better at rising rivers it can already see than at sudden floods from one very wet day.")
    return out


def forecast_rain_check(exported, stats, test):
    """Score 2024-2025 test days with the rain forecast of the time instead of observed rain."""
    runs_dir = F.RAW
    districts = F.load_districts()
    obs_rows, fc_rows, used = [], [], []
    for d in districts:
        path = runs_dir / f"runs_{d['id']}_2024-01-15_2025-12-31.json"
        if not path.exists():
            continue
        h = json.loads(path.read_text(encoding="utf-8"))["hourly"]
        frame = pd.DataFrame(h)
        frame["date"] = pd.to_datetime(frame.time.str[:10])
        cols = ["precipitation"] + [f"precipitation_previous_day{n}" for n in range(1, 8)]
        counts = frame.groupby("date")[cols].count()
        daily = frame.groupby("date")[cols].sum(min_count=1)
        daily[counts < 24] = np.nan
        flow = F.load_flow(d)
        st = stats[d["id"]]
        dt = test[test.district == d["id"]].set_index("date")
        for t in daily.index:
            if t not in dt.index or t - pd.Timedelta(days=30) < daily.index[0]:
                continue
            past_idx = pd.date_range(t - pd.Timedelta(days=30), periods=30)
            next_idx = pd.date_range(t, periods=7)
            if next_idx[-1] > daily.index[-1]:
                continue
            past = daily.loc[past_idx, "precipitation"].values
            nxt = [daily.loc[next_idx[k], cols[k]] for k in range(7)]
            if np.isnan(past).any() or np.isnan(nxt).any():
                continue
            r = F.features_from_window(list(past), list(nxt), float(flow[t]),
                                       float(flow[t - pd.Timedelta(days=3)]), t.month, st)
            fc_rows.append([r[k] for k in F.FEATURES] + [dt.loc[t, "target"]])
            used.append((t, dt.loc[t, "persistence"]))
            obs_rows.append(list(dt.loc[t, F.FEATURES].values) + [dt.loc[t, "target"]])
    if len(fc_rows) < 500:
        print(f"forecast-rain check skipped: only {len(fc_rows)} rows")
        return None
    fc, obs = np.array(fc_rows, dtype=float), np.array(obs_rows, dtype=float)
    pf = I.predict_matrix(exported, fc[:, :-1])
    po = I.predict_matrix(exported, obs[:, :-1])
    o = method_metrics("observed", "Rain that fell", "Same days, scored with observed rain", obs[:, -1], po)
    f = method_metrics("forecast", "Rain forecast", "Same days, scored with the forecast issued that day",
                       fc[:, -1], pf)
    print(f"forecast-rain check on {len(fc)} rows: observed MAE {o['mae']} R2 {o['r2']} HIGH {o['high']}")
    print(f"                                      forecast MAE {f['mae']} R2 {f['r2']} HIGH {f['high']}")
    pers = method_metrics("persistence", "Persistence", "Same days, river stays at today's level",
                          fc[:, -1], [p for _, p in used])
    print(f"                                   persistence MAE {pers['mae']} R2 {pers['r2']} HIGH {pers['high']}")
    days = [t for t, _ in used]
    return {
        "period": {"start": str(min(days).date()), "end": str(max(days).date()), "rows": int(len(fc))},
        "observed": o,
        "forecast": f,
        "note": "Live scores use a rain forecast. On these test days, swapping observed rain for the forecast "
                "issued on the day changed the average miss from "
                f"{o['mae']} to {f['mae']} points (persistence on the same days: {pers['mae']}).",
    }


def write_parity_sample(exported, test):
    """About 100 rows for the TypeScript parity test, including edge cases."""
    rng = np.random.default_rng(SEED)
    pick = list(rng.choice(len(test), 90, replace=False))
    pick += list(np.argsort(test.pred.values)[:3]) + list(np.argsort(test.pred.values)[-3:])
    sample = test.iloc[pick]
    rows = []
    for _, r in sample.iterrows():
        row = {k: float(r[k]) for k in F.FEATURES}
        raw, base, contrib = I.explain(exported, row)
        rows.append({"district": r.district, "date": str(r.date.date()), "month": int(r.date.month),
                     "features": row, "raw": raw, "base": base, "contrib": contrib,
                     "scored": I.score_row(exported, row, int(r.date.month))})
    # Hand-made edges: no rain at all, extreme rain, river off the charts.
    zero = {k: 0.0 for k in F.FEATURES}
    huge = dict(rows[0]["features"], rain_next7=900.0, rain_next3=600.0, rain_max1=400.0,
                rain_next7_rel=20.0, river_pct=100.0, river_change3=100.0)
    for i, edge in enumerate([zero, huge]):
        raw, base, contrib = I.explain(exported, edge)
        rows.append({"district": "edge", "date": f"edge-{i}", "month": 1, "features": edge,
                     "raw": raw, "base": base, "contrib": contrib, "scored": I.score_row(exported, edge, 1)})
    SAMPLE_FILE.parent.mkdir(parents=True, exist_ok=True)
    SAMPLE_FILE.write_text(json.dumps(rows, indent=0), encoding="utf-8")


def write_window_sample(exported, count=12):
    """Raw windows with the features and DistrictRisk Python makes from them, for the TypeScript tests."""
    rng = np.random.default_rng(SEED + 1)
    out = []
    districts = F.load_districts()
    for k in range(count):
        d = districts[int(rng.integers(len(districts)))]
        rain, flow = F.load_rain(d), F.load_flow(d)
        t = pd.Timestamp(TEST_START) + pd.Timedelta(days=int(rng.integers(0, 1000)))
        day = lambda n: t + pd.Timedelta(days=n)
        past = [float(v) for v in rain[day(-30): day(-1)].values]
        nxt = [float(v) for v in rain[t: day(6)].values]
        flows = [float(flow[day(-3)]), float(flow[t])]
        dates = [str(day(n).date()) for n in range(-7, 7)]
        risk, row, raw = I.district_risk(exported, d["id"], past, nxt, flows, dates)
        out.append({"district": d["id"], "today": str(t.date()), "pastRain": past, "nextRain": nxt,
                    "flow3Ago": flows[0], "flowToday": flows[1], "features": row, "raw": raw, "risk": risk})
    path = SAMPLE_FILE.parent / "windows.json"
    path.write_text(json.dumps(out, indent=0), encoding="utf-8")


if __name__ == "__main__":
    sys.exit(main())
