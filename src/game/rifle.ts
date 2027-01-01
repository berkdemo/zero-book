import { ICAO_SEA_LEVEL, type Atmosphere } from "../ballistics/atmosphere";
import { impactFromZero, dialRadians, type Earth, type LoadSpec, type ZeroedShot } from "../ballistics/solver";
import { spinDriftM, windJumpRad } from "../ballistics/spin";
import { inchesToMeters } from "../ballistics/units";
import type { RifleProfile } from "../data/schema";
import { barrelEffect, buildOf, type BarrelState } from "./barrel";
import { sampleDispersionM } from "./dispersion";
import { parallaxShiftM } from "./parallax";
import { shooterOffsetM, triggerJerkM, type ShooterState } from "./shooter";
import { loadSpreadMoa, supportFactor, type SupportGear } from "./support";
import type { GearLoadout } from "../data/gear";
import { BACKLASH_MOA } from "./turret";
import { windComponents, type WindState } from "./wind";

export interface LiveRifle {
  profile: RifleProfile;
  /** Distance the rifle is mechanically zeroed for, metres. Null = not yet zeroed. */
  zeroDistanceM: number | null;
  boreElevRad: number;
  boreWindRad: number;
  elevClicks: number;
  windClicks: number;
  mag: number;
  parallaxM: number;
  cantDeg: number;
  undoElev: number;
  undoWind: number;
  /** Suppressor POI already included in the saved mechanical zero. */
  zeroPoiMoa: number;
  lastElevDir: number;
  lastWindDir: number;
  elevBacklashMoa: number;
  windBacklashMoa: number;
}

export function loadFromProfile(p: RifleProfile): LoadSpec {
  return {
    muzzleVelocityMps: p.muzzleVelocityMps,
    bc: p.bc,
    dragModel: p.dragModel,
  };
}

export function freshRifle(profile: RifleProfile, zeroDistanceM: number | null): LiveRifle {
  return {
    profile,
    zeroDistanceM,
    boreElevRad: zeroDistanceM ? 0 : 0.0012,
    boreWindRad: zeroDistanceM ? 0 : -0.0007,
    elevClicks: 0,
    windClicks: 0,
    mag: Math.min(profile.magMax, Math.max(profile.magMin, profile.magMax >= 9 ? 9 : profile.magMax)),
    parallaxM: profile.parallaxFixedM ?? zeroDistanceM ?? 50,
    cantDeg: 0,
    undoElev: 0,
    undoWind: 0,
    zeroPoiMoa: zeroDistanceM ? (profile.suppressorPoiMoa ?? 0) : 0,
    lastElevDir: 0,
    lastWindDir: 0,
    elevBacklashMoa: 0,
    windBacklashMoa: 0,
  };
}

export function applyDial(rifle: LiveRifle, dElev: number, dWind: number): void {
  rifle.undoElev = rifle.elevClicks;
  rifle.undoWind = rifle.windClicks;
  rifle.elevClicks = clampTravel(rifle, rifle.elevClicks + dElev);
  rifle.windClicks = clampTravel(rifle, rifle.windClicks + dWind);
  rifle.elevBacklashMoa = nextBacklash(rifle.lastElevDir, dElev, rifle.elevBacklashMoa);
  rifle.windBacklashMoa = nextBacklash(rifle.lastWindDir, dWind, rifle.windBacklashMoa);
  if (dElev) rifle.lastElevDir = Math.sign(dElev);
  if (dWind) rifle.lastWindDir = Math.sign(dWind);
}

function nextBacklash(lastDir: number, delta: number, current: number): number {
  if (!delta) return current;
  const dir = Math.sign(delta);
  if (lastDir && dir !== lastDir) return dir * BACKLASH_MOA;
  return current;
}

export function settleTurret(rifle: LiveRifle): void {
  rifle.elevBacklashMoa = 0;
  rifle.windBacklashMoa = 0;
}

