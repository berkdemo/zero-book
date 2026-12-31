import { describe, expect, it } from "vitest";
import { findHoles, homography, project, ringPoints, sheetCorners, type Pixels, type Pt } from "./paperScan";

/** A blue sheet with a white ten, thin grid and cross lines, photographed at an angle. */
function photo(holes: Pt[]): { pixels: Pixels; marks: Pt[] } {
  const [width, height] = [900, 1100];
  const marks = [{ x: 430, y: 330 }, { x: 760, y: 560 }, { x: 470, y: 800 }, { x: 140, y: 520 }];
  const back = homography(marks, ringPoints(0.3))!;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = project(back, { x, y });
      const r = Math.hypot(p.x, p.y);
      let c = r < 0.05 ? [225, 228, 235] : [40, 85, 200];
      const line = (v: number, half: number) => Math.abs(v) < half;
      if (r < 0.05 && (line(((p.x + 1) % 0.01) - 0.005, 0.0003) || line(p.y, 0.0007) || line(p.x, 0.0007) || line(r - 0.015, 0.0007))) c = [50, 52, 60];
      if (holes.some((h) => Math.hypot(h.x - p.x, h.y - p.y) < 0.0029)) c = [28, 26, 30];
      data.set([...c, 255], (y * width + x) * 4);
    }
  }
  return { pixels: { data, width, height }, marks };
}

describe("reading a paper target", () => {
  it("maps four points there and back, and refuses points on a line", () => {
    const marks = [{ x: 10, y: 20 }, { x: 300, y: 40 }, { x: 280, y: 400 }, { x: 30, y: 380 }];
    const h = homography(sheetCorners(0.42, 0.594), marks)!;
    sheetCorners(0.42, 0.594).forEach((c, i) => {
      expect(project(h, c).x).toBeCloseTo(marks[i].x, 6);
      expect(project(h, c).y).toBeCloseTo(marks[i].y, 6);
    });
    expect(homography([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }], marks)).toBeNull();
  });

  it("finds every hole within a millimetre and ignores the grid, the cross and the ring", () => {
    const holes = [{ x: -0.02, y: 0.012 }, { x: 0.031, y: -0.022 }, { x: -0.07, y: -0.04 }, { x: 0.09, y: 0.05 }];
    const { pixels, marks } = photo(holes);
    const found = findHoles(pixels, homography(ringPoints(0.3), marks)!, 0.14, 0.0057);
    expect(found).toHaveLength(holes.length);
    for (const h of holes) expect(Math.min(...found.map((f) => Math.hypot(f.x - h.x, f.y - h.y)))).toBeLessThan(0.001);
  });

  it("finds nothing on a clean sheet", () => {
    const { pixels, marks } = photo([]);
    expect(findHoles(pixels, homography(ringPoints(0.3), marks)!, 0.14, 0.0057)).toEqual([]);
  });
});
