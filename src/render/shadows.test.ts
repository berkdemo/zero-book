import { describe, expect, it } from "vitest";
import { covers, shadowEnds, sliceBall } from "./shadows";

describe("shadow slices", () => {
  it("gives every preset one rising end per cascade, in both views", () => {
    for (const cascades of [2, 3, 4]) {
      for (const target of [null, 7, 25, 50, 100, 300, 1000]) {
        const ends = shadowEnds(cascades, target);
        expect(ends).toHaveLength(cascades);
        for (let i = 1; i < ends.length; i++) expect(ends[i]).toBeGreaterThan(ends[i - 1]);
      }
    }
  });

  it("keeps the target inside a slice at most 16 m deep on the better presets", () => {
    for (const d of [25, 100, 300]) {
      const [near, far] = shadowEnds(3, d);
      expect(near).toBeLessThan(d);
      expect(far).toBeGreaterThan(d);
      expect(far - near).toBeLessThanOrEqual(16);
    }
  });
});

describe("one slice of a view", () => {
  it("fits its ball around all eight corners", () => {
    for (const [fov, aspect, near, far] of [[52, 1.6, 0.2, 8], [52, 1.6, 40, 220], [3, 1, 92, 108], [46, 0.5, 8, 40]]) {
      const { ahead, radius } = sliceBall(fov, aspect, near, far);
      for (const d of [near, far]) {
        const h = Math.tan((fov * Math.PI) / 360) * d;
        expect(Math.hypot(h, h * aspect, d - ahead)).toBeLessThanOrEqual(radius * 1.0001);
      }
    }
  });

  it("is drawn again once the view leaves it, or when it has become too coarse", () => {
    const box = { x: 0, y: 0, half: 12 };
    expect(covers(box, 1, -1, 10)).toBe(true);
    expect(covers(box, 3, 0, 10)).toBe(false);
    expect(covers(box, 0, 0, 4)).toBe(false);
  });
});
