import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/risk/route";
import { districts, fallbackSnapshot, getScenarioSnapshot, listScenarios } from "@/lib/risk/engine";
import { malaysiaToday } from "@/lib/risk/openMeteo";
import type { RiskSnapshot } from "@/lib/types";

const req = (q = "") => new NextRequest(`http://localhost/api/risk${q}`);

function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** A believable Open-Meteo answer for every district. */
function fakeOpenMeteo(url: string) {
  const today = malaysiaToday();
  const isFlood = url.includes("flood-api");
  const days = isFlood ? Array.from({ length: 7 }, (_, i) => addDays(today, i - 5)) : Array.from({ length: 37 }, (_, i) => addDays(today, i - 30));
  const one = (k: number) => ({
    daily: isFlood
      ? { time: days, river_discharge: days.map((_, i) => 50 + k + i) }
      : { time: days, precipitation_sum: days.map((_, i) => (i * 7 + k) % 23) },
  });
  return new Response(JSON.stringify(districts.map((_, k) => one(k))), { status: 200 });
}

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/risk", () => {
  it("serves a live snapshot from two batched calls, cached for 6 hours", async () => {
    const fetchMock = vi.fn(async (url: string) => fakeOpenMeteo(url));
    vi.stubGlobal("fetch", fetchMock);
    const res = await GET(req());
    const body = (await res.json()) as RiskSnapshot;
    expect(res.status).toBe(200);
    expect(body.source).toBe("live");
    expect(Object.keys(body.districts)).toHaveLength(districts.length);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    for (const call of fetchMock.mock.calls as unknown as [string, { next: { revalidate: number }; signal: AbortSignal }][]) {
      expect(call[1].next.revalidate).toBe(21600);
      expect(call[1].signal).toBeDefined();
    }
    const d = body.districts["kota-bharu"];
    expect(d.days[7].date).toBe(malaysiaToday());
    expect(d.base + d.drivers.reduce((a, x) => a + x.points, 0)).toBe(d.score);
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
  });

  it("falls back to the bundled snapshot when Open-Meteo fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await GET(req());
    const body = (await res.json()) as RiskSnapshot;
    expect(res.status).toBe(200);
    expect(body.source).toBe("fallback");
    expect(body.asOf).toBe(fallbackSnapshot.asOf);
    expect(res.headers.get("cache-control")).toBe("public, max-age=60, s-maxage=60");
  });

  it("falls back on an error status too", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("busy", { status: 429 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const body = (await (await GET(req())).json()) as RiskSnapshot;
    expect(body.source).toBe("fallback");
  });

  it("replays a scenario", async () => {
    const id = listScenarios()[0].id;
    const res = await GET(req(`?scenario=${id}`));
    const body = (await res.json()) as RiskSnapshot;
    expect(res.status).toBe(200);
    expect(body.source).toBe("archive");
    expect(body).toEqual(getScenarioSnapshot(id));
  });

  it("answers 404 JSON for an unknown scenario", async () => {
    const res = await GET(req("?scenario=nope"));
    expect(res.status).toBe(404);
    expect(await res.json()).toHaveProperty("error");
  });
});
