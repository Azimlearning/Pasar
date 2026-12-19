// No Firebase SDK import here on purpose: this file is safe to load in the default build.
// The variable names are written out in full so Next.js can inline them at build time.

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

/** The web config, or null when any of the four required variables is missing or empty. */
export function readFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return { apiKey, authDomain, projectId, appId };
}

/** True when the app was built with a Firebase project configured. */
export function firebaseConfigured(): boolean {
  return readFirebaseConfig() !== null;
}

/** True when NEXT_PUBLIC_FIREBASE_EMULATOR=1: talk to the local emulators instead of a live project. */
export function firebaseEmulatorEnabled(): boolean {
  return process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "1";
}

/** Emulator addresses, with the ports from firebase.json as defaults. */
export function firebaseEmulatorHosts(): { host: string; authPort: number; firestorePort: number } {
  const host = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST || "127.0.0.1";
  const authPort = Number(process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_PORT) || 9099;
  const firestorePort = Number(process.env.NEXT_PUBLIC_FIREBASE_FIRESTORE_EMULATOR_PORT) || 8085;
  return { host, authPort, firestorePort };
}
