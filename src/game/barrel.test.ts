import { describe, expect, it } from "vitest";
import { barrelEffect, barrelHaze, buildOf, chrono, cleanBarrel, coolBarrel, dirtyMoa, freshBarrel, velocitySdMps, walkMoa } from "./barrel";

const build = buildOf({ id: "saint-223", barrelIn: 16, bulletWeightGr: 55, muzzleVelocityMps: 940 });
const string = (n: number, gapS: number, b = freshBarrel()) => {
  for (let i = 0; i < n; i++) {
    barrelEffect(b, 100, i * gapS * 1000, build);
    coolBarrel(b, gapS);
  }
  return b;
};

describe("the barrel", () => {
  it("walks about half an inch to an inch at 100 yards after 35 quick rounds, and hardly at all in a slow five", () => {
    expect(build.perRoundC).toBeGreaterThan(2);
    expect(build.perRoundC).toBeLessThan(5);
    const hot = walkMoa(string(35, 2));
    expect(hot).toBeGreaterThan(0.45);
    expect(hot).toBeLessThan(1);
    expect(walkMoa(string(5, 20))).toBeLessThan(0.15);
  });

  it("cools within the hour", () => {
    const b = string(35, 2);
    const hot = b.riseC;
    coolBarrel(b, 3600);
    expect(b.riseC).toBeLessThan(hot * 0.02);
  });

  it("throws the cold and the clean shot high, then settles", () => {
    const b = freshBarrel();
    expect(barrelEffect(b, 100, 0, build).cold).toBe(true);
    expect(barrelEffect(b, 100, 1, build).cold).toBe(false);
    cleanBarrel(b);
    expect([1, 2, 3].map((i) => barrelEffect(b, 100, i, build).cold)).toEqual([true, true, false]);
  });

  it("opens up when it has not been cleaned for hundreds of rounds", () => {
    expect(dirtyMoa(freshBarrel(200))).toBe(0);
    expect(dirtyMoa(freshBarrel(800))).toBeCloseTo(0.35);
    const b = freshBarrel(800);
    cleanBarrel(b);
    expect(dirtyMoa(b)).toBe(0);
  });

  it("puts haze in the glass only when hot, and wind clears it", () => {
    expect(barrelHaze(string(3, 5), 0)).toBe(0);
    const hot = string(35, 2);
    expect(barrelHaze(hot, 0)).toBeGreaterThan(0.6);
    expect(barrelHaze(hot, 4)).toBeLessThan(barrelHaze(hot, 0) / 2);
  });

  it("reads a string like a chronograph", () => {
    expect(chrono([940])).toBeNull();
    expect(chrono([930, 940, 950])).toEqual({ n: 3, mean: 940, sd: 10, es: 20 });
    expect(velocitySdMps({ name: "STS .223 Rem FMJ-BT 55 gr", caliber: ".223 Rem / 5.56" })).toBe(8);
    expect(velocitySdMps({ name: "Federal Gold Medal 175 gr", caliber: ".308 Win" })).toBe(4);
  });
});
