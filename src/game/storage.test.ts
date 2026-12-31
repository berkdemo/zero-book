import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import { freshState, loadState, saveState, saveTrouble } from "./storage";
import { FULL_LEVELS } from "./audio";

const KEY = "zerobook.v2";
let box: Record<string, string>;
beforeEach(() => {
  box = {};
  saveTrouble.kind = null;
  vi.stubGlobal("localStorage", { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => void (box[k] = String(v)), removeItem: (k: string) => void delete box[k] });
});
afterEach(() => vi.unstubAllGlobals());
const load = (save: unknown) => {
  box[KEY] = typeof save === "string" ? save : JSON.stringify(save);
  return loadState();
};

describe("the save", () => {
  it("starts fresh with the owner's kit, target, language and no voice", () => {
    const s = loadState();
    expect(s.loadout).toEqual(defaultLoadout());
    expect(s.profile).toMatchObject({ barrelIn: 16, twistIn: 8, muzzleVelocityMps: expect.any(Number), bc: 0.243, clickValue: 0.5, magMin: 2, magMax: 7, focalPlane: "SFP" });
    expect(s).toMatchObject({ language: "tr", units: "metric", targetId: "mishen4", levels: FULL_LEVELS });
    expect(saveTrouble.kind).toBeNull();
  });
  it("comes back as it was written", () => {
    const s = { ...freshState(), mapId: "texas" as const, volume: 0.35, lessonsDone: ["a", "b"], kits: [{ id: "k", name: "Av", load: defaultLoadout() }] };
    saveState(s);
    expect(loadState()).toEqual({ ...s, profile: profileFromLoadout(s.loadout), laneTargets: s.laneTargets });
  });
  it("opens saves from before later features", () => {
    const old = load({ version: 2, profile: {}, language: "en", growth: { groups: [] }, loadout: { rifleId: "saint-223", ammoId: "223-55-fmj", scopeId: "club-quarter" } });
    expect(old).toMatchObject({ language: "en", kits: [], ownParts: [], gearMarks: {}, targetId: "mishen4" });
    expect(old.loadout).toMatchObject({ ammoId: "sts-223-55", scopeId: "sig-whiskey3-2-7", clickMoa: 0.5 });
    expect(old.growth.daily).toEqual({});
  });
  it("sets aside a broken save and one from the future", () => {
    for (const bad of ["{oops", "null", "[]", "7", JSON.stringify({ version: 3, profile: {} })]) {
      saveTrouble.kind = null;
      expect(load(bad)).toEqual(freshState());
      expect(saveTrouble.kind).toBe("unreadable");
      expect(box[`${KEY}.unreadable`]).toBe(bad);
    }
  });
  it("replaces any one entry of the wrong kind by its default", () => {
    const base = freshState() as unknown as Record<string, unknown>;
    for (const key of Object.keys(base)) {
      if (["version", "profile"].includes(key) || base[key] === null) continue;
      for (const junk of [null, "junk", 7, true, [1], { a: 1 }]) {
        const kind = (v: unknown) => (Array.isArray(v) ? "list" : v === null ? "null" : typeof v);
        if (kind(junk) === kind(base[key])) continue;
        const got = load({ ...base, [key]: junk }) as unknown as Record<string, unknown>;
        expect(kind(got[key]), `${key} = ${JSON.stringify(junk)}`).toBe(kind(base[key]));
        expect(saveTrouble.kind, key).toBeNull();
      }
    }
  });
});
