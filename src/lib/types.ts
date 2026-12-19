// Shared contracts. Every part of Pasar (model, stores, pages) imports its types from here.

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface District {
  id: string; // "kota-bharu"
  name: string; // "Kota Bharu"
  state: string; // "Kelantan"
  lat: number; // rainfall point
  lon: number;
  riverLat: number; // GloFAS grid cell of the main river near the district
  riverLon: number;
}

/** One reason behind a score. Points add up (with the base) to the score. */
export interface RiskDriver {
  key: string;
  label: string; // plain words, e.g. "Rain forecast for the next 7 days"
  value: string; // formatted reading, e.g. "182 mm"
  points: number; // signed contribution to the 0-100 score
}

export interface RiskDay {
  date: string; // YYYY-MM-DD, Malaysia time
  rainMm: number;
  forecast: boolean; // false for days already past
}

export interface DistrictRisk {
  districtId: string;
  score: number; // 0-100, whole number
  level: RiskLevel; // LOW 0-33, MEDIUM 34-66, HIGH 67-100
  base: number; // the model's average score, before drivers
  drivers: RiskDriver[]; // largest absolute points first
  days: RiskDay[]; // 7 past days then 7 forecast days
  riverPercentile: number; // 0-100: today's river flow against this district's history
}

export interface RiskSnapshot {
  id: string; // "live" or a scenario id
  label: string; // "Live forecast", "Kelantan and Terengganu, November 2024"
  asOf: string; // ISO time the inputs were read (live) or the replayed date
  source: "live" | "archive" | "fallback"; // fallback = bundled copy, used when the weather service is down
  districts: Record<string, DistrictRisk>;
}

export interface Scenario {
  id: string;
  label: string;
  date: string; // YYYY-MM-DD
  summary: string; // one sentence on what happened
}

export type CropId =
  | "tomato" | "chilli" | "corn" | "kangkung" | "banana" | "brinjal"
  | "pumpkin" | "cucumber" | "okra" | "pineapple" | "durian" | "cabbage";

export type Unit = "kg" | "cob" | "bunch" | "piece";

export interface Listing {
  id: string;
  farmerId: string;
  farmName: string;
  crop: CropId;
  variety?: string; // "Berangan"
  quantity: number;
  unit: Unit;
  pricePerUnit: number; // RM
  districtId: string;
  pickupInfo: string;
  whatsapp: string | null; // digits with country code; null on sample farms, which are invented
  harvestedOn: string; // YYYY-MM-DD
  active: boolean;
  createdAt: string; // ISO
  sample: boolean;
}

export type ListingInput = Pick<
  Listing,
  "crop" | "variety" | "quantity" | "unit" | "pricePerUnit" | "pickupInfo" | "whatsapp" | "harvestedOn" | "active"
>;

export interface Farmer {
  id: string;
  name: string;
  farmName: string;
  districtId: string;
  whatsapp: string | null;
  demo: boolean;
}

export interface FarmerRegistration {
  name: string;
  farmName: string;
  districtId: string;
  whatsapp: string | null;
  email?: string; // Firebase only
  password?: string; // Firebase only
}
