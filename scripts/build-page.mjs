// Builds a copy of the app that a claude.ai artifact can serve, in dist-page/.
// That host serves no .glb, .hdr or .wasm, and no path that starts with "_". The copy holds those files
// as base64 JSON, and a small script in the page turns them back into bytes when the app asks for them.
// Run after `npm run build`, with the range media in place.
import { cpSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = "dist-page";
const ENCODED = /\.(glb|hdr|wasm)$/;

rmSync(OUT, { recursive: true, force: true });
cpSync("dist", OUT, { recursive: true });
renameSync(join(OUT, "__cursor/assets"), join(OUT, "media"));
for (const unused of ["__cursor", "sw.js", "_headers"]) rmSync(join(OUT, unused), { recursive: true, force: true });

for (const entry of readdirSync(OUT, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  if (ENCODED.test(file)) {
    writeFileSync(`${file}.json`, JSON.stringify({ base64: readFileSync(file).toString("base64") }));
    rmSync(file);
  } else if (/\.(js|css)$/.test(file)) {
    writeFileSync(file, readFileSync(file, "utf8").replaceAll("__cursor/assets", "media"));
  }
}

const shim = `<script>
{
  const load = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    if (!/\\.(glb|hdr|wasm)$/.test(url.pathname)) return load(input, init);
    url.pathname += ".json";
    const answer = await load(url, init);
    if (!answer.ok) return answer;
    const text = atob((await answer.json()).base64);
    const bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    return new Response(bytes);
  };
}
</script>
`;
const page = join(OUT, "index.html");
writeFileSync(page, readFileSync(page, "utf8")
  // The host has a policy of its own, and this page needs the small script below.
  .replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, "")
  .replace('<script type="module"', `${shim}    <script type="module"`));
