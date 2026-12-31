import { describe, expect, it } from "vitest";
import { analyzeGroup } from "./analysis";
import { barrelEffect, freshBarrel } from "./barrel";
import { parallaxShiftM } from "./parallax";
import { supportFactor } from "./support";

describe("group shape", () => {
  it("calls a tall group breathing", () => {
    const notes = analyzeGroup([
      { xM: 0, yM: -0.03 },
      { xM: 0.002, yM: 0 },
      { xM: -0.002, yM: 0.03 },
    ]);
    expect(notes.some((n) => n.id === "vertical")).toBe(true);
  });
});

describe("barrel, parallax, support", () => {
  it("cold bore is high of a later shot's extra", () => {
    const b = freshBarrel();
    const first = barrelEffect(b, 100, 1000, { perRoundC: 3.4, walkRad: 0 });
    const second = barrelEffect(b, 100, 4000, { perRoundC: 3.4, walkRad: 0 });
    expect(first.cold).toBe(true);
    expect(first.yM).toBeGreaterThan(second.yM - 0.02);
  });

  it("eye offset moves POI when parallax is wrong", () => {
    const shift = parallaxShiftM(100, 50, 0.01);
    expect(Math.abs(shift.xM)).toBeGreaterThan(0.003);
    expect(parallaxShiftM(100, 100, 0.01).xM).toBe(0);
  });

  it("a bipod steadies prone more than standing", () => {
    const gear = { bipod: true, rearBag: false, sling: false };
    expect(supportFactor("prone", gear)).toBeLessThan(supportFactor("standing", gear));
  });
});
