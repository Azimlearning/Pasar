# Pasar

> The original PRD, written on 3 April 2026 during the hackathon and kept as it was. Its statistics were never checked against their sources, and the rebuild differs from it in places: see [the project story](README.md).

Product Requirements Document

Farmer-to-Consumer Marketplace with ML Supply Risk Intelligence

PutraHack 2026  |  April 1–4, 2026  |  Domain 3: Community-Based Agriculture

### Document Information

| Field | Value |
|---|---|
| Product Name | Pasar |
| Version | 1.0 — Hackathon Submission |
| Competition | PutraHack 2026 — Universiti Putra Malaysia |
| Theme Domain | Domain 3: Community-Based Agriculture |
| Team Size | 2 people (Frontend/Fullstack + Backend/ML) |
| Document Date | April 2026 |
| Status | Final — Pre-build PRD |

## 1. Executive Summary

Pasar is a hyperlocal farmer-to-consumer direct marketplace where the core differentiator is an ML-powered supply risk engine. Farmers list surplus produce at fair prices and receive flood and weather-driven supply risk alerts for their region. Buyers browse local listings and see real-time risk badges that signal potential supply disruptions — creating urgency-driven demand exactly when farmers need to liquidate stock before a weather event.

The product directly addresses three documented Malaysian agricultural crises: up to 50% of fruits and vegetables are lost in the supply chain before reaching consumers (KPKM 2025), smallholder farmers are systematically exploited by middlemen who distort market prices, and B40 households bear the brunt of sudden price spikes caused by climate events that were never flagged in advance.

## 2. Problem Statement

### 2.1 The Core Problem

Malaysian smallholder farmers (80% operate plots under 1 hectare, average age 60) have no digital infrastructure to sell directly to consumers during the critical window before a flood or weather event. They are forced to sell through middlemen at suppressed prices, or watch their produce rot in fields already threatened by rising water. Simultaneously, B40 urban consumers — who spend over 33% of income on food — have no advance warning of supply disruptions that will spike prices in their local markets within days.

### 2.2 Supporting Evidence

- 20–50% of Malaysian fruits and vegetables are lost in the supply chain due to improper handling and distribution inefficiencies (KPKM Draft NFSB 2030, Sept 2025)
- Smallholder economic sustainability is heavily impaired by exploitative middlemen who distort market prices
- The 2023 Kedah/Johor floods slashed rice yields by up to 40% — farmers had no forewarning system
- Malaysia's food prices rose 8.9% in 2023; B40 households have no mechanism to pre-empt supply shocks
- Over 60% of Malaysia's staple goods are imported — domestic supply disruptions have outsized impact

## 3. Solution Overview

Pasar creates a two-sided marketplace with an ML risk engine at its core. The farmer is the primary user and the most critical party to design for. The buyer experience is intentionally simple — browse, see risk context, contact via WhatsApp.

### 3.1 Farmer Flow

- Register with farm location (Malaysian district/mukim)
- List surplus produce: crop type, quantity, price per unit, pickup availability
- Receive a supply risk alert on their dashboard: LOW / MEDIUM / HIGH for their district
- Risk alert includes a plain-language recommended action: 'High flood risk detected for Kedah this week. Consider listing your produce now to secure buyers before the event.'
- All buyers who have saved produce from that district are notified of the risk badge update

### 3.2 Buyer Flow

- Browse listings filtered by region or produce type — no account required
- Each listing shows a risk badge (LOW / MEDIUM / HIGH) and a freshness indicator
- Buyers see a supply disruption banner when a HIGH risk alert is active for a region they follow
- Tap 'Order via WhatsApp' — opens a pre-filled WhatsApp message to the farmer with listing details
- No checkout, no payment processing, no in-app messaging — intentional scope discipline

### 3.3 ML Risk Engine

The risk engine is the core technical differentiator. It runs on a lightweight regression or random forest model trained on historical data and refreshed every 6 hours via a Firebase Cloud Function calling a Python FastAPI endpoint.

