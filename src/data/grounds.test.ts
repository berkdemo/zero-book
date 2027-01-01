import { describe, expect, it } from "vitest";
import { LANE, landHeight } from "../render/rangeEnv";
import { GROUNDS, groundOf, inside } from "./grounds";
import { LANDS } from "./lands";
import { mapById, openMaps } from "./maps";

describe("what is built round the line", () => {
  it("gives the club six numbered lanes under one roof", () => {
    const { benches, pad } = GROUNDS.club;
    expect(benches.map((l) => l + 3)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const lane of benches) expect(Math.abs(lane * LANE)).toBeLessThan(Math.max(...pad) - 0.85);
  });

  it("puts no post before a muzzle and the covered ranges under posts", () => {
    for (const map of openMaps().filter((m) => m.coveredLine && LANDS[m.id])) {
      const { posts = [], benches } = groundOf(map.id);
      expect(posts.length).toBeGreaterThan(3);
      for (const post of posts) for (const lane of benches) expect(Math.abs(post - lane * LANE), `${map.id} ${post}`).toBeGreaterThan(0.95);
    }
  });

  it("keeps everything that stands up out of the player's lane", () => {
    for (const g of Object.values(GROUNDS)) {
      for (const part of [g.shed, g.rack, g.spares]) if (part) expect(Math.abs(part.x)).toBeGreaterThan(11);
      for (const x of g.mats ?? []) expect(Math.abs(x)).toBeGreaterThan(9.5);
      for (const path of g.duckboards ?? []) for (const [x, z] of path) if (z < -1.5) expect(Math.abs(x)).toBeGreaterThan(4);
    }
  });

  it("lets a shooter on a mat see the stand of his mat at every distance", () => {
    const { mats = [] } = GROUNDS.club;
    expect(mats.length).toBeGreaterThan(1);
    for (const x of mats) for (const far of mapById("club").distancesM) {
      expect(inside(GROUNDS.club.open, x, -far)).toBe(true);
      const aim = landHeight(x, -far) + 1.2;
      for (let s = 0.02; s < 0.98; s += 0.01) expect(0.3 + (aim - 0.3) * s - landHeight(x, -far * s), `${x} ${far}`).toBeGreaterThan(0.03);
    }
  });

  it("names five kinds of ground cover or more on every outdoor range", () => {
    for (const map of openMaps().filter((m) => LANDS[m.id])) {
      const land = LANDS[map.id];
      const low = new Set([land.patch, land.tuft, ...land.more.map((m) => m.model)].filter((n): n is string => !!n && !/log|stump|giant|young/.test(n)));
      expect(low.size, `${map.id}: ${[...low].join()}`).toBeGreaterThanOrEqual(5);
    }
  });
});
