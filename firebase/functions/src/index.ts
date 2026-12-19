import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { logger } from "firebase-functions/v2";
import { defineString } from "firebase-functions/params";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { parseSnapshot, planWrites } from "./riskMapping.js";

initializeApp();

// The app's /api/risk address, for example https://your-app.vercel.app/api/risk
const riskApiUrl = defineString("RISK_API_URL");

/** Every 6 hours: read the app's risk snapshot and copy it into riskScores/{districtId}. */
export const refreshRiskScores = onSchedule(
  { schedule: "every 6 hours", timeZone: "Asia/Kuala_Lumpur", retryCount: 2, timeoutSeconds: 120, region: "asia-southeast1" },
  async () => {
    const response = await fetch(riskApiUrl.value(), { signal: AbortSignal.timeout(60_000) });
    if (!response.ok) throw new Error(`Risk API answered ${response.status}.`);
    const snapshot = parseSnapshot(await response.json());

    const db = getFirestore();
    const col = db.collection("riskScores");
    const stored = new Map<string, Date>();
    if (snapshot.source === "fallback") {
      const existing = await db.getAll(...snapshot.districts.map((d) => col.doc(d.districtId)));
      for (const doc of existing) {
        const updated = doc.get("lastUpdated") as Timestamp | undefined;
        if (updated) stored.set(doc.id, updated.toDate());
      }
    }

    const docs = planWrites(snapshot, stored);
    for (let i = 0; i < docs.length; i += 400) {
      const batch = db.batch();
      for (const d of docs.slice(i, i + 400)) {
        batch.set(col.doc(d.districtId), {
          score: d.score,
          level: d.level,
          lastUpdated: Timestamp.fromDate(d.lastUpdated),
          forecast7d: d.forecast7d,
          source: d.source,
        });
      }
      await batch.commit();
    }
    logger.info(`riskScores: wrote ${docs.length} of ${snapshot.districts.length} districts (source ${snapshot.source}).`);
  },
);
