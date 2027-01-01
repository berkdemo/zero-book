/**
 * npm run build:mac            on a Mac: desktop/out/Zero Book-<version>-arm64.dmg
 * npm run build:mac -- --universal   one app for Apple Silicon and Intel
 * npm run build:mac -- --dir   only the app folder, for this system. Works on Linux too, for tests.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { packTextures } from "./pack-textures.mjs";

const args = process.argv.slice(2);
const run = (cmd, list, cwd = ".") => execFileSync(cmd, list, { cwd, stdio: "inherit" });

if (!existsSync("public/__cursor/assets/range")) run("npm", ["run", "assets"]);
if (!existsSync("desktop/node_modules/ktx2-encoder")) run("npm", ["ci", "--no-audit", "--no-fund"], "desktop");
// ZB_PACK=1 carries the ground as KTX2. Off until somebody has compared both on a real graphics card.
const packed = process.env.ZB_PACK ? await packTextures() : {};
process.env.ZB_KTX2 = Object.keys(packed).join();
run("npm", ["run", "build"]);
rmSync("desktop/web", { recursive: true, force: true });
// Real copies, never links: some of these files are taken out again below.
cpSync("dist", "desktop/web", { recursive: true, dereference: true });
for (const unused of ["sw.js", "_headers", "range/draco"]) rmSync(`desktop/web/${unused}`, { recursive: true, force: true });

for (const [name, file] of Object.entries(packed)) {
  const tex = `desktop/web/__cursor/assets/range/tex/${name}`;
  rmSync(`${tex}.jpg`);
  cpSync(file, `${tex}.ktx2`);
}

// The icon is drawn from the same mark as the favicon. An .icns file is a row of PNGs with a small header.
const { Resvg } = createRequire(new URL("../desktop/package.json", import.meta.url))("@resvg/resvg-js");
const svg = readFileSync("desktop/build/icon.svg", "utf8");
const png = (size) => new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
const entry = (type, body) => {
  const head = Buffer.alloc(8);
  head.write(type, "latin1");
  head.writeUInt32BE(body.length + 8, 4);
  return Buffer.concat([head, body]);
};
const parts = Buffer.concat([["ic07", 128], ["ic08", 256], ["ic09", 512], ["ic10", 1024], ["ic11", 32], ["ic12", 64], ["ic13", 256], ["ic14", 512]].map(([type, size]) => entry(type, png(size))));
mkdirSync("desktop/build", { recursive: true });
writeFileSync("desktop/build/icon.icns", entry("icns", parts));

const target = args.includes("--dir") ? [process.platform === "darwin" ? "--mac" : "--linux", "dir"] : ["--mac"];
const arch = args.includes("--universal") ? "--universal" : args.includes("--dir") && process.platform !== "darwin" ? "--x64" : "--arm64";
run("npx", ["electron-builder", "--config", "builder.cjs", ...target, arch, "--publish", "never"], "desktop");
