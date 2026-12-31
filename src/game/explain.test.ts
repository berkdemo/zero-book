import { describe, expect, it } from "vitest";
import { targetById } from "../data/targets";
import { explainSession } from "./explain";

const base = {
  lang: "en" as const,
  units: "metric" as const,
  rangeM: 100,
  angularUnit: "MOA" as const,
  clickValue: 0.25,
  target: targetById("mishen4"),
  holeRadiusM: 0.0028,
  groupSize: 3,
  zeroDistanceM: 50,
  predictedYM: -0.04,
  shooterMoa: 0.3,
  breathMoving: false,
  triggerQuality: 0.9,
};

describe("shot explanations", () => {
  it("calls the ring and refuses to dial on one shot", () => {
    const note = explainSession({ ...base, shots: [{ xM: -0.07, yM: 0 }] });
    expect(note.dialNow).toBe(false);
    expect(note.short).toContain("9");
    expect(note.short.toLowerCase()).toContain("do not dial");
    expect(note.detail).toContain("RIGHT");
    expect(note.detail).toContain("cm");
    expect(note.detail).toContain("MOA");
  });

  it("says where on the ring in plain Turkish", () => {
    const call = (xM: number, yM: number) => explainSession({ ...base, lang: "tr", shots: [{ xM, yM }] }).short;
    expect(call(-0.09, -0.09)).toContain("8'in sol altı");
    expect(call(0, 0.17)).toContain("7'nin üstü");
    expect(call(0.02, 0.001)).toContain("10'un sağı");
    expect(call(0, 0)).toContain("10, tam merkez");
    expect(call(0.4, 0)).toContain("Kâğıdın dışında");
  });

  it("after the group, dials the centre and explains a low hit from the zero", () => {
    const note = explainSession({
      ...base,
      shots: [
        { xM: -0.02, yM: -0.04 },
        { xM: -0.025, yM: -0.038 },
        { xM: -0.018, yM: -0.042 },
      ],
    });
    expect(note.dialNow).toBe(true);
    expect(note.short).toContain("UP");
    expect(note.short).toContain("RIGHT");
    expect(note.detail.toLowerCase()).toContain("zeroed");
    expect(note.detail.toLowerCase()).toContain("trajectory");
  });
});
