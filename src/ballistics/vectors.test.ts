/**
 * docs/port/*.json hold the solver's answers and the game's data without any TypeScript, for a port to C++.
 * This test fails when the code and those files disagree. After a deliberate change: ZB_WRITE=1 npx vitest run vectors
 */
import { expect, it } from "vitest";
import { LESSONS } from "../data/lessons";
import { RANGE_MAPS } from "../data/maps";
import { LANDS } from "../data/lands";
import { SURFACES } from "../data/surfaces";
import { GROUNDS } from "../data/grounds";
import { ICAO_SEA_LEVEL } from "./atmosphere";
import { impactFromZero, type ZeroedShot } from "./solver";
import { spinDriftM } from "./spin";
// @ts-expect-error node modules carry no types in this project
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const sts: ZeroedShot["load"] = { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" };
const hot = { ...ICAO_SEA_LEVEL, temperatureC: 31, pressureHpa: 941, altitudeM: 620 };
const cases: { name: string; shot: ZeroedShot }[] = [
  { name: "calm sea level", shot: { load: sts, sightHeightM: 0.066, zeroRangeM: 100 } },
  { name: "crosswind 5 m/s to the right", shot: { load: sts, sightHeightM: 0.066, zeroRangeM: 100, windMps: { x: 0, y: 0, z: 5 } } },
  { name: "hot and high, zeroed at sea level", shot: { load: sts, sightHeightM: 0.066, zeroRangeM: 100, atmosphere: hot, zeroAtmosphere: ICAO_SEA_LEVEL } },
  { name: "dialled 6 MOA up, 2 MOA right", shot: { load: sts, sightHeightM: 0.066, zeroRangeM: 100, dialElevationRad: (6 * Math.PI) / 10800, dialWindageRad: (2 * Math.PI) / 10800 } },
  { name: "leaned 5 degrees to the right", shot: { load: sts, sightHeightM: 0.066, zeroRangeM: 100, dialElevationRad: (6 * Math.PI) / 10800, cantRad: (5 * Math.PI) / 180 } },
  { name: "Coriolis at 45 north, facing north", shot: { load: sts, sightHeightM: 0.066, zeroRangeM: 100, earth: { latitudeDeg: 45, headingDeg: 0 } } },
];
const round = (v: number) => {
  if (!Number.isFinite(v)) throw new Error("the solver gave no number");
  return Number(v.toFixed(5));
};

function shotVectors() {
  return {
    units: "metres, seconds, radians, m/s. x downrange, y up, z right. Impact is measured from the line of sight.",
    toleranceM: 0.001,
    cases: cases.map(({ name, shot }) => ({
      name,
      shot: { atmosphere: ICAO_SEA_LEVEL, ...shot },
      impacts: [25, 50, 100, 200, 300, 500, 800].map((rangeM) => {
        const hit = impactFromZero(shot, rangeM);
        return { rangeM, yM: round(hit.yM), zM: round(hit.zM), timeS: round(hit.timeS), speedMps: round(hit.speedMps) };
      }),
    })),
    spinDrift: [0.1, 0.4, 1, 1.6].map((timeS) => ({ weightGr: 55, diameterIn: 0.224, twistIn: 8, muzzleMps: 940, timeS, driftM: round(spinDriftM({ weightGr: 55, diameterIn: 0.224, twistIn: 8, muzzleMps: 940 }, timeS)) })),
  };
}

const files: Record<string, () => unknown> = {
  "shot-vectors.json": shotVectors,
  "lessons.json": () => LESSONS,
  "maps.json": () => RANGE_MAPS,
  "lands.json": () => LANDS,
  "grounds.json": () => GROUNDS,
  "surfaces.json": () => SURFACES,
};

for (const [name, make] of Object.entries(files)) {
  it(`docs/port/${name} matches the code`, () => {
    const url = new URL(`../../docs/port/${name}`, import.meta.url);
    if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.ZB_WRITE) {
      mkdirSync(new URL(".", url), { recursive: true });
      writeFileSync(url, `${JSON.stringify(make(), null, 1)}\n`);
    }
    expect(JSON.parse(JSON.stringify(make()))).toEqual(JSON.parse(readFileSync(url, "utf8")));
  });
}
