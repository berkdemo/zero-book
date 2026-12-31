import { describe, expect, it } from "vitest";
import { defaultLoadout } from "../data/gear";
import { freshState } from "../game/storage";
import { learningSteps } from "./reticleArt";

describe("reticle defaults", () => {
  it("starts on the plain Quadplex with the learning marks off", () => {
    expect(defaultLoadout().reticle).toBe("Quadplex");
    expect(freshState().learningReticle).toBe(false);
  });

  it("marks every MOA with a number every 5 when there is room", () => {
    expect(learningSteps(6)).toEqual({ tick: 1, label: 5, reach: 15 });
  });

  it("never needs a number of a hundred or more", () => {
    for (const px of [0.2, 0.5, 1, 2, 4, 8, 20]) expect(learningSteps(px).reach).toBeLessThan(100);
  });
});
