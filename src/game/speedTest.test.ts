import { expect, it } from "vitest";
import { nextResolution, speedOf, speedText } from "./speedTest";

it("tells the mean rate and the slowest hundredth apart", () => {
  const frames = [...Array(198).fill(10), 50, 50];
  expect(speedOf(frames)).toEqual({ fps: 96, low1: 20, p95: 10, p99: 10 });
  expect(speedOf([])).toEqual({ fps: 0, low1: 0, p95: 0, p99: 0 });
});

it("names the card, the display and the pixels, so a number can be compared", () => {
  const text = speedText([{ preset: "medium", fps: 60, low1: 52, p95: 17.1, p99: 21.4, pictureMs: 9.14, resolution: 0.88, width: 2560, height: 1600, costs: [{ part: "plants", ms: 3.21 }] }], { version: "0.1.0", gpu: "Test", displayHz: 60, map: "Club" });
  expect(text).toContain("Test · 60 Hz");
  expect(text).toContain("medium: 60 FPS, 1% low 52, p95 17.1 ms, p99 21.4 ms, 9.1 ms/picture, 2560×1600 at 88% · dearest: plants 3.2 ms");
});

it("gives up pixels for the slow frames a mean would hide, and takes them back only when all is well", () => {
  const even = Array(60).fill(16.6);
  expect(nextResolution(0.8, even, 60)).toBeCloseTo(0.848);
  // One in eight takes twice as long: the mean still says 53 a second.
  const rough = even.map((ms, i) => (i % 8 ? ms : 34));
  expect(nextResolution(1, rough, 60)).toBeLessThan(1);
  expect(nextResolution(0.6, rough, 60)).toBe(0.6);
  expect(nextResolution(1, even, 60)).toBe(1);
});
