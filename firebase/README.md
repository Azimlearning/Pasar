# Pasar: optional Firebase backend

Pasar runs without any of this. By default the app keeps farmers and listings in the browser (localStorage) and shows sample listings. This folder is only for running Pasar on Firebase, with real farmer accounts and a shared listings database.

**Honest status:** this has been tested on the local Firebase emulator only. It has never been run against a live Firebase project.

## What is in here

| Path | What it does |
| --- | --- |
| `firestore.rules` | Security rules. Everything is denied unless a rule allows it. |
| `firestore.indexes.json` | Empty. The app's queries need no custom index. |
| `functions/` | Cloud Function `refreshRiskScores`: every 6 hours it reads the app's `/api/risk` and writes `riskScores/{districtId}`. |
| `../firebase.json`, `../.firebaserc` | Firebase CLI config. `.firebaserc` only names the emulator project `demo-pasar`. |
| `../src/lib/store/firebase.ts` | The store the app uses when the `NEXT_PUBLIC_FIREBASE_*` variables are set. |

Who can do what: anyone can read active listings and `riskScores`. A farmer can also read, edit and delete their own listings, including inactive ones. Only the farmer can read their own profile (`users/{uid}`). Browsers can never write `riskScores`; only the Cloud Function can. Buyers need no account.

## Set it up on a real project

1. In the [Firebase console](https://console.firebase.google.com) create a project (the Blaze plan is needed for Cloud Functions; rules and Auth work on the free plan).
2. Build > Authentication > Sign-in method: turn on **Email/Password**.
3. Build > Firestore Database: create a database (production mode).
4. Project settings > Your apps: add a **Web app** and copy its config.
5. Put the config in `.env.local` at the repo root (see `.env.example`):
   `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID`. Build the app again. With all four set, Pasar switches to Firebase.
6. Log in and deploy. Add your project id with `npx firebase-tools use --add` (this edits `.firebaserc`; do not commit your real project id if the repo is public and you would rather not).
   ```
   npx firebase-tools login
   npx firebase-tools deploy --only firestore
   ```
7. Cloud Function: install and deploy. It asks for `RISK_API_URL`, the address of your deployed app's `/api/risk`.
   ```
   npm --prefix firebase/functions install
   npx firebase-tools deploy --only functions
   ```
   The function skips a snapshot marked `fallback` (the app's bundled copy, used when the weather service is down) for any district that already has newer stored data.

## Run it on the emulator (no login, no cloud)

You need Java 25 or newer for the Firestore emulator (firebase-tools 16 requires it).

1. In `.env.local` set the four variables to any text, plus `NEXT_PUBLIC_FIREBASE_EMULATOR=1`.
2. Start the emulators: `npx firebase-tools emulators:start --only auth,firestore --project demo-pasar`
   Auth is on port 9099 and Firestore on 8085 (set in `firebase.json`; change `NEXT_PUBLIC_FIREBASE_*_EMULATOR_PORT` if you move them).

## Run the emulator tests

The default `npx vitest run` does not touch the emulator. The emulator tests are the `tests/firebase/*.emu.ts` files: the security rules, and the store against Auth and Firestore.

```
npm --prefix firebase install
npx firebase-tools emulators:exec --only auth,firestore --project demo-pasar "npx vitest run --config firebase/vitest.emulator.config.mts"
```

`npm --prefix firebase install` adds `@firebase/rules-unit-testing` (kept out of the app's own dependencies). `emulators:exec` starts the emulators, runs the tests, and stops them.

The pure risk-mapping logic has ordinary unit tests in `tests/firebase/riskMapping.test.ts` that run with `npx vitest run`.
