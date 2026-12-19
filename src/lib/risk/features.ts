// Mirrors ml/features.py. Keep the two in step: tests/risk checks they agree.

export interface DistrictStats {
  quantiles: number[]; // river flow at each of the model's quantile levels, training years only
  meanDailyRain: number;
  riverSize: number;
  monthHighShare: number[]; // 12 values, January first
}

export type FeatureRow = Record<string, number>;

export const PAST_DAYS = 30;
export const NEXT_DAYS = 7;

/** Where a flow sits in a district's history, 0-100. Ties take the highest level. */
export function percentileOf(x: number, quantiles: number[], levels: number[]): number {
  const q = quantiles;
  if (x < q[0]) return levels[0];
  if (x >= q[q.length - 1]) return levels[levels.length - 1];
  let lo = 0;
  let hi = q.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (q[mid] <= x) lo = mid;
    else hi = mid - 1;
  }
  const i = lo;
  return levels[i] + ((x - q[i]) / (q[i + 1] - q[i])) * (levels[i + 1] - levels[i]);
}

/** Map a flow percentile to the 0-100 score scale. */
export function severityOf(pct: number, scale: number[][]): number {
  if (pct <= scale[0][0]) return scale[0][1];
  for (let k = 1; k < scale.length; k++) {
    const [p0, s0] = scale[k - 1];
    const [p1, s1] = scale[k];
    if (pct <= p1) return s0 + ((pct - p0) / (p1 - p0)) * (s1 - s0);
  }
  return scale[scale.length - 1][1];
}

function sum(values: number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

/**
 * One row of model inputs.
 * pastRain: days t-30..t-1, oldest first. nextRain: days t..t+6.
 */
export function featuresFromWindow(
  pastRain: number[],
  nextRain: number[],
  flowToday: number,
  flow3Ago: number,
  month: number,
  stats: DistrictStats,
  levels: number[],
): FeatureRow {
  if (pastRain.length !== PAST_DAYS || nextRain.length !== NEXT_DAYS) {
    throw new Error(`need ${PAST_DAYS} past and ${NEXT_DAYS} coming days of rain`);
  }
  const mean = Math.max(stats.meanDailyRain, 0.1);
  const pct = percentileOf(flowToday, stats.quantiles, levels);
  const pct3 = percentileOf(flow3Ago, stats.quantiles, levels);
  const row: FeatureRow = {
    rain_next7: sum(nextRain),
    rain_next3: sum(nextRain.slice(0, 3)),
    rain_max1: Math.max(...nextRain),
    rain_past3: sum(pastRain.slice(-3)),
    rain_past7: sum(pastRain.slice(-7)),
    rain_past14: sum(pastRain.slice(-14)),
    rain_past30: sum(pastRain),
    river_pct: pct,
    river_change3: pct - pct3,
    month_high_share: stats.monthHighShare[month - 1],
    river_size: stats.riverSize,
  };
  row.rain_next7_rel = row.rain_next7 / (mean * 7);
  row.rain_past30_rel = row.rain_past30 / (mean * 30);
  return row;
}
