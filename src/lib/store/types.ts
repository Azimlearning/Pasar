import type { Farmer, FarmerRegistration, Listing, ListingInput } from "@/lib/types";

/**
 * Where farmers and listings live. Two implementations:
 * - browser.ts: localStorage plus sample listings. The default, used by the hosted demo.
 * - firebase.ts: Firebase Auth and Firestore, used when the NEXT_PUBLIC_FIREBASE_* variables are set.
 */
export interface PasarStore {
  kind: "browser" | "firebase";
  /** Calls back now and on every change. Returns an unsubscribe function. */
  subscribeFarmer(cb: (farmer: Farmer | null) => void): () => void;
  subscribeListings(cb: (listings: Listing[]) => void, onError?: (error: Error) => void): () => void;
  register(input: FarmerRegistration): Promise<Farmer>;
  signIn(email: string, password: string): Promise<Farmer>; // browser store: rejects, it has no accounts
  continueAsDemo(): Promise<Farmer>; // firebase store: rejects
  signOut(): Promise<void>;
  /** Creates when id is null. Only the signed-in farmer's own listings. */
  saveListing(id: string | null, input: ListingInput): Promise<Listing>;
  deleteListing(id: string): Promise<void>;
}
