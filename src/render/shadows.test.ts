import { describe, expect, it } from "vitest";
import { shadowEnds } from "./shadows";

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
