import { describe, expect, it } from "vitest";
import { landOf } from "../data/lands";
import { BOATS, BUOYS, boats, CLEAR_DEG } from "./boats";

describe("boats off the coast", () => {
  const shore = landOf("coast").seaFromM!;
  it("lie on the water and far to the side of every target", () => {
    for (const [x, far] of [...BOATS, ...BUOYS]) {
      expect(x).toBeGreaterThan(30);
      expect((Math.atan2(shore + x, far) * 180) / Math.PI).toBeGreaterThan(CLEAR_DEG);
    }
  });
  it("are all built", () => expect(boats(shore).children).toHaveLength(BOATS.length + BUOYS.length));
});
