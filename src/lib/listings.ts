import { cropTitle, crops, isCropId } from "@/lib/crops";
import { getDistrict, states } from "@/lib/districts";
import type { CropId, Listing, RiskSnapshot } from "@/lib/types";

export const sortOptions = [
  { id: "fresh", label: "Freshest first" },
  { id: "price", label: "Lowest price first" },
  { id: "risk", label: "Highest risk first" },
] as const;

export type SortId = (typeof sortOptions)[number]["id"];

export interface Filters {
  q: string;
  state: string; // "" = all regions
  crop: CropId | null;
  sort: SortId;
}

export const noFilters: Filters = { q: "", state: "", crop: null, sort: "fresh" };

/** Reads filters from the address bar. Anything unknown falls back to the default. */
export function parseFilters(params: { get(name: string): string | null }): Filters {
  const state = params.get("state") ?? "";
  const crop = params.get("crop");
  const sort = params.get("sort");
  return {
    q: params.get("q") ?? "",
    state: states.includes(state) ? state : "",
    crop: isCropId(crop) ? crop : null,
    sort: sortOptions.find((o) => o.id === sort)?.id ?? "fresh",
  };
}

export function filtersToQuery(f: Filters): string {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q.trim());
  if (f.state) params.set("state", f.state);
  if (f.crop) params.set("crop", f.crop);
  if (f.sort !== "fresh") params.set("sort", f.sort);
  return params.toString();
}

export function filterListings(listings: Listing[], f: Filters): Listing[] {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  return listings.filter((l) => {
    if (!l.active) return false;
    const district = getDistrict(l.districtId);
    if (f.state && district?.state !== f.state) return false;
    if (f.crop && l.crop !== f.crop) return false;
    const text = `${cropTitle(l)} ${l.crop} ${l.farmName} ${district?.name ?? ""} ${district?.state ?? ""}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export function sortListings(listings: Listing[], sort: SortId, risk: RiskSnapshot | null): Listing[] {
  const score = (l: Listing) => risk?.districts[l.districtId]?.score ?? -1;
  const byFresh = (a: Listing, b: Listing) =>
    b.harvestedOn.localeCompare(a.harvestedOn) || crops[a.crop].name.localeCompare(crops[b.crop].name) || a.id.localeCompare(b.id);
  return [...listings].sort((a, b) => {
    if (sort === "price") return a.pricePerUnit - b.pricePerUnit || byFresh(a, b);
    if (sort === "risk") return score(b) - score(a) || byFresh(a, b);
    return byFresh(a, b);
  });
}

/** Districts at HIGH risk that have something on sale, highest score first. */
export function highRiskDistricts(listings: Listing[], risk: RiskSnapshot | null): string[] {
  if (!risk) return [];
  const ids = new Set(listings.filter((l) => l.active).map((l) => l.districtId));
  return [...ids]
    .filter((id) => risk.districts[id]?.level === "HIGH")
    .sort((a, b) => risk.districts[b].score - risk.districts[a].score || a.localeCompare(b));
}

/** Same districts, same key, whatever the order. Remembers which alert was dismissed. */
export const alertKey = (districtIds: string[]) => [...districtIds].sort().join(",");

/** "A", "A and B", "A, B and 3 more" */
export function joinNames(names: string[], max = 3): string {
  const shown = names.length > max ? [...names.slice(0, max - 1), `${names.length - max + 1} more`] : names;
  return shown.length < 2 ? (shown[0] ?? "") : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}
