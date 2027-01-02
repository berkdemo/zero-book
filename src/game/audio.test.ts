import { describe, expect, it } from "vitest";
// @ts-expect-error node modules carry no types in this project
import { readFileSync } from "node:fs";
import { bermEcho, nextTake, vary, CLIPS, plateRate, blastGain, impactDelayS, neighbourGain } from "./audio";

describe("impact timing", () => {
  it("waits for time of flight plus the sound trip back to the bench", () => {
    expect(impactDelayS(0.12, 100, 343)).toBeCloseTo(0.12 + 100 / 343, 5);
  });
});

describe("levels", () => {
  it("puts the suppressed blast 20 to 30 dB under the bare muzzle", () => {
    const db = 20 * Math.log10(blastGain(true) / blastGain(false));
    expect(db).toBeLessThanOrEqual(-20);
    expect(db).toBeGreaterThanOrEqual(-30);
  });

  it("makes the next lane quieter than the player and far guns quieter still", () => {
    expect(neighbourGain(".308", 3.2)).toBeLessThan(blastGain(false));
    expect(neighbourGain(".308", 90)).toBeLessThan(neighbourGain(".308", 3.2) / 5);
    expect(neighbourGain(".22lr", 3.2)).toBeLessThan(neighbourGain(".308", 3.2) / 5);
  });
});

describe("the echo from the bank", () => {
  it("takes the sound's way there and back and fades with distance", () => {
    expect(bermEcho(343, 343).delayS).toBeCloseTo(2);
    expect(bermEcho(400, 343).gain).toBeLessThan(bermEcho(100, 343).gain);
    expect(bermEcho(5, 343).gain).toBeLessThanOrEqual(0.2);
  });
});

it("a big plate rings lower than a small one", () => {
  const [small, usual, big] = [0.1, 0.3, 1].map(plateRate);
  expect(small).toBeGreaterThan(usual);
  expect(usual).toBeCloseTo(0.42);
  expect(big).toBeLessThan(usual);
});

it("every recording is downloaded by the asset script and named with its licence", () => {
  const listed = JSON.parse(readFileSync("scripts/range-assets.json", "utf8")).files.map((f: { path: string }) => f.path);
  const credits: string = readFileSync("CREDITS.md", "utf8");
  for (const file of new Set(Object.values(CLIPS).map((c) => c.file))) {
    expect(listed, file).toContain(`snd/${file}`);
    expect(credits, file).toContain(`\`${file}\``);
  }
});

describe("no two hits alike", () => {
  it("moves pitch by at most 5 % and loudness by at most 2 dB", () => {
    const [low, high] = [vary(() => 0), vary(() => 1)];
    expect([low.rate, high.rate]).toEqual([0.95, 1.05]);
    expect(20 * Math.log10(low.gain)).toBeCloseTo(-2);
    expect(20 * Math.log10(high.gain)).toBeCloseTo(2);
  });
  it("never plays one take twice in a row when there are others", () => {
    for (const count of [2, 3, 5]) for (let last = 0; last < count; last++) for (const at of [0, 0.3, 0.6, 0.999]) {
      const next = nextTake(count, last, () => at);
      expect(next).not.toBe(last);
      expect(next).toBeLessThan(count);
    }
    expect(nextTake(1, 0)).toBe(0);
  });
});
