/** Checks on the files themselves: words in both languages, nothing secret or heavy, links that lead somewhere. */
// @ts-expect-error node modules carry no types in this project
import { execSync } from "node:child_process";
// @ts-expect-error node modules carry no types in this project
import { existsSync, readFileSync, statSync } from "node:fs";
// @ts-expect-error node modules carry no types in this project
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { LESSONS } from "./data/lessons";
import { RANGE_MAPS } from "./data/maps";
import { STAGES } from "./data/stages";
import { en } from "./i18n/en";
import { tr } from "./i18n/tr";

const files: string[] = execSync("git ls-files --cached --others --exclude-standard").toString().trim().split("\n").filter((f: string) => existsSync(f));
const read = (f: string): string => readFileSync(f, "utf8");
const source = files.filter((f) => /^src\/.*\.ts$/.test(f) && !f.endsWith(".test.ts"));

/** Every {tr, en} pair inside a value must hold both. */
function halves(value: unknown, path = ""): string[] {
  if (!value || typeof value !== "object") return [];
  const o = value as Record<string, unknown>;
  const own = ("tr" in o || "en" in o) && !(o.tr && o.en) ? [path] : [];
  return [...own, ...Object.entries(o).flatMap(([k, v]) => halves(v, `${path}.${k}`))];
}

describe("the repository", () => {
  it("says everything in Turkish and English", () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
    expect(Object.entries({ ...tr }).filter(([, v]) => !v.trim())).toEqual([]);
    expect(halves(LESSONS, "lesson")).toEqual([]);
    expect(halves(STAGES, "stage")).toEqual([]);
    expect(halves(RANGE_MAPS, "map")).toEqual([]);
  });
  it("has no safety gate and no synthetic voice", () => {
    for (const f of source) {
      expect(/speechSynthesis|SpeechSynthesisUtterance/.test(read(f)), f).toBe(false);
      expect(/safety(Gate|Banner|Ack|Modal)/i.test(read(f)), f).toBe(false);
    }
  });
  it("keeps server code out of the browser", () => {
    for (const f of source) expect(/from "(\.\.\/)+server\/|from "node:/.test(read(f)), f).toBe(false);
  });
  it("holds no keys", () => {
    const secret = /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9]{36}\b|\bsk_live_[A-Za-z0-9]{16,}|\bAIza[0-9A-Za-z_-]{35}\b|\bxox[bp]-[0-9A-Za-z-]{20,}/;
    const text = files.filter((f) => !/\.(png|jpe?g|webp|wasm|ogg|mp3|m4a|glb|ktx2|hdr|woff2?|ico|icns|pdf)$/.test(f) && f !== "src/repo.test.ts");
    expect(text.filter((f) => secret.test(read(f)))).toEqual([]);
  });
  it("holds no heavy file", () => {
    expect(files.filter((f) => statSync(f).size > 600 * 1024)).toEqual([]);
  });
  it("links only to files that exist", () => {
    const dead = files.filter((f) => f.endsWith(".md")).flatMap((f) =>
      [...read(f).matchAll(/\]\((?!https?:|mailto:|#)([^)\s#]+)[^)]*\)/g)].filter((m) => !existsSync(join(dirname(f), decodeURI(m[1])))).map((m) => `${f} → ${m[1]}`),
    );
    expect(dead).toEqual([]);
  });
});
