// Packs a release into release/: the game for itch.io, the trial for Steam, notices, pictures, notes, check sums. Nothing is uploaded; that waits for the owner's yes.
// npm run release            what is packed is built anew
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const OUT = resolve("release");
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const call = (cmd, args, more = {}) => execFileSync(cmd, args, { stdio: "inherit", ...more });
const commit = execFileSync("git", ["rev-parse", "--short=7", "HEAD"]).toString().trim();
const dirty = execFileSync("git", ["status", "--porcelain"]).toString().trim() !== "";

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "pictures"), { recursive: true });
for (const [name, env] of [["demo", { VITE_DEMO: "1" }], ["web", {}]]) {
  // The full game is built last, so that dist/ is the game and not the trial.
  call(process.execPath, ["node_modules/vite/bin/vite.js", "build", "--logLevel", "warn"], { env: { ...process.env, ...env } });
  call(process.execPath, ["scripts/check-dist.mjs"]);
  call("zip", ["-qr", join(OUT, `zero-book-${version}-${name}.zip`), "."], { cwd: "dist" });
}
for (const f of ["CREDITS.md", "docs/known-issues.md", "docs/release-candidate.md", "dist/THIRD-PARTY.txt"]) copyFileSync(f, join(OUT, f.split("/").pop()));
if (existsSync("store")) for (const f of readdirSync("store")) if (/^steam-|-1920x1080/.test(f)) copyFileSync(join("store", f), join(OUT, "pictures", f));

const files = readdirSync(OUT, { recursive: true }).map(String).filter((f) => statSync(join(OUT, f)).isFile()).sort();
const sum = (f) => createHash("sha256").update(readFileSync(join(OUT, f))).digest("hex");
writeFileSync(join(OUT, "SHA256SUMS"), files.map((f) => `${sum(f)}  ${f}\n`).join(""));
writeFileSync(join(OUT, "READ-ME-FIRST.txt"), `Zero Book ${version}, commit ${commit}${dirty ? " with changes that are not committed" : ""}\n\nNot published. Before it goes anywhere: release-candidate.md to the end, and the owner's yes in writing.\nThe Mac app comes from GitHub: Actions, Mac app, Artifacts.\n${files.some((f) => f.startsWith("pictures/")) ? "" : "Pictures are missing: run scripts/store-shots.cjs first.\n"}`);
console.log(files.map((f) => `${(statSync(join(OUT, f)).size / 1048576).toFixed(1).padStart(7)} MB  ${f}`).join("\n"));
