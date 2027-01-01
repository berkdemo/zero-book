import { Object3D } from "three";
import { describe, expect, it } from "vitest";
import { FreshSheet } from "./freshSheet";

const scene = () => {
  const [paper, stand] = [new Object3D(), new Object3D()];
  paper.position.y = 1.2;
  stand.position.z = -50;
  return { paper, stand };
};

describe("a fresh sheet", () => {
  it("keeps the holes until the old sheet is down, then comes back to its place", () => {
    const { paper, stand } = scene();
    const s = new FreshSheet();
    s.start(paper, stand, false, 10);
    expect(s.tick(10.3)).toBe(false);
    expect(s.old).toBe(true);
    expect(paper.position.y).toBeLessThan(1.2);
    expect(s.tick(10.6)).toBe(true);
    expect(s.tick(10.7)).toBe(false);
    s.tick(12);
    expect(paper.position.y).toBe(1.2);
    expect(stand.position.z).toBe(-50);
  });
  it("rides the rail to the line and back in the tunnel", () => {
    const { paper, stand } = scene();
    const s = new FreshSheet();
    s.start(paper, stand, true, 0);
    s.tick(1.3);
    expect(stand.position.z).toBeCloseTo(-4, 1);
    s.tick(3);
    expect(stand.position.z).toBe(-50);
  });
  it("never makes a shot wait, and never loses the clearing", () => {
    const { paper, stand } = scene();
    const s = new FreshSheet();
    s.start(paper, stand, false, 0);
    s.tick(0.2);
    expect(s.end()).toBe(true);
    expect(paper.position.y).toBe(1.2);
    expect(s.end()).toBe(false);
    expect(s.tick(0.9)).toBe(false);
  });
});
