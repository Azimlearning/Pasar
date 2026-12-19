import { describe, expect, it } from "vitest";
import windows from "./fixtures/windows.json";
import { featuresFromWindow, percentileOf, severityOf } from "@/lib/risk/features";
import { districtRisk, model } from "@/lib/risk/engine";
import type { DistrictRisk } from "@/lib/types";

interface WindowCase {
  district: string;
  today: string;
  pastRain: number[];
  nextRain: number[];
  flow3Ago: number;
  flowToday: number;
  features: Record<string, number>;
  raw: number;
  risk: DistrictRisk;
}

const cases = windows as unknown as WindowCase[];
const levels = model.quantileLevels;

describe("features match Python", () => {
  it.each(cases.map((c) => [c.district, c.today, c] as const))("%s on %s", (_, today, c) => {
    const month = Number(today.slice(5, 7));
    const row = featuresFromWindow(c.pastRain, c.nextRain, c.flowToday, c.flow3Ago, month, model.districts[c.district], levels);
    for (const [k, v] of Object.entries(c.features)) expect(Math.abs(row[k] - v)).toBeLessThan(1e-9);
  });

  it("builds the same DistrictRisk, with days lined up", () => {
    for (const c of cases) {
      const r = districtRisk(c.district, c.today, c.pastRain, c.nextRain, c.flowToday, c.flow3Ago);
      expect(r).toEqual(c.risk);
      expect(r.days).toHaveLength(14);
      expect(r.days[7].date).toBe(c.today);
      expect(r.days[6].forecast).toBe(false);
      expect(r.days[7].forecast).toBe(true);
    }
  });
});

describe("window alignment", () => {
  const stats = model.districts["kota-bharu"];
  const past = Array.from({ length: 30 }, (_, i) => i + 1); // day t-30 has 1 mm ... day t-1 has 30 mm
  const next = [100, 200, 300, 0, 0, 0, 1];
  const row = featuresFromWindow(past, next, stats.quantiles[100], stats.quantiles[100], 11, stats, levels);

  it("sums the right days", () => {
    expect(row.rain_past3).toBe(28 + 29 + 30);
    expect(row.rain_past7).toBe(24 + 25 + 26 + 27 + 28 + 29 + 30);
    expect(row.rain_past30).toBe(465);
    expect(row.rain_next3).toBe(600);
    expect(row.rain_next7).toBe(601);
    expect(row.rain_max1).toBe(300);
    expect(row.month_high_share).toBe(stats.monthHighShare[10]);
    expect(row.river_change3).toBe(0);
  });

  it("rejects windows of the wrong length", () => {
    expect(() => featuresFromWindow(past.slice(1), next, 1, 1, 1, stats, levels)).toThrow();
  });
});

describe("percentile and score scale", () => {
  const q = [0, 1, 1, 1, 5];
  const lv = [0, 25, 50, 75, 100];
  it("interpolates and takes the top of ties", () => {
    expect(percentileOf(-1, q, lv)).toBe(0);
    expect(percentileOf(1, q, lv)).toBe(75);
    expect(percentileOf(3, q, lv)).toBe(87.5);
    expect(percentileOf(9, q, lv)).toBe(100);
  });
  it("maps 80th to 34, 95th to 67 and the top to 100", () => {
    expect(severityOf(80, model.scale)).toBe(34);
    expect(severityOf(95, model.scale)).toBe(67);
    expect(severityOf(100, model.scale)).toBe(100);
    expect(severityOf(40, model.scale)).toBe(17);
  });
});
