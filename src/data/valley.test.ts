import { describe, expect, it } from "vitest";
import { clearance, eyeOver, headingTo, inTheWay, riverX, STANDS, standById, TARGET_M, targetsOf, VALLEY_TARGETS, valleyHeight, woodAt } from "./valley";
import { targetById } from "./targets";

describe("the valley", () => {
  it("has more than forty targets from 100 m to 3 km, up and down hill", () => {
    expect(VALLEY_TARGETS.length).toBeGreaterThanOrEqual(40);
    const ranges = VALLEY_TARGETS.map((t) => t.rangeM);
    expect(Math.min(...ranges)).toBeLessThan(110);
    expect(Math.max(...ranges)).toBeGreaterThan(2990);
    expect(Math.min(...VALLEY_TARGETS.map((t) => t.slopeDeg))).toBeLessThan(-4);
    expect(Math.max(...VALLEY_TARGETS.map((t) => t.slopeDeg))).toBeGreaterThan(2);
    expect(VALLEY_TARGETS.filter((t) => t.wood).length).toBeGreaterThanOrEqual(6);
  });

  it("shows every target to its firing position, over the ground and past the trees", () => {
    for (const t of VALLEY_TARGETS) {
      const stand = standById(t.stand);
      expect(clearance(stand, t.x, t.z), t.id).toBeGreaterThan(0.4);
      // A tree on the line half way would be refused.
      const [x, z] = [(t.x + stand.x) / 2, (t.z + stand.z) / 2];
      expect(inTheWay(x, z, 3, 400), t.id).toBe(true);
    }
  });

  it("keeps the table true to the ground", () => {
    for (const t of VALLEY_TARGETS) {
      const stand = standById(t.stand);
      const rise = valleyHeight(t.x, t.z) + TARGET_M - eyeOver(stand);
      const flat = Math.hypot(t.x - stand.x, t.z - stand.z);
      expect(Math.hypot(flat, rise)).toBeCloseTo(t.rangeM, 0);
      expect((Math.atan2(rise, flat) * 180) / Math.PI).toBeCloseTo(t.slopeDeg, 0);
      expect(targetById(t.kind).id).toBe(t.kind);
    }
  });

  it("gives each position its own set, with room between the targets", () => {
    for (const stand of STANDS) {
      const headings = targetsOf(stand.id).map((t) => (headingTo(stand, t) * 180) / Math.PI).sort((a, b) => a - b);
      expect(headings.length).toBeGreaterThanOrEqual(8);
      headings.slice(1).forEach((h, i) => expect(h - headings[i]).toBeGreaterThan(2));
      expect(woodAt(stand.x, stand.z)).toBe(0);
    }
    expect(woodAt(riverX(-900), -900)).toBe(0);
  });
});
