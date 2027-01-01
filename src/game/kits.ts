/** Saved kits, parts the player describes, and the file and code a kit travels in. Pure rules. */
import type { InstrumentKind } from "../data/accessories";
import { AMMO_CATALOG } from "../data/defaults";
import { GEAR, LEVELS, defaultLoadout, mountedSuppressor, profileFromLoadout, type GearLoadout, type GearRifle, type GearScope } from "../data/gear";
import type { AmmoSpec } from "../data/schema";
import { impactFromZero } from "../ballistics/solver";
import { inchesToMeters } from "../ballistics/units";

export interface Kit {
  id: string;
  name: string;
  load: GearLoadout;
}
export type OwnPart = { kind: "rifle"; item: GearRifle } | { kind: "ammo"; item: AmmoSpec } | { kind: "scope"; item: GearScope };
export interface GearMark {
  /** Often used. */
  fav?: boolean;
  /** The player has it at home. */
  have?: boolean;
  note?: string;
}
export interface GearChange {
  date: string;
  part: PartKey;
  from: string | null;
  to: string | null;
}

/** What the forms ask for, with the least and most they take. */
export const OWN_FIELDS = {
  rifle: { barrelIn: [3, 40], twistIn: [5, 60], weightKg: [0.5, 30], sightCm: [0, 15] },
  ammo: { bulletWeightGr: [10, 1000], bc: [0.02, 1.5], muzzleVelocityMps: [150, 1500] },
  scope: { magMin: [1, 60], magMax: [1, 100], clickValue: [0.01, 2], travel: [5, 300], perRev: [1, 100] },
} as const satisfies Record<OwnPart["kind"], Record<string, readonly [number, number]>>;

/** "2,5" and "2.5" are the same number. An empty field is not zero. */
export const typed = (text: string): number => (text.trim() ? Number(text.trim().replace(",", ".")) : NaN);

export interface Fault {
  field: string;
  low?: number;
  high?: number;
}

const CALIBERS = () => new Set(AMMO_CATALOG.map((a) => a.caliber));
const inside = (v: unknown, [low, high]: readonly [number, number]) => typeof v === "number" && Number.isFinite(v) && v >= low && v <= high;
const LB = 0.45359237;

export interface OwnInput {
  name: string;
  caliber?: string;
  /** Rifle action, drag model, or focal plane. */
  choice: string;
  unit?: string;
  values: Record<string, number>;
}

/** Turns a filled form into a part, or names every field that is wrong. */
export function makeOwn(kind: OwnPart["kind"], input: OwnInput, id: string): { part: OwnPart | null; faults: Fault[] } {
  const v = input.values;
  const faults: Fault[] = [];
  const name = input.name.trim().slice(0, 60);
  if (!name) faults.push({ field: "name" });
  if (kind !== "scope" && !CALIBERS().has(input.caliber ?? "")) faults.push({ field: "caliber" });
  for (const [field, bounds] of Object.entries(OWN_FIELDS[kind]) as [string, readonly [number, number]][]) if (!inside(v[field], bounds)) faults.push({ field, low: bounds[0], high: bounds[1] });
  if (kind === "scope" && !faults.length && v.magMax < v.magMin) faults.push({ field: "magMax", low: v.magMin, high: 100 });
  if (faults.length) return { part: null, faults };
  const common = { id, brand: "", name, own: true as const, verified: false, source: "" };
  if (kind === "rifle") {
    const ammoId = AMMO_CATALOG.find((a) => a.caliber === input.caliber && !a.own)!.id;
    return { part: { kind, item: { ...common, caliber: input.caliber!, barrelIn: v.barrelIn, twistIn: v.twistIn, weightLb: v.weightKg / LB, sightHeightIn: v.sightCm / 2.54, ammoId, action: input.choice === "semi" ? "semi" : "bolt", category: "own" } }, faults };
  }
  if (kind === "ammo") {
    const diameterIn = AMMO_CATALOG.find((a) => a.caliber === input.caliber)!.diameterIn;
    return { part: { kind, item: { id, name, own: true, caliber: input.caliber!, bulletWeightGr: v.bulletWeightGr, diameterIn, muzzleVelocityMps: v.muzzleVelocityMps, bc: v.bc, dragModel: input.choice === "G7" ? "G7" : "G1" } }, faults };
  }
  const unit = input.unit === "MRAD" ? "MRAD" : "MOA";
  return { part: { kind, item: { ...common, magMin: v.magMin, magMax: v.magMax, unit, clickValue: v.clickValue, focalPlane: input.choice === "FFP" ? "FFP" : "SFP", parallaxYd: 100, travelMoa: v.travel, moaPerRev: v.perRev, trackingError: 0 } }, faults };
}

