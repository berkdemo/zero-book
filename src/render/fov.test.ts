import { describe, expect, it } from "vitest";
import { scopeFovDeg, scopePixelsPerMetre } from "./fov";

describe("scope framing", () => {
  it("keeps the aiming face readable and leaves room around it", () => {
    for (const distanceM of [25, 100, 300, 2000]) {
      const paperH = 0.28;
      const fov = scopeFovDeg(distanceM, paperH, 7);
      const visible = 2 * distanceM * Math.tan((fov * Math.PI) / 360);
      expect(visible).toBeGreaterThan(paperH * 7);
      const px = scopePixelsPerMetre(720, distanceM, paperH, 7);
      expect(px * paperH).toBeGreaterThan(40);
    }
  });

  it("opens the close club glass past the bare 7x crop so the lane stays visible", () => {
    expect(scopeFovDeg(25, 0.28, 7)).toBeGreaterThan(4);
    expect(scopeFovDeg(25, 0.28, 7)).toBeLessThan(8);
  });
});
