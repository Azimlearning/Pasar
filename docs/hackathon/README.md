# The story of Pasar

## April 2026: the hackathon

Pasar was our entry for **PutraHack 2026**, a 72-hour hackathon on food security run at Universiti Putra Malaysia. The online build window ran from 1 to 4 April 2026. We entered Domain 3, Community-Based Agriculture.

The team was **Gepuk Hackers**, two people: Fakhrul Azim and Nur Farah Ahmad Nazri.

The idea: farmers list surplus produce, buyers order over WhatsApp, and a machine learning model puts a flood and rain risk score on every listing. A high score tells a farmer to sell before the water comes, and tells a buyer to order before prices jump.

**The outcome:** we submitted it and took part. It did not place.

## What survived

The original code was lost. Two documents were left:

- [PRD.md](PRD.md): the product plan
- [lovable-prompt.md](lovable-prompt.md): the prompt for the first version of the buyer pages, with its colours, card layout and sample farms

## December 2026: the rebuild

This repository is a new build from those two documents. No line of it is the code we submitted, and it should not be read as what the judges saw.

| Planned in April | In this rebuild | Why |
|---|---|---|
| Buyer pages made in Lovable | Written by hand in Next.js, following the Lovable prompt | The Lovable project was lost with the code |
| Rain from OpenWeather, flood records from JPS, crop yields from DOSM | Rain and river flow from Open-Meteo and GloFAS | Free, needs no key, and covers both history and forecast |
| Risk model served by FastAPI on Render | The same model runs inside the Next.js app. The FastAPI service is in `ml/service` | Free hosts go to sleep, and a demo should open straight away |
| Firebase for accounts and listings | Optional. By default, listings stay in the visitor's browser | A public demo should not let strangers write to a shared database |
| Refresh every 6 hours by Cloud Function | Refresh every 6 hours through the app's cache. The Cloud Function is in `firebase/functions` | No server to keep running |

The statistics in the PRD were never checked against their sources, so the app and the main README do not repeat them.

## AI tools

PutraHack asked teams to declare their AI tools, and the rebuild keeps that habit. In April the plan listed Lovable, GitHub Copilot and Claude. The December rebuild was written with Claude Code.
