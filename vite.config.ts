import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { release } from "./scripts/release-plugin";
import { plainText } from "./src/data/plain";

const commit = () => {
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "local";
  }
};
const build = { version: JSON.parse(readFileSync("package.json", "utf8")).version, commit: commit(), date: new Date().toISOString().slice(0, 10) };

/** VITE_PLAIN_NAMES=1 npm run build: no brand names, same figures. */
const plainNames: Plugin = {
  name: "plain-names",
  enforce: "pre",
  apply: () => Boolean(process.env.VITE_PLAIN_NAMES),
  transform: (code, id) => (/\/src\/(main|data\/(lessons|glossary|cases|coachVideos)|i18n\/[^/]+)\.(ts|json)$/.test(id) ? plainText(code) : null),
};

export default defineConfig({
  base: "./",
  plugins: [plainNames, release],
  define: { __BUILD__: JSON.stringify(build), __KTX2__: JSON.stringify(process.env.ZB_KTX2?.split(",").filter(Boolean) ?? []) },
  server: { host: "127.0.0.1", port: 4173 },
  preview: { host: "127.0.0.1", port: 4173 },
});
