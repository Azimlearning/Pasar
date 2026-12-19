import json
from pathlib import Path

import numpy as np
import pytest

import inference as I

PARITY = Path(__file__).resolve().parents[2] / "tests" / "risk" / "fixtures" / "parity.json"
pytestmark = pytest.mark.skipif(not I.MODEL_FILE.exists(), reason="run ml/train.py first")


def test_explanations_add_up_and_match_matrix_prediction():
    model = I.load_model()
    rows = json.loads(PARITY.read_text())
    X = np.array([[r["features"][k] for k in model["features"]] for r in rows])
    fast = I.predict_matrix(model, X)
    for r, p in zip(rows, fast):
        raw, base, contrib = I.explain(model, r["features"])
        assert raw == pytest.approx(p, abs=1e-9)
        assert base + sum(contrib) == pytest.approx(raw, abs=1e-9)
        s = I.score_row(model, r["features"], r["month"])
        assert s["base"] + sum(d["points"] for d in s["drivers"]) == s["score"]
        assert s["level"] == I.level_for(s["score"])


def test_point_rounding_keeps_the_sum():
    model = {"features": ["a", "b", "c"], "drivers": [
        {"key": "x", "features": ["a"]}, {"key": "y", "features": ["b"]}, {"key": "z", "features": ["c"]}]}
    base, points = I.driver_points(model, 30.4, [0.5, 0.5, 0.5], 32)
    assert base == 30 and sum(points) == 2
    base, points = I.driver_points(model, 30.5, [-0.4, -0.4, -0.4], 30)
    assert base == 31 and sum(points) == -1


def test_model_file_is_small():
    assert I.MODEL_FILE.stat().st_size < 600 * 1024
