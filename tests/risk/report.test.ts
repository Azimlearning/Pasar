import { describe, expect, it } from "vitest";
import { modelReport } from "@/lib/risk/report";
import { listScenarios } from "@/lib/risk/engine";

describe("model report", () => {
  it("is the real report, in the documented shape", () => {
    const r = modelReport;
    expect(r.provisional).toBe(false);
    expect(r.metrics.map((m) => m.id)).toEqual(["forest", "persistence", "climatology", "linear"]);
    expect(r.districts).toHaveLength(24);
    expect(r.confusion.counts.flat().reduce((a, b) => a + b, 0)).toBe(r.periods.test.rows);
    expect(r.features.reduce((a, f) => a + f.importance, 0)).toBeCloseTo(1, 2);
    expect(r.scenarios.map((s) => s.id)).toEqual(listScenarios().map((s) => s.id));
    expect(r.limitations.length).toBeGreaterThan(3);
    expect(JSON.stringify(r)).not.toMatch(/\u2014/);
    expect(r.periods.train.end < r.periods.test.start).toBe(true);
  });
});
