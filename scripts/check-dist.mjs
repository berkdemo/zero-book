// Looks through the finished build for what must not leave the house, and for what has to travel with it. Run after `npm run build`.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "dist";
const files = readdirSync(root, { recursive: true }).map(String).filter((f) => statSync(join(root, f)).isFile());
let bad = 0;
const check = (name, wrong) => {
  if (wrong.length) bad += 1;
  console.log(`${wrong.length ? "FAIL" : "ok  "} ${name}${wrong.length ? ` · ${wrong.slice(0, 5).join(", ")}` : ""}`);
};
const read = (f) => readFileSync(join(root, f), "utf8");
const words = files.filter((f) => /\.(js|css|html|json|txt|webmanifest|svg|md)$/.test(f));
const page = read("index.html");

check("no source maps", [...files.filter((f) => f.endsWith(".map")), ...words.filter((f) => /\.(js|css)$/.test(f) && /sourceMappingURL=(?!data:)/.test(read(f)))]);
check("no private files", files.filter((f) => /(^|\/)(\.env|\.git|\.DS_Store)|\.(db|sqlite|pem|key|p12|ts|log)$|zero-book-(save|local)/i.test(f)));
check("no keys and no mail addresses", words.filter((f) => /PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bsk_(live|test)_\w{10}|\b[\w.]+@(gmail|outlook|icloud|hotmail|yahoo)\./.test(f.endsWith("THIRD-PARTY.txt") ? "" : read(f))));
check("no address of the machine it was built on", words.filter((f) => /\/home\/(user|runner)\/|\/Users\/\w+\/|C:\\\\Users/.test(read(f))));
check("a content policy without foreign scripts", /http-equiv="Content-Security-Policy"/.test(page) && !/script-src[^;]*(https?:|'unsafe-inline'|'unsafe-eval')/.test(page) ? [] : ["index.html"]);
check("the texture decoder writes no code at run time", /newFunc\(Function|new Function\(/.test(read("range/basis/basis_transcoder.js")) ? ["range/basis/basis_transcoder.js: copied from three.js again? See its first lines."] : []);
check("the page loads nothing from elsewhere", [...page.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]));
check("the notices travel with it", ["three.js", "SIL OPEN FONT LICENSE", "Apache License", "Rocketbox"].filter((w) => !existsSync(join(root, "THIRD-PARTY.txt")) || !read("THIRD-PARTY.txt").toLowerCase().includes(w.toLowerCase())));
check("the worker knows its version", /__(VERSION|MEDIA|FILES)__/.test(existsSync(join(root, "sw.js")) ? read("sw.js") : "__VERSION__") ? ["sw.js"] : []);
if (existsSync(join(root, "__cursor/assets/range"))) {
  const listed = new Set(JSON.parse(readFileSync("scripts/range-assets.json", "utf8")).files.map((f) => `__cursor/assets/range/${f.path}`));
  check("every range file is on the list with its source", files.filter((f) => f.startsWith("__cursor/") && !listed.has(f)));
}
// Megascans and other Unreal-only material may not leave Unreal.
check("no Unreal material", files.filter((f) => /\.(uasset|umap|ubulk|uexp)$|megascans|quixel/i.test(f)));
process.exit(bad ? 1 : 0);
