# Pasar risk engine

A 0-100 supply risk score for 24 Malaysian farming districts, from the 7-day rain
forecast, recent rain and the river's own flood history. LOW 0-33, MEDIUM 34-66,
HIGH 67-100. One random forest, exported to `src/data/model.json`, runs in both the
Next.js app (`src/lib/risk`) and the FastAPI service (`ml/service`).

## What the score means

For day t, the score is the highest river flow expected on days t+1 to t+7,
placed in that river's own history (2013-2022) and mapped so that:

| flow above this share of past days | score |
| --- | --- |
| 80% | 34 (MEDIUM starts) |
| 95% | 67 (HIGH starts) |
| the highest on record | 100 |

So HIGH means the river is expected to run higher than it does on 95% of days.
The bucket edges were fixed before training.

## Data

All from [Open-Meteo](https://open-meteo.com) (free, no key, CC BY 4.0). The PRD's
JPS and DOSM files and the OpenWeather key were lost with the original code.

- Daily rain at each district centre, 2013-2025 (historical weather API).
- Daily river flow, 2013-2025, from GloFAS via the flood API. GloFAS cells are
  about 5 km wide, so `fetch_data.py rivers` probes every cell within 15 km of each
  district and keeps the one with the largest mean flow (`riverLat`/`riverLon` in
  `src/data/districts.json`).
- Rain forecasts as issued, 2024-2025 (previous runs API), only to measure how
  much worse the model does on forecast rain than on rain that fell.

Raw answers are cached in `ml/data/raw/` (git-ignored, about 30 MB) and never
fetched twice.

## Features

All can be computed live from two Open-Meteo calls:

| driver on the score card | features |
| --- | --- |
| Rain forecast for the next 7 days | rain next 7 days, next 3 days, wettest day, next 7 days against the local average |
| Rain in the past 30 days (soil wetness) | rain past 3, 7, 14, 30 days, past 30 days against the local average |
| River level today | today's flow percentile, change over 3 days |
| Flood history for this month | share of HIGH weeks in this month in 2013-2022, river size |

Percentiles, rain averages and monthly shares come from training years only.

## Method

- Random forest, 40 trees, at most 256 leaves each (452 KB as JSON).
- Settings chosen on a validation split (train 2013-2020, validate 2021-2022,
  statistics recomputed from 2013-2020 only). The test years were not used.
- Final model trained on 2013-2022, tested on 2023-2025 with a 30-day gap.
- Explanations are Saabas path contributions: base + contributions = score.
  Contributions are grouped into the 4 drivers and rounded so that the whole
  numbers still add up.
- Every reported number is computed with the exported JSON model, the one the
  app runs, not with the scikit-learn object.

## Results

Full numbers in `src/data/model-report.json` (shown on the site). Test years
2023-2025, 25,416 district-days, scored with observed rain:

| method | MAE (points) | R2 | HIGH precision / recall / F1 | MEDIUM+ F1 |
| --- | --- | --- | --- | --- |
| Random forest (Pasar) | 9.86 | 0.734 | 0.80 / 0.62 / 0.69 | 0.83 |
| Linear model, same inputs | 11.40 | 0.669 | 0.81 / 0.40 / 0.54 | 0.81 |
| Persistence (river stays as today) | 14.27 | 0.377 | 0.84 / 0.41 / 0.55 | 0.71 |
| Month average | 18.47 | 0.214 | 0.54 / 0.05 / 0.09 | 0.66 |

With the rain forecast issued on the day (previous runs archive, 16,320
district-days in 2024-2025) the forest's MAE rises from 9.55 to 11.48 and HIGH
recall falls from 64% to 46%. Persistence on the same days: MAE 14.1.

Today's river level carries most of the weight (55% of importance), then the rain
forecast against the local average (27%). Weakest districts: Beaufort and Kota
Belud in Sabah (R2 about 0.5).

Replays (test years, observed rain, 4 days before the peak):
- Kelantan and Terengganu, 28 Nov 2024: all 5 districts HIGH (93-96), and all
  reached HIGH. The rivers were already high that day. With the forecast of the
  day: 87-92, still HIGH.
- Johor, 27 Feb 2023: Segamat, Batu Pahat and Kota Tinggi MEDIUM (43-51), but all
  three reached HIGH. A miss: the rivers were low and the flood came from one very
  wet day.
- Calm week, 22 Jul 2024: all 24 districts LOW.

## Rerun

```bash
pip install -r ml/requirements.txt
python ml/fetch_data.py rivers   # only if districts change
python ml/fetch_data.py rain
python ml/fetch_data.py flow
python ml/fetch_data.py runs     # slow; optional, for the forecast-rain check
python ml/train.py               # model.json, model-report.json, test fixtures
python ml/make_scenarios.py      # replays and scenarioData.ts
python ml/live.py --fallback     # today's snapshot as the bundled fallback
python -m pytest ml/tests -q
npx vitest run tests/risk
uvicorn service.app:app --app-dir ml --port 8000
```

## Limits

- It predicts flow in one GloFAS river cell, not flooding on a given farm.
- Rain is read at a single point per district; large rivers respond to rain far
  upstream.
- Trained on rain that fell; live scores use a forecast, which is less accurate
  (measured below).
- GloFAS's own archived forecasts were not available, so there is no comparison
  with them.
