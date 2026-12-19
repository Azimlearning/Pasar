// Builds risk snapshots: live from Open-Meteo, or replays of past weeks.
import districtsJson from "@/data/districts.json";
import modelJson from "@/data/model.json";
import fallbackJson from "@/data/fallback.json";
import type { District, DistrictRisk, RiskDay, RiskSnapshot, Scenario } from "@/lib/types";
import { featuresFromWindow, NEXT_DAYS, PAST_DAYS } from "./features";
import { scoreRow, roundHalfUp, type ForestModel } from "./forest";
import { fetchLiveInputs, type LiveInputs } from "./openMeteo";
import { scenarioIndex, scenarioSnapshots } from "./scenarioData";

export const model = modelJson as unknown as ForestModel;
export const districts = districtsJson as District[];
export const fallbackSnapshot = fallbackJson as unknown as RiskSnapshot;

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Score one district from its raw windows.
 * pastRain: 30 days before today. nextRain: today and the 6 days after.
 */
export function districtRisk(
  districtId: string,
  today: string,
  pastRain: number[],
  nextRain: number[],
  flowToday: number,
  flow3Ago: number,
): DistrictRisk {
  const stats = model.districts[districtId];
  if (!stats) throw new Error(`no model statistics for ${districtId}`);
  const month = Number(today.slice(5, 7));
  const row = featuresFromWindow(pastRain, nextRain, flowToday, flow3Ago, month, stats, model.quantileLevels);
  const scored = scoreRow(model, row, month);
  const shown = [...pastRain.slice(-7), ...nextRain];
  const days: RiskDay[] = shown.map((rain, i) => ({
    date: addDays(today, i - 7),
    rainMm: Math.round(rain * 10) / 10,
    forecast: i >= 7,
  }));
  return {
    districtId,
    score: scored.score,
    level: scored.level,
    base: scored.base,
    drivers: scored.drivers,
    days,
    riverPercentile: roundHalfUp(row.river_pct),
  };
}

function pick(s: { dates: string[]; values: number[] }, from: string, count: number, label: string): number[] {
  const start = s.dates.indexOf(from);
  if (start < 0 || start + count > s.dates.length) throw new Error(`${label}: missing days from ${from}`);
  const values = s.values.slice(start, start + count);
  if (values.some((v) => !Number.isFinite(v))) throw new Error(`${label}: gaps in the data`);
  return values;
}

/** Flow on the latest day not after today, and three days before it. */
function flowsAround(s: { dates: string[]; values: number[] }, today: string, label: string) {
  let i = s.dates.length - 1;
  while (i >= 0 && (s.dates[i] > today || !Number.isFinite(s.values[i]))) i--;
  if (i < 3 || !Number.isFinite(s.values[i - 3])) throw new Error(`${label}: no recent river flow`);
  return { today: s.values[i], ago3: s.values[i - 3] };
}

export function snapshotFromInputs(inputs: LiveInputs): RiskSnapshot {
  const out: Record<string, DistrictRisk> = {};
  for (const d of districts) {
    const rain = inputs.rain[d.id];
    const past = pick(rain, addDays(inputs.today, -PAST_DAYS), PAST_DAYS, d.id);
    const next = pick(rain, inputs.today, NEXT_DAYS, d.id);
    const flow = flowsAround(inputs.flow[d.id], inputs.today, d.id);
    out[d.id] = districtRisk(d.id, inputs.today, past, next, flow.today, flow.ago3);
  }
  return { id: "live", label: "Live forecast", asOf: inputs.readAt, source: "live", districts: out };
}

/** Live scores for every district. Falls back to the bundled snapshot if Open-Meteo fails. */
export async function getLiveSnapshot(fetchImpl?: typeof fetch): Promise<RiskSnapshot> {
  try {
    const inputs = await fetchLiveInputs(districts, fetchImpl);
    return snapshotFromInputs(inputs);
  } catch (err) {
    console.warn("risk: using bundled fallback,", err instanceof Error ? err.message : err);
    return { ...fallbackSnapshot, source: "fallback" };
  }
}

export function listScenarios(): Scenario[] {
  return scenarioIndex;
}

export function getScenarioSnapshot(id: string): RiskSnapshot | null {
  return scenarioSnapshots[id] ?? null;
}
