import { describe, expect, it } from "vitest";
import { escapeDoes, unlockPauses } from "./escape";

describe("Escape on the range", () => {
  const plain = { sheet: null, watching: false, sinceUnlockMs: 9999 };
  it("frees the mouse first and opens the pause with the same press, once", () => {
    expect(unlockPauses({ asked: false, sheet: null, focused: true })).toBe(true);
    expect(escapeDoes({ ...plain, sheet: "pause", sinceUnlockMs: 20 })).toBe("nothing");
  });
  it("does not pause when a panel or a replay freed the mouse, or the window lost the front", () => {
    expect(unlockPauses({ asked: true, sheet: null, focused: true })).toBe(false);
    expect(unlockPauses({ asked: false, sheet: "dope", focused: true })).toBe(false);
    expect(unlockPauses({ asked: false, sheet: null, focused: false })).toBe(false);
  });
  it("goes from the settings to the pause, from the pause to the range", () => {
    expect(escapeDoes({ ...plain, sheet: "settings" })).toBe("back");
    expect(escapeDoes({ ...plain, sheet: "pause" })).toBe("close");
  });
  it("shuts a panel before a replay, and a replay before it pauses", () => {
    expect(escapeDoes({ ...plain, sheet: "dope", watching: true })).toBe("close");
    expect(escapeDoes({ ...plain, watching: true })).toBe("replay");
    expect(escapeDoes(plain)).toBe("pause");
  });
});
