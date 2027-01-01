import { extrasOf, type GearInstrument, type GearMuzzle, type GearSling, type GearStock, type GearThread } from "./accessories";
import gear from "./gear.json";
import sources from "./gear-sources.json";
import { plainNames } from "./plain";
import { handlingOf } from "../game/handling";
import { AMMO_CATALOG } from "./defaults";
import { ICAO_SEA_LEVEL } from "../ballistics/atmosphere";
import { loadFromProfile } from "../game/rifle";
import { soundLimits } from "../game/valley";
import type { AngularUnit, FocalPlane, RifleProfile } from "./schema";

export interface GearRifle {
  id: string;
  /** Described by the player, not from the catalogue. */
  own?: true;
  brand: string;
  name: string;
  caliber: string;
  barrelIn: number;
  twistIn: number;
  weightLb: number;
  sightHeightIn: number;
  ammoId: string;
  verified: boolean;
  /** Fields the maker does not confirm: from a retailer, conflicting, or a value the game needs. */
  unverified?: string[];
  source: string;
  oalIn?: number;
  action?: "semi" | "bolt" | "straight-pull";
  stock?: string;
  /** Muzzle thread, only where a maker or catalogue gives it. */
  thread?: string;
  priceUsd?: number;
  category?: string;
  madeInUkraine?: boolean;
}

export interface GearScope {
  id: string;
  own?: true;
  brand: string;
  name: string;
  magMin: number;
  magMax: number;
  unit: AngularUnit;
  clickValue: number;
  focalPlane: FocalPlane;
  parallaxYd: number;
  parallaxFixed?: boolean;
  clickChoices?: number[];
  reticles?: string[];
  /** Whole elevation range and one turn, in the unit of the scope. */
  travelMoa?: number;
  moaPerRev?: number;
  capped?: boolean;
  zeroStop?: boolean;
  tubeMm?: number;
  weightOz?: number;
  windageMoa?: number;
  priceUsd?: number;
  verified: boolean;
  /** Fields the maker does not confirm: from a retailer, conflicting, or a value the game needs. */
  unverified?: string[];
  source: string;
}

export interface GearSuppressor {
  id: string;
  brand: string;
  name: string;
  weightOz: number;
  lengthIn: number;
  weightG?: number;
  lengthCm?: number;
  diameterCm?: number;
  thread?: string;
  mount?: string;
  baffles?: number;
  chambers?: number;
  baffleAdjustable?: boolean;
  fullAutoRated?: boolean;
  priceUah?: number;
  velocityDeltaMps: number;
  poiShiftMoa: number;
  calibers?: string[];
  /** Peak dB with the can, by calibre, as published. Test positions differ between makers. */
  db?: Record<string, number>;
  /** Published drop in dB, where the maker gives only that. */
  reductionDb?: number;
  priceUsd?: number;
  verified: boolean;
  /** Fields the maker does not confirm: from a retailer, conflicting, or a value the game needs. */
  unverified?: string[];
  source: string;
  madeInUkraine?: boolean;
}

export interface GearLaser {
  id: string;
  brand: string;
  name: string;
  clickMoa: number;
  weightOz: number;
  heightIn: number;
  verified: boolean;
  /** Fields the maker does not confirm: from a retailer, conflicting, or a value the game needs. */
  unverified?: string[];
  source: string;
}

export interface GearMount {
  id: string;
  brand: string;
  name: string;
  /** Rail to the centre of the tube, as the maker gives it. */
  heightIn?: number;
  sightHeightIn: number;
  verified: boolean;
  /** Fields the maker does not confirm: from a retailer, conflicting, or a value the game needs. */
  unverified?: string[];
  source: string;
  /** Ring sizes the mount comes in. */
  tubeMm?: number[];
  cantMoa?: number;
  madeInUkraine?: boolean;
}

export interface GearAdapter {
  id: string;
  brand: string;
  name: string;
  attach: string;
  weightOz: number;
  verified: boolean;
  unverified?: string[];
  source: string;
}

export const GEAR = gear as unknown as {
  note: string;
  rifles: GearRifle[];
  scopes: GearScope[];
  suppressors: GearSuppressor[];
  lasers: GearLaser[];
  mounts: GearMount[];
  supports: GearSupport[];
  adapters: GearAdapter[];
  muzzles: GearMuzzle[];
  threads: GearThread[];
  stocks: GearStock[];
  slings: GearSling[];
  instruments: GearInstrument[];
};

