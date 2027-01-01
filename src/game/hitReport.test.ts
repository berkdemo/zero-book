import { describe, expect, it } from "vitest";
import { STS_BOX_ATM } from "../data/defaults";
import { impactFromZero } from "../ballistics/solver";
import { buildFlight } from "./flight";
import { advice, aimAdvice, groupLine, missLine, placeLine, reasons } from "./hitReport";

const scope = { unit: "MOA" as const, clickValue: 0.5 };
const sts = { load: { muzzleVelocityMps: 940, bc: 0.243, dragModel: "G1" as const }, sightHeightM: 0.07, zeroRangeM: 100, atmosphere: STS_BOX_ATM };

describe("hit report", () => {
  it("says the place in plain Turkish", () => {
    expect(placeLine({ xM: -0.0452, yM: -0.0452 }, "metric", "tr")).toBe("merkezden 6,4 cm sol-alt");
  });

  it("splits a miss into up and across", () => {
    expect(missLine({ xM: 1.55, yM: 1.12 }, "metric", "tr")).toBe("112 cm yukarı, 155 cm sağ");
  });

  it("sums up a group from the third hole on", () => {
    const shots = [{ xM: 0, yM: 0.03 }, { xM: 0, yM: 0 }, { xM: 0, yM: -0.03 }];
    expect(groupLine(shots.slice(0, 2), 100, "metric", "tr")).toBeNull();
    expect(groupLine(shots, 100, "metric", "tr")).toBe("3 atış: en geniş 6,0 cm (2,1 MOA), ortalama yarıçap 2,0 cm. Grup ortası tam merkez.");
  });

  it("gives turret advice only from the third shot on", () => {
    const low = { xM: -0.0146, yM: -0.0291, heldOff: false };
    expect(advice(low, 3, scope, 100, "tr").line).toBe("Düzeltme: 2 tık YUKARI, 1 tık SAĞ (0,5 MOA/tık)");
    const one = advice(low, 1, scope, 100, "tr");
    expect(one.line).toContain("Bu deliğe göre");
    expect(one.note).toContain("2 atış daha");
  });

  it("names no clicks when the cross was off the target", () => {
    const a = aimAdvice({ xM: 1.03, yM: 0.38 }, "metric", "tr");
    expect(a.line).not.toMatch(/tık/);
    expect(a.note).toContain("38 cm yukarı, 103 cm sağ");
  });

  it("asks for nothing when less than half a click is left", () => {
    const near = { xM: 0.006, yM: -0.006, heldOff: false };
    expect(advice(near, 3, scope, 100, "tr").line).toContain("kuleye dokunma");
    expect(advice({ ...near, xM: 0.008 }, 3, scope, 100, "tr").line).toContain("1 tık SOL");
  });

  it("names the drop first when a 100 m zero is used at 300 m", () => {
    const end = impactFromZero(sts, 300);
    const f = buildFlight(sts, 300, 55, { xM: 0.01, yM: 0 }, { xM: 0.01, yM: end.yM });
    const why = reasons(f, 100, "metric", "tr");
    expect(why[0]).toContain("nişan hattının");
    expect(why).toHaveLength(1);
  });

  it("names the hold first when the reticle was off", () => {
    const f = buildFlight(sts, 100, 55, { xM: 0, yM: -0.12 }, { xM: 0.005, yM: -0.125 });
    expect(reasons(f, 100, "metric", "tr")[0]).toContain("artı merkezden 12,0 cm alt");
  });
});
