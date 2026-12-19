// Firestore security rules, run against the local emulator. See firebase/README.md.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";

// @firebase/rules-unit-testing works on the compat build of the Firebase SDK. Load it and the modular
// functions with require(), so both use the same CommonJS copy of Firestore (two copies break instanceof checks).
// The test-only package lives in firebase/node_modules, the SDK in the root node_modules.
const requireFromRoot = createRequire(`${process.cwd()}/package.json`);
const requireFromFirebase = createRequire(`${process.cwd()}/firebase/package.json`);
const { assertFails, assertSucceeds, initializeTestEnvironment } =
  requireFromFirebase("@firebase/rules-unit-testing") as typeof import("@firebase/rules-unit-testing");
const { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } =
  requireFromRoot("firebase/firestore") as typeof import("firebase/firestore");

let env: RulesTestEnvironment;

const ALICE = "alice";
const BOB = "bob";

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-pasar-rules",
    firestore: { rules: readFileSync("firebase/firestore.rules", "utf8") },
  });
});

afterAll(async () => {
  await env?.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", ALICE), profile("Alice", "Alice Farm", "kota-bharu"));
    await setDoc(doc(db, "users", BOB), profile("Bob", "Bob Farm", "perlis"));
    await setDoc(doc(db, "listings", "alice-active"), listing(ALICE, "Alice Farm", "kota-bharu", { active: true }));
    await setDoc(doc(db, "listings", "alice-hidden"), listing(ALICE, "Alice Farm", "kota-bharu", { active: false }));
    await setDoc(doc(db, "riskScores", "kota-bharu"), { score: 70, level: "HIGH", lastUpdated: new Date(), forecast7d: [] });
  });
});

function profile(name: string, farmName: string, districtId: string, extra: Record<string, unknown> = {}) {
  return { name, farmName, districtId, whatsapp: "60123456789", role: "farmer", createdAt: new Date(), ...extra };
}

function listing(farmerId: string, farmName: string, districtId: string, extra: Record<string, unknown> = {}) {
  return {
    farmerId, farmName, districtId,
    crop: "tomato", quantity: 50, unit: "kg", pricePerUnit: 4.5,
    pickupInfo: "Gate 2", whatsapp: "60123456789", harvestedOn: "2026-12-18",
    active: true, createdAt: new Date(), sample: false,
    ...extra,
  };
}

/** A new listing the way the app writes it: server timestamp for createdAt. */
function newListing(extra: Record<string, unknown> = {}) {
  return listing(ALICE, "Alice Farm", "kota-bharu", { createdAt: serverTimestamp(), ...extra });
}

const alice = () => env.authenticatedContext(ALICE).firestore();
const bob = () => env.authenticatedContext(BOB).firestore();
const anon = () => env.unauthenticatedContext().firestore();

describe("default deny", () => {
  it("denies unknown collections to everyone", async () => {
    await assertFails(getDoc(doc(alice(), "secrets", "x")));
    await assertFails(setDoc(doc(alice(), "secrets", "x"), { a: 1 }));
    await assertFails(getDoc(doc(anon(), "secrets", "x")));
  });
});

