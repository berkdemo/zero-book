import { afterEach, describe, expect, it } from "vitest";
import { AMMO_CATALOG } from "../data/defaults";
import { GEAR, defaultLoadout, profileFromLoadout } from "../data/gear";
import { changes, checkLoad, freeName, kitCode, kitFigures, kitFile, makeOwn, readKit, readOwn, shelve, typed, type Kit, type OwnPart } from "./kits";

const rifle = (over = {}) => makeOwn("rifle", { name: "Dedemin tüfeği", caliber: ".308 Win", choice: "bolt", values: { barrelIn: 24, twistIn: 10, weightKg: 4, sightCm: 5, ...over } }, "own-r1");
const ammo = makeOwn("ammo", { name: "Kendi dolumum", caliber: ".308 Win", choice: "G7", values: { bulletWeightGr: 175, bc: 0.243, muzzleVelocityMps: 790 } }, "own-a1").part!;
const mine = (): OwnPart[] => [rifle().part!, ammo];
const kit = (load = defaultLoadout()): Kit => ({ id: "k", name: "Av · şğı", load });
afterEach(() => shelve([]));

describe("kits", () => {
  it("takes a comma, and an empty field is not zero", () => {
    expect(typed(" 2,5 ")).toBe(2.5);
    expect(typed("")).toBeNaN();
  });
  it("names every wrong field with its limits", () => {
    expect(rifle({ barrelIn: 99, twistIn: NaN }).faults).toEqual([{ field: "barrelIn", low: 3, high: 40 }, { field: "twistIn", low: 5, high: 60 }]);
    expect(makeOwn("scope", { name: "x", choice: "SFP", values: { magMin: 9, magMax: 3, clickValue: 0.25, travel: 60, perRev: 15 } }, "own-s").faults[0].field).toBe("magMax");
  });
  it("shoots with the player's own rifle and load, sight height included", () => {
    shelve(mine());
    const p = profileFromLoadout({ ...defaultLoadout(), rifleId: "own-r1", ammoId: "own-a1", suppressorId: null });
    expect(p).toMatchObject({ caliber: ".308 Win", muzzleVelocityMps: 790, bc: 0.243, dragModel: "G7" });
    expect(p.sightHeightIn * 2.54).toBeCloseTo(5, 6);
    shelve(mine());
    expect(GEAR.rifles.filter((r) => r.own)).toHaveLength(1);
    shelve([]);
    expect(AMMO_CATALOG.some((a) => a.own)).toBe(false);
  });
  it("carries a kit through a file and a code, its own parts along", () => {
    shelve(mine());
    const load = { ...defaultLoadout(), rifleId: "own-r1", ammoId: "own-a1", suppressorId: null, legHeightIn: 9.1, feet: "spike" as const };
    const [file, code] = [kitFile(kit(load), mine()), kitCode(kit(load), mine())];
    shelve([]);
    for (const text of [file, code]) {
      const got = readKit(text, []);
      expect(got.faults).toEqual([]);
      expect(got.name).toBe("Av · şğı");
      expect(got.load).toMatchObject(load);
      expect(got.own.map((p) => p.item.id)).toEqual(["own-r1", "own-a1"]);
      expect(GEAR.rifles.some((r) => r.own)).toBe(false);
    }
    expect(code).toMatch(/^ZBK1\.[\w-]+$/);
  });
  it("refuses what it does not know instead of guessing", () => {
    expect(checkLoad({ ...defaultLoadout(), scopeId: "nope" })).toEqual({ load: null, faults: ["scopeId"] });
    expect(checkLoad({ ...defaultLoadout(), rifleId: "__proto__" }).load).toBeNull();
    expect(checkLoad({ ...defaultLoadout(), chronoVelocityMps: 9999 }).faults).toEqual(["chronoVelocityMps"]);
    expect(checkLoad({ ...defaultLoadout(), ammoId: AMMO_CATALOG.find((a) => a.caliber === ".308 Win")!.id }).faults).toEqual(["caliber"]);
    for (const bad of ["", "{}", "ZBK1.%%%", "ZBK1.bnVsbA", "null", "x".repeat(60000)]) expect(readKit(bad, []).load).toBeNull();
    expect(readOwn({ kind: "ammo", item: { ...ammo.item, bc: -1 } })).toBeNull();
    expect(readOwn({ kind: "ammo", item: { ...ammo.item, id: "sts-223-55" } })).toBeNull();
  });
  it("gives the owner's kit its figures", () => {
    const f = kitFigures(defaultLoadout());
    expect(f.mag).toBe("2-7x");
    expect(f.dropCm[100]).toBeCloseTo(0, 1);
    expect(f.dropCm[600]).toBeGreaterThan(f.dropCm[300]);
  });
  it("logs only what changed and finds a free name", () => {
    expect(changes(defaultLoadout(), { ...defaultLoadout(), suppressorId: null }, "2026-12-31")).toEqual([{ date: "2026-12-31", part: "suppressorId", from: "aftactical-s44", to: null }]);
    expect(freeName("Av", [{ ...kit(), name: "Av" }, { ...kit(), name: "Av 2" }])).toBe("Av 3");
  });
});
