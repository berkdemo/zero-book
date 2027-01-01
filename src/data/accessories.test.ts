import { expect, it } from "vitest";
import { cheekGapIn, mountedBrake, rangefinder } from "./accessories";
import { fits } from "./compat";
import { GEAR, GEAR_SOURCES, defaultLoadout, profileFromLoadout, zeroKey, type GearLoadout } from "./gear";
import { checkLoad } from "../game/kits";
import { rangeReading } from "../game/instruments";

const kit = (over: Partial<GearLoadout> = {}): GearLoadout => ({ ...defaultLoadout(), ...over });
const rifle = (id: string) => GEAR.rifles.find((r) => r.id === id)!;

it("leaves the owner's kit exactly as it was", () => {
  const p = profileFromLoadout(kit());
  expect(p.swayFactor).toBeCloseTo(1, 2);
  expect(p.kickFactor).toBeCloseTo(1, 2);
  expect(cheekGapIn(kit(), rifle("saint-223"), 2.756)).toBe(0);
  expect(fits(kit()).some((f) => ["brake", "adapter", "stock", "cheek"].includes(f.id))).toBe(false);
});

it("sources every new part and says what is not printed", () => {
  for (const row of [...GEAR.muzzles, ...GEAR.threads, ...GEAR.stocks, ...GEAR.slings, ...GEAR.instruments]) {
    expect(GEAR_SOURCES[row.id]?.url, row.id).toMatch(/^https:\/\//);
    expect(row.verified, row.id).toBe(!row.unverified?.length);
  }
});

it("screws a brake on only where thread and calibre allow it", () => {
  const bare = { suppressorId: null };
  const saint = rifle("saint-223");
  expect(mountedBrake(kit({ ...bare, muzzleId: "pa-efab-556" }), saint)?.id).toBe("pa-efab-556");
  expect(mountedBrake(kit({ ...bare, muzzleId: "pa-m11" }), saint)).toBeNull();
  expect(mountedBrake(kit({ ...bare, muzzleId: "pa-m11", threadId: "pa-m4-thread" }), saint)?.id).toBe("pa-m11");
  expect(mountedBrake(kit({ muzzleId: "pa-efab-556" }), saint)).toBeNull();
  const fifty = { ...bare, rifleId: "barrett-m99", ammoId: "hornady-50-750-amax", muzzleId: "pa-m11" };
  expect(fits(kit(fifty)).find((f) => f.id === "brake")?.state).toBe("no");
  const r308 = { ...bare, rifleId: "ruger-hawkeye-ftw-308", ammoId: "federal-gm308m-168" };
  const plain = profileFromLoadout(kit(r308));
  const braked = profileFromLoadout(kit({ ...r308, muzzleId: "pa-hypertap-308" }));
  expect(braked.kickFactor!).toBeLessThan(plain.kickFactor! * 0.6);
  expect(braked.blastDb!).toBeGreaterThan(plain.blastDb!);
  expect(braked.weightKg!).toBeGreaterThan(plain.weightKg!);
  expect(zeroKey(kit({ ...r308, muzzleId: "pa-hypertap-308" }))).not.toBe(zeroKey(kit(r308)));
});

it("lines the eye up with a riser or an adjustable stock", () => {
  const low = kit({ mountId: "mount-low", suppressorId: null });
  const r700 = rifle("remington-700-sps");
  expect(cheekGapIn(low, r700, 2.756)).toBeCloseTo(1.056, 2);
  expect(cheekGapIn({ ...low, stockId: "krg-whiskey3-pro" }, r700, 2.6)).toBe(0);
  // A stock for another rifle changes nothing.
  expect(cheekGapIn({ ...low, stockId: "magpul-prs-lite" }, r700, 2.756)).toBeCloseTo(1.056, 2);
});

it("ranges with the error the maker prints, and no further than it reaches", () => {
  const tool = rangefinder(kit({ rangefinderId: "vortex-razor-4000" }))!;
  expect(tool.reachM).toBeCloseTo(3657.6, 1);
  const r = rangeReading(600, "good", tool);
  expect(Math.abs(r.shownM - 600)).toBeLessThanOrEqual(3.5);
  expect(r.bandM).toBeCloseTo(3, 1);
  expect(rangefinder(kit())).toBeNull();
});

it("carries the new parts through a kit file and refuses unknown ones", () => {
  expect(checkLoad(kit({ muzzleId: "pa-m11", chronoId: "athlon-velocity-pro" })).load).toMatchObject({ muzzleId: "pa-m11", chronoId: "athlon-velocity-pro" });
  expect(checkLoad(kit({ muzzleId: "nothing" })).faults).toEqual(["muzzleId"]);
});
