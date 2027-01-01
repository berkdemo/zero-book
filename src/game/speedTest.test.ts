import { expect, it } from "vitest";
import { speedOf, speedText } from "./speedTest";

it("tells the mean rate and the slowest hundredth apart", () => {
  const frames = [...Array(198).fill(10), 50, 50];
  expect(speedOf(frames)).toEqual({ fps: 96, low1: 20 });
  expect(speedOf([])).toEqual({ fps: 0, low1: 0 });
});

it("names the card, the display and the pixels, so a number can be compared", () => {
  const text = speedText([{ preset: "medium", fps: 60, low1: 52, pictureMs: 9.14, resolution: 0.88, width: 2560, height: 1600 }], { version: "0.1.0", gpu: "Test", displayHz: 60, map: "Club" });
  expect(text).toContain("Test · 60 Hz");
  expect(text).toContain("medium: 60 FPS, 1% low 52, 9.1 ms/picture, 2560×1600 at 88%");
});