export interface GearSource {
  url: string | null;
  /** maker: the product page. site: the maker's site, the page itself was not found again. owner: read from the owner's own kit. */
  kind: "maker" | "site" | "press" | "retailer" | "owner" | "none";
  checked: string;
  note?: string;
}

/** Where every catalogue row comes from, by id. */
export const GEAR_SOURCES = sources as Record<string, GearSource>;

export interface GearLevel {
  id: string;
  brand: string;
  name: string;
  tube: string;
  weightOz: number;
  verified: boolean;
  source: string;
}

/** Whiskey3 uses a 1 inch tube, so the matching Vortex level is the 1 inch model. */
export const LEVELS: GearLevel[] = [
  {
    id: "vortex-bubble-1in",
    brand: "Vortex",
    name: "Bubble Level, 1 inch tube",
    tube: "1 in",
    weightOz: 1.37,
    verified: true,
    source: "vortexoptics.com Bubble Level 1 Inch Tube: mounts on the scope tube, width 0.5 in, weight 1.37 oz. The maker says it is there to keep the rifle vertical and cut cant error.",
  },
  {
    id: "vortex-lopro-1in",
    brand: "Vortex",
    name: "Lo Pro Bubblevel, 1 inch tube",
    tube: "1 in",
    weightOz: 0.4,
    verified: true,
    source: "vortexoptics.com Lo Pro Bubblevel 1 Inch: width 0.375 in, weight 0.4 oz, mounts on the tube. Made in the USA on that page.",
  },
];

export interface GearSupport {
  id: string;
  brand: string;
  name: string;
  kind: "bipod" | "tripod" | "bag" | "sticks";
  style: string;
  attach: string;
  minHeightIn: number;
  maxHeightIn: number;
  weightOz: number;
  tiltDeg: number;
  panDeg: number;
  feet: string;
  verified: boolean;
  /** Fields the maker does not confirm: from a retailer, conflicting, or a value the game needs. */
  unverified?: string[];
  source: string;
}

export interface GearLoadout {
  rifleId: string;
  scopeId: string;
  suppressorId: string | null;
  laserId: string | null;
  mountId: string;
  ammoId: string;
  chronoVelocityMps: number | null;
  /** Ballistic coefficient found from the player's own hits, for this load only. */
  ownBc?: number | null;
  baffleCount: number;
  bipodId: string | null;
  rearId: string | null;
  legHeightIn: number;
  bipodCantDeg: number;
  groundCantDeg: number;
  bipodLoaded: boolean;
  feet: "rubber" | "spike";
  surface: "bench" | "dirt" | "grass";
  clickMoa: number;
  reticle: string;
  levelId: string | null;
  /** Muzzle brake, and the adapter between two threads. */
  muzzleId?: string | null;
  threadId?: string | null;
  stockId?: string | null;
  riserId?: string | null;
  slingId?: string | null;
  rangefinderId?: string | null;
  weatherMeterId?: string | null;
  chronoId?: string | null;
  spotterId?: string | null;
  cameraId?: string | null;
}

if (import.meta.env.VITE_PLAIN_NAMES) plainNames(GEAR, AMMO_CATALOG, LEVELS);

/** Approximate length and mass of one removable S44 baffle. Not a factory figure. */
const S44_BAFFLE_CM = 1.8;
const S44_BAFFLE_G = 28;

export function defaultLoadout(): GearLoadout {
  return {
    rifleId: "saint-223",
    scopeId: "sig-whiskey3-2-7",
    suppressorId: "aftactical-s44",
    laserId: null,
    mountId: "mount-ar",
    ammoId: "sts-223-55",
    chronoVelocityMps: null,
    baffleCount: 6,
    bipodId: "magpul-mag933",
    rearId: "armageddon-game-changer",
    legHeightIn: 8.3,
    bipodCantDeg: 0,
    groundCantDeg: 0,
    bipodLoaded: true,
    feet: "rubber",
    surface: "bench",
    clickMoa: 0.5,
    reticle: "Quadplex",
    levelId: null,
  };
}

export function supportById(id: string | null): GearSupport | null {
  if (!id) return null;
  return GEAR.supports.find((s) => s.id === id) ?? null;
}

