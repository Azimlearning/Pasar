import { describe, expect, it } from "vitest";
import { levelChanges, markSeen, parseFollows } from "@/lib/follows";
import type { DistrictRisk, RiskLevel, RiskSnapshot } from "@/lib/types";

const snap = (levels: Record<string, RiskLevel>): RiskSnapshot => ({
  id: "x",
  label: "x",
  asOf: "2026-12-19T00:00:00Z",
  source: "live",
  districts: Object.fromEntries(Object.entries(levels).map(([id, level]) => [id, { districtId: id, level, score: 50 } as DistrictRisk])),
});

describe("followed districts", () => {
  it("lists only districts whose level changed, rising risk first", () => {
    const follows = { a: "LOW", b: "HIGH", c: "MEDIUM" } as const;
    const changes = levelChanges(follows, snap({ a: "MEDIUM", b: "LOW", c: "MEDIUM" }));
    expect(changes).toEqual([
      { districtId: "a", from: "LOW", to: "MEDIUM" },
      { districtId: "b", from: "HIGH", to: "LOW" },
    ]);
    expect(levelChanges(follows, null)).toEqual([]);
  });

  it("marking as read clears the count", () => {
    const now = snap({ a: "HIGH", b: "LOW" });
    const seen = markSeen({ a: "LOW", b: "LOW", gone: "MEDIUM" }, now);
    expect(seen).toEqual({ a: "HIGH", b: "LOW", gone: "MEDIUM" });
    expect(levelChanges(seen, now)).toEqual([]);
  });

  it("survives damaged storage", () => {
    expect(parseFollows(null)).toEqual({});
    expect(parseFollows("{not json")).toEqual({});
    expect(parseFollows("[1,2]")).toEqual({});
    expect(parseFollows('{"a":"HIGH","b":"PURPLE","c":3}')).toEqual({ a: "HIGH" });
  });
});
