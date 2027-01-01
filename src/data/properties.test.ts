/** Rules that must hold for any input, tried on hundreds of made-up ones. The seed is fixed, so a failure comes back. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as U from "../ballistics/units";
import { clickWords } from "../game/hitReport";
import { freshState, loadState, saveState, saveTrouble } from "../game/storage";
import { fits } from "./compat";
import { AMMO_CATALOG } from "./defaults";
import { defaultLoadout, GEAR, LEVELS, profileFromLoadout, type GearLoadout } from "./gear";

/** mulberry32 */
function dice(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Runs the rule many times and names the round that broke it. */
function always(rounds: number, rule: (roll: () => number, round: number) => void): void {
  for (let i = 0; i < rounds; i++) {
    try {
      rule(dice(1000 + i), i);
    } catch (e) {
      throw new Error(`round ${i}: ${(e as Error).message}`, { cause: e });
    }
  }
}
const of = <T,>(roll: () => number, list: readonly T[]): T => list[Math.floor(roll() * list.length)];
const maybe = <T extends { id: string }>(roll: () => number, list: readonly T[]) => (roll() < 0.3 ? null : of(roll, list).id);
const anyKit = (roll: () => number): GearLoadout => ({
  ...defaultLoadout(),
  rifleId: of(roll, GEAR.rifles).id,
  scopeId: of(roll, GEAR.scopes).id,
  mountId: of(roll, GEAR.mounts).id,
  ammoId: of(roll, AMMO_CATALOG).id,
  suppressorId: maybe(roll, GEAR.suppressors),
  muzzleId: maybe(roll, GEAR.muzzles),
  stockId: maybe(roll, GEAR.stocks),
  levelId: maybe(roll, LEVELS),
});

describe("units, whatever the number", () => {
  it("come back from the other unit", () =>
    always(400, (roll) => {
      const v = (roll() - 0.5) * 10 ** Math.floor(roll() * 7);
      const back = [
        U.yardsToMeters(U.metersToYards(v)),
        U.inchesToMeters(U.metersToInches(v)),
        U.radiansToMoa(U.moaToRadians(v)),
        U.radiansToMrad(U.mradToRadians(v)),
      ];
      for (const b of back) expect(Math.abs(b - v)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(v)));
    }));
  it("keep size and order, and an angle grows with the offset", () =>
    always(300, (roll) => {
      const [a, b] = [roll() * 500, roll() * 500].sort((x, y) => x - y);
      for (const turn of [U.metersToYards, U.metersToInches, U.fpsToMps, U.grainsToKg, U.moaToRadians]) expect(turn(a)).toBeLessThanOrEqual(turn(b));
      const [rangeM, off] = [10 + roll() * 900, roll() * 2];
      expect(U.offsetToMoa(off, rangeM)).toBeGreaterThanOrEqual(0);
      expect(U.offsetToMoa(-off, rangeM)).toBeCloseTo(-U.offsetToMoa(off, rangeM), 9);
      expect(U.offsetToMoa(off, rangeM)).toBeGreaterThanOrEqual(U.offsetToMoa(off, rangeM + 50));
      expect(U.offsetToMoa(U.clickSizeM("MOA", 0.5, rangeM), rangeM)).toBeCloseTo(0.5, 6);
    }));
  it("say as many clicks as were asked for", () =>
    always(200, (roll) => {
      const [up, right] = [Math.round((roll() - 0.5) * 80), Math.round((roll() - 0.5) * 80)];
      const numbers = (clickWords(up, right, "tr").match(/\d+/g) ?? []).map(Number);
      expect(numbers).toEqual([up, right].filter(Boolean).map(Math.abs));
    }));
});

describe("any kit", () => {
  it("is judged without a crash, in both languages, and the same way twice", () =>
    always(400, (roll) => {
      const kit = anyKit(roll);
      const said = fits(kit);
      expect(fits(structuredClone(kit))).toEqual(said);
      for (const f of said) {
        expect(["ok", "no", "unknown"]).toContain(f.state);
        expect(f.tr).not.toMatch(/undefined|NaN|null/);
        expect(f.en).not.toMatch(/undefined|NaN|null/);
      }
      const p = profileFromLoadout(kit);
      for (const n of [p.muzzleVelocityMps, p.bc, p.clickValue, p.sightHeightIn, p.barrelIn, p.bulletWeightGr]) expect(n).toBeGreaterThan(0);
    }));
});

describe("any save", () => {
  let box: Record<string, string>;
  beforeEach(() => {
    box = {};
    saveTrouble.kind = null;
    vi.stubGlobal("localStorage", { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => void (box[k] = String(v)), removeItem: (k: string) => void delete box[k] });
  });
  afterEach(() => vi.unstubAllGlobals());
  it("is the same after one more trip to the disk", () =>
    always(150, (roll) => {
      const s = { ...freshState(), loadout: anyKit(roll), volume: roll(), language: of(roll, ["tr", "en"] as const), cardStep: of(roll, [0, 25, 50, 100] as const), lessonsDone: Array.from({ length: Math.floor(roll() * 6) }, (_, i) => `ders "${i}" ğüşİ`) };
      saveState(s);
      const once = loadState();
      expect(once).toMatchObject({ volume: s.volume, language: s.language, cardStep: s.cardStep, lessonsDone: s.lessonsDone });
      expect(once.loadout).toMatchObject({ rifleId: s.loadout.rifleId, scopeId: s.loadout.scopeId, ammoId: s.loadout.ammoId });
      saveState(once);
      expect(loadState()).toEqual(once);
      expect(saveTrouble.kind).toBeNull();
    }));
});