/** A stored or imported part is measured with the same rules as a typed one. */
export function readOwn(raw: unknown): OwnPart | null {
  const part = raw as OwnPart;
  const i = part?.item as (GearRifle & GearScope & AmmoSpec) | undefined;
  if (!i || typeof i.id !== "string" || !/^own-[a-z0-9-]{1,40}$/.test(i.id) || typeof i.name !== "string" || !(part.kind in OWN_FIELDS)) return null;
  const input: OwnInput =
    part.kind === "rifle"
      ? { name: i.name, caliber: i.caliber, choice: i.action ?? "bolt", values: { barrelIn: i.barrelIn, twistIn: i.twistIn, weightKg: i.weightLb * LB, sightCm: i.sightHeightIn * 2.54 } }
      : part.kind === "ammo"
        ? { name: i.name, caliber: i.caliber, choice: i.dragModel, values: { bulletWeightGr: i.bulletWeightGr, bc: i.bc, muzzleVelocityMps: i.muzzleVelocityMps } }
        : { name: i.name, choice: i.focalPlane, unit: i.unit, values: { magMin: i.magMin, magMax: i.magMax, clickValue: i.clickValue, travel: i.travelMoa!, perRev: i.moaPerRev! } };
  return makeOwn(part.kind, input, i.id).part;
}

const shelf = (kind: OwnPart["kind"]): { id: string; own?: true }[] => (kind === "rifle" ? GEAR.rifles : kind === "scope" ? GEAR.scopes : AMMO_CATALOG);

/** Puts the player's own parts on the shelves, next to the catalogue. Runs again whenever the list changes. */
export function shelve(parts: OwnPart[]): void {
  for (const kind of ["rifle", "ammo", "scope"] as const) {
    const rows = shelf(kind);
    for (let i = rows.length - 1; i >= 0; i--) if (rows[i].own) rows.splice(i, 1);
    for (const p of parts) if (p.kind === kind) rows.push(p.item as { id: string });
  }
}

const tool = (kind: InstrumentKind) => GEAR.instruments.filter((i) => i.kind === kind);
const PARTS = {
  rifleId: () => GEAR.rifles, scopeId: () => GEAR.scopes, suppressorId: () => GEAR.suppressors, laserId: () => GEAR.lasers, mountId: () => GEAR.mounts,
  ammoId: () => AMMO_CATALOG, bipodId: () => GEAR.supports.filter((s) => s.kind !== "bag"), rearId: () => GEAR.supports.filter((s) => s.kind === "bag"), levelId: () => LEVELS,
  muzzleId: () => GEAR.muzzles, threadId: () => GEAR.threads, stockId: () => GEAR.stocks.filter((s) => s.kind !== "riser"), riserId: () => GEAR.stocks.filter((s) => s.kind === "riser"), slingId: () => GEAR.slings,
  rangefinderId: () => tool("range"), weatherMeterId: () => tool("weather"), chronoId: () => tool("chrono"), spotterId: () => tool("spotter"), cameraId: () => tool("camera"),
} as const satisfies Partial<Record<keyof GearLoadout, () => { id: string }[]>>;
export type PartKey = keyof typeof PARTS;
export const PART_KEYS = Object.keys(PARTS) as PartKey[];
const NEEDED: PartKey[] = ["rifleId", "scopeId", "mountId", "ammoId"];

export function partName(key: PartKey, id: string | null): string {
  const row = PARTS[key]().find((r) => r.id === id) as { id: string; brand?: string; name: string } | undefined;
  return row ? [row.brand, row.name].filter(Boolean).join(" ") : (id ?? "");
}

const NUMBERS = { baffleCount: [1, 6], legHeightIn: [4, 30], bipodCantDeg: [-8, 8], groundCantDeg: [-8, 8] } as const;

/** Reads a kit from outside. Anything it does not know is named, and nothing is guessed. */
export function checkLoad(raw: unknown): { load: GearLoadout | null; faults: string[] } {
  if (!raw || typeof raw !== "object") return { load: null, faults: ["loadout"] };
  const r = raw as Record<string, unknown>;
  const load = defaultLoadout();
  const faults: string[] = [];
  for (const key of PART_KEYS) {
    const id = r[key] ?? null;
    if (id === null ? NEEDED.includes(key) : !PARTS[key]().some((row) => row.id === id)) faults.push(key);
    else (load as unknown as Record<string, unknown>)[key] = id;
  }
  for (const [key, bounds] of Object.entries(NUMBERS) as [keyof typeof NUMBERS, readonly [number, number]][]) {
    if (r[key] === undefined) continue;
    if (inside(r[key], bounds)) load[key] = r[key] as number;
    else faults.push(key);
  }
  for (const [key, bounds] of [["chronoVelocityMps", [100, 1500]], ["ownBc", [0.02, 1.5]]] as const) {
    if (r[key] === undefined || r[key] === null) continue;
    if (inside(r[key], bounds)) load[key] = r[key] as number;
    else faults.push(key);
  }
  const rifle = GEAR.rifles.find((x) => x.id === load.rifleId)!;
  const ammo = AMMO_CATALOG.find((a) => a.id === load.ammoId)!;
  if (!faults.length && rifle.caliber !== ammo.caliber) faults.push("caliber");
  const scope = GEAR.scopes.find((s) => s.id === load.scopeId)!;
  load.clickMoa = typeof r.clickMoa === "number" && scope.clickChoices?.includes(r.clickMoa) ? r.clickMoa : scope.clickValue;
  load.reticle = typeof r.reticle === "string" && scope.reticles?.includes(r.reticle) ? r.reticle : (scope.reticles?.[0] ?? "");
  load.bipodLoaded = r.bipodLoaded !== false;
  load.feet = r.feet === "spike" ? "spike" : "rubber";
  load.surface = r.surface === "dirt" || r.surface === "grass" ? r.surface : "bench";
  return faults.length ? { load: null, faults } : { load, faults };
}

