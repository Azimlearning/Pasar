"""FastAPI service for the risk score, the same model and data as the web app.

    uvicorn service.app:app --app-dir ml --port 8000

GET /health, GET /risk-scores, GET /risk-score?district=kota-bharu
Live inputs are fetched from Open-Meteo at most every 6 hours. If that fails,
the bundled fallback snapshot is served with source "fallback".
"""

import json
import sys
import threading
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import inference as I  # noqa: E402
import live  # noqa: E402

CACHE_SECONDS = 6 * 3600
RETRY_SECONDS = 300  # after a failure, try Open-Meteo again sooner

app = FastAPI(title="Pasar risk engine", version="1.0")
_model = I.load_model()
_lock = threading.Lock()
_cache = {"snapshot": None, "until": 0.0}


def fetch_live():
    """Replaced in tests."""
    return live.live_snapshot(_model)


def fallback():
    snap = json.loads(live.FALLBACK_FILE.read_text(encoding="utf-8"))
    snap["source"] = "fallback"
    return snap


def snapshot():
    with _lock:
        now = time.time()
        if _cache["snapshot"] is None or now >= _cache["until"]:
            try:
                _cache["snapshot"] = fetch_live()
                _cache["until"] = now + CACHE_SECONDS
            except Exception as err:  # any network or data problem: serve the bundled copy
                print(f"risk: using fallback, {err}", flush=True)
                _cache["snapshot"] = fallback()
                _cache["until"] = now + RETRY_SECONDS
        return _cache["snapshot"]


@app.get("/health")
def health():
    return {"status": "ok", "model": _model["createdAt"], "trees": len(_model["trees"]),
            "districts": len(_model["districts"])}


@app.get("/risk-scores")
def risk_scores():
    return snapshot()


@app.get("/risk-score")
def risk_score(district: str):
    snap = snapshot()
    if district not in snap["districts"]:
        raise HTTPException(status_code=404, detail=f"Unknown district '{district}'")
    return {"asOf": snap["asOf"], "source": snap["source"], **snap["districts"][district]}
