import { describe, expect, it } from "vitest";
import parity from "./fixtures/parity.json";
import { explain, scoreRow } from "@/lib/risk/forest";
import { model } from "@/lib/risk/engine";
import type { FeatureRow } from "@/lib/risk/features";

interface ParityRow {
  district: string;
  date: string;
  month: number;
  features: FeatureRow;
  raw: number;
  base: number;
  contrib: number[];
  scored: { score: number; level: string; base: number; drivers: { key: string; value: string; points: number }[] };
}

const rows = parity as unknown as ParityRow[];

describe("forest parity with Python", () => {
  it("has a useful fixture", () => {
    expect(rows.length).toBeGreaterThanOrEqual(95);
  });

  it.each(rows.map((r) => [r.date, r] as const))("raw score and contributions match (%s)", (_, r) => {
    const e = explain(model, r.features);
    expect(Math.abs(e.raw - r.raw)).toBeLessThan(1e-6);
    expect(Math.abs(e.base - r.base)).toBeLessThan(1e-6);
    e.contrib.forEach((c, i) => expect(Math.abs(c - r.contrib[i])).toBeLessThan(1e-6));
  });

  it("gives the same whole scores, levels and driver points", () => {
    for (const r of rows) {
      const s = scoreRow(model, r.features, r.month);
      expect(s.score).toBe(r.scored.score);
      expect(s.level).toBe(r.scored.level);
      expect(s.base).toBe(r.scored.base);
      expect(s.drivers.map((d) => [d.key, d.value, d.points])).toEqual(
        r.scored.drivers.map((d) => [d.key, d.value, d.points]),
      );
    }
  });
});

describe("explanations add up", () => {
  it("base plus contributions equals the raw score", () => {
    for (const r of rows) {
      const e = explain(model, r.features);
      const total = e.contrib.reduce((a, b) => a + b, e.base);
      expect(Math.abs(total - e.raw)).toBeLessThan(1e-9);
    }
  });

  it("rounded base plus driver points equals the whole score", () => {
    for (const r of rows) {
      const s = scoreRow(model, r.features, r.month);
      expect(s.base + s.drivers.reduce((a, d) => a + d.points, 0)).toBe(s.score);
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
    }
  });

  it("lists drivers largest first", () => {
    for (const r of rows) {
      const pts = scoreRow(model, r.features, r.month).drivers.map((d) => Math.abs(d.points));
      expect([...pts].sort((a, b) => b - a)).toEqual(pts);
    }
  });
});
