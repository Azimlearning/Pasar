import raw from "@/data/districts.json";
import type { District } from "@/lib/types";

export const districts = raw as District[];

const byId = new Map(districts.map((d) => [d.id, d]));

export function getDistrict(id: string): District | undefined {
  return byId.get(id);
}

/** "Kota Bharu, Kelantan", or the raw id if a listing points at a district we no longer have. */
export function districtLabel(id: string): string {
  const d = byId.get(id);
  return d ? `${d.name}, ${d.state}` : id;
}

export const states = [...new Set(districts.map((d) => d.state))].sort();
