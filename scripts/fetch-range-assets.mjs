/**
 * Downloads the range media into public/__cursor/assets/range. The folder is gitignored, so a fresh clone runs this once:
 *   npm run assets
 * Every file is CC0 and listed in range-assets.json with its sha256. Existing good files are left alone.
 * `--lock` rewrites the hashes after a deliberate change to the list.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const listFile = join(here, "range-assets.json");
const outDir = join(here, "../public/__cursor/assets/range");
const lock = process.argv.includes("--lock");
const list = JSON.parse(await readFile(listFile, "utf8"));
const sha = (buf) => createHash("sha256").update(buf).digest("hex");

/** Pull one member out of a zip by its central directory. */
function unzip(buf, name) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip file");
  let at = buf.readUInt32LE(end + 16);
  for (let i = buf.readUInt16LE(end + 10); i > 0; i--) {
    const nameLen = buf.readUInt16LE(at + 28);
    if (buf.toString("utf8", at + 46, at + 46 + nameLen) === name) {
      const local = buf.readUInt32LE(at + 42);
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const body = buf.subarray(start, start + buf.readUInt32LE(at + 20));
      return buf.readUInt16LE(at + 10) === 0 ? body : inflateRawSync(body);
    }
    at += 46 + nameLen + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
  }
  throw new Error(`${name} is not in the archive`);
}

const downloads = new Map();
function download(url) {
  if (!downloads.has(url)) {
    downloads.set(
      url,
      (async () => {
        for (let attempt = 1; ; attempt++) {
          try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return Buffer.from(await res.arrayBuffer());
          } catch (err) {
            if (attempt === 4) throw new Error(`${url}: ${err.message}`);
            await new Promise((done) => setTimeout(done, attempt * 1500));
          }
        }
      })(),
    );
  }
  return downloads.get(url);
}

let fetched = 0;
async function one(item) {
  const path = join(outDir, item.path);
  const have = await readFile(path).catch(() => null);
  if (have && !lock && sha(have) === item.sha256) return;
  const raw = await download(item.url);
  const body = item.member ? unzip(raw, item.member) : raw;
  if (lock) item.sha256 = sha(body);
  else if (sha(body) !== item.sha256) throw new Error(`${item.path}: the downloaded file does not match its sha256`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(`${path}.part`, body);
  await rename(`${path}.part`, path);
  fetched++;
}

const queue = [...list.files];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let item = queue.shift(); item; item = queue.shift()) await one(item);
  }),
);
if (lock) await writeFile(listFile, `${JSON.stringify(list, null, 2)}\n`);
console.log(`Range media ready: ${list.files.length} files, ${fetched} downloaded.`);
