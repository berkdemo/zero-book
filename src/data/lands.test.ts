// @ts-expect-error node modules carry no types in this project
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atmosphereFor } from "../game/instruments";
import { impactFromZero } from "../ballistics/solver";
import { loadFromProfile } from "../game/rifle";
import { freshState } from "../game/storage";
import { landHeight } from "../render/rangeEnv";
import { LANDS, landOf, shedsLeaves } from "./lands";
import { mapById, openMaps } from "./maps";

const files = new Set((JSON.parse(readFileSync("scripts/range-assets.json", "utf8")) as { files: { path: string }[] }).files.map((f) => f.path));

describe("the land of each range", () => {
  it("is described for every range built from the shared ground", () => {
    expect(openMaps().map((m) => m.id).filter((id) => !LANDS[id])).toEqual(["valley", "tunnel"]);
  });

  it("names only plants and stones that are in the asset list", () => {
    for (const land of Object.values(LANDS)) {
      const names = [land.patch, land.tuft, ...land.trees, ...land.boulders, ...land.more.map((m) => m.model)].filter((n) => n !== null).map((n) => n.split("@")[0]);
      for (const n of names) for (const level of [1, 2]) expect(files.has(`models/${n}_${level}.glb`), `${n}_${level}`).toBe(true);
    }
  });

  it("leaves the line of sight open from the bench and from the mat to every target", () => {
    for (const map of openMaps().filter((m) => LANDS[m.id])) for (const far of map.distancesM) for (const [eye, edge] of [[1.06, 0], [0.3, 0], [1.06, 4]]) {
      const { relief } = LANDS[map.id];
      const paper = landHeight(edge, -far, relief) + 1.5;
      for (let s = 0.01; s < 0.99; s += 0.002) {
        const air = eye + (paper - eye) * s - landHeight(edge * s, -far * s, relief);
        expect(air, `${map.id} ${far} m, ${Math.round(far * s)} m out`).toBeGreaterThan(eye > 1 ? 0.4 : 0.05);
      }
    }
  });

  it("keeps trees and shrubs out of the firing corridor", () => {
    for (const land of Object.values(LANDS)) {
      expect(land.clearM).toBeGreaterThan(9);
      for (const m of land.more) expect(m.from).toBeGreaterThanOrEqual(6);
    }
  });
});

it("moves the same shot by the air of the place: high and hot shoots flat, cold and low drops more", () => {
  const { profile } = freshState();
  const drop = (id: string, temperatureC?: number) => {
    const atmosphere = atmosphereFor(mapById(id), "midday", temperatureC === undefined ? {} : { temperatureC });
    return impactFromZero({ load: loadFromProfile(profile), sightHeightM: profile.sightHeightIn * 0.0254, zeroRangeM: 100, atmosphere, zeroAtmosphere: atmosphere }, 300).yM;
  };
  expect(drop("wyoming")).toBeGreaterThan(drop("club"));
  expect(drop("arizona")).toBeGreaterThan(drop("coast"));
  for (const id of ["club", "texas", "wyoming", "carpathia", "anatolia"]) expect(drop(id, 28) - drop(id, -6), id).toBeGreaterThan(0.01);
});

describe("bare trees in the cold", () => {
  it("changes the wood and leaves the ground, the lanes and the rocks where they are", () => {
    const [full, bare] = [landOf("appalachia"), landOf("appalachia", true)];
    expect(bare.trees.every((t) => t.endsWith("@bare"))).toBe(true);
    for (const key of ["seed", "relief", "lanes", "woods", "clearM", "boulderCount"] as const) expect(bare[key]).toEqual(full[key]);
  });
  it("leaves the other ranges alone", () => {
    expect(shedsLeaves("club")).toBe(false);
    expect(landOf("club", true)).toEqual(landOf("club"));
  });
});
