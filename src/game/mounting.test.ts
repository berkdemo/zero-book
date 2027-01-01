import { expect, it } from "vitest";
import { EYE_MM, faultsOf, pictureShare, seatOf, sideways, tubeOf } from "./mounting";

const tube = tubeOf(7);
const good = { ...seatOf(tube), eye: EYE_MM, roll: 0 };

it("has nothing against a scope that sits right", () => {
  for (const mag of [4, 7, 12, 25, 35]) expect(faultsOf({ ...seatOf(tubeOf(mag)), eye: EYE_MM, roll: 0.4 }, tubeOf(mag)), String(mag)).toEqual([]);
});
it("names what is wrong", () => {
  expect(faultsOf({ ...good, front: tube.front[1] }, tube)).toContain("front");
  expect(faultsOf({ ...good, back: tube.back[0] }, tube)).toContain("back");
  expect(faultsOf({ ...good, eye: 60 }, tube)).toEqual(["close"]);
  expect(faultsOf({ ...good, eye: 130 }, tube)).toEqual(["far"]);
  expect(faultsOf({ ...good, roll: -3 }, tube)).toEqual(["lean"]);
});
it("closes the picture when the eye is off", () => {
  expect(pictureShare(EYE_MM)).toBe(1);
  expect(pictureShare(60)).toBeLessThan(0.7);
  expect(pictureShare(140)).toBeLessThan(0.5);
});
it("turns height into side on a leaning cross", () => expect(sideways(10, 3)).toBeCloseTo(0.523, 3));
