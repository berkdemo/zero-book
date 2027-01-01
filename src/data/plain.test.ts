import { expect, it } from "vitest";
import { AMMO_CATALOG } from "./defaults";
import { GEAR, LEVELS } from "./gear";
import { plainNames, plainText } from "./plain";

it("drops every brand, keeps every figure and leaves no two names alike", () => {
  const gear = structuredClone(GEAR);
  const ammo = structuredClone(AMMO_CATALOG);
  const brands = [...new Set([...GEAR.rifles, ...GEAR.scopes, ...GEAR.suppressors, ...GEAR.supports, ...GEAR.lasers].map((r) => r.brand))].filter((b) => b !== "Generic" && b.length > 2);
  plainNames(gear, ammo, structuredClone(LEVELS));
  for (const rows of [gear.rifles, gear.scopes, gear.suppressors, ammo] as { name: string }[][]) expect(new Set(rows.map((r) => r.name)).size).toBe(rows.length);
  const names = [...gear.rifles, ...gear.scopes, ...gear.suppressors, ...gear.supports, ...gear.lasers].map((r) => `${r.brand}${r.name}`).join("|");
  for (const b of brands) expect(names.includes(b), b).toBe(false);
  expect(gear.rifles[0]).toMatchObject({ barrelIn: 16, twistIn: 8, id: "saint-223" });
});

it("changes words in the lessons and no identifiers", () => {
  expect(plainText("Whiskey3'te yoktur, STS kutusu")).toBe("2-7x32'te yoktur, 55 gr kutusu");
  expect(plainText("STS_BOX_ATM S44_BAFFLE sts-223")).toBe("STS_BOX_ATM S44_BAFFLE sts-223");
});
