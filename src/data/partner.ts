/** Checks a maker's row with the same rules as our own catalogue: every field all our rows have, of the same kind, and a source. */
import gear from "./gear.json";
import { LANDS, type Land } from "./lands";
import { RANGE_MAPS, type RangeMap } from "./maps";

type Row = Record<string, unknown>;
const kindOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "list" : typeof v);
/** Ours to fill in, not the maker's. */
const OURS = ["id", "verified", "unverified", "source"];

function against(row: Row, rows: Row[], skip: string[] = []): string[] {
  const out: string[] = [];
  const names = new Set(rows.flatMap((r) => Object.keys(r)));
  for (const name of names) {
    if (skip.includes(name)) continue;
    const kinds = new Set(rows.filter((r) => name in r).map((r) => kindOf(r[name])));
    if (!(name in row)) {
      if (rows.every((r) => name in r)) out.push(`${name}: missing`);
    } else if (!kinds.has(kindOf(row[name]))) out.push(`${name}: ${[...kinds].join(" or ")} expected`);
    else if (typeof row[name] === "number" && !Number.isFinite(row[name])) out.push(`${name}: not a number`);
  }
  for (const name of Object.keys(row)) if (!names.has(name) && name !== "sourceUrl") out.push(`${name}: unknown`);
  return out;
}

export type PartnerKind = "rifles" | "scopes" | "ammo" | "suppressors" | "lasers" | "mounts" | "supports" | "adapters";
/** An empty list means that the row can go in. */
export function checkPartner(kind: PartnerKind, row: Row): string[] {
  const rows = (gear as unknown as Record<string, Row[]>)[kind];
  if (!rows) return [`${kind}: no such kind`];
  const out = against(row, rows, OURS);
  if (typeof row.sourceUrl !== "string" || !row.sourceUrl.startsWith("https://")) out.push("sourceUrl: the page with these figures is missing");
  return out;
}

/** A range as one file: what maps.ts and lands.ts hold for the built-in ones. Looks and weather only; no code. */
export interface MapPack { format: "zero-book-range"; version: 1; map: RangeMap; land: Land }
export function checkPack(v: unknown): string[] {
  const p = (v ?? {}) as Partial<MapPack>;
  if (p.format !== "zero-book-range" || p.version !== 1) return ["format: not a range of version 1"];
  const out = [
    ...against((p.map ?? {}) as unknown as Row, RANGE_MAPS as unknown as Row[]).map((e) => `map.${e}`),
    ...against((p.land ?? {}) as unknown as Row, Object.values(LANDS) as unknown as Row[]).map((e) => `land.${e}`),
  ];
  const d = p.map?.distancesM;
  if (Array.isArray(d) && !(d.length && d.every((m) => m >= 5 && m <= 2000))) out.push("map.distancesM: 5 to 2000 m");
  return out;
}
