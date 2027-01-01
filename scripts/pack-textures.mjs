/**
 * Turns the ground photographs into KTX2 (UASTC with Zstandard) for the Mac app. `npm run build:mac` runs it.
 * Finished files are kept in desktop/build/tex under the hash of their JPEG, so only a changed picture is packed again.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";

const SETTINGS = "uastc2-1";
const need = createRequire(new URL("../desktop/package.json", import.meta.url));

if (isMainThread) {
  // Nothing here. packTextures() is called by build-mac.mjs.
} else {
  const { encodeToKTX2 } = await import(new URL("../desktop/node_modules/ktx2-encoder/dist/node/index.js", import.meta.url).href);
  const jpeg = need("jpeg-js");
  console.log = () => {};
  for (const { from, to, color, normal } of workerData) {
    const body = await encodeToKTX2(new Uint8Array(readFileSync(from)), {
      isUASTC: true,
      isKTX2File: true,
      generateMipmap: true,
      needSupercompression: true,
      enableDebug: false,
      // three.js turns a JPEG over when it uploads it. A packed picture has to come turned over.
      isYFlip: true,
      isPerceptual: color,
      isSetKTX2SRGBTransferFunc: color,
      isNormalMap: normal,
      imageDecoder: async (buf) => jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 1024 }),
    });
    writeFileSync(`${to}.part`, body);
    renameSync(`${to}.part`, to);
    parentPort.postMessage(to);
  }
}

/** Width and height out of the JPEG's own header. */
export function jpegSize(buf) {
  for (let i = 2; i < buf.length; i += 2 + buf.readUInt16BE(i + 2)) {
    const mark = buf[i + 1];
    if (mark === 0xc0 || mark === 0xc2) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
  }
  return [0, 0];
}

/** Packs what can be packed. Returns name to file, for the build to put in place of the JPEG. */
export async function packTextures(dir = "public/__cursor/assets/range/tex", kept = "desktop/build/tex") {
  mkdirSync(kept, { recursive: true });
  const out = {};
  const jobs = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".jpg"))) {
    const body = readFileSync(`${dir}/${file}`);
    const [w, h] = jpegSize(body);
    // Cards take blocks of four by four; a picture that does not divide stays a JPEG.
    if (!w || w % 4 || h % 4) continue;
    const name = file.slice(0, -4);
    const to = `${kept}/${name}-${createHash("sha256").update(SETTINGS).update(body).digest("hex").slice(0, 12)}.ktx2`;
    out[name] = to;
    if (!existsSync(to)) jobs.push({ from: `${dir}/${file}`, to, color: name.endsWith("_diff"), normal: name.includes("_nor"), size: w * h });
  }
  jobs.sort((a, b) => b.size - a.size);
  const lanes = Array.from({ length: Math.min(jobs.length, Math.max(1, Math.min(4, availableParallelism() - 1))) }, () => ({ size: 0, jobs: [] }));
  for (const job of jobs) {
    const lane = lanes.reduce((a, b) => (b.size < a.size ? b : a));
    lane.size += job.size;
    lane.jobs.push(job);
  }
  await Promise.all(
    lanes.map(
      (lane) =>
        new Promise((done, fail) => {
          const w = new Worker(fileURLToPath(import.meta.url), { workerData: lane.jobs, stdout: true });
          w.on("error", fail);
          w.on("exit", (code) => (code ? fail(new Error(`packing stopped with ${code}`)) : done()));
        }),
    ),
  );
  console.log(`${Object.keys(out).length} ground pictures packed, ${jobs.length} of them now`);
  return out;
}
