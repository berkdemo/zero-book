import { describe, expect, it } from "vitest";
import { freshState, loadState } from "../game/storage";
import { centredWidth, metreMoa, scaleBars, scaleSteps } from "./reticleArt";

describe("scale reticle", () => {
  it("is the default, with a mark every MOA and a number every five", () => {
    expect(freshState().reticleStyle).toBe("scale");
    expect(loadState().reticleStyle).toBe("scale");
    expect(scaleSteps(3.8)).toEqual({ tick: 1, label: 5 });
  });

  for (const [w, h, dpr] of [[1280, 800, 1], [1281, 801, 1], [2560, 1600, 2], [1601, 1001, 1.25], [1351, 901, 1.5]]) {
    it(`draws straight, unbroken, even lines on a ${w}x${h} canvas at ${dpr}x`, () => {
      const radius = (Math.min(w, h) / dpr) * 0.36;
      const bars = scaleBars(radius, { pxPerMoa: radius / 76, dpr, canvasW: w, canvasH: h });
      const [flat, tall] = bars;
      expect(flat[0]).toBe(-radius);
      expect(flat[2]).toBe(radius * 2);
      expect(tall[3]).toBe(radius * 2);
      // Every edge of the long lines falls on a whole device pixel.
      expect(Math.abs(((h / 2 + flat[1] * dpr) % 1 + 1) % 1)).toBeCloseTo(0, 6);
      expect(Math.abs(((w / 2 + tall[0] * dpr) % 1 + 1) % 1)).toBeCloseTo(0, 6);
      // Each bar has a mirror twin, so left matches right and top matches bottom.
      const key = (x: number, y: number, bw: number, bh: number) => [x + bw / 2, y + bh / 2, bw, bh].map((v) => (Math.abs(v) < 1e-6 ? 0 : v).toFixed(4)).join();
      const all = new Set(bars.map((b) => key(...b)));
      for (const [x, y, bw, bh] of bars) {
        expect(all.has(key(-x - bw, y, bw, bh))).toBe(true);
        expect(all.has(key(x, -y - bh, bw, bh))).toBe(true);
      }
    });
  }

  it("keeps line widths even about the middle", () => {
    expect(centredWidth(1.5, 1, 800)).toBe(2);
    expect(centredWidth(1.5, 1, 801)).toBe(3);
  });

  it("keeps the dot grid and the 1 m bars off until asked for, and cuts the bars true", () => {
    expect(freshState().reticleGrid).toBe(false);
    expect(metreMoa(100)).toBeCloseTo(34.38, 1);
    expect(metreMoa(300)).toBeCloseTo(11.46, 1);
  });
});
