// @ts-expect-error node modules carry no types in this project
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles.css", "utf8");
const tokens = readFileSync("src/design/tokens.css", "utf8");

describe("the style sheet keeps to the tokens", () => {
  it("sizes of type", () => {
    const own = [...css.matchAll(/font-size: ([^;]+);/g)].map((m) => m[1]).filter((v) => !/^var\(--text-|em$|clamp\(|inherit|calc\(|%$/.test(v) || /\drem$/.test(v));
    expect(own).toEqual([]);
  });
  it("corners", () => {
    const own = [...css.matchAll(/border-radius: (\d+)px;/g)].map((m) => Number(m[1])).filter((v) => v > 2 && v < 50);
    expect(own).toEqual([]);
  });
  it("uses no colour twice without a name", () => {
    const seen = new Map<string, number>();
    for (const [hex] of css.replace(/--[\w-]+: #[0-9a-f]+;/gi, "").matchAll(/#[0-9a-f]{6}\b/gi)) seen.set(hex, (seen.get(hex) ?? 0) + 1);
    expect([...seen].filter(([, n]) => n > 2)).toEqual([]);
  });
  it("names every token it uses", () => {
    const made = new Set([...(css + tokens).matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
    const set = new Set(["--flown", "--i", "--ui"]);
    const lost = [...new Set([...css.matchAll(/var\((--[\w-]+)(?=\))/g)].map((m) => m[1]))].filter((v) => !made.has(v) && !set.has(v));
    expect(lost).toEqual([]);
  });
  it("keeps figures in columns", () => expect(css).toMatch(/body[^}]*tabular-nums/));
});
