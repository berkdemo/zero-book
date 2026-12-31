import { describe, expect, it } from "vitest";
import { onFace, targetById } from "../data/targets";
import { clockHour, scoreRing } from "./scoring";

describe("ring scoring", () => {
  const mishen = targetById("mishen4");
  const hole = 0.0028;

  it("scores the centre as a 10 and a left 9-ring hit as a 9", () => {
    expect(scoreRing(0, 0, mishen.rings, hole).value).toBe(10);
    // On the real sheet the white 10 is 10 cm across and the 9 reaches 10 cm from the centre.
    expect(scoreRing(-0.04, 0, mishen.rings, hole).value).toBe(10);
    const call = scoreRing(-0.07, 0, mishen.rings, hole);
    expect(call.value).toBe(9);
    expect(call.clock).toBe(9);
  });

  it("gives the higher ring when the hole cuts the line", () => {
    // 10-ring radius is 50 mm. A hole centred 52 mm out still cuts the 10.
    expect(scoreRing(0.052, 0, mishen.rings, hole).value).toBe(10);
  });

  it("reads low-left as about 7 to 8 o'clock", () => {
    expect(clockHour(-0.02, -0.03)).toBe(7);
  });

  it("matches the A2 sheet and its lowest printed ring", () => {
    expect([mishen.widthM, mishen.heightM]).toEqual([0.42, 0.594]);
    expect(scoreRing(0, -0.24, mishen.rings, hole).value).toBe(6);
    expect(scoreRing(0, -0.27, mishen.rings, hole).value).toBe(0);
  });

  it("follows the steel silhouette outline", () => {
    const steel = targetById("ipscSteel");
    expect(onFace(steel, 0, 0.28)).toBe(true);
    expect(onFace(steel, 0.12, 0.25)).toBe(false);
    expect(onFace(steel, 0.14, 0)).toBe(true);
  });

  it("keeps ISSF and NRA ring tables", () => {
    expect(targetById("issf50").rings[0].diameterM).toBeCloseTo(0.0104, 4);
    expect(targetById("nraSr1").rings[0].diameterM).toBeCloseTo(3.35 * 0.0254, 4);
  });
});
