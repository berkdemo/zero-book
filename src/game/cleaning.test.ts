import { describe, expect, it } from "vitest";
import { CLEAN, soak, SOAK_S, startBore, stroke } from "./cleaning";

describe("cleaning a bore", () => {
  it("comes clean with solvent, time, brush and dry patches, then takes oil", () => {
    const b = startBore(400);
    let rounds = 0;
    while (b.carbon > CLEAN && rounds < 6) {
      stroke(b, "solvent", true);
      soak(b, SOAK_S);
      for (let i = 0; i < 5; i++) stroke(b, "brush", true);
      stroke(b, "dry", true);
      rounds += 1;
    }
    expect(rounds).toBeLessThanOrEqual(3);
    expect(stroke(b, "oil", true)).toBe("done");
  });

  it("says why a step does not work", () => {
    const b = startBore(100);
    expect(stroke(b, "brush", true)).toBe("dryBrush");
    expect(stroke(b, "solvent", false)).toBe("wrongWay");
    expect(stroke(b, "solvent", true)).toBe("good");
    expect(stroke(b, "brush", true)).toBe("tooSoon");
    expect(stroke(b, "oil", true)).toBe("stillDirty");
  });
});
