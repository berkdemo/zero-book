import { describe, expect, it } from "vitest";
import { impactFromZero } from "../ballistics/solver";
import { inchesToMeters } from "../ballistics/units";
import { sfpScale } from "../game/focal";
import { duplicates, stale } from "./audit";
import { fits } from "./compat";
import { AMMO_CATALOG } from "./defaults";
import { GEAR, GEAR_SOURCES, defaultLoadout, profileFromLoadout, reachM, type GearLoadout } from "./gear";

const own = defaultLoadout();
const kit = (over: Partial<GearLoadout>) => ({ ...own, suppressorId: null, ...over });
const drop = (load: GearLoadout, m: number, zero = 100) => {
  const p = profileFromLoadout(load);
  return impactFromZero({ load: p, sightHeightM: inchesToMeters(p.sightHeightIn), zeroRangeM: zero }, m);
};

describe("catalogue audit", () => {
  it("builds every rifle with its own load and hits the paper at its zero", () => {
    for (const r of GEAR.rifles) {
      const hit = drop(kit({ rifleId: r.id, ammoId: r.ammoId }), 50, 50);
      expect(Math.abs(hit.yM), r.id).toBeLessThan(0.002);
      expect(hit.timeS, r.id).toBeGreaterThan(0.03);
    }
  });
  it("gives finite falling paths for every load at 50, 100 and 300 m", () => {
    for (const a of AMMO_CATALOG) {
      const rifle = GEAR.rifles.find((r) => r.caliber === a.caliber);
      expect(rifle, a.id).toBeDefined();
      const at = [50, 100, 300].map((m) => drop(kit({ rifleId: rifle!.id, ammoId: a.id }), m).yM);
      expect(at.every(Number.isFinite), a.id).toBe(true);
      expect(at[2], a.id).toBeLessThan(at[1]);
    }
  });
  it("never lets a load of another calibre into a rifle", () => {
    for (const r of GEAR.rifles) {
      const wrong = AMMO_CATALOG.find((a) => a.caliber !== r.caliber)!;
      expect(profileFromLoadout(kit({ rifleId: r.id, ammoId: wrong.id })).caliber, r.id).toBe(r.caliber);
      expect(AMMO_CATALOG.find((a) => a.id === profileFromLoadout(kit({ rifleId: r.id, ammoId: wrong.id })).ammoId)!.caliber, r.id).toBe(r.caliber);
    }
  });
  it("changes the solver and the shown figures together", () => {
    const before = profileFromLoadout(own);
    const ammo = AMMO_CATALOG.find((a) => a.caliber === ".223 Rem / 5.56" && a.bulletWeightGr > 70)!;
    const heavy = { ...own, ammoId: ammo.id };
    expect(profileFromLoadout(heavy)).toMatchObject({ bulletWeightGr: ammo.bulletWeightGr, bc: ammo.bc });
    expect(drop(heavy, 300).yM).not.toBeCloseTo(drop(own, 300).yM, 3);
    const scope = GEAR.scopes.find((s) => s.unit === "MRAD")!;
    expect(profileFromLoadout({ ...own, scopeId: scope.id })).toMatchObject({ unit: "MRAD", clickValue: scope.clickValue, magMax: scope.magMax });
    expect(profileFromLoadout({ ...own, suppressorId: null }).blastDb!).toBeGreaterThan(before.blastDb!);
  });
  it("scales every reticle rightly at both ends of the power ring", () => {
    for (const s of GEAR.scopes) {
      const p = profileFromLoadout(kit({ scopeId: s.id }));
      const [low, high] = [p.magMin, p.magMax].map((mag) => (p.magTrue ? sfpScale(mag, p.magTrue) : 1));
      expect([low, high].every((v) => Number.isFinite(v) && v > 0), s.id).toBe(true);
      // SFP: true at the top, so a mark covers more at low power. FFP: the same angle at any power.
      expect(low / high, s.id).toBeCloseTo(s.focalPlane === "SFP" ? s.magMax / s.magMin : 1, 6);
    }
  });
  it("finds a rifle for every suppressor, and one it does not suit", () => {
    for (const can of GEAR.suppressors) {
      const calibre = (rifleId: string) => fits(kit({ rifleId, suppressorId: can.id })).find((f) => f.id === "calibre")!.state;
      expect(GEAR.rifles.some((r) => calibre(r.id) === "ok"), can.id).toBe(true);
      expect(GEAR.rifles.some((r) => calibre(r.id) === "no"), can.id).toBe(true);
    }
  });
  it("lists nothing twice, and knows a source gone stale", () => {
    expect(duplicates()).toEqual([]);
    const id = Object.keys(GEAR_SOURCES)[0];
    const on = new Date(`${GEAR_SOURCES[id].checked}T00:00:00Z`).getTime();
    expect(stale(new Date(on + 364 * 864e5))).not.toContain(id);
    expect(stale(new Date(on + 370 * 864e5))).toContain(id);
  });
  it("knows how far every load stays above the speed of sound", () => {
    for (const a of AMMO_CATALOG) {
      const r = GEAR.rifles.find((x) => x.caliber === a.caliber)!;
      const { transonicM, subsonicM } = reachM(profileFromLoadout(kit({ rifleId: r.id, ammoId: a.id })));
      if (transonicM !== null && subsonicM !== null) expect(subsonicM, a.id).toBeGreaterThanOrEqual(transonicM);
    }
  });
});
