import gear from "./gear.json";
import { AMMO_CATALOG } from "./defaults";
import { impactFromZero } from "../ballistics/solver";
import type { AngularUnit, FocalPlane, RifleProfile } from "./schema";

export interface GearRifle {
  id: string;
  brand: string;
  name: string;
  caliber: string;
  barrelIn: number;
  twistIn: number;
  weightLb: number;
  sightHeightIn: number;
  ammoId: string;
  verified: boolean;
  source: string;
  category?: string;
  madeInUkraine?: boolean;
}

export interface GearScope {
  id: string;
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
  travelMoa?: number;
  moaPerRev?: number;
  capped?: boolean;
  zeroStop?: boolean;
  trackingError: number;
  verified: boolean;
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
  verified: boolean;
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
  source: string;
}

export interface GearMount {
  id: string;
  brand: string;
  name: string;
  sightHeightIn: number;
  verified: boolean;
  source: string;
  cantMoa?: number;
  madeInUkraine?: boolean;
}

export const GEAR = gear as {
  note: string;
  rifles: GearRifle[];
  scopes: GearScope[];
  suppressors: GearSuppressor[];
  lasers: GearLaser[];
  mounts: GearMount[];
  supports: GearSupport[];
};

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
}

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
  return {
    id: rifle.id,
    name: `${rifle.brand} ${rifle.name}`,
    caliber: rifle.caliber,
    ammoId: ammo.id,
    bulletWeightGr: ammo.bulletWeightGr,
    diameterIn: ammo.diameterIn,
    muzzleVelocityMps: (chrono ?? box) + (can?.velocityDeltaMps ?? 0),
    bc: ammo.bc,
    dragModel: ammo.dragModel,
    sightHeightIn: mount.sightHeightIn,
    twistIn: rifle.twistIn,
    barrelIn: rifle.barrelIn,
    scopeName: `${scope.brand} ${scope.name}${load.reticle ? ` · ${load.reticle}` : ""}`,
    magMin: scope.magMin,
    magMax: scope.magMax,
    unit: scope.unit,
    clickValue: scope.clickChoices?.includes(load.clickMoa) ? load.clickMoa : scope.clickValue,
    focalPlane: scope.focalPlane,
    parallaxFixedM: scope.parallaxFixed ? scope.parallaxYd * 0.9144 : undefined,
    reticle: scope.reticles?.includes(load.reticle) ? load.reticle : (scope.reticles?.[0] ?? load.reticle),
    travelMoa: scope.travelMoa,
    moaPerRev: scope.moaPerRev,
    magTrue: scope.focalPlane === "SFP" ? scope.magMax : undefined,
    baseCantMoa: mount.cantMoa ?? 0,
    trackingError: scope.trackingError,
    suppressorPoiMoa: can?.poiShiftMoa ?? 0,
    laserHeightIn: laser?.heightIn ?? 0,
    boxVelocityMps: box,
    chronoVelocityMps: chrono,
  };
}

/** Farthest 50 m step, up to 2000 m, where the solver still has the bullet above the speed of sound. */
export function supersonicRangeM(profile: RifleProfile): number {
  let last = 0;
  for (let range = 50; range <= 2000; range += 50) {
    const hit = impactFromZero(
      {
        load: { muzzleVelocityMps: profile.muzzleVelocityMps, bc: profile.bc, dragModel: profile.dragModel },
        sightHeightM: profile.sightHeightIn * 0.0254,
        zeroRangeM: 100,
      },
      range,
    );
    if (hit.speedMps < 340) break;
    last = range;
  }
  return last;
}

/** Laser height versus the bore, as an angle at the zero distance. Height itself is approximate. */
export function laserOffsetMoa(laserHeightIn: number, zeroM: number): number {
  if (!laserHeightIn || zeroM <= 0) return 0;
  const heightM = laserHeightIn * 0.0254;
  return (Math.atan(heightM / zeroM) * 180 * 60) / Math.PI;
}
