import { describe, expect, it } from "vitest";
import { targetById } from "../data/targets";
import { clockHour, scoreRing } from "./scoring";

describe("ring scoring", () => {
  const mishen = targetById("mishen4");
  const hole = 0.0028;

  it("scores the centre as a 10 and a left 9-ring hit as a 9", () => {
    expect(scoreRing(0, 0, mishen.rings, hole).value).toBe(10);
    // 9-ring outer radius is 50 mm. 40 mm left is inside the 9, outside the 10.
    const call = scoreRing(-0.04, 0, mishen.rings, hole);
    expect(call.value).toBe(9);
    expect(call.clock).toBe(9);
  });

  it("gives the higher ring when the hole cuts the line", () => {
    // 10-ring radius is 25 mm. A hole centred 26 mm out still cuts the 10.
    expect(scoreRing(0.026, 0, mishen.rings, hole).value).toBe(10);
  });

  it("reads low-left as about 7 to 8 o'clock", () => {
    expect(clockHour(-0.02, -0.03)).toBe(7);
  });

  it("keeps ISSF and NRA ring tables", () => {
    expect(targetById("issf50").rings[0].diameterM).toBeCloseTo(0.0104, 4);
    expect(targetById("nraSr1").rings[0].diameterM).toBeCloseTo(3.35 * 0.0254, 4);
  });
});