describe("users", () => {
  it("lets the owner read their own profile", async () => {
    await assertSucceeds(getDoc(doc(alice(), "users", ALICE)));
  });
  it("hides a profile from other farmers and from signed-out visitors", async () => {
    await assertFails(getDoc(doc(bob(), "users", ALICE)));
    await assertFails(getDoc(doc(anon(), "users", ALICE)));
    await assertFails(getDocs(collection(alice(), "users")));
  });
  it("lets a farmer create their own valid profile", async () => {
    const carol = env.authenticatedContext("carol").firestore();
    await assertSucceeds(setDoc(doc(carol, "users", "carol"), profile("Carol", "Carol Farm", "kuching", { createdAt: serverTimestamp(), whatsapp: null })));
  });
  it("denies creating a profile for someone else or when signed out", async () => {
    await assertFails(setDoc(doc(bob(), "users", "carol"), profile("Carol", "Carol Farm", "kuching", { createdAt: serverTimestamp() })));
    await assertFails(setDoc(doc(anon(), "users", "carol"), profile("Carol", "Carol Farm", "kuching", { createdAt: serverTimestamp() })));
  });
  it("denies a bad profile: role, extra keys, missing keys, bad types and lengths", async () => {
    const carol = env.authenticatedContext("carol").firestore();
    const ref = doc(carol, "users", "carol");
    const ok = () => profile("Carol", "Carol Farm", "kuching", { createdAt: serverTimestamp() });
    await assertFails(setDoc(ref, { ...ok(), role: "admin" }));
    await assertFails(setDoc(ref, { ...ok(), isAdmin: true }));
    const { farmName: _drop, ...missing } = ok();
    void _drop;
    await assertFails(setDoc(ref, missing));
    await assertFails(setDoc(ref, { ...ok(), name: "" }));
    await assertFails(setDoc(ref, { ...ok(), name: "x".repeat(81) }));
    await assertFails(setDoc(ref, { ...ok(), whatsapp: "+60 12-345" }));
    await assertFails(setDoc(ref, { ...ok(), districtId: "Kota Bharu!" }));
    await assertFails(setDoc(ref, { ...ok(), createdAt: new Date("2020-01-01") }));
  });
  it("lets the owner edit their profile but never the role or the creation time", async () => {
    await assertSucceeds(updateDoc(doc(alice(), "users", ALICE), { farmName: "Alice Orchard" }));
    await assertFails(updateDoc(doc(alice(), "users", ALICE), { role: "admin" }));
    await assertFails(updateDoc(doc(alice(), "users", ALICE), { createdAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(bob(), "users", ALICE), { farmName: "Hijacked" }));
  });
  it("never lets a profile be deleted by a client", async () => {
    await assertFails(deleteDoc(doc(alice(), "users", ALICE)));
  });
});

describe("listings: reading", () => {
  it("shows active listings to signed-out visitors", async () => {
    await assertSucceeds(getDocs(query(collection(anon(), "listings"), where("active", "==", true))));
    await assertSucceeds(getDoc(doc(anon(), "listings", "alice-active")));
  });
  it("hides inactive listings from visitors and other farmers", async () => {
    await assertFails(getDoc(doc(anon(), "listings", "alice-hidden")));
    await assertFails(getDoc(doc(bob(), "listings", "alice-hidden")));
  });
  it("lets the owner read their own inactive listings, by document and by query", async () => {
    await assertSucceeds(getDoc(doc(alice(), "listings", "alice-hidden")));
    await assertSucceeds(getDocs(query(collection(alice(), "listings"), where("farmerId", "==", ALICE), where("active", "==", false))));
  });
  it("denies an unfiltered listing query and a query for someone else's inactive listings", async () => {
    await assertFails(getDocs(collection(anon(), "listings")));
    await assertFails(getDocs(collection(alice(), "listings")));
    await assertFails(getDocs(query(collection(bob(), "listings"), where("farmerId", "==", ALICE), where("active", "==", false))));
    await assertFails(getDocs(query(collection(anon(), "listings"), where("active", "==", false))));
  });
});

describe("listings: creating", () => {
  const create = (data: Record<string, unknown>, db = alice()) => setDoc(doc(db, "listings", "new1"), data);

  it("allows a valid listing, with or without a variety", async () => {
    await assertSucceeds(create(newListing()));
    await assertSucceeds(setDoc(doc(alice(), "listings", "new2"), newListing({ variety: "Cherry" })));
    await assertSucceeds(setDoc(doc(alice(), "listings", "new3"), newListing({ whatsapp: null, pickupInfo: "" })));
  });
  it("denies a signed-out visitor, a farmer without a profile, and a stolen farmerId", async () => {
    await assertFails(create(newListing(), anon()));
    await assertFails(create(newListing(), env.authenticatedContext("nobody").firestore()));
    await assertFails(create(newListing({ farmerId: BOB })));
    await assertFails(create(newListing(), bob()));
  });
  it("denies sample: true and a client-chosen createdAt", async () => {
    await assertFails(create(newListing({ sample: true })));
    await assertFails(create(newListing({ createdAt: new Date("2020-01-01") })));
  });
  it("denies a farmName or districtId that differs from the owner's profile", async () => {
    await assertFails(create(newListing({ farmName: "Someone Else's Farm" })));
    await assertFails(create(newListing({ districtId: "perlis" })));
  });
  it("denies a crop, unit, or number outside the allowed range", async () => {
    await assertFails(create(newListing({ crop: "cannabis" })));
    await assertFails(create(newListing({ unit: "tonne" })));
    await assertFails(create(newListing({ quantity: 0 })));
    await assertFails(create(newListing({ quantity: -3 })));
    await assertFails(create(newListing({ quantity: 1000001 })));
    await assertFails(create(newListing({ quantity: "50" })));
    await assertFails(create(newListing({ pricePerUnit: 0 })));
    await assertFails(create(newListing({ pricePerUnit: 10001 })));
    await assertFails(create(newListing({ pricePerUnit: "4.5" })));
  });
  it("denies bad strings: whatsapp, dates, lengths", async () => {
    await assertFails(create(newListing({ whatsapp: "call me" })));
    await assertFails(create(newListing({ whatsapp: "+60123456789" })));
    await assertFails(create(newListing({ harvestedOn: "yesterday" })));
    await assertFails(create(newListing({ pickupInfo: "x".repeat(301) })));
    await assertFails(create(newListing({ variety: "" })));
    await assertFails(create(newListing({ variety: "x".repeat(61) })));
    await assertFails(create(newListing({ active: "yes" })));
  });
  it("denies extra and missing keys", async () => {
    await assertFails(create(newListing({ email: "alice@example.com" })));
    const { crop: _crop, ...missing } = newListing();
    void _crop;
    await assertFails(create(missing));
  });
});

describe("listings: updating and deleting", () => {
  it("lets the owner edit and deactivate", async () => {
    await assertSucceeds(updateDoc(doc(alice(), "listings", "alice-active"), { quantity: 20, pricePerUnit: 5 }));
    await assertSucceeds(updateDoc(doc(alice(), "listings", "alice-active"), { active: false }));
    await assertSucceeds(updateDoc(doc(alice(), "listings", "alice-hidden"), { active: true }));
  });
  it("denies other farmers and visitors", async () => {
    await assertFails(updateDoc(doc(bob(), "listings", "alice-active"), { quantity: 1 }));
    await assertFails(updateDoc(doc(anon(), "listings", "alice-active"), { quantity: 1 }));
  });
  it("denies changing the owner, creation time, sample flag, farmName or districtId", async () => {
    const ref = doc(alice(), "listings", "alice-active");
    await assertFails(updateDoc(ref, { farmerId: BOB }));
    await assertFails(updateDoc(ref, { createdAt: serverTimestamp() }));
    await assertFails(updateDoc(ref, { sample: true }));
    await assertFails(updateDoc(ref, { farmName: "Renamed" }));
    await assertFails(updateDoc(ref, { districtId: "perlis" }));
  });
  it("denies an update that breaks validation", async () => {
    const ref = doc(alice(), "listings", "alice-active");
    await assertFails(updateDoc(ref, { quantity: 0 }));
    await assertFails(updateDoc(ref, { crop: "durian-x" }));
    await assertFails(updateDoc(ref, { whatsapp: "abc" }));
    await assertFails(updateDoc(ref, { secret: 1 }));
  });
  it("lets only the owner delete", async () => {
    await assertFails(deleteDoc(doc(bob(), "listings", "alice-active")));
    await assertFails(deleteDoc(doc(anon(), "listings", "alice-active")));
    await assertSucceeds(deleteDoc(doc(alice(), "listings", "alice-active")));
    await assertSucceeds(deleteDoc(doc(alice(), "listings", "alice-hidden")));
  });
});

describe("riskScores", () => {
  it("is readable by everyone", async () => {
    await assertSucceeds(getDoc(doc(anon(), "riskScores", "kota-bharu")));
    await assertSucceeds(getDocs(collection(anon(), "riskScores")));
  });
  it("is never writable by a client", async () => {
    const data = { score: 1, level: "LOW", lastUpdated: new Date(), forecast7d: [] };
    await assertFails(setDoc(doc(alice(), "riskScores", "kota-bharu"), data));
    await assertFails(setDoc(doc(alice(), "riskScores", "new"), data));
    await assertFails(updateDoc(doc(alice(), "riskScores", "kota-bharu"), { score: 1 }));
    await assertFails(deleteDoc(doc(alice(), "riskScores", "kota-bharu")));
    await assertFails(setDoc(doc(anon(), "riskScores", "new"), data));
  });
});