- Inputs: 7-day rainfall forecast (OpenWeather API), historical flood frequency per district (JPS data), current soil moisture proxy (derived from recent rainfall accumulation)
- Output: Risk score 0–100 per Malaysian district, bucketed into LOW (0–33), MEDIUM (34–66), HIGH (67–100)
- Training data: DOSM historical crop yield data cross-referenced with JPS historical flood records (2018–2023)
- Model: sklearn RandomForestRegressor or LinearRegression — explainable, fast to train, deployable in <50MB
- Served as: Python FastAPI endpoint on Render or Railway free tier

## 4. Competitive Advantages & Moat

### 4.1 Data Network Effects

Unlike a generic marketplace that simply connects buyers and sellers, Pasar is event-driven. As the ML model ingests more weather data and tracks more localised harvest outcomes over time, predictive alerts become more accurate. More accurate alerts attract more buyers; more buyers mean faster emergency liquidation for farmers. This creates a compounding flywheel that competitors cannot replicate by building a basic listing app.

### 4.2 Urgency-Driven Liquidity

Pasar solves the cold-start problem inherent to new marketplaces. Buyers are not casually browsing — they are compelled to act by ML-driven alerts signalling that supply from a specific region may be disrupted. This guarantees high conversion rates during critical windows, which is precisely when farmers need to sell most urgently.

### 4.3 ESG and Grant Positioning

Because the core mechanic directly tackles food waste, climate resilience, and rural economic equity, Pasar is naturally positioned to secure government grants (e.g., KPKM digital agriculture initiatives), NGO funding, and ESG investment. The platform is climate-tech infrastructure, not another e-commerce play. This is a direct line to the commercial viability criterion in the Grand Finale rubric.

## 5. Feature Scope

Features are classified using MoSCoW prioritisation relative to the 72-hour hackathon build window.

| Feature | Description | Priority | Owner |
|---|---|---|---|
| Farmer registration | Email/password auth with farm name and district location stored in Firestore | MUST | P2 Backend |
| Buyer browsing | Read-only listing feed filterable by region/crop — no account required | MUST | P1 Frontend |
| Produce listing CRUD | Farmer creates, edits, deletes listings with crop, qty, price, pickup info | MUST | P1 + P2 |
| ML risk score API | FastAPI endpoint returning district risk score 0–100 from trained sklearn model | MUST | P2 ML |
| Risk badge on listings | LOW/MED/HIGH badge displayed on every listing card for buyers | MUST | P1 Frontend |
| Farmer risk dashboard | Risk panel on farmer dashboard showing current score + recommended action text | MUST | P1 Frontend |
| WhatsApp redirect | Pre-filled WhatsApp link on each listing — opens wa.me with crop + quantity pre-loaded | MUST | P1 Frontend |
| Risk score refresh | Firebase Cloud Function calls ML API every 6 hours, updates Firestore risk scores | MUST | P2 Backend |
| Lovable scaffolding | Lovable used to scaffold buyer marketplace UI — satisfies mandatory tool requirement | MUST | P1 Frontend |
| Supply disruption banner | Banner on buyer feed when HIGH risk is active for any followed region | SHOULD | P1 Frontend |
| Region filter for buyers | Buyers can filter listings by Malaysian state/district | SHOULD | P1 Frontend |
| Listing photos | Farmer can upload a photo of produce (Firebase Storage) | COULD | P1 Frontend |
| In-app notifications | Alert popup when farmer's district risk level changes | COULD | P2 Backend |
| Farmer analytics | Dashboard showing listing views and WhatsApp taps | WON'T | — |
| In-app payments | Any form of checkout or payment processing | WON'T | — |
| Admin panel | Back-office tools for moderation | WON'T | — |

## 6. Technical Architecture

### 6.1 Stack Overview

