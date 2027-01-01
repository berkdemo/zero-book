import { describe, expect, it } from "vitest";
import { actionFor, canBind, CONTROLS, keyFor, keyName, rebind } from "./controls";

describe("keys", () => {
  it("gives every action its own key", () => {
    expect(new Set(CONTROLS.map((c) => c.key)).size).toBe(CONTROLS.length);
    expect(actionFor("KeyU", {})).toBe("help");
    expect(actionFor("KeyH", {})).toBe("hide");
    expect(actionFor("KeyR", {})).toBe("reload");
    expect(actionFor("ShiftRight", {})).toBe("breath");
  });

  it("swaps two actions instead of leaving one without a key", () => {
    const own = rebind({}, "reload", "KeyV");
    expect(keyFor("reload", own)).toBe("KeyV");
    expect(keyFor("view", own)).toBe("KeyR");
    expect(rebind(own, "reload", "KeyR")).toEqual({});
  });

  it("keeps Escape and Tab for the browser and names keys plainly", () => {
    expect(canBind("Escape")).toBe(false);
    expect(canBind("KeyX")).toBe(true);
    expect(keyName("Space", "tr")).toBe("Boşluk");
    expect(keyName("KeyQ", "tr")).toBe("Q");
  });
});
