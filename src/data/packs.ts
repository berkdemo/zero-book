/** Ranges that came as a file. They stand beside the built-in ones on this computer and never go into a match. */
import { LANDS, type Land } from "./lands";
import { RANGE_MAPS, type RangeMap } from "./maps";

export interface MapPack { format: "zero-book-range"; version: 1; map: RangeMap; land: Land }
const KEY = "zerobook.ranges";
export const isPack = (id: string): boolean => id.startsWith("pack-");
const packs: MapPack[] = [];

/** From the English name, so the same file put in twice replaces itself. */
export const packId = (p: MapPack): RangeMap["id"] => `pack-${p.map.name.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}` as RangeMap["id"];

function put(p: MapPack): RangeMap["id"] {
  const id = packId(p);
  drop(id);
  const map: RangeMap = { ...p.map, id, status: "open" };
  packs.push({ ...p, map });
  RANGE_MAPS.push(map);
  LANDS[id] = p.land;
  return id;
}

function drop(id: string): void {
  for (const list of [packs.map((p) => p.map), RANGE_MAPS]) {
    const at = list.findIndex((m) => m.id === id);
    if (at >= 0) (list === RANGE_MAPS ? RANGE_MAPS : packs).splice(at, 1);
  }
  delete LANDS[id];
}

const keep = () => localStorage.setItem(KEY, JSON.stringify(packs));

/** The file has been through `checkPack`. Throws when the browser has no room left; nothing is added then. */
export function addPack(p: MapPack): RangeMap["id"] {
  const id = put(p);
  try {
    keep();
  } catch (e) {
    drop(id);
    throw e;
  }
  return id;
}

export function removePack(id: string): void {
  if (!isPack(id)) return;
  drop(id);
  keep();
}

/** What is kept here was checked when it came in. A list that cannot be read is left alone and not used. */
export function readPacks(): void {
  try {
    for (const p of JSON.parse(localStorage.getItem(KEY) ?? "[]") as MapPack[]) put(p);
  } catch { /* no storage, or not our list */ }
}
readPacks();
