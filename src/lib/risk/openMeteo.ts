// Live inputs from Open-Meteo (free, no key, CC BY 4.0). Two calls cover every district.
import type { District } from "@/lib/types";

export const RAIN_URL = "https://api.open-meteo.com/v1/forecast";
export const FLOOD_URL = "https://flood-api.open-meteo.com/v1/flood";
export const REVALIDATE_SECONDS = 21600; // 6 hours, as in the PRD
const TIMEOUT_MS = 8000;

export interface LiveInputs {
  today: string; // YYYY-MM-DD in Malaysia
  readAt: string; // ISO time
  rain: Record<string, { dates: string[]; values: number[] }>; // t-30..t+6
  flow: Record<string, { dates: string[]; values: number[] }>; // a few days around t
}

type FetchLike = (input: string, init?: RequestInit & { next?: { revalidate?: number } }) => Promise<Response>;

interface DailyAnswer {
  daily: { time: string[]; [key: string]: (number | null)[] | string[] };
}

export function malaysiaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function coords(points: { lat: number; lon: number }[]) {
  return {
    latitude: points.map((p) => p.lat).join(","),
    longitude: points.map((p) => p.lon).join(","),
  };
}

export function rainUrl(districts: District[]): string {
  const p = new URLSearchParams({
    ...coords(districts),
    daily: "precipitation_sum",
    past_days: "30",
    forecast_days: "7",
    timezone: "Asia/Kuala_Lumpur",
  });
  return `${RAIN_URL}?${p}`;
}

export function floodUrl(districts: District[]): string {
  const p = new URLSearchParams({
    ...coords(districts.map((d) => ({ lat: d.riverLat, lon: d.riverLon }))),
    daily: "river_discharge",
    past_days: "5",
    forecast_days: "2",
  });
  return `${FLOOD_URL}?${p}`;
}

async function getJson(url: string, fetchImpl: FetchLike): Promise<DailyAnswer[]> {
  const res = await fetchImpl(url, {
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);
  const body = (await res.json()) as DailyAnswer | DailyAnswer[];
  return Array.isArray(body) ? body : [body];
}

function series(answer: DailyAnswer, key: string) {
  const raw = answer.daily[key] as (number | null)[];
  if (!raw) throw new Error(`Open-Meteo answer has no ${key}`);
  return { dates: answer.daily.time, values: raw.map((v) => (v == null ? NaN : v)) };
}

export async function fetchLiveInputs(
  districts: District[],
  fetchImpl: FetchLike = fetch as FetchLike,
  now: Date = new Date(),
): Promise<LiveInputs> {
  const [rain, flood] = await Promise.all([
    getJson(rainUrl(districts), fetchImpl),
    getJson(floodUrl(districts), fetchImpl),
  ]);
  if (rain.length !== districts.length || flood.length !== districts.length) {
    throw new Error("Open-Meteo answered for the wrong number of places");
  }
  const out: LiveInputs = { today: malaysiaToday(now), readAt: now.toISOString(), rain: {}, flow: {} };
  districts.forEach((d, i) => {
    out.rain[d.id] = series(rain[i], "precipitation_sum");
    out.flow[d.id] = series(flood[i], "river_discharge");
  });
  return out;
}
