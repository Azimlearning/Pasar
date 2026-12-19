<div align="center">

<img src="docs/readme/logo.svg" width="140" alt="Pasar logo: Labu the pumpkin under a market-stall awning">

# Pasar

**Sell your harvest before the rain does.**<br>
A farm-to-buyer marketplace for Malaysia where every listing shows how likely floods and heavy rain are to disrupt supply from that district this week.

<p>
  <a href="https://pasar-putrahack.vercel.app"><img src="https://img.shields.io/badge/Live_demo-pasar--putrahack.vercel.app-1b6b3a?style=for-the-badge&logo=vercel&logoColor=white" alt="Live demo: pasar-putrahack.vercel.app"></a>
  <a href="https://youtu.be/3SeI48_8Tz8"><img src="https://img.shields.io/badge/Watch-1--minute_video-ff0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch the 1-minute video"></a>
  <img src="https://img.shields.io/badge/PutraHack_2026-Community_agriculture-e8a020?style=for-the-badge" alt="PutraHack 2026: Community agriculture">
  <img src="https://img.shields.io/badge/Risk_model-R%C2%B2_0.73_on_2023--25-27ae60?style=for-the-badge" alt="Risk model: R² 0.73 on 2023-25">
  <img src="https://img.shields.io/badge/Tests-218_passing-2ea44f?style=for-the-badge" alt="Tests 218 passing">
</p>

<sub>built with</sub>

<p>
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-20232a?style=flat&logo=react&logoColor=61dafb" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-06b6d4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
</p>

<p>
  <img src="https://img.shields.io/badge/Python_3.13-3776ab?style=flat&logo=python&logoColor=white" alt="Python 3.13">
  <img src="https://img.shields.io/badge/scikit--learn-f7931e?style=flat&logo=scikitlearn&logoColor=white" alt="scikit-learn">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=flat&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/Open--Meteo_%C2%B7_GloFAS-ff8800?style=flat" alt="Open-Meteo and GloFAS">
</p>

<p>
  <img src="https://img.shields.io/badge/Firebase_(optional)-dd2c00?style=flat&logo=firebase&logoColor=white" alt="Firebase (optional)">
  <img src="https://img.shields.io/badge/Vitest-6e9f18?style=flat&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/pytest-0a9edc?style=flat&logo=pytest&logoColor=white" alt="pytest">
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat&logo=vercel&logoColor=white" alt="Vercel">
</p>

<sub>PutraHack 2026 · Universiti Putra Malaysia, 1 to 4 April 2026 · Domain 3: Community-Based Agriculture · Team Gepuk Hackers</sub>

<p><a href="https://pasar-putrahack.vercel.app">Live demo</a> · <a href="https://youtu.be/3SeI48_8Tz8">Video</a> · <a href="#run-it-locally">Run it locally</a> · <a href="#measured-results">Results</a> · <a href="docs/hackathon/README.md">The hackathon story</a></p>

</div>

---

Small farmers in Malaysia lose harvests and income when floods cut roads or swamp fields, and buyers find out when the
produce stops coming. Pasar puts the two sides in one place: farmers list produce and take orders on WhatsApp, and every
listing carries a **Low, Medium or High** supply-risk badge for its district. The badge comes from a random forest that
reads the next 7 days of rain, recent rain and today's river level, and it explains each score in plain words. The rule it
keeps: say where every number comes from, and never present a student model as an official flood warning.

