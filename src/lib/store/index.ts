import { firebaseConfigured } from "@/lib/store/firebaseConfig";
import type { PasarStore } from "@/lib/store/types";

let pending: Promise<PasarStore> | null = null;

/**
 * Firebase when the app was built with a project configured, otherwise this browser's own storage.
 * The Firebase SDK is only downloaded in the first case.
 */
export function getStore(): Promise<PasarStore> {
  pending ??= firebaseConfigured()
    ? import("@/lib/store/firebase").then((m) => m.createFirebaseStore())
    : import("@/lib/store/browser").then((m) => m.browserStore);
  pending.catch(() => {
    pending = null; // let a retry try again
  });
  return pending;
}

export const storeKind = (): PasarStore["kind"] => (firebaseConfigured() ? "firebase" : "browser");
