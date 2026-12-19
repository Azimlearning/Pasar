# Pasar — Lovable Prompt

> The original prompt from the hackathon, kept as it was. The app follows its pages, colours and wording, but is written in Next.js rather than Lovable: see [the project story](README.md).

> Copy and paste the prompt below directly into Lovable to scaffold the buyer-facing marketplace. This covers the buyer experience only. The farmer dashboard and ML integration will be built separately in Next.js and connected via Firebase.

---

## Prompt to paste into Lovable

```
Build a web app called "Pasar" — a hyperlocal farmer-to-consumer marketplace in Malaysia. 
Design the buyer-facing experience only. The app should feel clean, modern, and approachable — 
think a mobile-first marketplace with a warm, earthy Malaysian palette (deep greens, warm ambers, 
clean whites). No dark mode needed.

---

### Pages to build:

**1. Home / Marketplace Feed (/)**
- A header with the "Pasar" logo (stylised text, no icon needed), tagline: "Fresh from the farm. Direct to you."
- A search bar to search by produce name
- A region filter dropdown with Malaysian states: Kedah, Kelantan, Terengganu, Pahang, Perak, Selangor, Johor, Sabah, Sarawak, and "All Regions"
- A grid of listing cards (2 columns on mobile, 3 on desktop)
- A "Supply Alert Banner" at the top of the feed — shown only when a HIGH risk is active. 
  Style: amber/orange background, warning icon, text: "Supply disruption alert: Kedah farms may be affected by flooding this week. Stock up now."

**2. Listing Card Component**
Each card shows:
- Produce photo placeholder (a soft green rectangle with a leaf icon if no photo)
- Crop name (e.g., "Tomatoes") — bold, 16px
- Farm name and district (e.g., "Ladang Pak Hamid · Kedah") — muted, 13px
- Price per unit (e.g., "RM 3.50 / kg") — prominent, green color
- Quantity available (e.g., "Available: 50 kg")
- A RISK BADGE in the top-right corner of the card:
  - LOW: small green pill, "LOW RISK"
  - MEDIUM: small amber pill, "MED RISK"  
  - HIGH: small red pill, "HIGH RISK" with a subtle pulse animation
- A "Order via WhatsApp" button at the bottom — green, full width of card, WhatsApp icon on left

**3. Listing Detail Page (/listing/[id])**
- Full produce photo (or placeholder)
- Crop name, farm name, district
- Price and quantity
- Risk badge (larger version) with a plain-language explanation below it:
  - LOW: "No weather disruptions forecast for this region."
  - MEDIUM: "Some rainfall forecast this week. Consider ordering soon."
  - HIGH: "Flood risk detected for this region. Farmer may need to sell urgently — prices are fair now."
- Pickup information section: shows the farmer's stated pickup method/location
- "Order via WhatsApp" CTA button — large, prominent, green
- A "About this farm" section with farm name, district, and a simple map placeholder

**4. About Page (/about)**
- Simple page explaining Pasar's mission in 2–3 paragraphs
- Section: "Why Pasar?" with 3 feature highlights in card format:
  1. "Direct from farmer" — no middlemen, fair prices
  2. "Supply risk intelligence" — ML-powered alerts before disruptions hit
  3. "WhatsApp-native" — order the way Malaysians already do

---

### Design system:
- Primary color: #1B6B3A (deep forest green)
- Accent: #E8A020 (warm amber — used for MEDIUM risk and alert banners)
- Danger: #C0392B (used for HIGH risk badge)
- Success: #27AE60 (used for LOW risk badge and primary buttons)
- Background: #FAFAF7 (off-white, slightly warm)
- Card background: #FFFFFF with 1px border #E5E5E0
- Font: Inter or system-ui
- Border radius: 12px on cards, 8px on buttons and badges
- Mobile-first, fully responsive

---

### Interactions:
- Clicking a listing card navigates to the listing detail page
- The "Order via WhatsApp" button on any listing opens: 
  wa.me/60XXXXXXXXXX?text=Hi%2C%20I%27d%20like%20to%20order%20[QUANTITY]%20of%20[CROP]%20from%20your%20Pasar%20listing.
  Use placeholder phone and crop values in the prototype.
- The region filter dropdown filters the listing grid in real-time
- The supply alert banner can be dismissed with an X button

---

### Sample data to use (hardcode for prototype):
Listing 1: Tomatoes, Ladang Pak Hamid, Kedah, RM 3.50/kg, 50 kg available, HIGH RISK
Listing 2: Chillies, Kebun Siti, Selangor, RM 8.00/kg, 20 kg available, LOW RISK
Listing 3: Sweet Corn, Ladang Jaya, Pahang, RM 2.00/cob, 200 units available, MEDIUM RISK
Listing 4: Kangkung, Kebun Razif, Perak, RM 1.50/bunch, 80 bunches available, LOW RISK
Listing 5: Banana (Berangan), Ladang Norzaini, Kelantan, RM 5.00/kg, 30 kg available, HIGH RISK
Listing 6: Brinjal, Kebun Ah Kow, Johor, RM 4.00/kg, 15 kg available, LOW RISK

Show the Supply Alert Banner since two listings are HIGH RISK (Kedah and Kelantan).

---

### What NOT to build:
- No login or registration pages (this is buyer-side only, no auth needed)
- No shopping cart or checkout
- No payment processing
- No admin panel
- No dark mode
```

---

## After Lovable generates the scaffold

Once Lovable produces the code, do the following before integrating into your Next.js project:

1. **Export the code** from Lovable (or copy component files directly).
2. **Replace hardcoded listing data** with a Firestore `getDocs` call on the `listings` collection.
3. **Replace hardcoded risk badge** with the `riskLevel` field from each Firestore listing document (populated by the Cloud Function).
4. **Replace the WhatsApp link** with a dynamic `wa.me/${listing.whatsapp}?text=...` using the farmer's actual WhatsApp number stored in Firestore.
5. **Wire the Supply Alert Banner** to show only when any `riskScores` document in Firestore has `level === 'HIGH'` for a region that has active listings.
6. **Keep the Lovable scaffold visually intact** — judges will verify verifiable Lovable integration. Don't restyle it so heavily that the origin is unrecognisable.

---

## AI Tool Disclosure (for your pitch deck slide)

> "The buyer-facing marketplace UI was scaffolded using **Lovable** (official PutraHack partner platform), which generated the listing feed, listing card components, risk badge system, supply alert banner, and listing detail page. The Lovable output was then integrated with our Firebase Firestore backend and ML risk score API, replacing all static placeholder data with live data sources."
