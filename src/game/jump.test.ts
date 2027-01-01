import { describe, expect, it } from "vitest";
import { leapFilter } from "./jump";

describe("false leaps of a held mouse", () => {
  it("drops the leap to the corner and keeps the hand before and after it", () => {
    const real = leapFilter();
    expect([real(3, 2, 0), real(-700, -620, 16), real(4, 1, 32)]).toEqual([true, false, true]);
    expect(real(-550, -350, 5000)).toBe(false);
  });
  it("drops leaps that go there and back", () => {
    const real = leapFilter();
    const seen = [[-550, -350], [600, 440], [-600, -440], [0, 0], [650, 530], [-650, -530], [3, 1]].map(([x, y], i) => real(x, y, i * 16));
    expect(seen).toEqual([false, false, false, true, false, false, true]);
  });
  it("keeps a fast flick", () => {
    const real = leapFilter();
    expect([20, 90, 260, 400, 380, 120].map((d, i) => real(d, 0, i * 16))).toEqual(Array(6).fill(true));
  });
  it("loses only the first report of a flick on a slow machine", () => {
    const real = leapFilter();
    expect([real(320, 0, 0), real(350, 0, 100), real(300, 0, 200)]).toEqual([false, true, true]);
  });
});
