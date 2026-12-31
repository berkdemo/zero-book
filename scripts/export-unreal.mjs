// Runs export-unreal.ts through Vite, which already knows how to read the game's sources.
import { runnerImport } from "vite";
await runnerImport("./scripts/export-unreal.ts", { configFile: false, logLevel: "warn" });
