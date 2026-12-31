/** Physics checks on the solver itself: exact cases, mirrors, step size, odd inputs. Backlog phase 2. */
// @ts-expect-error node modules carry no types in this project
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import { seeded } from "../game/dispersion";
import { fireRound, freshRifle } from "../game/rifle";
import { airDensity, ICAO_SEA_LEVEL, speedOfSound } from "./atmosphere";
import { clickSizeM, grainsToKg, moaToRadians, mradToRadians, radiansToMoa, radiansToMrad } from "./units";
import { dragCoefficient, G1, G7 } from "./dragTables";
import { impactAt, impactFromZero, integrate, shotProblem, solveZeroAngle, trajectoryFromZero, type LoadSpec, type ZeroedShot } from "./solver";
import { fitBc, fitVelocity, pointBlank } from "./fit";
import { spinDriftM, stability, windJumpRad } from "./spin";

const profile = profileFromLoadout({ ...defaultLoadout(), suppressorId: null, chronoVelocityMps: null });
const sts: LoadSpec = { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" };
const shot: ZeroedShot = { load: sts, sightHeightM: 0.07, zeroRangeM: 100 };
const wind = (z: number, x = 0) => ({ x, y: 0, z });

describe("solver physics", () => {
  it("keeps the page and the picture out of src/ballistics", () => {
    for (const f of readdirSync("src/ballistics").filter((n: string) => n.endsWith(".ts") && !n.includes(".test"))) {
      const code = readFileSync(`src/ballistics/${f}`, "utf8");
      expect(code, f).not.toMatch(/from "(three|\.\.\/(render|dom|i18n|main))|document\.|window\./);
    }
  });
  it("turns MOA to MRAD and back", () => {
    for (const v of [0.1, 0.5, 12, 47.3]) expect(radiansToMoa(mradToRadians(radiansToMrad(moaToRadians(v))))).toBeCloseTo(v, 6);
    expect(moaToRadians(60)).toBeCloseTo(Math.PI / 180, 12);
  });
  it("flies the schoolbook parabola without drag", () => {
    const end = impactAt({ load: { ...sts, bc: 1e12 }, sightHeightM: 0, elevationRad: 0.01, windageRad: 0, maxRangeM: 600 }, 500);
    const time = 500 / (940 * Math.cos(0.01));
    expect(Math.abs(end.yM - (500 * Math.tan(0.01) - (9.80665 * time * time) / 2))).toBeLessThan(0.001);
  });
  it("mirrors left and right wind", () => {
    const l = impactFromZero({ ...shot, windMps: wind(-4) }, 300);
    const r = impactFromZero({ ...shot, windMps: wind(4) }, 300);
    expect(l.zM).toBeCloseTo(-r.zM, 9);
    expect(l.yM).toBeCloseTo(r.yM, 9);
  });
  it("changes by less than a millimetre at 1000 m with half the step", () => {
    const at = (dt: number) => impactAt({ load: sts, sightHeightM: 0.07, elevationRad: 0.012, windageRad: 0, maxRangeM: 1001, dt }, 1000).yM;
    expect(Math.abs(at(0.0004) - at(0.0002))).toBeLessThan(0.001);
  });
  it("meets a thin paper exactly, even at 1500 m/s", () => {
    const fast = impactAt({ load: { ...sts, muzzleVelocityMps: 1500 }, sightHeightM: 0, elevationRad: 0, windageRad: 0, maxRangeM: 60 }, 50.123);
    expect(fast.rangeM).toBe(50.123);
    expect(fast.timeS).toBeGreaterThan(50.123 / 1500);
  });
  it("lets a long shot finish", () => {
    expect(shotProblem({ load: { muzzleVelocityMps: 900, bc: 0.4, dragModel: "G7" }, sightHeightM: 0.05, zeroRangeM: 100, dialElevationRad: 0.03 }, 2000)).toBeNull();
  });
  it("names what is wrong instead of handing out NaN", () => {
    expect(shotProblem({ ...shot, load: { ...sts, bc: 0 } }, 100)).toBe("bc");
    expect(shotProblem({ ...shot, load: { ...sts, muzzleVelocityMps: -5 } }, 100)).toBe("velocity");
    expect(shotProblem({ ...shot, sightHeightM: NaN }, 100)).toBe("sight");
    expect(shotProblem({ ...shot, load: { ...sts, muzzleVelocityMps: 60 }, zeroRangeM: 900 }, 900)).toBe("zero");
    expect(shotProblem(shot, 100)).toBeNull();
  });
  it("reads the drag tables without a jump", () => {
    for (const [model, table] of [["G1", G1], ["G7", G7]] as const) {
      for (const [mach, cd] of table) {
        expect(dragCoefficient(model, mach)).toBeCloseTo(cd, 9);
        expect(Math.abs(dragCoefficient(model, mach + 1e-6) - dragCoefficient(model, Math.max(0, mach - 1e-6)))).toBeLessThan(1e-4);
      }
    }
  });
  it("knows sea level air", () => {
    expect(airDensity(ICAO_SEA_LEVEL)).toBeCloseTo(1.225, 3);
    expect(speedOfSound(ICAO_SEA_LEVEL)).toBeCloseTo(340.3, 1);
  });
  it("feels near wind more than far wind", () => {
    const near = impactFromZero({ ...shot, windAt: (x) => wind(x < 150 ? 4 : 0) }, 300).zM;
    const far = impactFromZero({ ...shot, windAt: (x) => wind(x < 150 ? 0 : 4) }, 300).zM;
    expect(near).toBeGreaterThan(far * 1.5);
  });
  it("drops a little more into a headwind and less with a tailwind, far less than a crosswind pushes", () => {
    const y = (x: number) => impactFromZero({ ...shot, windMps: wind(0, x) }, 300).yM;
    expect(y(-4)).toBeLessThan(y(0));
    expect(y(4)).toBeGreaterThan(y(0));
    expect(Math.abs(y(4) - y(0))).toBeLessThan(Math.abs(impactFromZero({ ...shot, windMps: wind(4) }, 300).zM) / 5);
  });
  it("moves the hole by the clicks at every distance", () => {
    for (const m of [25, 50, 100, 300]) {
      const moved = impactFromZero({ ...shot, dialElevationRad: moaToRadians(0.5) * 10 }, m).yM - impactFromZero(shot, m).yM;
      expect(moved / (clickSizeM("MOA", 0.5, m) * 10)).toBeCloseTo(1, 1);
    }
  });
  it("crosses the sight line near and far with the default kit", () => {
    const { samples } = trajectoryFromZero({ ...shot, zeroRangeM: 200 }, 250);
    const crossings = samples.filter((s, i) => i && samples[i - 1].y < 0 !== s.y < 0).map((s) => s.x);
    expect(crossings).toHaveLength(2);
    expect(crossings[1]).toBeCloseTo(200, 0);
  });
  it("gives the box its muzzle energy", () => {
    expect((grainsToKg(55) * 940 ** 2) / 2).toBeCloseTo(1574.6, 0);
    expect([profile.muzzleVelocityMps, profile.bc]).toEqual([940, 0.243]);
  });
  it("drifts with the twist and more in a slower twist when stability grows", () => {
    const s = { weightGr: 55, diameterIn: 0.224, twistIn: 8, muzzleMps: 940 };
    expect(spinDriftM(s, 0.5)).toBeGreaterThan(0);
    expect(spinDriftM(s, 1)).toBeGreaterThan(spinDriftM(s, 0.5));
    expect(stability(s)).toBeGreaterThan(stability({ ...s, twistIn: 12 }));
  });
  it("mirrors the drift of a left-hand barrel", () => {
    const s = { weightGr: 55, diameterIn: 0.224, twistIn: 8, muzzleMps: 940 };
    expect(spinDriftM({ ...s, twistIn: -8 }, 0.5)).toBe(-spinDriftM(s, 0.5));
  });
  it("lifts the hit in wind from the right, lowers it in wind from the left", () => {
    const s = { weightGr: 55, diameterIn: 0.224, twistIn: 8, muzzleMps: 940 };
    expect(windJumpRad(s, -4)).toBeGreaterThan(0);
    expect(windJumpRad(s, 4)).toBe(-windJumpRad(s, -4));
    expect(radiansToMoa(windJumpRad(s, -4))).toBeLessThan(1);
  });
  it("sends a leaned rifle to its side, by the drop that was dialled for", () => {
    const up = moaToRadians(7);
    const side = (deg: number) => impactFromZero({ ...shot, dialElevationRad: up, cantRad: (deg * Math.PI) / 180 }, 300);
    const level = side(0);
    expect(level.zM).toBe(0);
    // Everything the bullet fell on the way is what the lean turns sideways.
    const fell = impactAt({ load: sts, sightHeightM: 0, elevationRad: 0, windageRad: 0, maxRangeM: 301 }, 300).yM;
    for (const deg of [5, 10]) expect(side(deg).zM).toBeCloseTo((level.yM - fell) * Math.sin((deg * Math.PI) / 180), 2);
    expect(side(-5).zM).toBeCloseTo(-side(5).zM, 9);
    expect(side(10).yM).toBeLessThan(level.yM);
  });
  it("finds the velocity and the BC back from hits, and refuses the impossible", () => {
    const real = { ...shot, load: { ...sts, muzzleVelocityMps: 915 } };
    expect(fitVelocity(shot, 300, impactFromZero(real, 300).yM)).toBeCloseTo(915, 0);
    expect(fitVelocity(shot, 300, -2)).toBeNull();
    expect(fitVelocity(shot, 100, 0)).toBeNull();
    const draggy = { ...shot, load: { ...sts, bc: 0.22 } };
    const seen = [300, 500].map((rangeM) => ({ rangeM, yM: impactFromZero(draggy, rangeM).yM }));
    const fit = fitBc(shot, seen)!;
    expect(fit.bc).toBeCloseTo(0.22, 2);
    expect(fit.worstM).toBeLessThan(0.01);
    expect(fitBc(shot, seen.slice(0, 1))).toBeNull();
  });
  it("keeps the point-blank path inside the zone", () => {
    const { zeroM, reachM } = pointBlank(shot, 0.05);
    const { samples } = trajectoryFromZero({ ...shot, zeroRangeM: zeroM }, reachM);
    expect(Math.max(...samples.map((s) => Math.abs(s.y))) < 0.0701).toBe(true);
    expect(Math.max(...samples.map((s) => s.y))).toBeCloseTo(0.05, 3);
    expect(reachM).toBeGreaterThan(zeroM);
  });
  it("repeats itself exactly", () => {
    const first = impactFromZero({ ...shot, windMps: wind(3) }, 300);
    for (let i = 0; i < 100; i++) expect(impactFromZero({ ...shot, windMps: wind(3) }, 300)).toEqual(first);
  });
  it("fires the same shot again from its seed", () => {
    const rifle = freshRifle(profile, 100);
    const fire = (seed: number) => fireRound(rifle, 300, { spinDrift: true, windJump: true }, seeded(seed));
    const first = fire(77);
    for (let i = 0; i < 100; i++) expect(fire(77)).toEqual(first);
    expect(fire(78).xM).not.toBe(first.xM);
  });
  it("stays finite for a thousand odd loads", () => {
    const rnd = seeded(5);
    for (let i = 0; i < 1000; i++) {
      const load: LoadSpec = { muzzleVelocityMps: 250 + rnd() * 1000, bc: 0.08 + rnd() * 0.9, dragModel: rnd() < 0.5 ? "G1" : "G7" };
      const end = impactAt({ load, sightHeightM: rnd() * 0.1, elevationRad: rnd() * 0.02, windageRad: 0, windMps: wind(rnd() * 20 - 10), maxRangeM: 301, dt: 0.002 }, 50 + rnd() * 250);
      expect(Number.isFinite(end.yM + end.zM + end.speedMps) && end.timeS > 0).toBe(true);
    }
  });
  it("solves a default path quickly", () => {
    const elevationRad = solveZeroAngle(sts, 0.07, 100);
    const times = Array.from({ length: 300 }, () => {
      const from = performance.now();
      integrate({ load: sts, sightHeightM: 0.07, elevationRad, windageRad: 0, maxRangeM: 300 });
      return performance.now() - from;
    }).sort((a, b) => a - b);
    expect(times[150]).toBeLessThan(5);
  });
});