/** The player's own parts a kit cannot do without. */
export const ownIn = (load: GearLoadout, own: OwnPart[]): OwnPart[] => own.filter((p) => [load.rifleId, load.scopeId, load.ammoId].includes(p.item.id));

const KIND = "zero-book-kit";
const PREFIX = "ZBK1.";
const ORDER = [...PART_KEYS, "chronoVelocityMps", "ownBc", "baffleCount", "legHeightIn", "bipodCantDeg", "groundCantDeg", "bipodLoaded", "feet", "surface", "clickMoa", "reticle"] as (keyof GearLoadout)[];

export const kitFile = (kit: Kit, own: OwnPart[]): string => JSON.stringify({ kind: KIND, version: 1, name: kit.name, loadout: kit.load, own: ownIn(kit.load, own) }, null, 2);

export function kitCode(kit: Kit, own: OwnPart[]): string {
  const bytes = new TextEncoder().encode(JSON.stringify([kit.name, ORDER.map((k) => kit.load[k] ?? null), ownIn(kit.load, own)]));
  return PREFIX + btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export interface Incoming {
  name: string;
  load: GearLoadout | null;
  own: OwnPart[];
  faults: string[];
}

/** Reads a file or a code. Nothing is saved here: the page shows the result first. */
export function readKit(text: string, mine: OwnPart[]): Incoming {
  const bad = (fault: string): Incoming => ({ name: "", load: null, own: [], faults: [fault] });
  if (text.length > 50000) return bad("size");
  let name: unknown, raw: unknown, parts: unknown;
  try {
    const t = text.trim();
    if (t.startsWith(PREFIX)) {
      const bin = atob(t.slice(PREFIX.length).replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/"));
      const [n, values, own] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as [string, unknown[], unknown];
      [name, raw, parts] = [n, Object.fromEntries(ORDER.map((k, i) => [k, values[i] ?? undefined])), own];
    } else {
      const file = JSON.parse(t) as Record<string, unknown>;
      if (file.kind !== KIND) return bad("format");
      if (file.version !== 1) return bad("version");
      [name, raw, parts] = [file.name, file.loadout, file.own];
    }
  } catch {
    return bad("format");
  }
  const read = (Array.isArray(parts) ? parts : []).slice(0, 10).map(readOwn);
  if (read.includes(null)) return bad("own");
  const fresh = (read as OwnPart[]).filter((p) => !mine.some((m) => m.item.id === p.item.id));
  shelve([...mine, ...fresh]);
  const { load, faults } = checkLoad(raw);
  shelve(mine);
  return { name: typeof name === "string" ? name.trim().slice(0, 40) : "", load, own: fresh, faults };
}

/** A name nobody else has: "Av", "Av 2", "Av 3". */
export function freeName(wanted: string, kits: Kit[]): string {
  const base = wanted.trim().slice(0, 40) || "Kit";
  let name = base;
  for (let n = 2; kits.some((k) => k.name === name); n++) name = `${base} ${n}`;
  return name;
}

export interface KitFigures {
  weightKg: number;
  lengthCm: number | null;
  mag: string;
  velocityMps: number;
  /** Below the line of sight in cm, with a 100 m zero in standard air. */
  dropCm: Record<100 | 300 | 600, number>;
}

export function kitFigures(load: GearLoadout): KitFigures {
  const profile = profileFromLoadout(load);
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const can = mountedSuppressor(load);
  const shot = { load: profile, sightHeightM: inchesToMeters(profile.sightHeightIn), zeroRangeM: 100 };
  const drop = (m: number) => -impactFromZero(shot, m).yM * 100;
  return {
    weightKg: profile.weightKg ?? 0,
    lengthCm: rifle.oalIn && (!can || can.lengthCm) ? rifle.oalIn * 2.54 + (can?.lengthCm ?? 0) : null,
    mag: profile.magMin === profile.magMax ? `${profile.magMax}x` : `${profile.magMin}-${profile.magMax}x`,
    velocityMps: profile.muzzleVelocityMps,
    dropCm: { 100: drop(100), 300: drop(300), 600: drop(600) },
  };
}

/** What was fitted and taken off between two kits. */
export const changes = (was: GearLoadout, now: GearLoadout, date: string): GearChange[] =>
  PART_KEYS.filter((k) => (was[k] ?? null) !== (now[k] ?? null)).map((part) => ({ date, part, from: was[part] ?? null, to: now[part] ?? null }));
