// Mirrors ml/inference.py: runs the exported random forest and explains each score.
import { levelFor } from "./levels";
import type { DistrictStats, FeatureRow } from "./features";
import type { RiskDriver, RiskLevel } from "@/lib/types";

export interface ForestTree {
  f: number[]; // feature index, -1 on a leaf
  t: number[]; // go left when value <= t
  l: number[];
  r: number[];
  v: number[]; // mean score of the training rows in the node
}

export interface DriverGroup {
  key: string;
  label: string;
  features: string[];
}

export interface ForestModel {
  version: number;
  createdAt: string;
  features: string[];
  drivers: DriverGroup[];
  scale: number[][];
  quantileLevels: number[];
  pastDays: number;
  nextDays: number;
  base: number;
  districts: Record<string, DistrictStats>;
  trees: ForestTree[];
}

export interface Explanation {
  raw: number;
  base: number;
  contrib: number[]; // one per feature, in model.features order
}

export interface ScoredRow {
  raw: number;
  score: number;
  level: RiskLevel;
  base: number;
  drivers: RiskDriver[];
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Same as Python's floor(x + 0.5). */
export const roundHalfUp = (x: number) => Math.floor(x + 0.5);

/** Saabas path contributions: base + sum(contrib) equals the raw score. */
export function explain(model: ForestModel, row: FeatureRow): Explanation {
  const x = model.features.map((k) => row[k]);
  const contrib = new Array<number>(x.length).fill(0);
  let base = 0;
  for (const tree of model.trees) {
    const { f, t, l, r, v } = tree;
    let node = 0;
    base += v[0];
    while (f[node] >= 0) {
      const next = x[f[node]] <= t[node] ? l[node] : r[node];
      contrib[f[node]] += v[next] - v[node];
      node = next;
    }
  }
  const n = model.trees.length;
  for (let i = 0; i < contrib.length; i++) contrib[i] = contrib[i] / n;
  base = base / n;
  let raw = base;
  for (const c of contrib) raw += c;
  return { raw, base, contrib };
}

/** Whole-number points per driver group that add up exactly: base + points = score. */
export function driverPoints(model: ForestModel, base: number, contrib: number[], score: number) {
  const index = new Map(model.features.map((k, i) => [k, i]));
  const groups = model.drivers.map((d) => {
    let g = 0;
    for (const k of d.features) g += contrib[index.get(k)!];
    return g;
  });
  const baseRounded = roundHalfUp(base);
  const points = groups.map(roundHalfUp);
  let diff = score - baseRounded - points.reduce((a, b) => a + b, 0);
  while (diff !== 0) {
    const step = diff > 0 ? 1 : -1;
    let best = 0;
    for (let i = 1; i < points.length; i++) {
      const gapI = groups[i] - points[i];
      const gapB = groups[best] - points[best];
      if ((step > 0 && gapI > gapB) || (step < 0 && gapI < gapB)) best = i;
    }
    points[best] += step;
    diff -= step;
  }
  return { base: baseRounded, points };
}

export function driverValue(key: string, row: FeatureRow, month: number): string {
  if (key === "rain_forecast") return `${roundHalfUp(row.rain_next7)} mm`;
  if (key === "rain_recent") return `${roundHalfUp(row.rain_past30)} mm`;
  if (key === "river_now") return `higher than ${roundHalfUp(row.river_pct)}% of days`;
  return `high on ${roundHalfUp(row.month_high_share * 100)}% of days in ${MONTHS[month - 1]}`;
}

export function scoreRow(model: ForestModel, row: FeatureRow, month: number): ScoredRow {
  const { raw, base, contrib } = explain(model, row);
  const score = Math.min(100, Math.max(0, roundHalfUp(raw)));
  const parts = driverPoints(model, base, contrib, score);
  const drivers: RiskDriver[] = model.drivers.map((d, i) => ({
    key: d.key,
    label: d.label,
    value: driverValue(d.key, row, month),
    points: parts.points[i],
  }));
  const order = drivers
    .map((_, i) => i)
    .sort((a, b) => Math.abs(drivers[b].points) - Math.abs(drivers[a].points) || a - b);
  return { raw, score, level: levelFor(score), base: parts.base, drivers: order.map((i) => drivers[i]) };
}
