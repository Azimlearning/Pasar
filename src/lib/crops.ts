import type { CropId, Listing, Unit } from "@/lib/types";

interface Crop {
  name: string; // as it appears on a listing: "Tomatoes"
  unit: Unit; // the usual way it is sold, used as the form default
}

export const crops: Record<CropId, Crop> = {
  tomato: { name: "Tomatoes", unit: "kg" },
  chilli: { name: "Chillies", unit: "kg" },
  corn: { name: "Sweet corn", unit: "cob" },
  kangkung: { name: "Kangkung", unit: "bunch" },
  banana: { name: "Banana", unit: "kg" },
  brinjal: { name: "Brinjal", unit: "kg" },
  pumpkin: { name: "Pumpkin", unit: "kg" },
  cucumber: { name: "Cucumber", unit: "kg" },
  okra: { name: "Okra", unit: "kg" },
  pineapple: { name: "Pineapple", unit: "piece" },
  durian: { name: "Durian", unit: "kg" },
  cabbage: { name: "Cabbage", unit: "kg" },
};

export const cropIds = Object.keys(crops) as CropId[];

export const isCropId = (value: unknown): value is CropId => typeof value === "string" && value in crops;

const plurals: Record<Unit, string> = { kg: "kg", cob: "cobs", bunch: "bunches", piece: "pieces" };

export const units = Object.keys(plurals) as Unit[];

export const unitPlural = (unit: Unit) => plurals[unit];

/** "Banana (Berangan)" */
export function cropTitle(listing: Pick<Listing, "crop" | "variety">): string {
  const { name } = crops[listing.crop];
  return listing.variety ? `${name} (${listing.variety})` : name;
}

/** "50 kg", "1 cob", "80 bunches" */
export function formatQuantity(quantity: number, unit: Unit): string {
  return `${quantity.toLocaleString("en-MY", { maximumFractionDigits: 1 })} ${quantity === 1 ? unit : plurals[unit]}`;
}

/** "RM 3.50" */
export function formatPrice(ringgit: number): string {
  return `RM ${ringgit.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
