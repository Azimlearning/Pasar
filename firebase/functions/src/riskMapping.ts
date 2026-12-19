// Pure logic for refreshRiskScores: no Firebase imports, so it is easy to unit test.
// The snapshot shape matches RiskSnapshot in src/lib/types.ts (copied here because this package builds on its own).

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface ForecastDay {
  date: string;
  rainMm: number;
}

/** What is stored at riskScores/{districtId}. */
export interface RiskScoreDoc {
  districtId: string;
  score: number;
  level: RiskLevel;
  lastUpdated: Date;
  forecast7d: ForecastDay[];
  source: "live" | "archive" | "fallback";
}

export interface ValidSnapshot {
  id: string;
  asOf: Date;
  source: "live" | "archive" | "fallback";
  districts: RiskScoreDoc[];
}

export class SnapshotError extends Error {}

const SOURCES = ["live", "archive", "fallback"];
const ID_PATTERN = /^[a-z0-9-]{2,40}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function levelFor(score: number): RiskLevel {
  if (score <= 33) return "LOW";
  if (score <= 66) return "MEDIUM";
  return "HIGH";
}

/** Checks a parsed JSON body and turns it into documents ready to write. Throws SnapshotError when it is not usable. */
export function parseSnapshot(raw: unknown): ValidSnapshot {
  if (!isRecord(raw)) throw new SnapshotError("The risk snapshot is not an object.");
  const { id, asOf, source, districts } = raw;
  if (typeof id !== "string" || id === "") throw new SnapshotError("The risk snapshot has no id.");
  if (typeof source !== "string" || !SOURCES.includes(source)) throw new SnapshotError("The risk snapshot has an unknown source.");
  const snapshotSource = source as ValidSnapshot["source"];
  if (typeof asOf !== "string" || Number.isNaN(Date.parse(asOf))) throw new SnapshotError("The risk snapshot has no valid asOf time.");
  if (!isRecord(districts)) throw new SnapshotError("The risk snapshot has no districts.");

  const entries = Object.entries(districts);
  if (entries.length === 0) throw new SnapshotError("The risk snapshot has no districts.");
  if (entries.length > 500) throw new SnapshotError("The risk snapshot has too many districts.");

  const lastUpdated = new Date(asOf);
  const docs: RiskScoreDoc[] = [];
  for (const [key, value] of entries) {
    if (!ID_PATTERN.test(key)) throw new SnapshotError(`Bad district id "${key}".`);
    if (!isRecord(value)) throw new SnapshotError(`District ${key} is not an object.`);
    if (value.districtId !== key) throw new SnapshotError(`District ${key} has a different districtId inside.`);
    const { score, level, days } = value;
    if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > 100) {
      throw new SnapshotError(`District ${key} has a bad score.`);
    }
    const expectedLevel = levelFor(score);
    if (level !== expectedLevel) throw new SnapshotError(`District ${key}: level does not match score.`);
    if (!Array.isArray(days)) throw new SnapshotError(`District ${key} has no days.`);

    const forecast7d: ForecastDay[] = [];
    for (const day of days) {
      if (!isRecord(day) || typeof day.date !== "string" || !DATE_PATTERN.test(day.date) ||
          typeof day.rainMm !== "number" || !Number.isFinite(day.rainMm) || day.rainMm < 0 || typeof day.forecast !== "boolean") {
        throw new SnapshotError(`District ${key} has a bad day entry.`);
      }
      if (day.forecast) forecast7d.push({ date: day.date, rainMm: day.rainMm });
    }
    docs.push({ districtId: key, score, level: expectedLevel, lastUpdated, forecast7d: forecast7d.slice(0, 7), source: snapshotSource });
  }
  return { id, asOf: lastUpdated, source: snapshotSource, districts: docs };
}

/**
 * Picks the documents to write. A "fallback" snapshot (the app's bundled copy, used when the weather
 * service is down) never replaces a stored district that is newer than it.
 * `stored` maps districtId to the lastUpdated already in Firestore.
 */
export function planWrites(snapshot: ValidSnapshot, stored: ReadonlyMap<string, Date>): RiskScoreDoc[] {
  if (snapshot.source !== "fallback") return snapshot.districts;
  return snapshot.districts.filter((doc) => {
    const existing = stored.get(doc.districtId);
    return !(existing && existing.getTime() > doc.lastUpdated.getTime());
  });
}
