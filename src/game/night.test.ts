import { describe, expect, it } from "vitest";
import sources from "../data/gear-sources.json";
import { NIGHT_DEVICES, nightDevice, WEAPON_LIGHT } from "../data/night";
import { johnson, lampLux, moonLit, moonLux, moonPhase, pixelsOn, rowsShown } from "./night";

describe("night", () => {
  it("names a source for every device", () => {
    const book = sources as Record<string, { url: string | null }>;
    for (const { id } of [...NIGHT_DEVICES, WEAPON_LIGHT]) expect(book[id]?.url, id).toMatch(/^https:/);
  });

  it("finds known full and new moons", () => {
    expect(moonLit(moonPhase(new Date("2025-01-13T22:27:00Z")))).toBeGreaterThan(0.98);
    expect(moonLit(moonPhase(new Date("2025-01-29T12:36:00Z")))).toBeLessThan(0.02);
    expect(moonLux(0.5) / moonLux(1)).toBeLessThan(0.15);
  });

  it("matches the lamp's published reach: a quarter lux at 447 m", () => {
    expect(lampLux(WEAPON_LIGHT.candela, 447)).toBeCloseTo(0.25, 2);
  });

  it("agrees with the published detection ranges: two to four pixels on a man", () => {
    for (const d of NIGHT_DEVICES) {
      const px = d.detectM && pixelsOn(d, 1.8, d.detectM);
      if (px) expect(px, d.id).toBeGreaterThan(2);
      if (px) expect(px, d.id).toBeLessThan(4);
    }
    expect(johnson(3)).toBe("something");
    expect(johnson(20)).toBe("certain");
  });

  it("loses rows to digital zoom", () => {
    const d = nightDevice("thermion-xp50")!;
    expect(rowsShown(d, 2)).toBe(480);
    expect(rowsShown(d, 8)).toBe(120);
  });
});
