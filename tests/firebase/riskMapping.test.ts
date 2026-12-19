import { describe, expect, it } from "vitest";
import { levelFor, parseSnapshot, planWrites, SnapshotError } from "../../firebase/functions/src/riskMapping";

function district(id: string, score: number, forecastDays = 7) {
  const days = [
    ...Array.from({ length: 7 }, (_, i) => ({ date: `2026-12-${String(10 + i).padStart(2, "0")}`, rainMm: 1, forecast: false })),
    ...Array.from({ length: forecastDays }, (_, i) => ({ date: `2026-12-${String(17 + i).padStart(2, "0")}`, rainMm: 2.5, forecast: true })),
  ];
  return { districtId: id, score, level: levelFor(score), base: 30, drivers: [], days, riverPercentile: 40 };
}

function snapshot(source: "live" | "archive" | "fallback" = "live", asOf = "2026-12-19T00:00:00.000Z") {
  return { id: "live", label: "Live forecast", asOf, source, districts: { "kota-bharu": district("kota-bharu", 72), perlis: district("perlis", 20) } };
}

describe("levelFor", () => {
  it("uses the app's bands", () => {
    expect([0, 33, 34, 66, 67, 100].map(levelFor)).toEqual(["LOW", "LOW", "MEDIUM", "MEDIUM", "HIGH", "HIGH"]);
  });
});

describe("parseSnapshot", () => {
  it("maps a snapshot to riskScores documents", () => {
    const parsed = parseSnapshot(snapshot());
    expect(parsed.districts).toHaveLength(2);
    const kb = parsed.districts.find((d) => d.districtId === "kota-bharu")!;
    expect(kb.score).toBe(72);
    expect(kb.level).toBe("HIGH");
    expect(kb.lastUpdated.toISOString()).toBe("2026-12-19T00:00:00.000Z");
    expect(kb.forecast7d).toHaveLength(7);
    expect(kb.forecast7d[0]).toEqual({ date: "2026-12-17", rainMm: 2.5 });
  });

  it("keeps at most 7 forecast days and drops past days", () => {
    const raw = snapshot();
    raw.districts.perlis = district("perlis", 20, 9);
    expect(parseSnapshot(raw).districts.find((d) => d.districtId === "perlis")!.forecast7d).toHaveLength(7);
  });

  it.each([
    ["null", null],
    ["an array", []],
    ["no districts", { ...snapshot(), districts: {} }],
    ["bad source", { ...snapshot(), source: "cache" }],
    ["bad asOf", { ...snapshot(), asOf: "yesterday" }],
    ["missing id", { ...snapshot(), id: "" }],
  ])("rejects %s", (_name, raw) => {
    expect(() => parseSnapshot(raw)).toThrow(SnapshotError);
  });

  it("rejects bad districts", () => {
    const badScore = snapshot();
    badScore.districts.perlis = { ...district("perlis", 20), score: 120 };
    expect(() => parseSnapshot(badScore)).toThrow(/score/);

    const fractional = snapshot();
    fractional.districts.perlis = { ...district("perlis", 20), score: 20.5 };
    expect(() => parseSnapshot(fractional)).toThrow(/score/);

    const wrongLevel = snapshot();
    wrongLevel.districts.perlis = { ...district("perlis", 20), level: "HIGH" };
    expect(() => parseSnapshot(wrongLevel)).toThrow(/level/);

    const mismatch = snapshot();
    mismatch.districts.perlis = district("baling", 20);
    expect(() => parseSnapshot(mismatch)).toThrow(/districtId/);

    const badKey = snapshot();
    (badKey.districts as Record<string, unknown>)["Bad Key!"] = district("perlis", 20);
    expect(() => parseSnapshot(badKey)).toThrow(/Bad district id/);

    const badDay = snapshot();
    badDay.districts.perlis.days[0] = { date: "soon", rainMm: -1, forecast: false };
    expect(() => parseSnapshot(badDay)).toThrow(/day/);
  });
});

describe("planWrites", () => {
  const stored = new Map([["kota-bharu", new Date("2026-12-19T06:00:00.000Z")]]);

  it("writes a live snapshot even over newer stored data", () => {
    expect(planWrites(parseSnapshot(snapshot("live")), stored)).toHaveLength(2);
  });

  it("skips fallback districts when a newer one is stored, and keeps the rest", () => {
    const planned = planWrites(parseSnapshot(snapshot("fallback")), stored);
    expect(planned.map((d) => d.districtId)).toEqual(["perlis"]);
  });

  it("writes fallback when nothing newer is stored", () => {
    expect(planWrites(parseSnapshot(snapshot("fallback", "2026-12-19T12:00:00.000Z")), stored)).toHaveLength(2);
    expect(planWrites(parseSnapshot(snapshot("fallback")), new Map())).toHaveLength(2);
  });
});
