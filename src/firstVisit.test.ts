import { describe, expect, it } from "vitest";
import { fits } from "./data/compat";
import { profileFromLoadout } from "./data/gear";
import { marketOf } from "./data/market";
import { STARTERS, starterKit } from "./firstVisit";

describe("a build for everybody", () => {
  it("starts metric and Turkish, and in yards and English for the US", () => {
    expect(marketOf({})).toEqual({ public: false, language: "tr", units: "metric" });
    expect(marketOf({ VITE_PUBLIC: "1" })).toEqual({ public: true, language: "tr", units: "metric" });
    expect(marketOf({ VITE_MARKET: "us" })).toEqual({ public: true, language: "en", units: "us" });
  });
  it("offers three kits whose parts go together", () => {
    for (const s of STARTERS) {
      const kit = starterKit(s.rifleId);
      expect(fits(kit).filter((f) => f.state === "no" && f.id !== "cheek" && f.id !== "height"), s.rifleId).toEqual([]);
      expect(profileFromLoadout(kit).muzzleVelocityMps).toBeGreaterThan(300);
    }
  });
});
