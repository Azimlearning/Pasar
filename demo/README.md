# The hosted demo

**URL: <https://pasar-putrahack.vercel.app>** (Vercel project `pasar-demo`; the name `pasar-demo.vercel.app` belongs to another team, so the project uses this domain).

## What is real and what is not

| Part | In the hosted demo |
|---|---|
| Weather and river data | **Real and live.** `/api/risk` fetches Open-Meteo's rain forecast and GloFAS river flow, cached for 6 hours. |
| Risk scores | **Real.** The random forest in `src/data/model.json` scores every district on the server, the same way it does locally. |
| Replayed weeks | **Real past data.** Three weeks (Nov 2024, Mar 2023, Jul 2024) scored from archived rain and river records, stored in `src/data/scenarios/`. |
| Farms, farmers, prices | **Invented samples.** No phone numbers, so "Order on WhatsApp" never reaches a real person. |
| Your listings, farm and follows | **Stay in your browser** (localStorage). Nothing is sent to a server. |
| Firebase | **Not used.** The adapter is in the repo and is chosen only when the four `NEXT_PUBLIC_FIREBASE_*` variables are set. |

If Open-Meteo cannot be reached, the route serves `src/data/fallback.json` (the last saved scores) and the page says the
scores are not live.

## Decisions

- **The whole app is hosted, not a replay.** The model is small enough (452 KB of JSON) to run inside the Next.js route,
  and the data is free and keyless, so nothing needed recording. The only part left out is a shared database: a public
  Firestore would let strangers write to it, so the hosted build keeps listings in each visitor's browser.
- **One flag, `NEXT_PUBLIC_DEMO=1`**, set on the Vercel project only. It changes the launcher's name to "Hosted demo" and
  the intro's wording. Everything else is the same build you get from `npm run build`.
- **The intro and tour run in every build** (azimskill onboarding v2, `public/onboarding/ob-tour.js`), per browser
  (user id `visitor`, storage key `pasar.v1.*`). The intro opens on the first visit to any page. The launcher pill in the
  corner holds the checklist, "Tour this page", "Take the full tour" and "Show the intro again"; anyone can replay it.
- **Scroll fix in our copy of the engine:** when a step's target is more than a screen away, the page jumps instead of
  scrolling smoothly, so the spotlight lands with the page.

## The tour

Three intro slides (what Pasar is, the risk badge, what is real), then six chapters, 19 steps. Each chapter opens its page.

| Chapter | Page | Steps |
|---|---|---|
| Find produce | `/` | search and filters, a listing, the risk badge, the supply alert, order on WhatsApp |
| One listing | `/listing/tomato-pak-hamid` | why this score, two weeks of rain, follow a district |
| Risk map | `/risk` | the map, a district's detail, replay a real flood, your alerts |
| For farmers | `/farmers` | press "Try it as a demo farmer", your district's risk, list your produce, your listings |
| Can you trust it? | `/model` | results on unseen years, what it cannot do |
| About Pasar | `/about` | why Pasar exists |

Checked on 19 December 2026 with the onboarding skill's `check_tour.py` and the live-demo skill's `check_live.py`, at
1440 × 900 and 390 × 844: every step found its target, every page was opened, the intro does not come back after a reload,
and the launcher replays it. The other 21 listing pages use the same template as the one the tour opens.

## Build and deploy

The Vercel project is connected to this GitHub repository: **every push to `main` deploys to production**, and other
branches and pull requests get preview URLs. `NEXT_PUBLIC_DEMO=1` is set for both. By hand:

```bash
NEXT_PUBLIC_DEMO=1 npm run build && npx next start -p 3010    # the hosted build, locally

vercel link --yes --project pasar-demo        # vercel.json pins the framework to Next.js
vercel env add NEXT_PUBLIC_DEMO production --value 1
vercel deploy --target=preview                               # check it first
vercel deploy --prod
```

`.vercelignore` keeps `.env*`, `ml/data`, Python caches, Firebase function builds and any key files out of the upload.
To refresh the model or the fallback, rerun the scripts in [`ml/README.md`](../ml/README.md), commit `src/data/`, and
deploy again.
