// `npm run words`. What a language still misses, and what no page uses any more. Reads the source as text.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const files = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : n.endsWith(".ts") && !n.endsWith(".test.ts") ? [p] : [];
});
const all = files("src").map((p) => [p, readFileSync(p, "utf8")]);
const source = all.filter(([p]) => !p.includes("i18n")).map(([, t]) => t).join("\n");
const keysOf = (name) => [...readFileSync(`src/i18n/${name}.ts`, "utf8").matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]);
const [tr, en] = [keysOf("tr"), keysOf("en")];
const twice = (keys) => keys.filter((k, i) => keys.indexOf(k) !== i);
const list = (name, items) => console.log(`${name}: ${items.length}${items.length ? `\n  ${items.join("\n  ")}` : ""}`);

list("Only in tr.ts", tr.filter((k) => !en.includes(k)));
list("Only in en.ts", en.filter((k) => !tr.includes(k)));
list("Written twice", [...twice(tr), ...twice(en)]);
const unused = en.filter((k) => !new RegExp(`["'\`]${k}["'\`]|\\.${k}\\b`).test(source));
list("Used nowhere", unused);

// Every English line a page can show, taken from the pairs in the code. Lines with numbers inside cannot be looked up yet.
const english = new Set([...source.matchAll(/\b(?:word|say|w)\(\s*"(?:[^"\\]|\\.)*",\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]));
for (const m of readFileSync("src/i18n/en.ts", "utf8").matchAll(/^ {2}\w+:\s*"((?:[^"\\]|\\.)*)"/gm)) english.add(m[1]);
for (const id of ["uk", "pl", "de", "es"]) {
  const words = Object.keys(JSON.parse(readFileSync(`src/i18n/locales/${id}.json`, "utf8")));
  const has = [...english].filter((e) => words.includes(e)).length;
  console.log(`${id}: ${has} of ${english.size} lines, ${words.filter((k) => !source.includes(k) && !english.has(k)).length} no longer used`);
}
process.exit(tr.length === en.length && !twice(tr).length && !twice(en).length ? 0 : 1);
