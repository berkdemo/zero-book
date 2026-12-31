import { describe, expect, it } from "vitest";
import { ICAO_SEA_LEVEL } from "./atmosphere";
import { correctionForGroup } from "./clicks";
import { impactFromZero, pathVsLos, solveZeroAngle } from "./solver";
import {
  fpsToMps,
  inchesToMeters,
  metersToInches,
  yardsToMeters,
} from "./units";

/** .308 Win 175 gr, G7 0.243, 2600 fps, 1.5 in sight, 100 yd zero, ICAO sea level. */
const load = {
  muzzleVelocityMps: fpsToMps(2600),
  bc: 0.243,
  dragModel: "G7" as const,
};
const sight = inchesToMeters(1.5);
const zero100 = yardsToMeters(100);

function dropIn(rangeYd: number, zeroYd = 100): number {
  const hit = impactFromZero(
    {
      load,
      sightHeightM: sight,
      zeroRangeM: yardsToMeters(zeroYd),
      atmosphere: ICAO_SEA_LEVEL,
    },
    yardsToMeters(rangeYd),
  );
  return metersToInches(hit.yM);
}

describe("G7 point-mass solver vs published .308 175 gr tables", () => {
  it("zeros on the line of sight at 100 yd", () => {
    expect(Math.abs(dropIn(100))).toBeLessThan(0.05);
  });

  it("matches published 100-yd-zero drop within a reasonable band", () => {
    // APEX86 / JBM-style: 200 yd −4.5 in, 300 yd −15.9 in, 500 yd −64.4 in
    expect(dropIn(200)).toBeGreaterThan(-5.1);
    expect(dropIn(200)).toBeLessThan(-3.9);
    expect(dropIn(300)).toBeGreaterThan(-16.9);
    expect(dropIn(300)).toBeLessThan(-14.9);
    expect(dropIn(500)).toBeGreaterThan(-67);
    expect(dropIn(500)).toBeLessThan(-62);
  });

  it("Federal 100-yd zero: about −0.1 in at 50 yd and −4.4 in at 200 yd", () => {
    const at50 = dropIn(50);
    expect(at50).toBeGreaterThan(-0.6);
    expect(at50).toBeLessThan(0.4);
    expect(dropIn(200)).toBeGreaterThan(-5.4);
    expect(dropIn(200)).toBeLessThan(-3.6);
  });

  it("a 50 yd zero is not automatically a 100 yd zero", () => {
    // This .308 load with a 1.5 in sight is only a little high at 100.
    // A 25 yd zero is clearly high at 100 — the lesson shows the real path.
    const from50 = dropIn(100, 50);
    expect(Math.abs(from50)).toBeGreaterThan(0.05);
    expect(from50).toBeLessThan(1.0);
    expect(dropIn(100, 25)).toBeGreaterThan(1.8);
  });

  it("the path crosses the line of sight twice on a 100 yd zero", () => {
    const ranges = [];
    for (let yd = 5; yd <= 150; yd += 5) ranges.push(yardsToMeters(yd));
    const path = pathVsLos(
      { load, sightHeightM: sight, zeroRangeM: zero100, atmosphere: ICAO_SEA_LEVEL },
      ranges,
    );
    let crosses = 0;
    for (let i = 1; i < path.length; i++) {
      if (path[i - 1].yM === 0) continue;
      if (path[i - 1].yM * path[i].yM < 0) crosses++;
    }
    expect(crosses).toBeGreaterThanOrEqual(2);
  });

  it("remaining velocity near 100 yd is in the published band", () => {
    const hit = impactFromZero(
      { load, sightHeightM: sight, zeroRangeM: zero100, atmosphere: ICAO_SEA_LEVEL },
      yardsToMeters(100),
    );
    const fps = hit.speedMps / 0.3048;
    expect(fps).toBeGreaterThan(2350);
    expect(fps).toBeLessThan(2480);
  });

  it("solveZeroAngle is stable", () => {
    const a = solveZeroAngle(load, sight, zero100);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(0.01);
  });
});

