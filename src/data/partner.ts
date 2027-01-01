/** Checks a maker's row with the same rules as our own catalogue: every field all our rows have, of the same kind, and a source. */
import gear from "./gear.json";
import { LANDS } from "./lands";
import { RANGE_MAPS } from "./maps";
import type { MapPack } from "./packs";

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

interface Seen { numbers: number[]; lengths: number[]; strings: string[]; keys: string[] }
/** Every value our own ranges hold, by field. Items of a list count as one field. */
function look(v: unknown, at: string, seen: Map<string, Seen>): void {
  const s = seen.get(at) ?? { numbers: [], lengths: [], strings: [], keys: [] };
  seen.set(at, s);
  if (typeof v === "number") s.numbers.push(v);
  else if (typeof v === "string") s.strings.push(v);
  else if (Array.isArray(v)) {
    s.lengths.push(v.length);
    for (const x of v) look(x, `${at}[]`, seen);
  } else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      s.keys.push(k);
      look(x, `${at}.${k}`, seen);
    }
  }
}
const COLOUR = /^#[0-9a-f]{6}$/i;
/** Lists that may be longer or shorter than ours. */
const FREE = ["map.distancesM", "land.lanes", "land.more"];

/** Plants that do not exist, a fog of minus a million metres or a list of ten thousand trees would stop the game. */
function values(pack: unknown): string[] {
  const seen = new Map<string, Seen>();
  for (const map of RANGE_MAPS) look(map, "map", seen);
  for (const land of Object.values(LANDS)) look(land, "land", seen);
  const models = new Set([...seen].filter(([at]) => at.startsWith("land")).flatMap(([, s]) => s.strings));
  const out: string[] = [];
  const walk = (v: unknown, at: string) => {
    const s = seen.get(at);
    if (at === "map.id" || at === "map.status" || at === "land.seed") return;
    if (/^map\.(name|place|blurb)\./.test(at)) {
      if (typeof v !== "string" || !v || v.length > 200) out.push(`${at}: a text of up to 200 letters`);
    } else if (at.startsWith("land.tones.")) {
      if (!models.has(at.slice(11)) || !Array.isArray(v) || v.length !== 3 || v.some((n) => typeof n !== "number" || !(n >= 0 && n <= 4))) out.push(`${at}: a plant of ours with three numbers from 0 to 4`);
    } else if (typeof v === "number") {
      const [lo, hi] = [Math.min(...(s?.numbers ?? [])), Math.max(...(s?.numbers ?? []))];
      const room = (hi - lo) / 2 + Math.max(Math.abs(lo), Math.abs(hi)) / 2;
      const least = lo >= 0 ? Math.max(0, lo - room) : lo - room;
      if (!s?.numbers.length || !(v >= least && v <= hi + room)) out.push(s?.numbers.length ? `${at}: ${+least.toFixed(2)} to ${+(hi + room).toFixed(2)}` : `${at}: no number here`);
    } else if (typeof v === "string") {
      if (!s?.strings.length) out.push(`${at}: no text here`);
      else if (COLOUR.test(s.strings[0]) ? !COLOUR.test(v) : !(at.startsWith("land") ? models.has(v) : s.strings.includes(v))) out.push(`${at}: "${v.slice(0, 40)}" is not known`);
    } else if (Array.isArray(v)) {
      const fits = FREE.includes(at) ? v.length <= 24 && (at !== "map.distancesM" || v.length > 0) : s?.lengths.includes(v.length);
      if (!fits) return void out.push(`${at}: wrong number of entries`);
      if (at !== "map.distancesM") for (const x of v) walk(x, `${at}[]`);
    } else if (v && typeof v === "object") {
      for (const k of new Set([...Object.keys(v), ...(at === "land.more[]" || /^map\.(name|place|blurb)$/.test(at) ? (s?.keys ?? []) : [])])) walk((v as Row)[k], `${at}.${k}`);
    } else if (v === undefined) out.push(`${at}: missing`);
  };
  const p = pack as MapPack;
  walk({ ...p.map, distancesM: [1] }, "map");
  walk(p.land, "land");
  return [...new Set(out)];
}

/** A range as one file: what maps.ts and lands.ts hold for the built-in ones. Looks and weather only; no code. Empty list: it can go in. */
export function checkPack(v: unknown): string[] {
  const p = (v ?? {}) as Partial<MapPack>;
  if (p.format !== "zero-book-range" || p.version !== 1) return ["format: not a range of version 1"];
  const out = [
    ...against((p.map ?? {}) as unknown as Row, RANGE_MAPS as unknown as Row[]).map((e) => `map.${e}`),
    ...against((p.land ?? {}) as unknown as Row, Object.values(LANDS) as unknown as Row[]).map((e) => `land.${e}`),
  ];
  const d = p.map?.distancesM;
  if (Array.isArray(d) && !(d.length && d.length <= 24 && d.every((m, i) => typeof m === "number" && m >= 5 && m <= 2000 && (!i || m > d[i - 1])))) out.push("map.distancesM: 5 to 2000 m");
  return out.length ? out : values(p);
}
