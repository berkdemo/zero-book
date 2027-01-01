import { expect, it } from "vitest";
import gear from "./gear.json";
import { LANDS } from "./lands";
import { RANGE_MAPS } from "./maps";
import { checkPack, checkPartner } from "./partner";
import { SHOP_LINKS, shopsFor } from "./shops";
import { FINISHES } from "./finishes";

it("takes a maker's scope that is as full as ours and names what is missing", () => {
  const good: Record<string, unknown> = { ...gear.scopes[0], sourceUrl: "https://maker.example/scope" };
  expect(checkPartner("scopes", good)).toEqual([]);
  delete good.clickValue;
  expect(checkPartner("scopes", { ...good, tubeMm: "30", magic: 1, sourceUrl: "" })).toEqual(expect.arrayContaining(["clickValue: missing", "tubeMm: number expected", "magic: unknown", "sourceUrl: the page with these figures is missing"]));
});
it("reads a range from one file", () => {
  const pack = JSON.parse(JSON.stringify({ format: "zero-book-range", version: 1, map: RANGE_MAPS[1], land: LANDS[RANGE_MAPS[1].id] ?? LANDS.club }));
  expect(checkPack(pack)).toEqual([]);
  delete pack.map.sky;
  pack.map.distancesM = [9000];
  expect(checkPack(pack)).toEqual(["map.sky: missing", "map.distancesM: 5 to 2000 m"]);
  expect(checkPack(null)).toHaveLength(1);
});
it("shows no shop until there is one, and then only where it may", () => {
  expect(SHOP_LINKS).toEqual([]);
  const link = { gearId: "x", shop: "S", url: "https://s.example", countries: ["DE"] };
  expect([shopsFor("x", "DE", [link]).length, shopsFor("x", "UA", [link]).length, shopsFor("x", null, [link]).length]).toEqual([1, 0, 0]);
});
it("sells looks that hold nothing but a colour", () => {
  for (const f of FINISHES) expect(Object.keys(f).sort()).toEqual(["from", "id", "name", "rgb"]);
});
