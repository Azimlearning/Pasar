import { demoFarmer, demoListings, sampleListings } from "@/data/sampleListings";
import { isCropId, units } from "@/lib/crops";
import { isDate, malaysiaToday } from "@/lib/dates";
import { getDistrict } from "@/lib/districts";
import { readItem, watchItem, writeItem } from "@/lib/storage";
import type { PasarStore } from "@/lib/store/types";
import type { Farmer, Listing } from "@/lib/types";

// Change the number when the saved shape changes: old data is then ignored instead of misread.
export const STORE_KEY = "pasar:v1";

interface Saved {
  signedIn: "demo" | "registered" | null;
  registered: Farmer | null; // kept after signing out, so the farm and its listings can be opened again
  demoListings: Listing[] | null; // null until the demo farmer changes something
  listings: Listing[]; // the registered farmer's own
}

const empty: Saved = { signedIn: null, registered: null, demoListings: null, listings: [] };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === "string";
const isNumberText = (v: unknown) => v === null || (isText(v) && /^\d+$/.test(v));

function isFarmer(v: unknown): v is Farmer {
  return isObject(v) && isText(v.id) && isText(v.name) && isText(v.farmName) && isText(v.districtId) && !!getDistrict(v.districtId) && isNumberText(v.whatsapp);
}

function isListing(v: unknown): v is Listing {
  return (
    isObject(v) &&
    [v.id, v.farmerId, v.farmName, v.districtId, v.pickupInfo, v.createdAt].every(isText) &&
    isCropId(v.crop) &&
    units.some((u) => u === v.unit) &&
    Number.isFinite(v.quantity) &&
    Number.isFinite(v.pricePerUnit) &&
    isNumberText(v.whatsapp) &&
    isText(v.harvestedOn) &&
    isDate(v.harvestedOn) &&
    typeof v.active === "boolean"
  );
}

/** Reads saved data, dropping whatever is damaged and keeping the rest. */
export function parseSaved(raw: string | null): Saved {
  let value: unknown;
  try {
    value = JSON.parse(raw ?? "null");
  } catch {
    return empty;
  }
  if (!isObject(value)) return empty;
  const registered = isFarmer(value.registered) ? value.registered : null;
  const signedIn = value.signedIn === "demo" || (value.signedIn === "registered" && registered) ? value.signedIn : null;
  return {
    signedIn,
    registered,
    demoListings: Array.isArray(value.demoListings) ? value.demoListings.filter(isListing) : null,
    listings: Array.isArray(value.listings) ? value.listings.filter(isListing) : [],
  };
}

const load = () => parseSaved(readItem("localStorage", STORE_KEY));
const save = (next: Saved) => writeItem("localStorage", STORE_KEY, JSON.stringify(next));

const farmerOf = (s: Saved): Farmer | null =>
  s.signedIn === "demo" ? demoFarmer : s.signedIn === "registered" ? s.registered : null;

const demoOf = (s: Saved) => s.demoListings ?? demoListings(malaysiaToday());

/** The farm registered earlier in this browser, if any, so it can be opened again after signing out. */
export const lastRegisteredFarmer = (): Farmer | null => load().registered;

const newId = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

export const browserStore: PasarStore = {
  kind: "browser",

  subscribeFarmer(cb) {
    const send = () => cb(farmerOf(load()));
    send();
    return watchItem(STORE_KEY, send);
  },

  subscribeListings(cb) {
    const send = () => {
      const saved = load();
      cb([...saved.listings, ...demoOf(saved), ...sampleListings(malaysiaToday())]);
    };
    send();
    return watchItem(STORE_KEY, send);
  },

  async register(input) {
    const saved = load();
    const before = saved.registered;
    const same = before?.name === input.name && before.farmName === input.farmName && before.districtId === input.districtId;
    const farmer: Farmer = {
      id: before && same ? before.id : newId("farmer"),
      name: input.name,
      farmName: input.farmName,
      districtId: input.districtId,
      whatsapp: input.whatsapp,
      demo: false,
    };
    // One registered farm per browser: a different farm starts with no listings.
    save({ ...saved, signedIn: "registered", registered: farmer, listings: same ? saved.listings : [] });
    return farmer;
  },

  async signIn() {
    throw new Error("There are no accounts here. Everything stays in this browser.");
  },

  async continueAsDemo() {
    save({ ...load(), signedIn: "demo" });
    return demoFarmer;
  },

  async signOut() {
    save({ ...load(), signedIn: null });
  },

  async saveListing(id, input) {
    const saved = load();
    const farmer = farmerOf(saved);
    if (!farmer) throw new Error("Please sign in before saving a listing.");
    const mine = farmer.demo ? demoOf(saved) : saved.listings;
    const existing = id === null ? undefined : mine.find((l) => l.id === id);
    if (id !== null && !existing) throw new Error("This listing is no longer here. It may have been deleted in another tab.");
    const listing: Listing = {
      ...input,
      id: existing?.id ?? newId("listing"),
      farmerId: farmer.id,
      farmName: farmer.farmName,
      districtId: farmer.districtId,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      sample: farmer.demo,
    };
    const next = existing ? mine.map((l) => (l.id === listing.id ? listing : l)) : [listing, ...mine];
    save(farmer.demo ? { ...saved, demoListings: next } : { ...saved, listings: next });
    return listing;
  },

  async deleteListing(id) {
    const saved = load();
    const farmer = farmerOf(saved);
    if (!farmer) throw new Error("Please sign in before deleting a listing.");
    if (farmer.demo) save({ ...saved, demoListings: demoOf(saved).filter((l) => l.id !== id) });
    else save({ ...saved, listings: saved.listings.filter((l) => l.id !== id) });
  },
};