describe("STS .223 FMJ-BT 55 gr box table", () => {
  const saint = {
    muzzleVelocityMps: 940,
    bc: 0.243,
    dragModel: "G1" as const,
  };
  const sight = 0.07;
  const atm = { temperatureC: 20, pressureHpa: 1013, humidity: 0.5, altitudeM: 0 };
  const ranges = [50, 100, 150, 200, 250, 300];
  const dropCm = [1.9, 0, 1.8, 8.0, 19.3, 36.7];

  it("matches the box drop within 0.5 cm through 300 m at a 100 m zero", () => {
    for (let i = 0; i < ranges.length; i++) {
      const hit = impactFromZero(
        { load: saint, sightHeightM: sight, zeroRangeM: 100, atmosphere: atm },
        ranges[i],
      );
      const drop = -hit.yM * 100;
      expect(Math.abs(drop - dropCm[i])).toBeLessThan(0.5);
    }
  });

  it("a 100 m zero is 1.9 cm low at 50 m, and a 50 m zero is about 3.8 cm high at 100 m", () => {
    const at50 = impactFromZero({ load: saint, sightHeightM: sight, zeroRangeM: 100, atmosphere: atm }, 50);
    const at100 = impactFromZero({ load: saint, sightHeightM: sight, zeroRangeM: 50, atmosphere: atm }, 100);
    const at200 = impactFromZero({ load: saint, sightHeightM: sight, zeroRangeM: 50, atmosphere: atm }, 200);
    expect(at50.yM * 100).toBeLessThan(-1.4);
    expect(at50.yM * 100).toBeGreaterThan(-2.4);
    expect(at100.yM * 100).toBeGreaterThan(3.3);
    expect(at100.yM * 100).toBeLessThan(4.3);
    expect(Math.abs(at200.yM * 100)).toBeLessThan(2);
  });

  it("2 m/s crosswind matches the box drift at 100, 200 and 300 m", () => {
    const want = [
      [100, 1.6],
      [200, 7.1],
      [300, 17.2],
    ] as const;
    for (const [range, cm] of want) {
      const hit = impactFromZero(
        {
          load: saint,
          sightHeightM: sight,
          zeroRangeM: 100,
          atmosphere: atm,
          windMps: { x: 0, y: 0, z: 2 },
        },
        range,
      );
      expect(Math.abs(Math.abs(hit.zM) * 100 - cm)).toBeLessThan(0.5);
    }
  });
});

describe("click math and turret directions", () => {
  it("1/4 MOA is about 0.73 cm at 100 m and half that at 50 m", () => {
    const scope = { unit: "MOA" as const, clickValue: 0.25 };
    const c = correctionForGroup(
      { xM: 0, yM: -0.0073, rangeM: 100 },
      scope,
      "metric",
      "100 m",
    );
    expect(c.elevationClicks).toBe(1);
    expect(c.elevationDir).toBe("UP");
    const half = correctionForGroup(
      { xM: 0, yM: -0.0073, rangeM: 50 },
      scope,
      "metric",
      "50 m",
    );
    expect(half.elevationClicks).toBe(2);
  });

  it("0.1 mil is 1 cm at 100 m", () => {
    const c = correctionForGroup(
      { xM: 0.01, yM: 0, rangeM: 100 },
      { unit: "MRAD", clickValue: 0.1 },
      "metric",
      "100 m",
    );
    expect(c.windageClicks).toBe(-1);
    expect(c.windageDir).toBe("LEFT");
  });

  it("group low and right: dial UP and LEFT", () => {
    // 2.1 in low, 0.8 in right at 100 yd, 1/4 MOA
    const c = correctionForGroup(
      { xM: 0.8 * 0.0254, yM: -2.1 * 0.0254, rangeM: yardsToMeters(100) },
      { unit: "MOA", clickValue: 0.25 },
      "us",
      "100 yd",
    );
    expect(c.elevationDir).toBe("UP");
    expect(c.windageDir).toBe("LEFT");
    expect(c.elevationClicks).toBe(8);
    expect(c.windageClicks).toBe(-3);
    expect(c.line).toMatch(/dial UP 8, LEFT 3/);
    const tr = correctionForGroup(
      { xM: 0.8 * 0.0254, yM: -2.1 * 0.0254, rangeM: yardsToMeters(100) },
      { unit: "MOA", clickValue: 0.25 },
      "us",
      "100 yd",
      "tr",
    );
    expect(tr.line).toMatch(/8 tık YUKARI, 3 tık SOLA çevir/);
  });
});

describe("shooting up and down hill", () => {
  const shot = { load: { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const }, sightHeightM: 0.07, zeroRangeM: 100 };
  const y = (slopeDeg: number, rangeM = 300) => impactFromZero({ ...shot, slopeRad: (slopeDeg * Math.PI) / 180 }, rangeM).yM;

  it("hits higher both ways, by about the drop times one minus the cosine", () => {
    const level = y(0);
    expect(y(20)).toBeGreaterThan(level);
    expect(y(-20)).toBeGreaterThan(level);
    // Drop below the line of the bore at 300 m, near half of g times the flight time squared.
    const flight = impactFromZero(shot, 300).timeS;
    const drop = 0.5 * 9.80665 * flight * flight * 0.86;
    expect(y(20) - level).toBeCloseTo(drop * (1 - Math.cos((20 * Math.PI) / 180)), 1);
    expect(y(20)).toBeLessThan(y(-20));
  });
});
