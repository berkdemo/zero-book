/** Muzzle devices, thread adapters, stocks, slings and the instruments beside the rifle: rows and what they change. */
import { GEAR, type GearLoadout, type GearRifle } from "./gear";

interface Row {
  id: string;
  brand: string;
  name: string;
  weightOz?: number;
  verified: boolean;
  unverified?: string[];
  source: string;
  priceUsd?: number;
}
export interface GearMuzzle extends Row {
  /** Threads it is made in. */
  threads: string[];
  /** Calibres it may be used with. The hole has to be larger than the bullet. */
  calibers: string[];
  /** Share of the recoil the maker says it takes away. */
  recoilCut: number;
}
export interface GearThread extends Row {
  /** Each pair: barrel thread, then the thread the device sees. */
  pairs: [string, string][];
}
export interface GearStock extends Row {
  kind: "stock" | "chassis" | "riser";
  /** How far the cheek piece can be raised, in inches. A riser has one height. */
  cheekIn: number;
  fixed?: boolean;
  fits: "ar" | "collapsible" | "bolt";
}
export interface GearSling extends Row {
  attach: string;
}
export type InstrumentKind = "range" | "weather" | "chrono" | "spotter" | "camera";
export interface GearInstrument extends Row {
  kind: InstrumentKind;
  /** Rangefinder: reading error at 100 yd and reach on a reflective target and on a tree, in yards. */
  errorYd?: number;
  reachYd?: number;
  treeYd?: number;
  magMin?: number;
  magMax?: number;
  /** Camera: how far its link works, in yards. */
  linkYd?: number;
}

const norm = (thread: string) => thread.replace(/\s/g, "").toLowerCase();

/** Thread a device meets on this rifle, once an adapter between them is counted. Null when nobody publishes the barrel thread. */
export function muzzleThread(rifle: GearRifle, adapterId: string | null | undefined): { thread: string | null; adapterFits: boolean } {
  const adapter = GEAR.threads.find((a) => a.id === adapterId);
  if (!rifle.thread) return { thread: null, adapterFits: !adapter };
  if (!adapter) return { thread: rifle.thread, adapterFits: true };
  const pair = adapter.pairs.find(([from]) => norm(from) === norm(rifle.thread!));
  return { thread: pair?.[1] ?? rifle.thread, adapterFits: Boolean(pair) };
}

/** The brake, only if it can really be screwed on and nothing else sits on the muzzle. */
export function mountedBrake(load: GearLoadout, rifle: GearRifle): GearMuzzle | null {
  const brake = GEAR.muzzles.find((m) => m.id === load.muzzleId);
  if (!brake || load.suppressorId || !brake.calibers.includes(rifle.caliber)) return null;
  const { thread } = muzzleThread(rifle, load.threadId);
  return !thread || brake.threads.some((t) => norm(t) === norm(thread)) ? brake : null;
}

/** Sight height a plain stock suits, in inches over the bore. Approximate. */
const PLAIN_COMB_IN = { ar: 2.756, bolt: 1.7 };
const isAr = (rifle: GearRifle) => rifle.action === "semi" && rifle.caliber !== ".22 LR";

export const stockFits = (part: GearStock, rifle: GearRifle): boolean =>
  part.fits === "bolt" ? rifle.action === "bolt" && /700/.test(rifle.id) : part.fits === "collapsible" ? rifle.stock === "collapsible" : isAr(rifle) && rifle.stock !== "bullpup";

/** How far the eye sits below the glass with the cheek on the stock, in inches. Negative: the cheek is too high. */
export function cheekGapIn(load: GearLoadout, rifle: GearRifle, sightHeightIn: number): number {
  let gap = sightHeightIn - PLAIN_COMB_IN[isAr(rifle) ? "ar" : "bolt"];
  const ready = rifle.stock?.includes("chassis");
  if (ready) gap -= Math.max(0, Math.min(1, gap));
  for (const id of [load.stockId, load.riserId]) {
    const part = GEAR.stocks.find((s) => s.id === id);
    if (part && stockFits(part, rifle)) gap -= part.fixed ? part.cheekIn : Math.max(0, Math.min(part.cheekIn, gap));
  }
  return Math.abs(gap) < 1e-6 ? 0 : gap;
}

/** What the extra parts do to weight, hold and kick. A kit without them stays at 1. */
export function extrasOf(load: GearLoadout, rifle: GearRifle, sightHeightIn: number): { addOz: number; sway: number; kick: number; blastDb: number } {
  const brake = mountedBrake(load, rifle);
  const adapter = GEAR.threads.find((a) => a.id === load.threadId);
  const riser = GEAR.stocks.find((s) => s.id === load.riserId);
  const sling = GEAR.slings.find((s) => s.id === load.slingId);
  // A stock takes the place of another whose weight nobody prints, so it adds nothing here.
  const addOz = (brake?.weightOz ?? 0) + (adapter?.weightOz ?? 0) + (riser?.weightOz ?? 0) + (sling?.weightOz ?? 0);
  return {
    addOz,
    sway: 1 + Math.min(0.15, Math.abs(cheekGapIn(load, rifle, sightHeightIn)) * 0.1),
    // The same pressing together as for the recoil itself.
    kick: brake ? (1 - brake.recoilCut) ** 0.6 : 1,
    // The gas goes sideways and back. A usual figure, not a maker's.
    blastDb: brake ? 4 : 0,
  };
}

const YD = 0.9144;
/** The rangefinder in the kit as the range sees it. The error is published at 100 yd only and grows with distance here. */
export function rangefinder(load: GearLoadout): { errorShare: number; leastM: number; reachM: number; treeM: number } | null {
  const row = GEAR.instruments.find((i) => i.id === load.rangefinderId);
  if (!row?.errorYd || !row.reachYd) return null;
  return { errorShare: row.errorYd / 100, leastM: row.errorYd * YD, reachM: row.reachYd * YD, treeM: (row.treeYd ?? row.reachYd * 0.6) * YD };
}

export const instrument = (kind: InstrumentKind, id: string | null | undefined): GearInstrument | null => GEAR.instruments.find((i) => i.kind === kind && i.id === id) ?? null;