- Frontend: Next.js 14 + Tailwind CSS — Lovable used for buyer marketplace scaffolding, customised on top
- Auth & Database: Firebase Auth (email/password, farmer role only) + Firebase Firestore
- Backend Functions: Firebase Cloud Functions — listing CRUD, risk score refresh scheduler
- ML Model: Python sklearn (RandomForestRegressor) trained locally, served via FastAPI
- ML Hosting: Render or Railway free tier — single /risk-score endpoint
- Weather Data: OpenWeather API — 7-day forecast per GPS coordinate
- File Storage: Firebase Storage (optional produce photos)
- Buyer Contact: WhatsApp wa.me deep link with pre-filled message
- Frontend Deploy: Vercel (free tier) — required for Grand Finale live deployment link

### 6.2 ML Data Sources (Download Before April 1)

- DOSM crop yield data by district: data.gov.my — search 'agricultural production by state'
- JPS historical flood records: water.jps.gov.my — download district-level flood frequency CSV
- OpenWeather historical precipitation: openweathermap.org/history — for model training features
- MADA paddy yield reports: mada.gov.my — supplementary paddy-specific yield data for Kedah/Perlis

### 6.3 Firestore Data Model

- users/{uid} — { name, email, role: 'farmer'|'buyer', farmName, district, createdAt }
- listings/{listingId} — { farmerId, cropType, quantity, unit, pricePerUnit, district, pickupInfo, whatsapp, riskScore, riskLevel, active, createdAt }
- riskScores/{district} — { score, level, lastUpdated, forecast7d }

## 7. 72-Hour Sprint Plan

Coding clock starts April 1 at 11:00 AM. Submission deadline is April 4 at 11:59 PM. All times in MYT (GMT+8). Target early submission by April 4 at 6:00 PM.

| Phase | Time Block | Person 1 (Frontend) | Person 2 (Backend + ML) |
|---|---|---|---|
| Phase 1 Setup | Apr 1, 11AM–3PM (4h) | Scaffold Next.js project, connect Firebase, set up Firestore collections, deploy skeleton to Vercel | Firebase Auth setup, Firestore rules, Cloud Functions init, download all ML training data CSVs, set up OpenWeather API key |
| Phase 1 Setup | Apr 1, 3PM–7PM (4h) | Build buyer listing feed (Lovable scaffold), listing card component with risk badge placeholder, region filter | Train ML model on DOSM + JPS data locally, validate accuracy, export model file |
| Phase 2 Core Build | Apr 1, 7PM–12AM (5h) | Farmer auth flow (register/login), produce listing form, farmer dashboard shell | FastAPI endpoint serving /risk-score, deploy to Render, test with Postman |
| Phase 2 Core Build | Apr 2, 8AM–1PM (5h) | Connect listing form to Firestore, listing CRUD working end-to-end, farmer dashboard risk panel | Firebase Cloud Function calling ML API every 6h, writing risk scores back to Firestore riskScores collection |
| Phase 2 Core Build | Apr 2, 1PM–7PM (6h) | Risk badge displaying real risk scores from Firestore on buyer listing cards, WhatsApp redirect button with pre-filled message | OpenWeather API integration — pull 7-day rainfall forecast per district, feed into ML risk calculation |
| Phase 2 Core Build | Apr 2, 7PM–11PM (4h) | Supply disruption banner on buyer feed when HIGH risk active, polish listing card UI | End-to-end integration test: weather data in -> model -> Firestore -> UI badge update |
| Phase 3 Polish | Apr 3, 9AM–3PM (6h) | Responsive design pass, mobile optimisation, Lovable integration verified and prominent in UI, optional produce photo upload | README.md first draft, API error handling and fallback for when ML endpoint is slow |
| Phase 3 Polish | Apr 3, 3PM–9PM (6h) | Full user flow QA: register farmer, list produce, view as buyer, check risk badge, tap WhatsApp | GitHub repo cleanup, comprehensive README with setup guide, tech stack list, future roadmap section |
| Phase 4 Submission | Apr 4, 9AM–2PM (5h) | Record 5-min pitch video — problem, solution, tech overview with Lovable demo, live prototype demo, impact | Final GitHub push, verify all public URLs are accessible, Vercel deployment live check |
| Phase 4 Submission | Apr 4, 2PM–6PM (4h) | Build 12-slide pitch deck PDF, AI tool disclosure slide, submit all 3 artifacts before 6PM buffer | Final deployment verification, all links public, Firestore rules set correctly for read access |

