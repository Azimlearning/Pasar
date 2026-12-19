import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Runs the emulator tests (tests/firebase/*.emu.ts). Start it through the emulators, see firebase/README.md:
//   npx firebase-tools emulators:exec --only auth,firestore --project demo-pasar "npx vitest run --config firebase/vitest.emulator.config.mts"
export default defineConfig({
  root: fileURLToPath(new URL("..", import.meta.url)),
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../src", import.meta.url)),
    },
  },
  test: {
    include: ["tests/firebase/**/*.emu.ts"],
    environment: "node",
    fileParallelism: false, // the files share one emulator
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
