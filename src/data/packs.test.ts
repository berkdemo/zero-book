import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LANDS } from "./lands";
import { mapById, openMaps, RANGE_MAPS } from "./maps";
import { addPack, isPack, readPacks, removePack, type MapPack } from "./packs";
import { checkPack } from "./partner";

const store = new Map<string, string>();
beforeEach(() => vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) }));
afterEach(() => {
  for (const m of openMaps()) removePack(m.id);
  store.clear();
  vi.unstubAllGlobals();
});
const pack = (change: (p: MapPack) => void = () => {}): MapPack => {
  const p = JSON.parse(JSON.stringify({ format: "zero-book-range", version: 1, map: RANGE_MAPS[0], land: LANDS.club })) as MapPack;
  p.map.name = { tr: "Dağ evi", en: "Hill House!" };
  change(p);
  return p;
};

it("takes every range of ours that stands on the shared ground", () => {
  for (const map of openMaps().filter((m) => LANDS[m.id])) expect(checkPack(JSON.parse(JSON.stringify({ format: "zero-book-range", version: 1, map, land: LANDS[map.id] }))), map.id).toEqual([]);
});
it("keeps a range, finds it again at the next start and lets it go", () => {
  const id = addPack(pack());
  expect(isPack(id)).toBe(true);
  expect(mapById(id).name.en).toBe("Hill House!");
  const n = openMaps().length;
  addPack(pack((p) => (p.map.altitudeM = 300)));
  expect(openMaps()).toHaveLength(n);
  expect(mapById(id).altitudeM).toBe(300);
  const kept = store.get("zerobook.ranges")!;
  removePack(id);
  expect(mapById(id).id).toBe("club");
  expect(LANDS[id]).toBeUndefined();
  store.set("zerobook.ranges", kept);
  readPacks();
  expect(mapById(id).altitudeM).toBe(300);
});
it("adds nothing when there is no room", () => {
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("full"); } });
  const n = openMaps().length;
  expect(() => addPack(pack())).toThrow();
  expect(openMaps()).toHaveLength(n);
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
});
it("never takes our own ranges away", () => {
  const n = openMaps().length;
  removePack("club");
  expect(openMaps()).toHaveLength(n);
});
it("turns away what would stop the game", () => {
  const bad = (change: (p: MapPack) => void) => checkPack(pack(change)).join();
  expect(bad((p) => (p.land.trees[0] = "../../x"))).toContain("land.trees[]");
  expect(bad((p) => (p.land.more[0].count = 1e7))).toContain("land.more[].count");
  expect(bad((p) => (p.land.hills = [] as never))).toContain("land.hills");
  expect(bad((p) => (p.map.fog = "red; x"))).toContain("map.fog");
  expect(bad((p) => (p.map.temperatureC = ["a", 1, 2] as never))).toContain("map.temperatureC[]");
  expect(bad((p) => (p.map.name = {} as never))).toContain("map.name.tr");
  expect(bad((p) => (p.map.distancesM = [300, 100]))).toContain("map.distancesM");
  expect(bad((p) => (p.land.tones = { nothing: [1, 1, 1] }))).toContain("land.tones.nothing");
  expect(bad((p) => delete (p.land.more[0] as Partial<(typeof p.land.more)[0]>).to)).toContain("land.more[].to");
});
