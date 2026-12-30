import { describe, expect, it } from "vitest";
import { AMMO_CATALOG } from "./defaults";
import { GEAR, defaultLoadout, laserOffsetMoa, mountedSuppressor, profileFromLoadout, supersonicRangeM } from "./gear";

describe("owner Saint loadout", () => {
  it("defaults to the Saint, 55 gr, and the AFTactical S44", () => {
    const load = defaultLoadout();
    expect(load.rifleId).toBe("saint-223");
    expect(load.ammoId).toBe("sts-223-55");
    expect(load.suppressorId).toBe("aftactical-s44");
    const profile = profileFromLoadout(load);
    expect(profile.bulletWeightGr).toBe(55);
    expect(profile.barrelIn).toBe(16);
    expect(profile.twistIn).toBe(8);
    expect(profile.bc).toBe(0.243);
    expect(profile.boxVelocityMps).toBe(940);
    expect(profile.muzzleVelocityMps).toBeGreaterThan(940);
    expect(profile.suppressorPoiMoa).toBeGreaterThan(0);
    expect(profile.sightHeightIn).toBeCloseTo(2.756, 3);
  });

  it("keeps the roster and only the STS 55 gr load the owner uses", () => {
    expect(GEAR.rifles).toHaveLength(21);
    expect(GEAR.rifles.some((r) => r.id.startsWith("zbroyar") || r.id.startsWith("snipex"))).toBe(false);
    expect(GEAR.mounts.some((m) => m.id.startsWith("sts-"))).toBe(false);
    expect(GEAR.mounts.some((m) => m.id === "mount-20moa" && m.cantMoa === 20)).toBe(true);
    expect(AMMO_CATALOG.some((a) => a.id.startsWith("sts-") && a.id !== "sts-223-55")).toBe(false);
    expect(AMMO_CATALOG.find((a) => a.id === "sts-223-55")?.muzzleVelocityMps).toBe(940);
    const bare = profileFromLoadout({ ...defaultLoadout(), suppressorId: null });
    expect(bare.muzzleVelocityMps).toBe(940);
    expect(supersonicRangeM(bare)).toBeGreaterThan(300);
  });

  it("removing baffles shortens the can and reduces the approximate shift", () => {
    const full = mountedSuppressor(defaultLoadout());
    const short = mountedSuppressor({ ...defaultLoadout(), baffleCount: 3 });
    expect(full?.lengthCm).toBe(21.5);
    expect(full?.weightG).toBe(360);
    expect(short?.lengthCm).toBeLessThan(full?.lengthCm ?? 0);
    expect(short?.weightG).toBeLessThan(full?.weightG ?? 0);
    expect(short?.poiShiftMoa).toBeLessThan(full?.poiShiftMoa ?? 0);
  });

  it("a laser above the bore has a real offset at 50 m", () => {
    expect(laserOffsetMoa(1.4, 50)).toBeGreaterThan(1);
  });
});
