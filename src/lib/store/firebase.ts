// Firebase Auth + Firestore implementation of PasarStore.
// Load it with `await import("@/lib/store/firebase")` only when firebaseConfigured() is true,
// so the Firebase SDK never ends up in the default (localStorage) build.

import { getApp, getApps, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Firestore,
  type Timestamp,
} from "firebase/firestore";
import type { CropId, Farmer, FarmerRegistration, Listing, ListingInput, Unit } from "@/lib/types";
import type { PasarStore } from "./types";
import { firebaseEmulatorEnabled, firebaseEmulatorHosts, readFirebaseConfig } from "./firebaseConfig";

export { firebaseConfigured } from "./firebaseConfig";

// ---------- errors ----------

const ERROR_MESSAGES: Record<string, string> = {
  "auth/email-already-in-use": "That email is already registered. Try signing in instead.",
  "auth/invalid-email": "That email address does not look right.",
  "auth/weak-password": "Choose a longer password (at least 6 characters).",
  "auth/missing-password": "Please enter your password.",
  "auth/user-not-found": "That email and password do not match.",
  "auth/wrong-password": "That email and password do not match.",
  "auth/invalid-credential": "That email and password do not match.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
  "auth/network-request-failed": "Cannot reach the server. Check your internet connection and try again.",
  "auth/operation-not-allowed": "Email sign-in is not switched on for this project yet.",
  "auth/requires-recent-login": "Please sign in again and retry.",
  "permission-denied": "You are not allowed to do that.",
  "unauthenticated": "Please sign in first.",
  "unavailable": "Cannot reach the server. Check your internet connection and try again.",
  "not-found": "That item no longer exists.",
  "deadline-exceeded": "The server took too long to answer. Please try again.",
  "resource-exhausted": "The service is busy right now. Please try again later.",
  "failed-precondition": "That could not be saved right now. Please try again.",
  "invalid-argument": "Some details are not valid. Please check the form.",
};

/** Turns any thrown value, usually a Firebase error, into an Error with a plain sentence. */
export function mapFirebaseError(error: unknown): Error {
  if (error instanceof Error && !("code" in error)) return error;
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
  const short = code.includes("/") && !code.startsWith("auth/") ? code.split("/").pop() ?? code : code;
  const message = ERROR_MESSAGES[code] ?? ERROR_MESSAGES[short] ?? "Something went wrong. Please try again.";
  const mapped = new Error(message, { cause: error });
  return mapped;
}

// ---------- services (created once) ----------

interface Services {
  auth: Auth;
  db: Firestore;
}

let services: Services | null = null;

function getServices(): Services {
  if (services) return services;
  const config = readFirebaseConfig();
  if (!config) throw new Error("Firebase is not configured. Set the NEXT_PUBLIC_FIREBASE_* variables.");
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (firebaseEmulatorEnabled()) {
    const { host, authPort, firestorePort } = firebaseEmulatorHosts();
    connectAuthEmulator(auth, `http://${host}:${authPort}`, { disableWarnings: true });
    connectFirestoreEmulator(db, host, firestorePort);
  }
  services = { auth, db };
  return services;
}

// ---------- document mapping ----------

function toIso(value: unknown): string {
  if (value && typeof (value as Timestamp).toDate === "function") return (value as Timestamp).toDate().toISOString();
  return new Date().toISOString();
}

function toFarmer(uid: string, data: DocumentData): Farmer {
  return {
    id: uid,
    name: String(data.name ?? ""),
    farmName: String(data.farmName ?? ""),
    districtId: String(data.districtId ?? ""),
    whatsapp: typeof data.whatsapp === "string" ? data.whatsapp : null,
    demo: false,
  };
}

function toListing(id: string, data: DocumentData): Listing {
  return {
    id,
    farmerId: String(data.farmerId ?? ""),
    farmName: String(data.farmName ?? ""),
    crop: data.crop as CropId,
    ...(typeof data.variety === "string" && data.variety ? { variety: data.variety } : {}),
    quantity: Number(data.quantity),
    unit: data.unit as Unit,
    pricePerUnit: Number(data.pricePerUnit),
    districtId: String(data.districtId ?? ""),
    pickupInfo: String(data.pickupInfo ?? ""),
    whatsapp: typeof data.whatsapp === "string" ? data.whatsapp : null,
    harvestedOn: String(data.harvestedOn ?? ""),
    active: data.active === true,
    createdAt: toIso(data.createdAt),
    sample: data.sample === true,
  };
}

function cleanWhatsapp(value: string | null): string | null {
  if (value === null) return null;
  const digits = value.replace(/\D/g, "");
  return digits === "" ? null : digits;
}

// ---------- the store ----------

