import { expect, it } from "vitest";
import { offsetOf, qualityOf } from "./line";

it("names the line by its middle trip and its lost beats", () => {
  expect([qualityOf([20, 30, 900], 0), qualityOf([150, 140, 160], 0), qualityOf([400, 300, 20], 0), qualityOf([20], 1), qualityOf([20], 2)]).toEqual(["good", "fair", "poor", "poor", "lost"]);
});
it("believes the quickest answer about the clock", () => {
  expect(offsetOf([{ trip: 300, offset: 90 }, { trip: 20, offset: 41 }, { trip: 80, offset: 60 }])).toBe(41);
  expect(offsetOf([])).toBe(0);
});