function clampTravel(rifle: LiveRifle, clicks: number): number {
  const travel = rifle.profile.travelMoa;
  if (!travel || rifle.profile.clickValue <= 0) return clicks;
  const max = Math.round(travel / 2 / rifle.profile.clickValue);
  const extra = Math.round((rifle.profile.baseCantMoa ?? 0) / rifle.profile.clickValue);
  return Math.max(-max, Math.min(max + extra, clicks));
}

export function undoDial(rifle: LiveRifle): void {
  rifle.elevClicks = rifle.undoElev;
  rifle.windClicks = rifle.undoWind;
}

export interface FireContext {
  shooter?: ShooterState;
  triggerQuality?: number;
  wind?: WindState;
  barrel?: BarrelState;
  support?: SupportGear;
  loadout?: GearLoadout;
  eyeOffsetM?: number;
  now?: number;
  atmosphere?: Atmosphere;
  mirageMoa?: number;
  velocityDeltaMps?: number;
  /** Wind by distance. Replaces the single wind. */
  windAt?: ZeroedShot["windAt"];
  earth?: Earth;
  /** Line of sight above level, radians. */
  slopeRad?: number;
  spinDrift?: boolean;
  windJump?: boolean;
  zeroAtmosphere?: Atmosphere;
  looseMount?: boolean;
  /** Share of a dial the worn example scope loses. Every scope tracks true outside that exercise. */
  trackingError?: number;
  /** Point under the reticle at the trigger break, metres from the target centre. */
  aimM?: { xM: number; yM: number };
  /** Size of the visible wobble, for the coach. */
  swayMoa?: number;
}

/** Two shares of a miss that must not be mixed up: what the rifle scatters, and what the hands did. Metres at the target. */
export interface ShotParts {
  rifle: { xM: number; yM: number };
  shooter: { xM: number; yM: number };
}