export function createFirebaseStore(): PasarStore {
  const { auth, db } = getServices();

  async function loadFarmer(user: User): Promise<Farmer | null> {
    const snap = await getDoc(doc(db, "users", user.uid));
    return snap.exists() ? toFarmer(user.uid, snap.data()) : null;
  }

  function requireUser(): User {
    const user = auth.currentUser;
    if (!user) throw new Error(ERROR_MESSAGES["unauthenticated"]);
    return user;
  }

  async function readListing(id: string): Promise<Listing> {
    const snap = await getDoc(doc(db, "listings", id));
    if (!snap.exists()) throw new Error(ERROR_MESSAGES["not-found"]);
    return toListing(snap.id, snap.data({ serverTimestamps: "estimate" }));
  }

  return {
    kind: "firebase",

    subscribeFarmer(cb) {
      let active = true;
      let unsubProfile: (() => void) | null = null;
      const unsubAuth = onAuthStateChanged(auth, (user) => {
        unsubProfile?.();
        unsubProfile = null;
        if (!active) return;
        if (!user) {
          cb(null);
          return;
        }
        unsubProfile = onSnapshot(
          doc(db, "users", user.uid),
          (snap) => {
            if (!active) return;
            cb(snap.exists() ? toFarmer(user.uid, snap.data()) : null);
          },
          () => {
            if (active) cb(null);
          },
        );
      });
      return () => {
        active = false;
        unsubAuth();
        unsubProfile?.();
        unsubProfile = null;
      };
    },

    subscribeListings(cb, onError) {
      let active = true;
      let authReady = false;
      let uid: string | null = null;
      let publicRows: Listing[] | null = null;
      let ownRows: Listing[] | null = null; // the farmer's own inactive listings
      let unsubOwn: (() => void) | null = null;

      const fail = (error: unknown) => {
        if (active) onError?.(mapFirebaseError(error));
      };
      const emit = () => {
        if (!active || !authReady || publicRows === null) return;
        if (uid !== null && ownRows === null) return;
        const byId = new Map<string, Listing>();
        for (const row of [...publicRows, ...(ownRows ?? [])]) byId.set(row.id, row);
        cb([...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      };
      const rowsOf = (snap: { docs: { id: string; data(options: { serverTimestamps: "estimate" }): DocumentData }[] }) =>
        snap.docs.map((d) => toListing(d.id, d.data({ serverTimestamps: "estimate" })));

      // Query 1: everything that is active. Allowed for everyone by the rules.
      const unsubPublic = onSnapshot(
        query(collection(db, "listings"), where("active", "==", true)),
        (snap) => {
          publicRows = rowsOf(snap);
          emit();
        },
        fail,
      );

      // Query 2: the signed-in farmer's own inactive listings. Follows sign-in and sign-out.
      const unsubAuth = onAuthStateChanged(auth, (user) => {
        unsubOwn?.();
        unsubOwn = null;
        ownRows = null;
        if (!active) return;
        authReady = true;
        uid = user ? user.uid : null;
        if (user) {
          unsubOwn = onSnapshot(
            query(collection(db, "listings"), where("farmerId", "==", user.uid), where("active", "==", false)),
            (snap) => {
              ownRows = rowsOf(snap);
              emit();
            },
            fail,
          );
        } else {
          emit();
        }
      });

      return () => {
        active = false;
        unsubPublic();
        unsubAuth();
        unsubOwn?.();
        unsubOwn = null;
      };
    },

    async register(input: FarmerRegistration) {
      if (!input.email || !input.password) throw new Error("Enter an email and a password to create your account.");
      let created: User | null = null;
      try {
        const credential = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
        created = credential.user;
        const profile = {
          name: input.name.trim(),
          farmName: input.farmName.trim(),
          districtId: input.districtId,
          whatsapp: cleanWhatsapp(input.whatsapp),
          role: "farmer" as const,
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, "users", created.uid), profile);
        return toFarmer(created.uid, profile);
      } catch (error) {
        // Do not leave an account without a farm profile behind.
        if (created) await deleteUser(created).catch(() => undefined);
        throw mapFirebaseError(error);
      }
    },

    async signIn(email, password) {
      try {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const farmer = await loadFarmer(credential.user);
        if (!farmer) {
          await firebaseSignOut(auth);
          throw new Error("This account has no farm profile. Please register as a farmer first.");
        }
        return farmer;
      } catch (error) {
        throw mapFirebaseError(error);
      }
    },

    async continueAsDemo() {
      throw new Error("Demo mode is not available when Firebase is connected. Register or sign in instead.");
    },

    async signOut() {
      try {
        await firebaseSignOut(auth);
      } catch (error) {
        throw mapFirebaseError(error);
      }
    },

    async saveListing(id, input: ListingInput) {
      try {
        const user = requireUser();
        const variety = input.variety?.trim();
        const fields = {
          crop: input.crop,
          quantity: input.quantity,
          unit: input.unit,
          pricePerUnit: input.pricePerUnit,
          pickupInfo: input.pickupInfo.trim(),
          whatsapp: cleanWhatsapp(input.whatsapp),
          harvestedOn: input.harvestedOn,
          active: input.active,
        };

        if (id === null) {
          const farmer = await loadFarmer(user);
          if (!farmer) throw new Error("This account has no farm profile. Please register as a farmer first.");
          const ref = doc(collection(db, "listings"));
          await setDoc(ref, {
            farmerId: user.uid,
            farmName: farmer.farmName,
            districtId: farmer.districtId,
            ...fields,
            ...(variety ? { variety } : {}),
            createdAt: serverTimestamp(),
            sample: false,
          });
          return await readListing(ref.id);
        }

        await updateDoc(doc(db, "listings", id), { ...fields, variety: variety ? variety : deleteField() });
        return await readListing(id);
      } catch (error) {
        throw mapFirebaseError(error);
      }
    },

    async deleteListing(id) {
      try {
        requireUser();
        await deleteDoc(doc(db, "listings", id));
      } catch (error) {
        throw mapFirebaseError(error);
      }
    },
  };
}
