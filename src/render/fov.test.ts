import { describe, expect, it } from "vitest";
import { scopeFovDeg, scopePixelsPerMetre } from "./fov";

describe("scope framing", () => {
  it("keeps a 28 cm paper readable at 2000 m", () => {
    const paperH = 0.28;
    const fov = scopeFovDeg(2000, paperH, 7);
    expect(fov).toBeLessThan(0.05);
    const px = scopePixelsPerMetre(720, 2000, paperH, 7);
    expect(px * paperH).toBeGreaterThan(180);
  });

  it("still frames the close club paper", () => {
    const paperH = 0.28;
    const px = scopePixelsPerMetre(720, 25, paperH, 7);
    expect(px * paperH).toBeGreaterThan(180);
  });
});
