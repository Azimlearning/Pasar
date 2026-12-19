import { describe, expect, it } from "vitest";
import { addDays, daysBetween, freshness, malaysiaToday } from "@/lib/dates";

describe("freshness", () => {
  const today = "2026-12-19";
  it.each([
    ["2026-12-19", "Picked today"],
    ["2026-12-18", "Picked yesterday"],
    ["2026-12-17", "Picked 2 days ago"],
    ["2026-12-06", "Picked 13 days ago"],
    ["2026-12-05", "Picked 2 weeks ago"],
    ["2026-12-20", "Harvest due tomorrow"],
    ["2026-12-22", "Harvest due in 3 days"],
  ])("%s reads %s", (date, words) => {
    expect(freshness(date, today)).toBe(words);
  });

  it("counts across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-02-27", "2026-03-01")).toBe(2);
  });

  it("uses Malaysia's date, not the visitor's", () => {
    // 20:00 UTC on 18 Dec is already 04:00 on 19 Dec in Kuala Lumpur.
    expect(malaysiaToday(new Date("2026-12-18T20:00:00Z"))).toBe("2026-12-19");
    expect(malaysiaToday(new Date("2026-12-18T15:59:00Z"))).toBe("2026-12-18");
  });
});
