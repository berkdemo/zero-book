import { describe, expect, it } from "vitest";
import { easeLens, HitStop, perlin, snap, strike, Trauma } from "./feel";

const run = (f: (t: number) => number) => Array.from({ length: 201 }, (_, i) => f(i / 200));

describe("moves in three parts", () => {
  it("winds up, goes a tenth too far and comes to rest", () => {
    const v = run(strike);
    expect([v[0], v[200]]).toEqual([-0, 1]);
    expect(Math.min(...v)).toBeCloseTo(-0.06, 3);
    expect(Math.max(...v)).toBeCloseTo(1.1, 3);
    for (let i = 1; i < v.length; i++) expect(Math.abs(v[i] - v[i - 1])).toBeLessThan(0.06);
  });
  it("answers the player's own key at once", () => {
    const v = run(snap);
    expect(Math.min(...v)).toBeGreaterThanOrEqual(0);
    expect(v[20]).toBeGreaterThan(0.5);
    expect(v[200]).toBe(1);
  });
});

describe("shake", () => {
  it("is the square of what is left, and gone within a second", () => {
    const t = new Trauma();
    t.add(0.3);
    expect(Math.max(...t.shake(0.123).map(Math.abs))).toBeLessThanOrEqual(0.09);
    t.add(0.8);
    expect(t.value).toBe(1);
    t.tick(0.5);
    expect(t.value).toBeCloseTo(0.5);
    t.tick(0.5);
    expect(t.shake(3.3)).toEqual([0, 0, 0]);
  });
  it("runs on smooth noise, without jumps", () => {
    for (let i = 0; i < 2000; i++) {
      const x = i * 0.01;
      expect(Math.abs(perlin(x))).toBeLessThanOrEqual(1);
      expect(Math.abs(perlin(x + 0.01) - perlin(x))).toBeLessThan(0.06);
    }
  });
});

describe("the stop at the hit", () => {
  it("lasts the asked number of pictures and trembles only then", () => {
    const s = new HitStop();
    expect(s.holds(5)).toBe(false);
    s.hit(4, 5);
    expect(s.holds(5.06)).toBe(true);
    expect(Math.abs(s.tremble(5.01, 2))).toBe(2);
    expect(s.holds(5.07)).toBe(false);
    expect(s.tremble(5.07, 2)).toBe(0);
  });
});

it("opens the lens most of the way within its time", () => {
  let fov = 50;
  for (let i = 0; i < 24; i++) fov = easeLens(fov, 75, 1 / 60, 0.4);
  expect(fov).toBeGreaterThan(73);
  for (let i = 0; i < 200; i++) fov = easeLens(fov, 50, 1 / 60, 0.4);
  expect(fov).toBe(50);
});