export function mountedSuppressor(load: GearLoadout): GearSuppressor | null {
  const can = GEAR.suppressors.find((s) => s.id === load.suppressorId);
  if (!can) return null;
  if (!can.baffleAdjustable || !can.baffles) return can;
  const baffles = Math.max(1, Math.min(can.baffles, Math.round(load.baffleCount || can.baffles)));
  const removed = can.baffles - baffles;
  const scale = baffles / can.baffles;
  return {
    ...can,
    baffles,
    lengthCm: (can.lengthCm ?? can.lengthIn * 2.54) - removed * S44_BAFFLE_CM,
    weightG: (can.weightG ?? can.weightOz * 28.35) - removed * S44_BAFFLE_G,
    lengthIn: can.lengthIn - (removed * S44_BAFFLE_CM) / 2.54,
    weightOz: can.weightOz - (removed * S44_BAFFLE_G) / 28.35,
    velocityDeltaMps: can.velocityDeltaMps * scale,
    poiShiftMoa: can.poiShiftMoa * scale,
  };
}

/** Everything that moves the point of impact. Swap one part and the rifle has another zero. */
export function zeroKey(load: GearLoadout): string {
  return [load.rifleId, load.scopeId, load.mountId, load.ammoId, load.suppressorId ?? "", load.suppressorId ? load.baffleCount : "", ...(load.muzzleId ? [load.muzzleId] : [])].join("|");
}

export function profileFromLoadout(load: GearLoadout): RifleProfile {
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const scope = GEAR.scopes.find((s) => s.id === load.scopeId) ?? GEAR.scopes[0];
  const mount = GEAR.mounts.find((m) => m.id === load.mountId) ?? GEAR.mounts[0];
  const ammo =
    AMMO_CATALOG.find((a) => a.id === load.ammoId && a.caliber === rifle.caliber) ??
    AMMO_CATALOG.find((a) => a.caliber === rifle.caliber) ??
    AMMO_CATALOG[0];
  const can = mountedSuppressor(load);
  const laser = GEAR.lasers.find((l) => l.id === load.laserId);
  const box = ammo.muzzleVelocityMps;
  const chrono = load.chronoVelocityMps;
  // Whoever describes a rifle by hand has measured the sight on it.
  const sightHeightIn = rifle.own ? rifle.sightHeightIn : mount.sightHeightIn;
  const handling = handlingOf(load, rifle, scope, can, ammo, extrasOf(load, rifle, sightHeightIn));
  return {
    ...handling,
    id: rifle.id,
    name: `${rifle.brand} ${rifle.name}`.trim(),
    caliber: rifle.caliber,
    ammoId: ammo.id,
    bulletWeightGr: ammo.bulletWeightGr,
    diameterIn: ammo.diameterIn,
    muzzleVelocityMps: (chrono ?? box) + (can?.velocityDeltaMps ?? 0),
    bc: load.ownBc ?? ammo.bc,
    dragModel: ammo.dragModel,
    sightHeightIn,
    twistIn: rifle.twistIn,
    barrelIn: rifle.barrelIn,
    scopeName: `${scope.brand} ${scope.name}${load.reticle ? ` · ${load.reticle}` : ""}`.trim(),
    magMin: scope.magMin,
    magMax: scope.magMax,
    unit: scope.unit,
    clickValue: scope.clickChoices?.includes(load.clickMoa) ? load.clickMoa : scope.clickValue,
    focalPlane: scope.focalPlane,
    parallaxFixedM: scope.parallaxFixed ? scope.parallaxYd * 0.9144 : undefined,
    reticle: scope.reticles?.includes(load.reticle) ? load.reticle : (scope.reticles?.[0] ?? load.reticle),
    travelMoa: scope.travelMoa ?? (scope.unit === "MRAD" ? 26 : undefined),
    // Where the maker gives no turn, the usual one for the unit.
    moaPerRev: scope.moaPerRev ?? (scope.unit === "MRAD" ? 10 : 25),
    magTrue: scope.focalPlane === "SFP" ? scope.magMax : undefined,
    baseCantMoa: mount.cantMoa ?? 0,
    suppressorPoiMoa: can?.poiShiftMoa ?? 0,
    laserHeightIn: laser?.heightIn ?? 0,
    boxVelocityMps: box,
    chronoVelocityMps: chrono,
  };
}

/** Where the load slows to Mach 1.2 and to the speed of sound, in standard air. */
export function reachM(profile: RifleProfile): { transonicM: number | null; subsonicM: number | null } {
  return soundLimits(loadFromProfile(profile), profile.sightHeightIn * 0.0254, ICAO_SEA_LEVEL);
}

/** Laser height versus the bore, as an angle at the zero distance. Height itself is approximate. */
export function laserOffsetMoa(laserHeightIn: number, zeroM: number): number {
  if (!laserHeightIn || zeroM <= 0) return 0;
  const heightM = laserHeightIn * 0.0254;
  return (Math.atan(heightM / zeroM) * 180 * 60) / Math.PI;
}