**Try it: [pasar-putrahack.vercel.app](https://pasar-putrahack.vercel.app)**. The forecasts and the risk model are real and live.
The farms are invented samples, and anything you add stays in your own browser. A short intro and a guided tour open on
the first visit, and the **Hosted demo** pill in the corner brings them back.

<p align="center">
  <a href="https://youtu.be/3SeI48_8Tz8"><img src="docs/readme/video.jpg" width="640" alt="Watch the 1-minute video of Pasar on YouTube"></a><br>
  <sub>Watch the 1-minute video on YouTube: the guided tour, the market, "Why this score", the November 2024 flood replay and the farmer view</sub>
</p>

> [!NOTE]
> Team Gepuk Hackers built Pasar for PutraHack 2026 in April 2026. We took part but did not place.
> [The hackathon story](docs/hackathon/README.md) has the plan we started from ([PRD](docs/hackathon/PRD.md),
> [Lovable prompt](docs/hackathon/lovable-prompt.md)) and how the app compares with it.

> [!WARNING]
> Pasar's score is a student model, not a flood warning. For official warnings use
> [Public InfoBanjir](https://publicinfobanjir.water.gov.my/) by JPS.

## Run it locally

Requirements: Node 20 or newer with npm. Python 3.13 only if you want to retrain the model. No keys are needed: the
weather data is free and keyless, and without Firebase settings the app keeps listings in the browser.

```bash
git clone https://github.com/Azimlearning/Pasar && cd Pasar
npm install
npm run dev                      # the app and its /api/risk route
```

Open <http://localhost:3000>. To build it the way the hosted demo is built, with the launcher labelled "Hosted demo":
`NEXT_PUBLIC_DEMO=1 npm run build && npm start`. The intro and tour run in both builds.

<details>
<summary>Retrain the model, run the Python service, or switch to Firebase</summary>

```bash
pip install -r ml/requirements.txt
python ml/fetch_data.py          # rain and river history from Open-Meteo, cached in ml/data/raw (about 28 MB)
python ml/train.py               # writes src/data/model.json and src/data/model-report.json
python ml/make_scenarios.py      # the three replayed weeks in src/data/scenarios/
python ml/live.py --fallback     # today's scores, saved as the offline fallback
uvicorn ml.service.app:app       # optional: the same model.json behind FastAPI (/risk-scores, /risk-score, /health)
```

Firebase is optional: copy `.env.example` to `.env.local` and fill in the four `NEXT_PUBLIC_FIREBASE_*` values, and the app
signs farmers in with Firebase Auth and saves listings to Firestore. [`firebase/README.md`](firebase/README.md) covers
the rules, the emulator and the scheduled function.

</details>

## What it does

| | |
|---|---|
| **Market** | Search and filter fresh produce by crop and state, sorted by freshest or cheapest. Each card shows the price, the stock and its district's risk badge. A supply alert names the districts at high risk this week. |
| **Order on WhatsApp** | There is no checkout. Pasar writes the order message and the buyer sends it to the farmer. Sample farms have no phone number, so the demo never messages a real person. |
| **Why this score** | Every listing and district explains its score: the river level against its own history, the 7-day rain forecast, recent rain and how often the river runs high in this month, each with the points it adds or takes away. |
| **Risk map** | All 24 districts on a map of Malaysia, coloured and shaped by risk (circle, diamond, triangle), with the 7-day rain chart and advice for buyers and farmers. |
| **Replay a real flood** | Go back to Kelantan and Terengganu in November 2024, Johor in March 2023 or a calm July week, and see what the model would have said 4 days before the rivers peaked. |
| **For farmers** | Register a farm or step in as the demo farmer, see this week's risk for your district, and list, change, pause or remove produce. High risk suggests selling early. |
| **Alerts** | Follow districts; the bell lists the ones that turn High. |
| **Can you trust it?** | A page with the model's results on years it never saw, the baselines it beats, and where it falls short. |

## Architecture

<p align="center">
  <img src="docs/readme/architecture.png" width="720" alt="Architecture: the Next.js app on Vercel calls Open-Meteo, scores each district with the exported random forest, and the browser stores listings; Python trains the model offline">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```text
flowchart TB
    subgraph browser["Browser"]
        pages["Pages: market, listing,<br/>risk map, farmers, model"]
        store["PasarStore<br/>localStorage, or Firebase"]
    end
    subgraph vercel["Vercel · Next.js"]
        route["/api/risk<br/>live, or a replayed week"]
        engine["src/lib/risk/engine.ts<br/>features → forest"]
        data[("src/data/model.json<br/>fallback · scenarios")]
    end
    meteo["Open-Meteo<br/>rain · GloFAS river flow"]
    train["ml/ · Python<br/>fetch → train → export"]
    pages --> route --> engine
    pages --> store
    engine --> data
    engine -- "cached 6 h" --> meteo
    train -- "writes" --> data
```

</details>

The model is trained once in Python and exported to JSON, so the TypeScript route and the FastAPI service score with the
same trees and give the same numbers (checked by running both at the same moment). If Open-Meteo cannot be reached, the
route serves the last saved snapshot and the page says it is not live.
The method is in [`ml/README.md`](ml/README.md).

## Measured results

All from `ml/train.py`, written to [`src/data/model-report.json`](src/data/model-report.json) and shown on the app's
**Can you trust it?** page. The model trains on 2013 to 2022 and is tested on 25,416 district-days in 2023 to 2025,
with a 30-day gap between the two. Settings were chosen on 2021 to 2022 before the test years were touched.

| Method (test years 2023 to 2025) | Average miss (points of 100) | R² | HIGH F1 | HIGH recall |
|---|---|---|---|---|
| **Random forest (Pasar)** | **9.86** | **0.734** | **0.69** | **0.62** |
| Linear model, same inputs | 11.40 | 0.669 | 0.54 | 0.40 |
| Persistence (river stays as today) | 14.27 | 0.377 | 0.55 | 0.41 |
| Month average for the district | 18.47 | 0.214 | 0.09 | 0.05 |

| Check | Result |
|---|---|
| Live scores use a rain **forecast**, not rain that fell | On 16,320 district-days in 2024 to 2025, the average miss rose from 9.55 to 11.48 and HIGH recall fell from 64% to 46% (persistence on the same days: 14.1). |
| Replay: Kelantan and Terengganu, 28 Nov 2024 | All 5 districts scored HIGH (93 to 96) four days before the peak; all 5 rivers reached HIGH. With the forecast issued that day: 87 to 92, still HIGH. |
| Replay: Johor, 27 Feb 2023 | **A miss.** Segamat 43, Batu Pahat 51 and Kota Tinggi 51 (MEDIUM), but all three rivers reached HIGH. |
| Replay: calm week, 22 Jul 2024 | All 24 districts LOW. |
| Weakest districts | Beaufort (R² 0.45) and Kota Belud (R² 0.50) in Sabah. |

## Honest limits

The score predicts river flow from a global flood model (GloFAS) at one 5 km cell per district, not flooding on the
ground: a small stream, a blocked drain or a tide can flood a farm while the main river is normal. It is better at rivers
already rising than at sudden floods from one very wet day, and it caught 62% of HIGH weeks on the test years. GloFAS's
own archived forecasts were not available, so Pasar is not compared with them. The farms, prices and farmers are invented,
and no farmer or buyer has used the app. Firebase mode passes its emulator tests but has not been run against a live
project. The figures quoted in the 2026 PRD about farmers and floods are not repeated here because we could not verify
them. The full list is on the app's [model page](https://pasar-putrahack.vercel.app/model) and in
[`ml/README.md`](ml/README.md).

## Tests

| What | Count | Command |
|---|---|---|
| Risk engine, route, report, UI logic, browser store, Firebase mapping | 201 | `npm test` |
| Model features, training leakage, inference, FastAPI service | 17 | `python -m pytest ml/tests -q` |
| Firestore rules and the Firebase store, on the local emulator (needs Java 25 or newer) | 41 | `npm run test:firebase:setup && npm run test:emulator` |
| Intro and tour in a real browser, laptop and phone | 19 steps, 6 chapters | `check_tour.py` from the onboarding skill |

## Deployment

The whole app runs on Vercel as one Next.js project (`pasar-demo`), built with `NEXT_PUBLIC_DEMO=1`. The pages are static,
and `/api/risk` runs as a function that fetches Open-Meteo at most every 6 hours. Nothing a visitor does is stored on a
server or costs money. Every push to `main` redeploys it. [`demo/README.md`](demo/README.md) has the decisions and the
deploy steps.

## Repository layout

```text
src/app/           pages, /api/risk, icons and the social card
src/components/    UI, the map, Labu the mascot, crop art, the onboarding config
src/lib/risk/      features, the forest, the engine, advice, Open-Meteo client
src/lib/store/     PasarStore: browser (default) and Firebase adapters
src/data/          districts, map outlines, model.json, model-report.json, scenarios, sample listings
ml/                data fetch, training, scenarios, live scoring, FastAPI service, pytest
firebase/          Firestore rules and indexes, the scheduled function, emulator config
public/onboarding/ intro and tour engine (ob-tour.js) and Pasar's theme
tests/             Vitest suites: risk, ui, firebase
docs/hackathon/    the PutraHack story, the PRD and the original Lovable prompt
demo/              how the hosted demo is built and deployed
docs/readme/       logo, screenshots and photos for this README
```

## Documentation

| Doc | What's in it |
|---|---|
| [`docs/hackathon/README.md`](docs/hackathon/README.md) | PutraHack 2026: the team, what we submitted, the result, and how the app compares with the plan |
| [`docs/hackathon/PRD.md`](docs/hackathon/PRD.md) | The product requirements document from April 2026 |
| [`ml/README.md`](ml/README.md) | Data, target, features, training, results, limits and how to rerun |
| [`firebase/README.md`](firebase/README.md) | The optional Firebase backend: data model, rules, emulator, function |
| [`demo/README.md`](demo/README.md) | The hosted demo: what is real, the tour chapters, deploy steps |

## Screens

<table>
  <tr>
    <td width="50%"><img src="docs/readme/market.jpg" alt="Market page with search, crop filters, a supply alert and listing cards with risk badges"><br><sub><b>Market.</b> Every listing carries its district's risk badge; the alert names this week's high-risk districts.</sub></td>
    <td width="50%"><img src="docs/readme/listing.jpg" alt="A tomato listing with its risk score explained and a 7-day rain chart"><br><sub><b>A listing.</b> Why the score is what it is, and the rain to come.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/risk-live.jpg" alt="Risk map of Malaysia with 24 districts marked by risk"><br><sub><b>Risk map, live.</b> 24 districts scored from today's forecast and river levels.</sub></td>
    <td width="50%"><img src="docs/readme/risk-replay.jpg" alt="Risk map replaying the November 2024 Kelantan and Terengganu floods"><br><sub><b>Replay a real flood.</b> November 2024, four days before the rivers peaked.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/farmer.jpg" alt="Farmer dashboard showing high flood risk for Kota Bharu and the farmer's listings"><br><sub><b>For farmers.</b> This week's risk for your district, and your listings.</sub></td>
    <td width="50%"><img src="docs/readme/model.jpg" alt="Model page comparing the random forest with baselines on 2023 to 2025"><br><sub><b>Can you trust it?</b> Results on unseen years, and where it falls short.</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/readme/phone-market.jpg" width="260" alt="Market page on a phone"><br><sub><b>On a phone.</b> The market.</sub></td>
    <td width="50%" align="center"><img src="docs/readme/phone-risk.jpg" width="260" alt="Risk map on a phone"><br><sub><b>On a phone.</b> The risk map.</sub></td>
  </tr>
</table>

## Team: Gepuk Hackers

<table>
  <tr>
    <td align="center" width="50%"><a href="https://github.com/Azimlearning"><img src="docs/readme/azim.png" width="140" alt="Fakhrul Azim"></a><br><b>Fakhrul Azim</b><br><sub><a href="https://github.com/Azimlearning">@Azimlearning</a></sub></td>
    <td align="center" width="50%"><a href="https://github.com/farahjayy"><img src="docs/readme/farah.png" width="140" alt="Nur Farah Ahmad Nazri"></a><br><b>Nur Farah Ahmad Nazri</b><br><sub><a href="https://github.com/farahjayy">@farahjayy</a></sub></td>
  </tr>
</table>

Weather and river data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), including GloFAS river discharge.
District boundaries: [DOSM](https://github.com/dosm-malaysia/data-open).

## Licence

No open-source licence has been chosen yet, so all rights are reserved: © 2026 Fakhrul Azim and Nur Farah Ahmad Nazri.
