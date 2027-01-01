// The finished build, served the way a host would: the headers of `_headers`, and packed text. `node scripts/serve-dist.mjs [folder]`, PORT=4180.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { createBrotliCompress, createGzip, constants } from "node:zlib";

const root = process.argv[2] ?? "dist";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".mp3": "audio/mpeg", ".glb": "model/gltf-binary", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };
const PACKED = /\.(html|js|css|json|webmanifest|svg|wasm|txt|glb)$/;

const rules = [];
for (const line of existsSync(join(root, "_headers")) ? readFileSync(join(root, "_headers"), "utf8").split("\n") : []) {
  if (line.startsWith("/")) rules.push({ at: line.trim().replace(/\*$/, ""), set: [] });
  else if (/^\s+\S+:/.test(line)) rules.at(-1).set.push(line.trim().split(/:\s*(.*)/s).slice(0, 2));
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = normalize(join(root, path.endsWith("/") ? `${path}index.html` : path));
  for (const rule of rules) if (path.startsWith(rule.at)) for (const [name, value] of rule.set) res.setHeader(name, value);
  if (!file.startsWith(normalize(root)) || file.endsWith("_headers") || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end("Not here.");
  const tag = `"${statSync(file).size.toString(36)}-${Math.round(statSync(file).mtimeMs).toString(36)}"`;
  res.setHeader("ETag", tag);
  res.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
  if (req.headers["if-none-match"] === tag) return res.writeHead(304).end();
  const takes = req.headers["accept-encoding"] ?? "";
  const pack = PACKED.test(file) && (/\bbr\b/.test(takes) ? ["br", createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })] : /gzip/.test(takes) ? ["gzip", createGzip()] : null);
  if (!pack) return createReadStream(file).pipe(res);
  res.setHeader("Content-Encoding", pack[0]);
  res.setHeader("Vary", "Accept-Encoding");
  createReadStream(file).pipe(pack[1]).pipe(res);
}).listen(Number(process.env.PORT ?? 4180), "127.0.0.1", () => console.log(`http://127.0.0.1:${process.env.PORT ?? 4180}/`));