export function fireRound(
  rifle: LiveRifle,
  distanceM: number,
  ctx: FireContext = {},
  rng: () => number = Math.random,
): { xM: number; yM: number; shooterMoa: number; cold: boolean; timeS: number; aimM?: { xM: number; yM: number }; parts: ShotParts; solved: ZeroedShot } {
  const zeroM = rifle.zeroDistanceM ?? 25;
  const track = 1 - (ctx.trackingError ?? 0);
  const clickEl = dialRadians(rifle.profile.unit, rifle.profile.clickValue, rifle.elevClicks * track);
  const clickWi = dialRadians(rifle.profile.unit, rifle.profile.clickValue, rifle.windClicks * track);
  const poiMoa = (rifle.profile.suppressorPoiMoa ?? 0) - (rifle.zeroDistanceM ? rifle.zeroPoiMoa : 0);
  const poi = (poiMoa * Math.PI) / (180 * 60);
  const baseMoa = rifle.profile.baseCantMoa ?? 0;
  const baseRad = rifle.zeroDistanceM ? 0 : dialRadians("MOA", 1, baseMoa);
  const { bulletWeightGr, diameterIn, twistIn } = rifle.profile;
  const wind = ctx.wind ? windComponents(ctx.wind) : { headMps: 0, crossMps: 0 };

  const load = loadFromProfile(rifle.profile);
  const muzzleMps = load.muzzleVelocityMps + (ctx.velocityDeltaMps ?? 0);
  const bullet = { weightGr: bulletWeightGr, diameterIn, twistIn, muzzleMps };
  const jump = ctx.windJump ? windJumpRad(bullet, ctx.windAt ? ctx.windAt(0).z : wind.crossMps) : 0;
  const solved: ZeroedShot = {
    load: { ...load, muzzleVelocityMps: muzzleMps },
    sightHeightM: inchesToMeters(rifle.profile.sightHeightIn),
    zeroRangeM: zeroM,
    dialElevationRad: clickEl + rifle.boreElevRad + poi + baseRad + dialRadians("MOA", 1, rifle.elevBacklashMoa) + jump,
    dialWindageRad: clickWi + rifle.boreWindRad + dialRadians("MOA", 1, rifle.windBacklashMoa),
    windMps: { x: -wind.headMps, y: 0, z: wind.crossMps },
    windAt: ctx.windAt,
    earth: ctx.earth,
    slopeRad: ctx.slopeRad,
    cantRad: (rifle.cantDeg * Math.PI) / 180,
    atmosphere: ctx.atmosphere ?? ICAO_SEA_LEVEL,
    zeroAtmosphere: rifle.zeroDistanceM ? ctx.zeroAtmosphere : undefined,
  };
  const hit = impactFromZero(solved, distanceM);
  const spin = ctx.spinDrift ? spinDriftM(bullet, hit.timeS) : 0;

  const barrel = ctx.barrel ? barrelEffect(ctx.barrel, distanceM, ctx.now ?? Date.now(), buildOf(rifle.profile)) : null;
  const rifleDisp = sampleDispersionM(
    distanceM,
    { rifleMoa: 0.28 + (barrel?.extraMoa ?? 0) + (ctx.looseMount ? 1.4 : 0), shooterMoa: 0 },
    rng,
  );
  const support = ctx.shooter && ctx.support ? supportFactor(ctx.shooter.position, ctx.support, ctx.loadout) : 1;
  const loadMoa = ctx.loadout ? loadSpreadMoa(ctx.loadout) : 0;
  const shooter = ctx.aimM
    ? triggerJerkM(distanceM, ctx.triggerQuality ?? 0.8, rng)
    : ctx.shooter
      ? shooterOffsetM(ctx.shooter, distanceM, ctx.triggerQuality ?? 0.8, support, rng)
      : { xM: 0, yM: 0, explainMoa: 0 };
  const paraShift = parallaxShiftM(distanceM, rifle.parallaxM, ctx.eyeOffsetM ?? 0);

  const y = hit.yM + rifleDisp.yM + shooter.yM + (barrel?.yM ?? 0) + paraShift.yM;
  const x = hit.zM + spin + rifleDisp.xM + shooter.xM + (barrel?.xM ?? 0) + paraShift.xM;

  settleTurret(rifle);
  const mirage = ctx.mirageMoa
    ? sampleDispersionM(distanceM, { rifleMoa: 0, shooterMoa: ctx.mirageMoa }, rng)
    : { xM: 0, yM: 0 };
  const loadSkip = loadMoa
    ? sampleDispersionM(distanceM, { rifleMoa: 0, shooterMoa: loadMoa }, rng)
    : { xM: 0, yM: 0 };
  const paraErr = Math.abs(rifle.parallaxM - distanceM) / Math.max(distanceM, 1);
  const para =
    paraErr > 0.15
      ? sampleDispersionM(distanceM, { rifleMoa: 0, shooterMoa: 0.35 * paraErr }, rng)
      : { xM: 0, yM: 0 };

  return {
    xM: (ctx.aimM?.xM ?? 0) + x + para.xM + mirage.xM + loadSkip.xM * 0.35,
    yM: (ctx.aimM?.yM ?? 0) + y + para.yM + mirage.yM + loadSkip.yM,
    shooterMoa: Math.hypot(shooter.explainMoa, ctx.swayMoa ?? 0),
    cold: barrel?.cold ?? false,
    timeS: hit.timeS,
    parts: {
      rifle: { xM: rifleDisp.xM + loadSkip.xM * 0.35, yM: rifleDisp.yM + loadSkip.yM },
      shooter: { xM: (ctx.aimM?.xM ?? 0) + shooter.xM, yM: (ctx.aimM?.yM ?? 0) + shooter.yM },
    },
    solved,
  };
}

export function saveMechanicalZero(rifle: LiveRifle, distanceM: number): void {
  rifle.zeroDistanceM = distanceM;
  rifle.boreElevRad = 0;
  rifle.boreWindRad = 0;
  rifle.elevClicks = 0;
  rifle.windClicks = 0;
  rifle.undoElev = 0;
  rifle.undoWind = 0;
  rifle.zeroPoiMoa = rifle.profile.suppressorPoiMoa ?? 0;
  rifle.lastElevDir = 0;
  rifle.lastWindDir = 0;
  rifle.elevBacklashMoa = 0;
  rifle.windBacklashMoa = 0;
}
