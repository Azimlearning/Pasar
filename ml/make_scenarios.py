"""Replay real past weeks through the model, using archived observed data.

    python ml/make_scenarios.py

Writes src/data/scenarios/<id>.json, src/data/scenarios/index.json,
src/lib/risk/scenarioData.ts and the scenarios part of model-report.json.
All three weeks are in the test period, so the model never saw them.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

import features as F
import inference as I

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "data" / "scenarios"
TS_FILE = ROOT / "src" / "lib" / "risk" / "scenarioData.ts"
REPORT_FILE = ROOT / "src" / "data" / "model-report.json"

FLOODS = [
    {
        "id": "kelantan-terengganu-2024-11",
        "label": "Kelantan and Terengganu, November 2024",
        "focus": ["kota-bharu", "pasir-mas", "kuala-krai", "besut", "hulu-terengganu"],
        "window": ("2024-11-15", "2024-12-15"),
        "lead": 4,
    },
    {
        "id": "johor-2023-03",
        "label": "Johor, March 2023",
        "focus": ["segamat", "batu-pahat", "kota-tinggi"],
        "window": ("2023-02-15", "2023-03-20"),
        "lead": 4,
    },
]
CALM_SEARCH = ("2023-01-31", "2025-12-24")


def load_all(model):
    data = {}
    for d in F.load_districts():
        data[d["id"]] = {"d": d, "rain": F.load_rain(d), "flow": F.load_flow(d),
                         "stats": model["districts"][d["id"]]}
    return data


def actual_severity(item, t):
    """What the river really did: score of the highest flow on days t+1..t+7."""
    peak = item["flow"][t + pd.Timedelta(days=1): t + pd.Timedelta(days=7)].max()
    return F.severity_of(F.percentile_of(float(peak), item["stats"]["quantiles"]))


def snapshot_for(model, data, sid, label, t):
    districts, results = {}, []
    day = lambda n: t + pd.Timedelta(days=n)
    for did, item in data.items():
        rain, flow = item["rain"], item["flow"]
        past = list(rain[day(-30): day(-1)].values)
        nxt = list(rain[t: day(6)].values)
        flows = [float(flow[day(-3)]), float(flow[t])]
        dates = [str(day(k).date()) for k in range(-7, 7)]
        risk, _, _ = I.district_risk(model, did, past, nxt, flows, dates)
        districts[did] = risk
        actual = actual_severity(item, t)
        actual_score = I.round_half_up(actual)
        results.append({
            "districtId": did, "name": item["d"]["name"], "score": risk["score"], "level": risk["level"],
            "actualScore": actual_score, "actualLevel": I.level_for(actual_score),
        })
    results.sort(key=lambda r: -r["actualScore"])
    snap = {"id": sid, "label": label, "asOf": str(t.date()), "source": "archive", "districts": districts}
    return snap, results


def peak_day(data, focus, window):
    """The day the focus rivers were highest, on average against their own history."""
    a, b = window
    frame = pd.DataFrame({
        did: F.percentile_array(data[did]["flow"][a:b].values, data[did]["stats"]["quantiles"])
        for did in focus
    }, index=data[focus[0]]["flow"][a:b].index)
    flows = pd.DataFrame({did: data[did]["flow"][a:b] for did in focus})
    score = frame.mean(axis=1) + (flows / flows.max()).mean(axis=1)  # break 100th-percentile ties by volume
    return score.idxmax()


def calm_day(data):
    """The test day whose coming week was quietest across all districts."""
    a, b = CALM_SEARCH
    idx = pd.date_range(a, b)
    worst = np.zeros(len(idx))
    mean = np.zeros(len(idx))
    for item in data.values():
        peak = item["flow"].rolling(7).max().shift(-7).reindex(idx)
        sev = F.severity_array(F.percentile_array(peak.values, item["stats"]["quantiles"]))
        worst = np.maximum(worst, sev)
        mean += sev / len(data)
    pick = np.lexsort((mean, worst))[0]
    return idx[pick]


def forecast_scores(model, data, focus, t):
    """Scores on day t with the rain forecast issued that day, where the archive of past runs has it."""
    cols = ["precipitation"] + [f"precipitation_previous_day{n}" for n in range(1, 8)]
    out = {}
    for did in focus:
        path = F.RAW / f"runs_{did}_2024-01-15_2025-12-31.json"
        if not path.exists():
            return None
        h = pd.DataFrame(json.loads(path.read_text(encoding="utf-8"))["hourly"])
        h["date"] = pd.to_datetime(h.time.str[:10])
        daily = h.groupby("date")[cols].sum(min_count=1)
        try:
            past = list(daily.loc[pd.date_range(t - pd.Timedelta(days=30), periods=30), "precipitation"])
            nxt = [daily.loc[t + pd.Timedelta(days=k), cols[k]] for k in range(7)]
        except KeyError:
            return None
        if np.isnan(past).any() or np.isnan(nxt).any():
            return None
        flow = data[did]["flow"]
        row = F.features_from_window(past, nxt, float(flow[t]), float(flow[t - pd.Timedelta(days=3)]),
                                     t.month, data[did]["stats"])
        out[did] = I.score_row(model, row, t.month)["score"]
    return out


def names(results, ids):
    by = {r["districtId"]: r for r in results}
    return [by[i] for i in ids]


def join(words):
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def flood_summary(results, focus, peak, t, snap):
    rows = names(results, focus)
    river = [snap["districts"][i]["riverPercentile"] for i in focus]
    lead = (peak - t).days
    high = [r["name"] for r in rows if r["level"] == "HIGH"]
    other = [f"{r['name']} {r['level']}" for r in rows if r["level"] != "HIGH"]
    reached = [r for r in rows if r["actualLevel"] == "HIGH"]
    text = (f"Rivers peaked on {peak.day} {peak.strftime('%B %Y')}. Replayed from {lead} days before, "
            f"using the rain that then fell: ")
    if high:
        text += f"the model rated {join(high)} HIGH"
        text += f", with {join(other)}." if other else "."
    else:
        text += f"the model rated none of them HIGH ({join(other)})."
    text += f" {len(reached)} of {len(rows)} reached HIGH."
    if min(river) >= 90:
        text += f" The rivers were already above {min(river)}% of past days when the replay starts."
    elif max(river) <= 50:
        text += f" The rivers were still at or below normal when the replay starts."
    return text


def main():
    model = I.load_model()
    data = load_all(model)
    OUT.mkdir(parents=True, exist_ok=True)
    index, report_rows = [], []

    for s in FLOODS:
        peak = peak_day(data, s["focus"], s["window"])
        t = peak - pd.Timedelta(days=s["lead"])
        snap, results = snapshot_for(model, data, s["id"], s["label"], t)
        summary = flood_summary(results, s["focus"], peak, t, snap)
        fc = forecast_scores(model, data, s["focus"], t)
        if fc:
            lv = {I.level_for(v) for v in fc.values()}
            summary += (f" With the rain forecast issued that day instead, scores were {min(fc.values())} to "
                        f"{max(fc.values())} ({' and '.join(sorted(lv))}).")
        print(f"{s['id']}: peak {peak.date()}, replay {t.date()}\n  {summary}")
        for r in names(results, s["focus"]):
            print(f"    {r['name']:18s} model {r['score']:3d} {r['level']:6s} actual {r['actualScore']:3d} {r['actualLevel']}")
        index.append({"id": s["id"], "label": s["label"], "date": str(t.date()), "summary": summary})
        report_rows.append({**index[-1], "districts": results})
        (OUT / f"{s['id']}.json").write_text(json.dumps(snap, separators=(",", ":")), encoding="utf-8")

    t = calm_day(data)
    sid = f"calm-{t.strftime('%Y-%m')}"
    label = f"Calm week, {t.strftime('%B %Y')}"
    snap, results = snapshot_for(model, data, sid, label, t)
    counts = {lv: sum(r["level"] == lv for r in results) for lv in ("LOW", "MEDIUM", "HIGH")}
    worst = max(r["actualScore"] for r in results)
    summary = (f"The quietest week for rivers in the test years. The model rated {counts['LOW']} districts LOW, "
               f"{counts['MEDIUM']} MEDIUM and {counts['HIGH']} HIGH; no river went above a score of {worst}.")
    print(f"{sid}: {t.date()}\n  {summary}")
    index.append({"id": sid, "label": label, "date": str(t.date()), "summary": summary})
    report_rows.append({**index[-1], "districts": results})
    (OUT / f"{sid}.json").write_text(json.dumps(snap, separators=(",", ":")), encoding="utf-8")

    for old in OUT.glob("*.json"):
        if old.stem != "index" and old.stem not in {i["id"] for i in index}:
            old.unlink()
    (OUT / "index.json").write_text(json.dumps(index, indent=1), encoding="utf-8")
    write_ts(index)

    report = json.loads(REPORT_FILE.read_text(encoding="utf-8"))
    report["scenarios"] = report_rows
    lims = [x for x in report.get("limitations", []) if not x.startswith("In the replay of")]
    for row, s in zip(report_rows, FLOODS):
        missed = [f"{r['name']} ({r['level']}, score {r['score']})" for r in names(row["districts"], s["focus"])
                  if r["actualLevel"] == "HIGH" and r["level"] != "HIGH"]
        if missed:
            lims.append(f"In the replay of {row['label']}, {s['lead']} days before the peak, the model did not "
                        f"reach HIGH in {join(missed)}, although those rivers did.")
    report["limitations"] = lims
    REPORT_FILE.write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")


def write_ts(index):
    var = lambda sid: "s_" + sid.replace("-", "_")
    lines = [
        "// Written by ml/make_scenarios.py. Do not edit by hand.",
        'import type { RiskSnapshot, Scenario } from "@/lib/types";',
        'import index from "@/data/scenarios/index.json";',
    ]
    lines += [f'import {var(i["id"])} from "@/data/scenarios/{i["id"]}.json";' for i in index]
    lines += [
        "",
        "export const scenarioIndex = index as Scenario[];",
        "export const scenarioSnapshots: Record<string, RiskSnapshot> = {",
    ]
    lines += [f'  "{i["id"]}": {var(i["id"])} as unknown as RiskSnapshot,' for i in index]
    lines += ["};", ""]
    TS_FILE.write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
