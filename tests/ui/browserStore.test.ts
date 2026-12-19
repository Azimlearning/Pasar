import { beforeEach, describe, expect, it, vi } from "vitest";

// A small stand-in for the browser: localStorage plus the storage event.
class MemoryStorage {
  data = new Map<string, string>();
  blocked = false;
  getItem(k: string) {
    if (this.blocked) throw new Error("blocked");
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.blocked) throw new Error("blocked");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

const listeners = new Set<(e: { key: string | null }) => void>();
const local = new MemoryStorage();
Object.assign(globalThis, {
  window: {
    localStorage: local,
    sessionStorage: new MemoryStorage(),
    addEventListener: (_: string, fn: (e: { key: string | null }) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (e: { key: string | null }) => void) => listeners.delete(fn),
  },
});

const { browserStore, parseSaved, STORE_KEY } = await import("@/lib/store/browser");
const { demoFarmer } = await import("@/data/sampleListings");
import type { Farmer, Listing, ListingInput } from "@/lib/types";

const input: ListingInput = { crop: "okra", quantity: 12, unit: "kg", pricePerUnit: 5, pickupInfo: "At the farm", whatsapp: null, harvestedOn: "2026-12-18", active: true };

function latest<T>(subscribe: (cb: (v: T) => void) => () => void): { get: () => T; stop: () => void } {
  let value!: T;
  const stop = subscribe((v) => (value = v));
  return { get: () => value, stop };
}

beforeEach(() => {
  local.data.clear();
  local.blocked = false;
});

describe("browser store", () => {
  it("shows the sample listings and the demo farm before anyone signs in", () => {
    const listings = latest<Listing[]>((cb) => browserStore.subscribeListings(cb));
    const farmer = latest<Farmer | null>((cb) => browserStore.subscribeFarmer(cb));
    expect(farmer.get()).toBeNull();
    expect(listings.get().length).toBe(22);
    expect(listings.get().filter((l) => l.farmerId === demoFarmer.id)).toHaveLength(2);
    listings.stop();
    farmer.stop();
  });

  it("lets the demo farmer create, edit, pause and delete, and tells subscribers", async () => {
    const listings = latest<Listing[]>((cb) => browserStore.subscribeListings(cb));
    const farmer = latest<Farmer | null>((cb) => browserStore.subscribeFarmer(cb));
    await browserStore.continueAsDemo();
    expect(farmer.get()?.farmName).toBe("Kebun Cik Labu");

    const created = await browserStore.saveListing(null, input);
    expect(created).toMatchObject({ farmName: "Kebun Cik Labu", districtId: "kota-bharu", crop: "okra" });
    expect(listings.get().some((l) => l.id === created.id)).toBe(true);

    await browserStore.saveListing(created.id, { ...input, active: false, pricePerUnit: 6 });
    expect(listings.get().find((l) => l.id === created.id)).toMatchObject({ active: false, pricePerUnit: 6, createdAt: created.createdAt });

    await browserStore.deleteListing(created.id);
    expect(listings.get().some((l) => l.id === created.id)).toBe(false);
    await expect(browserStore.saveListing(created.id, input)).rejects.toThrow();

    await browserStore.signOut();
    expect(farmer.get()).toBeNull();
    await expect(browserStore.saveListing(null, input)).rejects.toThrow(/sign in/i);
    listings.stop();
    farmer.stop();
  });

  it("keeps a registered farm's listings separate and has no accounts to sign in to", async () => {
    const farmer = await browserStore.register({ name: "Siti", farmName: "Kebun Siti Baru", districtId: "kuala-selangor", whatsapp: "60123456789" });
    const mine = await browserStore.saveListing(null, input);
    expect(mine.farmerId).toBe(farmer.id);
    expect(mine.districtId).toBe("kuala-selangor");
    await expect(browserStore.signIn("a@b.c", "x")).rejects.toThrow();
    // Same farm again keeps its listings; another farm starts fresh.
    await browserStore.register({ name: "Siti", farmName: "Kebun Siti Baru", districtId: "kuala-selangor", whatsapp: null });
    expect(parseSaved(local.data.get(STORE_KEY) ?? null).listings).toHaveLength(1);
    await browserStore.register({ name: "Ali", farmName: "Kebun Ali", districtId: "kinta", whatsapp: null });
    expect(parseSaved(local.data.get(STORE_KEY) ?? null).listings).toHaveLength(0);
  });

  it("ignores corrupt data instead of crashing, and keeps whatever is still good", () => {
    expect(parseSaved("{oops").signedIn).toBeNull();
    expect(parseSaved('"text"').listings).toEqual([]);
    const saved = parseSaved(JSON.stringify({ signedIn: "registered", registered: { id: 1 }, listings: [{ id: "bad" }, { ...input, id: "ok", farmerId: "f", farmName: "F", districtId: "kinta", createdAt: "x" }] }));
    expect(saved.signedIn).toBeNull(); // the farmer record was damaged
    expect(saved.listings.map((l) => l.id)).toEqual(["ok"]);
    local.data.set(STORE_KEY, "garbage");
    const listings = latest<Listing[]>((cb) => browserStore.subscribeListings(cb));
    expect(listings.get().length).toBe(22);
    listings.stop();
  });

  it("still works when storage is blocked, for as long as the page is open", async () => {
    local.blocked = true;
    const farmer = latest<Farmer | null>((cb) => browserStore.subscribeFarmer(cb));
    await browserStore.continueAsDemo();
    expect(farmer.get()?.demo).toBe(true);
    farmer.stop();
    local.blocked = false;
    await browserStore.signOut(); // writes through again and drops the in-memory copy
  });

  it("follows changes made in another tab", () => {
    const cb = vi.fn();
    const stop = browserStore.subscribeFarmer(cb);
    local.data.set(STORE_KEY, JSON.stringify({ signedIn: "demo" }));
    listeners.forEach((fn) => fn({ key: STORE_KEY }));
    expect(cb).toHaveBeenLastCalledWith(demoFarmer);
    stop();
  });
});
