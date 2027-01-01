import { expect, it } from "vitest";
import { mapById } from "../data/maps";
import { airOnTheWay, Daylight } from "./daylight";

it("goes from noon to dusk in the time the player chose and then stands still", () => {
  const day = new Daylight();
  expect(day.share(0)).toBeUndefined();
  expect(day.share(5)).toBe(0);
  for (let i = 0; i < 150; i++) day.tick(1);
  expect(day.share(5)).toBeCloseTo(0.5);
  // A sleeping laptop does not lose the afternoon.
  day.tick(3600);
  expect(day.share(5)).toBeLessThan(0.51);
  for (let i = 0; i < 400; i++) day.tick(1);
  expect(day.share(5)).toBe(1);
  day.restart();
  expect(day.share(5)).toBe(0);
});

it("cools the air from the noon to the evening value of the range", () => {
  const map = mapById("texas");
  expect(airOnTheWay(map, 0)).toBe(map.temperatureC[1]);
  expect(airOnTheWay(map, 1)).toBe(map.temperatureC[2]);
});
