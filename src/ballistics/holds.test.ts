import { describe, expect, it } from "vitest";
import { STS_BOX_ATM, STS_BOX_TABLE } from "../data/defaults";
import { applyDial, fireRound, freshRifle } from "../game/rifle";
import { clicksToCentre } from "../game/flight";
import { LOT_SD_MPS, lotVelocityMps } from "../game/lot";
import { bell, seeded } from "../game/dispersion";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import { fromBoreM, holdover, leftover, seaLevelHpa } from "./holds";
import { dialRadians, impactFromZero, integrate, shotProblem, solveZeroAngle } from "./solver";

const sts = { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const };
const shot = { load: sts, sightHeightM: 0.07, zeroRangeM: 100, atmosphere: STS_BOX_ATM };

describe("the rest of the box table", () => {
  it("starts a sight height under the line of sight", () => {
    expect(-impactFromZero(shot, 0).yM * 100).toBeCloseTo(STS_BOX_TABLE.dropCm[0], 5);
  });
  it.each([350, 400])("matches drop, drift, speed and energy at %i m", (rangeM) => {
    const i = STS_BOX_TABLE.rangeM.indexOf(rangeM);
    const hit = impactFromZero({ ...shot, windMps: { x: 0, y: 0, z: 2 } }, rangeM);
    expect(Math.abs(-hit.yM * 100 - STS_BOX_TABLE.dropCm[i])).toBeLessThan(1);
    expect(Math.abs(hit.zM * 100 - STS_BOX_TABLE.windCm[i])).toBeLessThan(1);
    expect(Math.abs(hit.speedMps - STS_BOX_TABLE.velocityMps[i])).toBeLessThan(4);
    expect(Math.abs(0.5 * 0.003564 * hit.speedMps ** 2 - STS_BOX_TABLE.energyJ[i])).toBeLessThan(8);
  });
});

it("flies a fifty to 2000 m and still ends a flight that never gets there", () => {
  const fifty = { muzzleVelocityMps: 860, bc: 1.05, dragModel: "G1" as const };
  const long = integrate({ load: fifty, sightHeightM: 0.08, elevationRad: 0.03, windageRad: 0, maxRangeM: 2000 });
  expect(long.at(-1)!.x).toBeGreaterThanOrEqual(2000);
  const never = integrate({ load: { ...sts, muzzleVelocityMps: 120 }, sightHeightM: 0.07, elevationRad: 0.01, windageRad: 0, maxRangeM: 5000 });
  expect(never.at(-1)!.t).toBeLessThan(8.01);
});

it("says so when a zero cannot be reached", () => {
  expect(shotProblem({ ...shot, zeroRangeM: 4000 }, 100)).toBe("zero");
  expect(shotProblem(shot, 300)).toBeNull();
});

it.each([50, 150, 300])("ten clicks up and six left move the hit by their angle at %i m", (rangeM) => {
  const profile = profileFromLoadout(defaultLoadout());
  const fire = (up: number, right: number) => {
    const rifle = freshRifle(profile, 100);
    applyDial(rifle, up, right);
    return fireRound(rifle, rangeM, {}, seeded(5));
  };
  const [a, b] = [fire(0, 0), fire(10, -6)];
  const click = Math.tan(dialRadians(profile.unit, profile.clickValue, 1)) * rangeM;
  expect((b.yM - a.yM) / click).toBeCloseTo(10, 1);
  expect((b.xM - a.xM) / click).toBeCloseTo(-6, 1);
});

it("holding over lands where dialling lands", () => {
  const miss = impactFromZero(shot, 300);
  const offset = { xM: 0, yM: miss.yM };
  const hold = holdover(offset, "MOA", 300);
  const held = impactFromZero({ ...shot, dialElevationRad: dialRadians("MOA", 1, hold.up) }, 300);
  expect(Math.abs(held.yM)).toBeLessThan(0.002);
  const clicks = clicksToCentre(offset, "MOA", 0.5, 300);
  const dialled = impactFromZero({ ...shot, dialElevationRad: dialRadians("MOA", 0.5, clicks.up) }, 300);
  const rest = leftover(offset, clicks, "MOA", 0.5, 300);
  expect(dialled.yM).toBeCloseTo(rest.yM, 2);
  // Never more than half a click.
  expect(Math.abs(rest.yM)).toBeLessThanOrEqual((Math.tan(dialRadians("MOA", 0.5, 1)) * 300) / 2 + 1e-9);
  expect(Math.abs(hold.up - clicks.up * 0.5)).toBeLessThanOrEqual(0.25);
});

it("falls under the bore from the first metre", () => {
  const angle = solveZeroAngle(sts, 0.07, 100, STS_BOX_ATM);
  const bore = (m: number) => fromBoreM(impactFromZero(shot, m).yM, 0.07, angle, m);
  expect(bore(0)).toBeCloseTo(0, 6);
  expect(bore(50)).toBeLessThan(0);
  expect(bore(300)).toBeLessThan(impactFromZero(shot, 300).yM);
});

it("takes station pressure down to sea level", () => {
  expect(seaLevelHpa({ temperatureC: 15, pressureHpa: 1013.25, humidity: 0, altitudeM: 0 })).toBeCloseTo(1013.25, 6);
  // Standard air at 1000 m: 8.5 °C and 898.7 hPa.
  expect(seaLevelHpa({ temperatureC: 8.5, pressureHpa: 898.7, humidity: 0, altitudeM: 1000 })).toBeCloseTo(1013.2, 0);
});

it("gives a lot its own speed, the same each time, and no wild ones", () => {
  const all = Array.from({ length: 4000 }, (_, i) => lotVelocityMps(10000 + i));
  expect(lotVelocityMps(12345)).toBe(lotVelocityMps(12345));
  expect(Math.max(...all.map(Math.abs))).toBeLessThanOrEqual(4 * LOT_SD_MPS);
  const mean = all.reduce((s, v) => s + v, 0) / all.length;
  const sd = Math.sqrt(all.reduce((s, v) => s + (v - mean) ** 2, 0) / all.length);
  expect(Math.abs(mean)).toBeLessThan(0.5);
  expect(sd).toBeGreaterThan(5);
  expect(sd).toBeLessThan(7);
  let first = true;
  // The worst pair a generator can hand out.
  expect(bell(() => (first ? ((first = false), 1e-12) : 1e-9))).toBe(4);
});
