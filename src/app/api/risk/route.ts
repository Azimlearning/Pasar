import type { NextRequest } from "next/server";
import { getLiveSnapshot, getScenarioSnapshot } from "@/lib/risk/engine";

// Open-Meteo fetches are cached for 6 hours inside getLiveSnapshot.
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("scenario");
  if (id) {
    const snapshot = getScenarioSnapshot(id);
    if (!snapshot) {
      return Response.json({ error: `Unknown scenario "${id}"` }, { status: 404 });
    }
    return Response.json(snapshot, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  }
  const snapshot = await getLiveSnapshot();
  const cache =
    snapshot.source === "live"
      ? "public, max-age=600, s-maxage=3600, stale-while-revalidate=21600"
      : "public, max-age=60, s-maxage=60";
  return Response.json(snapshot, { headers: { "Cache-Control": cache } });
}
