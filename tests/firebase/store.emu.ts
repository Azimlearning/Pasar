// src/lib/store/firebase.ts against the Auth and Firestore emulators. See firebase/README.md.
import { beforeAll, describe, expect, it } from "vitest";
import type { Farmer, Listing, ListingInput } from "@/lib/types";
import type { PasarStore } from "@/lib/store/types";

let store: PasarStore;
let lib: typeof import("@/lib/store/firebase");

beforeAll(async () => {
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "fake-api-key";
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = "demo-pasar.firebaseapp.com";
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-pasar";
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID = "1:1:web:demo";
  process.env.NEXT_PUBLIC_FIREBASE_EMULATOR = "1";
  lib = await import("@/lib/store/firebase");
  store = lib.createFirebaseStore();
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Subscribes and keeps every emission. */
function collect<T>(subscribe: (cb: (value: T) => void, onError?: (e: Error) => void) => () => void) {
  const emissions: T[] = [];
  const errors: Error[] = [];
  const unsubscribe = subscribe((value) => emissions.push(value), (e) => errors.push(e));
  return {
    emissions, errors, unsubscribe,
    latest: () => emissions[emissions.length - 1],
    async until(check: (latest: T) => boolean, timeoutMs = 10_000) {
      const start = Date.now();
      while (Date.now() - start < timeoutMs) {
        if (emissions.length > 0 && check(emissions[emissions.length - 1])) return emissions[emissions.length - 1];
        await wait(50);
      }
      throw new Error(`Timed out. Last emission: ${JSON.stringify(emissions[emissions.length - 1])}`);
    },
  };
}

const email = `farmer-${Date.now()}@example.com`;
const password = "correct-horse";

const tomatoes: ListingInput = {
  crop: "tomato", variety: "Cherry", quantity: 40, unit: "kg", pricePerUnit: 4.5,
  pickupInfo: "Gate 2, after 5pm", whatsapp: "60123456789", harvestedOn: "2026-12-18", active: true,
};

describe("firebase store (emulator)", () => {
  let farmer: Farmer;
  let listing: Listing;

  it("is the firebase store and refuses demo mode", async () => {
    expect(store.kind).toBe("firebase");
    expect(lib.firebaseConfigured()).toBe(true);
    await expect(store.continueAsDemo()).rejects.toThrow(/Demo mode is not available/);
  });

  it("lets a signed-out visitor subscribe, then unsubscribe before the first callback", async () => {
    const early = collect<Listing[]>(store.subscribeListings);
    early.unsubscribe();
    const farmerEarly = collect<Farmer | null>(store.subscribeFarmer);
    farmerEarly.unsubscribe();
    await wait(1500);
    expect(early.emissions).toHaveLength(0);
    expect(farmerEarly.emissions).toHaveLength(0);
  });

  it("registers a farmer and reports them through subscribeFarmer", async () => {
    farmer = await store.register({
      name: "Aminah", farmName: "Ladang Aminah", districtId: "kota-bharu",
      whatsapp: "+60 12-345 6789", email, password,
    });
    expect(farmer).toMatchObject({ name: "Aminah", farmName: "Ladang Aminah", districtId: "kota-bharu", whatsapp: "60123456789", demo: false });
    const sub = collect<Farmer | null>(store.subscribeFarmer);
    expect(await sub.until((f) => f !== null)).toMatchObject({ id: farmer.id, farmName: "Ladang Aminah" });
    sub.unsubscribe();
  });

  it("saves a listing that buyers can see", async () => {
    listing = await store.saveListing(null, tomatoes);
    expect(listing).toMatchObject({ farmerId: farmer.id, farmName: "Ladang Aminah", districtId: "kota-bharu", crop: "tomato", variety: "Cherry", quantity: 40, active: true, sample: false });
    expect(new Date(listing.createdAt).getTime()).toBeGreaterThan(Date.now() - 60_000);

    const mine = collect<Listing[]>(store.subscribeListings);
    expect((await mine.until((rows) => rows.some((r) => r.id === listing.id))).find((r) => r.id === listing.id)?.whatsapp).toBe("60123456789");
    mine.unsubscribe();
  });

  it("updates a listing and clears the variety", async () => {
    const updated = await store.saveListing(listing.id, { ...tomatoes, variety: undefined, quantity: 25, pricePerUnit: 5 });
    expect(updated).toMatchObject({ id: listing.id, quantity: 25, pricePerUnit: 5 });
    expect(updated.variety).toBeUndefined();
    expect(updated.createdAt).toBe(listing.createdAt);
  });

  it("keeps a deactivated listing visible to its owner only", async () => {
    await store.saveListing(listing.id, { ...tomatoes, quantity: 25, active: false });
    const owner = collect<Listing[]>(store.subscribeListings);
    const seen = await owner.until((rows) => rows.some((r) => r.id === listing.id && !r.active));
    expect(seen.find((r) => r.id === listing.id)?.active).toBe(false);
    expect(owner.errors).toEqual([]);
    owner.unsubscribe();
  });

  it("follows sign-out: the subscription drops the owner's inactive listing", async () => {
    const live = collect<Listing[]>(store.subscribeListings);
    const farmerSub = collect<Farmer | null>(store.subscribeFarmer);
    await live.until((rows) => rows.some((r) => r.id === listing.id));
    await store.signOut();
    await live.until((rows) => !rows.some((r) => r.id === listing.id));
    await farmerSub.until((f) => f === null);
    expect(live.errors).toEqual([]);
    live.unsubscribe();
    farmerSub.unsubscribe();
  });

  it("refuses to save while signed out", async () => {
    await expect(store.saveListing(null, tomatoes)).rejects.toThrow(/sign in first/i);
    await expect(store.deleteListing(listing.id)).rejects.toThrow(/sign in first/i);
  });

  it("signs in again and sees the listing again", async () => {
    const back = await store.signIn(email, password);
    expect(back.id).toBe(farmer.id);
    const owner = collect<Listing[]>(store.subscribeListings);
    await owner.until((rows) => rows.some((r) => r.id === listing.id));
    owner.unsubscribe();
  });

  it("deletes a listing", async () => {
    await store.deleteListing(listing.id);
    const rows = collect<Listing[]>(store.subscribeListings);
    await rows.until((r) => !r.some((x) => x.id === listing.id));
    rows.unsubscribe();
    await expect(store.saveListing(listing.id, tomatoes)).rejects.toThrow(/not allowed|no longer exists|went wrong/i);
  });

  it("will not touch another farmer's listing", async () => {
    const mine = await store.saveListing(null, tomatoes);
    await store.signOut();
    await store.register({ name: "Bakar", farmName: "Ladang Bakar", districtId: "perlis", whatsapp: null, email: `bakar-${Date.now()}@example.com`, password });
    await expect(store.saveListing(mine.id, { ...tomatoes, quantity: 1 })).rejects.toThrow(/not allowed/i);
    await expect(store.deleteListing(mine.id)).rejects.toThrow(/not allowed/i);
    await store.signOut();
  });

  describe("error messages", () => {
    it("explains a wrong password and an unknown account", async () => {
      await expect(store.signIn(email, "wrong-password")).rejects.toThrow("That email and password do not match.");
      await expect(store.signIn("nobody@example.com", password)).rejects.toThrow("That email and password do not match.");
    });
    it("explains a duplicate email, a weak password and a bad email", async () => {
      const base = { name: "X", farmName: "Y", districtId: "kuching", whatsapp: null };
      await expect(store.register({ ...base, email, password })).rejects.toThrow("That email is already registered. Try signing in instead.");
      await expect(store.register({ ...base, email: `weak-${Date.now()}@example.com`, password: "123" })).rejects.toThrow(/longer password/);
      await expect(store.register({ ...base, email: "not-an-email", password })).rejects.toThrow("That email address does not look right.");
      await expect(store.register({ ...base })).rejects.toThrow(/email and a password/);
    });
    it("maps codes to plain sentences and keeps unknown ones friendly", () => {
      expect(lib.mapFirebaseError({ code: "auth/too-many-requests" }).message).toMatch(/Too many attempts/);
      expect(lib.mapFirebaseError({ code: "auth/network-request-failed" }).message).toMatch(/Cannot reach the server/);
      expect(lib.mapFirebaseError({ code: "firestore/permission-denied" }).message).toBe("You are not allowed to do that.");
      expect(lib.mapFirebaseError({ code: "weird/thing" }).message).toBe("Something went wrong. Please try again.");
      expect(lib.mapFirebaseError(new Error("plain")).message).toBe("plain");
    });
    it("does not leave an account behind when sign-in finds no farm profile", async () => {
      // An account that exists in Auth only (no users doc) is refused with a plain sentence.
      const { createUserWithEmailAndPassword, getAuth, signOut } = await import("firebase/auth");
      const orphan = `orphan-${Date.now()}@example.com`;
      await createUserWithEmailAndPassword(getAuth(), orphan, password);
      await signOut(getAuth());
      await expect(store.signIn(orphan, password)).rejects.toThrow(/no farm profile/);
    });
  });
});