## 8. Rubric Alignment Strategy

### Preliminary Round (Target: Top 20)

- Technical Feasibility (30%): Working prototype with full farmer listing flow, buyer browse, risk badge from live ML model. All core features are MUST-haves that will be complete.
- Creativity & Innovation (25%): ML-driven supply risk alert as a marketplace feature is novel — no existing Malaysian platform combines weather-driven predictive alerts with a direct farmer marketplace.
- Impact (20%): Directly addresses KPKM-documented 50% produce loss in supply chain and exploitative middlemen. Cite real DOSM/KPKM statistics in video.
- Scalability (15%): Firebase + Vercel scales horizontally. ML model retrains as more district yield data accumulates. Data network effects create a moat.
- Presentation (10%): 5-min video: problem stat → solution demo → live prototype → impact numbers. Clean, direct.

### Grand Finale (If Selected)

- Technical Excellence (30%): Judge will inspect GitHub repo. Ensure clean component structure, Firestore security rules, documented ML model with accuracy metrics in README.
- Innovation & Market Edge (25%): Emphasise the data flywheel — the moat competitors cannot replicate. Compare against generic marketplaces.
- Impact & Validation (25%): Quantify: '50% supply chain loss rate addressed, 80% of farmers are smallholders with no digital channel, B40 households spend 33% of income on food.' These are real cited numbers.
- Commercial Viability (15%): Revenue model: freemium (free for first 5 listings/month, RM9.90/month for unlimited), B2B API tier for supermarket chains wanting supply risk alerts. ESG grant pathway.
- Grand Pitching (5%): Lead with the human story — a Kedah paddy farmer watching a flood warning and being able to sell before losing everything. Then the data. Then the model.

## 9. AI Tool Disclosure (Required by PutraHack Rules)

Per PutraHack 2026 rules, all AI tools used must be declared in the pitch deck. The following tools are used in this project:

- Lovable — Official mandatory partner platform. Used to scaffold and rapidly generate the buyer-facing marketplace UI (listing cards, region filter, supply disruption banner). Verifiable functional integration in the frontend codebase.
- GitHub Copilot — Inline code completion for Next.js components, Firebase Cloud Function boilerplate, and FastAPI endpoint scaffolding.
- Claude — Architectural planning, PRD generation, and Lovable prompt engineering.
- OpenWeather API — External data source providing 7-day rainfall forecast used as ML model input features. Not an AI tool but disclosed for transparency.

Note: No end-to-end autonomous AI code generation tools (e.g., Devin) are used. All architectural decisions, database design, ML model selection, and integration logic are human-authored.

## 10. Definition of Done (Submission Checklist)

- Farmer can register, log in, and create a produce listing with crop type, quantity, price, district, and WhatsApp number
- Buyer can browse all listings without an account, filtered by region
- Each listing card displays a risk badge (LOW / MEDIUM / HIGH) pulled from live Firestore data
- Farmer dashboard displays current supply risk level for their district with recommended action text
- WhatsApp redirect button opens wa.me with pre-filled message containing listing details
- ML FastAPI endpoint returns a risk score for any Malaysian district when called
- Firebase Cloud Function refreshes risk scores from ML API every 6 hours
- Lovable is verifiably used in the buyer marketplace UI (not just mentioned)
- Vercel deployment is live and publicly accessible
- GitHub repository is public with comprehensive README (setup guide, tech stack, future roadmap)
- 5-minute pitch video uploaded to YouTube as Public or Unlisted
- 12-slide pitch deck exported as PDF with AI tool disclosure slide
- All three submission artifacts submitted before April 4 at 11:59 PM

— End of Document —
