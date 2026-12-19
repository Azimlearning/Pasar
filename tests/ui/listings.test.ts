import { describe, expect, it } from "vitest";
import { sampleListings, FIRST_SAMPLE_ID } from "@/data/sampleListings";
import { alertKey, filterListings, filtersToQuery, highRiskDistricts, joinNames, noFilters, parseFilters, sortListings } from "@/lib/listings";
import type { RiskSnapshot } from "@/lib/types";
import fallback from "@/data/fallback.json";

const today = "2026-12-19";
const listings = sampleListings(today);
const risk = fallback as unknown as RiskSnapshot;

describe("sample listings", () => {
  it("starts with the six from the original prompt, all without phone numbers", () => {
    expect(listings.slice(0, 6).map((l) => [l.farmName, l.districtId, l.pricePerUnit, l.quantity, l.unit])).toEqual([
      ["Ladang Pak Hamid", "kota-setar", 3.5, 50, "kg"],
      ["Kebun Siti", "kuala-selangor", 8, 20, "kg"],
      ["Ladang Jaya", "temerloh", 2, 200, "cob"],
      ["Kebun Razif", "kinta", 1.5, 80, "bunch"],
      ["Ladang Norzaini", "kota-bharu", 5, 30, "kg"],
      ["Kebun Ah Kow", "batu-pahat", 4, 15, "kg"],
    ]);
    expect(FIRST_SAMPLE_ID).toBe("tomato-pak-hamid");
    expect(listings.every((l) => l.whatsapp === null && l.sample)).toBe(true);
    expect(new Set(listings.map((l) => l.id)).size).toBe(listings.length);
  });

  it("dates harvests relative to today", () => {
    expect(listings[0].harvestedOn).toBe("2026-12-17");
    expect(sampleListings("2027-01-01")[0].harvestedOn).toBe("2026-12-30");
  });
});

describe("filters", () => {
  it("search matches crop, farm and place, ignoring case", () => {
    expect(filterListings(listings, { ...noFilters, q: "TOMATO" }).map((l) => l.id)).toEqual(["tomato-pak-hamid"]);
    expect(filterListings(listings, { ...noFilters, q: "siti" }).map((l) => l.farmName)).toEqual(["Kebun Siti"]);
    expect(filterListings(listings, { ...noFilters, q: "berangan" })).toHaveLength(1);
    expect(filterListings(listings, { ...noFilters, q: "kota bharu" }).map((l) => l.districtId)).toEqual(["kota-bharu"]);
    expect(filterListings(listings, { ...noFilters, q: "rambutan" })).toEqual([]);
  });

  it("filters by state and crop, and hides paused listings", () => {
    expect(filterListings(listings, { ...noFilters, state: "Johor" }).map((l) => l.districtId).sort()).toEqual(["batu-pahat", "kota-tinggi", "segamat"]);
    expect(filterListings(listings, { ...noFilters, crop: "chilli" })).toHaveLength(2);
    const paused = listings.map((l, i) => (i === 0 ? { ...l, active: false } : l));
    expect(filterListings(paused, noFilters)).toHaveLength(listings.length - 1);
  });

  it("round-trips through the address bar and ignores junk", () => {
    const f = { q: "corn", state: "Pahang", crop: "corn" as const, sort: "price" as const };
    expect(parseFilters(new URLSearchParams(filtersToQuery(f)))).toEqual(f);
    expect(filtersToQuery(noFilters)).toBe("");
    expect(parseFilters(new URLSearchParams("state=Atlantis&crop=kiwi&sort=random"))).toEqual(noFilters);
  });
});

describe("sorting", () => {
  it("freshest first", () => {
    const sorted = sortListings(listings, "fresh", null);
    expect(sorted[0].harvestedOn >= sorted[sorted.length - 1].harvestedOn).toBe(true);
    expect(sorted.every((l, i) => i === 0 || sorted[i - 1].harvestedOn >= l.harvestedOn)).toBe(true);
  });

  it("cheapest first", () => {
    const sorted = sortListings(listings, "price", null);
    expect(sorted[0].pricePerUnit).toBe(1.5);
    expect(sorted.every((l, i) => i === 0 || sorted[i - 1].pricePerUnit <= l.pricePerUnit)).toBe(true);
  });

  it("highest risk first, joined from the snapshot by district", () => {
    const sorted = sortListings(listings, "risk", risk);
    const scores = sorted.map((l) => risk.districts[l.districtId].score);
    expect(scores.every((s, i) => i === 0 || scores[i - 1] >= s)).toBe(true);
  });

  it("does not change the list it was given", () => {
    const copy = [...listings];
    sortListings(listings, "price", null);
    expect(listings).toEqual(copy);
  });
});

describe("supply alert", () => {
  it("names only HIGH districts that have something on sale", () => {
    const high = highRiskDistricts(listings, risk);
    expect(high.length).toBeGreaterThan(0);
    expect(high.every((id) => risk.districts[id].level === "HIGH")).toBe(true);
    const first = high[0];
    expect(highRiskDistricts(listings.filter((l) => l.districtId !== first), risk)).not.toContain(first);
    const onSale = new Set(listings.map((l) => l.districtId));
    const missed = Object.values(risk.districts).filter((d) => d.level === "HIGH" && onSale.has(d.districtId) && !high.includes(d.districtId));
    expect(missed).toEqual([]);
    expect(highRiskDistricts(listings, null)).toEqual([]);
  });

  it("keys the same set of districts the same way in any order", () => {
    expect(alertKey(["b", "a"])).toBe(alertKey(["a", "b"]));
    expect(alertKey(["a"])).not.toBe(alertKey(["a", "b"]));
  });

  it("joins names in plain English", () => {
    expect(joinNames(["A"])).toBe("A");
    expect(joinNames(["A", "B"])).toBe("A and B");
    expect(joinNames(["A", "B", "C"])).toBe("A, B and C");
    expect(joinNames(["A", "B", "C", "D", "E"])).toBe("A, B and 3 more");
  });
});
