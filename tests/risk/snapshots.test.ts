import { describe, expect, it } from "vitest";
import { districts, fallbackSnapshot, getScenarioSnapshot, listScenarios } from "@/lib/risk/engine";
import { buyerNote, farmerAdvice } from "@/lib/risk/advice";
import { levelFor } from "@/lib/risk/levels";
import type { RiskSnapshot } from "@/lib/types";

function checkSnapshot(s: RiskSnapshot) {
  expect(Object.keys(s.districts).sort()).toEqual(districts.map((d) => d.id).sort());
  for (const d of Object.values(s.districts)) {
    expect(d.level).toBe(levelFor(d.score));
    expect(d.base + d.drivers.reduce((a, x) => a + x.points, 0)).toBe(d.score);
    expect(d.days).toHaveLength(14);
    expect(d.days.filter((x) => x.forecast)).toHaveLength(7);
    expect(d.days[0].forecast).toBe(false);
  }
}

describe("bundled snapshots", () => {
  it("fallback is a real, complete snapshot", () => {
    checkSnapshot(fallbackSnapshot);
    expect(Number.isNaN(Date.parse(fallbackSnapshot.asOf))).toBe(false);
  });

  it("every scenario is listed and complete", () => {
    const list = listScenarios();
    expect(list.length).toBeGreaterThanOrEqual(3);
    for (const sc of list) {
      const s = getScenarioSnapshot(sc.id)!;
      expect(s.source).toBe("archive");
      expect(s.districts["kota-bharu"].days[7].date).toBe(sc.date);
      checkSnapshot(s);
    }
    expect(getScenarioSnapshot("missing")).toBeNull();
  });
});

describe("advice", () => {
  it("uses the PRD wording", () => {
    expect(buyerNote("LOW")).toBe("No weather disruptions forecast for this region.");
    expect(buyerNote("MEDIUM")).toBe("Some rainfall forecast this week. Consider ordering soon.");
    expect(buyerNote("HIGH")).toBe(
      "Flood risk detected for this region. The farmer may need to sell quickly, so ordering now helps.",
    );
    expect(farmerAdvice("HIGH", "Kota Bharu").body).toBe(
      "High flood risk for Kota Bharu this week. Consider listing your produce now to secure buyers before the event.",
    );
    for (const lv of ["LOW", "MEDIUM", "HIGH"] as const) {
      const a = farmerAdvice(lv, "Segamat");
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.body + a.title + buyerNote(lv)).not.toMatch(/\u2014/);
    }
  });
});
