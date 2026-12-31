import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

const commit = () => {
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "local";
  }
};
const build = { version: JSON.parse(readFileSync("package.json", "utf8")).version, commit: commit(), date: new Date().toISOString().slice(0, 10) };

export default defineConfig({
  base: "./",
  define: { __BUILD__: JSON.stringify(build) },
  server: { host: "127.0.0.1", port: 4173 },
  preview: { host: "127.0.0.1", port: 4173 },
});
