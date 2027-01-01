import { describe, expect, it } from "vitest";
import { impactFromZero, type ZeroedShot } from "../ballistics/solver";
import { bulletLengthIn, spinDriftM, stability } from "../ballistics/spin";
import { mapById } from "../data/maps";
import { atmosphereFor, stationPressureHpa } from "./instruments";
import { meanCross, windAlong, windSentence, windZones, type WindZones } from "./windField";

const sts: ZeroedShot = { load: { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" }, sightHeightM: 0.07, zeroRangeM: 100 };
const match: ZeroedShot = { load: { muzzleVelocityMps: 807.7, bc: 0.243, dragModel: "G7" }, sightHeightM: 0.045, zeroRangeM: 100 };
const cm = (m: number) => m * 100;

describe("air", () => {
  it("follows the standard atmosphere", () => {
    expect(stationPressureHpa(0)).toBeCloseTo(1013.25, 2);
    expect(stationPressureHpa(1000)).toBeCloseTo(898.7, 0);
    expect(stationPressureHpa(2000)).toBeCloseTo(794.9, 0);
  });

  it("drops the bullet less in thin warm air", () => {
    const club = mapById("club");
    const low = atmosphereFor(club, "midday", { altitudeM: 0, temperatureC: 0 });
    const high = atmosphereFor(club, "midday", { altitudeM: 2000, temperatureC: 30 });
    expect(impactFromZero({ ...sts, atmosphere: high }, 300).yM).toBeGreaterThan(impactFromZero({ ...sts, atmosphere: low }, 300).yM + 0.04);
  });

  it("moves the zero when the rifle was zeroed in other air", () => {
    const club = mapById("club");
    const cold = atmosphereFor(club, "midday", { altitudeM: 0, temperatureC: -10 });
    const hot = atmosphereFor(club, "midday", { altitudeM: 2000, temperatureC: 35 });
    expect(Math.abs(impactFromZero({ ...sts, atmosphere: hot }, 100).yM)).toBeLessThan(0.0005);
    expect(impactFromZero({ ...sts, atmosphere: hot, zeroAtmosphere: cold }, 100).yM).toBeGreaterThan(0.001);
  });
});

describe("spin drift and the turning Earth", () => {
  it("estimates bullet length close to measured ones", () => {
    expect(bulletLengthIn(175, 0.308)).toBeCloseTo(1.24, 1);
    expect(bulletLengthIn(140, 0.264)).toBeCloseTo(1.38, 1);
  });

  it("gives the known size of spin drift", () => {
    const spec = { weightGr: 175, diameterIn: 0.308, twistIn: 11.25, muzzleMps: 792 };
    expect(stability(spec)).toBeGreaterThan(1.5);
    expect(stability(spec)).toBeLessThan(2.3);
    // About 8 to 10 inches at 1000 yards, 1.7 s.
    expect(cm(spinDriftM(spec, 1.7)) / 2.54).toBeGreaterThan(8);
    expect(cm(spinDriftM(spec, 1.7)) / 2.54).toBeLessThan(12);
  });

  it("pushes right in the north, left in the south, and lifts shots to the east", () => {
    const at = (latitudeDeg: number, headingDeg: number) => impactFromZero({ ...match, earth: { latitudeDeg, headingDeg } }, 914.4);
    const still = impactFromZero(match, 914.4);
    // 2 omega v sin(lat): 2 to 4 inches at 1000 yards near 45 degrees.
    const right = cm(at(45, 0).zM - still.zM) / 2.54;
    expect(right).toBeGreaterThan(2);
    expect(right).toBeLessThan(4);
    expect(at(-45, 0).zM).toBeLessThan(0);
    expect(at(45, 90).yM).toBeGreaterThan(still.yM);
    expect(at(45, 270).yM).toBeLessThan(still.yM);
  });
});

describe("wind over the lane", () => {
  const even: WindZones = [{ speedMps: 4, clock: 3 }, { speedMps: 4, clock: 3 }, { speedMps: 4, clock: 3 }];

  it("matches the plain solver when the wind is even", () => {
    const one = impactFromZero({ ...sts, windMps: { x: 0, y: 0, z: -4 } }, 300);
    const three = impactFromZero({ ...sts, windAt: windAlong(even, 300) }, 300);
    expect(three.zM).toBeCloseTo(one.zM, 6);
    expect(three.yM).toBeCloseTo(one.yM, 6);
  });

  it("counts the wind near the bench most", () => {
    const calm = { speedMps: 0, clock: 3 };
    const near = impactFromZero({ ...sts, windAt: windAlong([even[0], calm, calm], 300) }, 300).zM;
    const far = impactFromZero({ ...sts, windAt: windAlong([calm, calm, even[0]], 300) }, 300).zM;
    expect(near).toBeLessThan(far * 2);
  });

  it("is steady without gusts, repeats for a seed, and moves with gusts", () => {
    const base = { speedMps: 4, clock: 3 };
    expect(windZones(base, 0, 5, 80)).toEqual(even);
    expect(windZones(base, 0.7, 5, 80)).toEqual(windZones(base, 0.7, 5, 80));
    expect(windZones(base, 0.7, 5, 80)).not.toEqual(windZones(base, 0.7, 6, 80));
    for (let t = 0; t < 600; t += 7) for (const z of windZones(base, 1, 3, t)) expect(z.speedMps).toBeLessThan(9);
  });

  it("walks a gust down the lane, from the side the wind comes from", () => {
    // How far the target's wind, moved by so many seconds, is from the bench's.
    const off = (clock: number, lateS: number) => {
      let sum = 0;
      for (let t = 100; t < 400; t++) sum += Math.abs(windZones({ speedMps: 5, clock }, 1, 3, t)[0].speedMps / 0.892 - windZones({ speedMps: 5, clock }, 1, 3, t - lateS)[2].speedMps / 1.252);
      return sum;
    };
    expect(off(12, 13)).toBeLessThan(off(12, 0) * 0.8);
    expect(off(12, 13)).toBeLessThan(off(12, -13) * 0.8);
    expect(off(6, -13)).toBeLessThan(off(6, 13) * 0.8);
  });
  it("says it in one plain sentence", () => {
    expect(meanCross(even)).toBeCloseTo(-4, 6);
    expect(windSentence(even, "tr")).toBe("Belirgin yandan itme, sola");
    expect(windSentence(windZones({ speedMps: 1.2, clock: 9 }, 0, 1, 0), "tr")).toBe("Hafif yandan itme, sağa");
    expect(windSentence(windZones({ speedMps: 5, clock: 12 }, 0, 1, 0), "tr")).toBe("Karşıdan esiyor, yana az iter");
  });
});
