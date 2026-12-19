import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

import features as F
import inference as I
from conftest import RAW_READY

FIXTURE = Path(__file__).resolve().parents[2] / "tests" / "risk" / "fixtures" / "windows.json"


def synthetic(days=120, seed=0):
    rng = np.random.default_rng(seed)
    idx = pd.date_range("2020-01-01", periods=days)
    rain = pd.Series(rng.gamma(0.6, 8, days).round(1), index=idx)
    flow = pd.Series(50 + rain.rolling(5, min_periods=1).sum().values * 3, index=idx)
    return rain, flow


def test_window_alignment_by_hand():
    stats = {"quantiles": [float(i) for i in range(201)], "meanDailyRain": 10.0, "riverSize": 1.0,
             "monthHighShare": [m / 100 for m in range(12)]}
    past = list(range(1, 31))
    nxt = [100, 200, 300, 0, 0, 0, 1]
    row = F.features_from_window(past, nxt, 150.0, 140.0, 11, stats)
    assert row["rain_past3"] == 28 + 29 + 30
    assert row["rain_past30"] == 465
    assert row["rain_next3"] == 600 and row["rain_next7"] == 601 and row["rain_max1"] == 300
    assert row["river_pct"] == 75.0 and row["river_change3"] == 5.0
    assert row["month_high_share"] == 0.10
    assert row["rain_next7_rel"] == pytest.approx(601 / 70)


def test_batch_rows_equal_single_windows():
    rain, flow = synthetic()
    stats = F.district_stats(rain, flow, "2020-03-31")
    rows = F.build_rows({"id": "x"}, rain, flow, stats)
    for _, r in rows.sample(15, random_state=1).iterrows():
        t = r.date
        past = list(rain[t - pd.Timedelta(days=30): t - pd.Timedelta(days=1)])
        nxt = list(rain[t: t + pd.Timedelta(days=6)])
        single = F.features_from_window(past, nxt, float(flow[t]), float(flow[t - pd.Timedelta(days=3)]),
                                        t.month, stats)
        for k in F.FEATURES:
            assert single[k] == pytest.approx(r[k], abs=1e-9), k


def test_target_is_the_next_seven_days_only():
    rain, flow = synthetic()
    stats = F.district_stats(rain, flow, "2020-04-30")
    rows = F.build_rows({"id": "x"}, rain, flow, stats).set_index("date")
    t = pd.Timestamp("2020-02-15")
    peak = flow[t + pd.Timedelta(days=1): t + pd.Timedelta(days=7)].max()
    expected = F.severity_of(F.percentile_of(peak, stats["quantiles"]))
    assert rows.loc[t, "target"] == pytest.approx(expected)
    # A change to today's flow or to day t+8 must not move the target.
    bumped = flow.copy()
    bumped[t] += 1e4
    bumped[t + pd.Timedelta(days=8)] += 1e4
    again = F.build_rows({"id": "x"}, rain, bumped, stats).set_index("date")
    assert again.loc[t, "target"] == pytest.approx(rows.loc[t, "target"])


def test_features_never_see_the_future_river():
    rain, flow = synthetic()
    stats = F.district_stats(rain, flow, "2020-04-30")
    t = pd.Timestamp("2020-02-15")
    base = F.build_rows({"id": "x"}, rain, flow, stats).set_index("date").loc[t]
    later = flow.copy()
    later[later.index > t] *= 5
    moved = F.build_rows({"id": "x"}, rain, later, stats).set_index("date").loc[t]
    for k in F.FEATURES:
        assert moved[k] == pytest.approx(base[k]), k


def test_statistics_use_only_the_stats_period():
    rain, flow = synthetic()
    a = F.district_stats(rain, flow, "2020-03-01")
    changed = flow.copy()
    changed[changed.index > pd.Timestamp("2020-03-01")] *= 10
    b = F.district_stats(rain * 1, changed, "2020-03-01")
    assert a["quantiles"] == b["quantiles"] and a["riverSize"] == b["riverSize"]
    # The monthly share looks 7 days ahead, so it must stop 7 days before the end.
    assert a["monthHighShare"] == b["monthHighShare"]


def test_percentile_vector_matches_scalar():
    q = sorted(np.random.default_rng(3).gamma(1, 50, 201).round(1))
    q[10:20] = [q[10]] * 10
    x = np.concatenate([[q[0] - 1, q[0], q[10], q[-1], q[-1] + 1], np.random.default_rng(4).uniform(0, max(q), 300)])
    vec = F.percentile_array(x, q)
    assert np.allclose(vec, [F.percentile_of(float(v), q) for v in x])


def test_scale():
    assert F.severity_of(80) == 34 and F.severity_of(95) == 67 and F.severity_of(100) == 100
    assert F.severity_of(0) == 0 and F.severity_of(40) == 17


@pytest.mark.skipif(not FIXTURE.exists(), reason="run ml/train.py first")
def test_window_fixture_reproduces():
    model = I.load_model()
    for c in json.loads(FIXTURE.read_text()):
        month = int(c["today"][5:7])
        row = F.features_from_window(c["pastRain"], c["nextRain"], c["flowToday"], c["flow3Ago"], month,
                                     model["districts"][c["district"]])
        assert row == pytest.approx(c["features"])


@pytest.mark.skipif(not RAW_READY, reason="raw Open-Meteo cache not downloaded")
def test_real_data_rows_line_up():
    d = F.load_districts()[0]
    rain, flow = F.load_rain(d), F.load_flow(d)
    stats = F.district_stats(rain, flow, "2022-12-31")
    rows = F.build_rows(d, rain, flow, stats)
    assert rows.date.min() == pd.Timestamp("2013-01-31")
    assert rows.date.max() == pd.Timestamp("2025-12-24")
    assert rows.target.between(0, 100).all() and not rows[F.FEATURES].isna().any().any()
