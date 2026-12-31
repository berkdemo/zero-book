// First download of code and styles, gzipped, against the size on record. Run after npm run build. --write sets a new record.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const record = new URL("bundle-size.json", import.meta.url);
const html = readFileSync("dist/index.html", "utf8");
const first = [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]);
const all = readdirSync("dist/assets").filter((f) => /\.(js|css)$/.test(f)).map((f) => [f, gzipSync(readFileSync(`dist/assets/${f}`)).length]);
const kb = Math.round(all.filter(([f]) => first.includes(`assets/${f}`)).reduce((n, [, size]) => n + size, 0) / 1024);
if (process.argv.includes("--write")) writeFileSync(record, `${JSON.stringify({ gzipKb: kb })}\n`);
const { gzipKb } = JSON.parse(readFileSync(record, "utf8"));
for (const [f, size] of all.sort((a, b) => b[1] - a[1])) console.log(`${String(Math.round(size / 1024)).padStart(5)} KB  ${f}`);
const ok = kb > 0 && kb <= gzipKb * 1.1;
console.log(`${ok ? "ok  " : "FAIL"} first download ${kb} KB, on record ${gzipKb} KB`);
process.exit(ok ? 0 : 1);
