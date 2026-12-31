import { defineConfig } from "vitest/config";

// The floors are set by the parts that decide where a bullet lands. Sound needs a sound card and is covered by mute.test.ts and the browser checks.
export default defineConfig({
  define: { __BUILD__: JSON.stringify({ version: "0.0.0", commit: "test", date: "2026-01-01" }) },
  test: {
    environment: "node",
    // A shared runner with coverage on takes many times as long as a desk. Late is not wrong.
    testTimeout: 60000,
    include: ["src/**/*.test.ts", "desktop/*.test.js", "server/*.test.ts"],
    coverage: {
      include: ["src/ballistics/**", "src/game/**"],
      exclude: ["**/*.test.ts", "src/game/audio.ts", "src/game/replay.ts"],
      reporter: ["text-summary"],
      thresholds: { "src/ballistics/**": { lines: 90 }, "src/game/**": { lines: 75 } },
    },
  },
});
