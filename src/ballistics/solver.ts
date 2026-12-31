/**
 * Engine-independent point-mass trajectory solver.
 * Coordinates: x downrange, y up, z right. Line of sight is y = 0.
 * The bore starts at y = −sightHeight.
 */

import { airDensity, ICAO_SEA_LEVEL, speedOfSound, type Atmosphere } from "./atmosphere";
import { BC_LB_IN2_TO_KG_M2, dragCoefficient, type DragModel } from "./dragTables";
import { clickRadians, inchesToMeters, yardsToMeters } from "./units";

export interface LoadSpec {
  muzzleVelocityMps: number;
  bc: number;
  dragModel: DragModel;
  /** Optional; BC already carries sectional density. Kept for energy later. */
  massKg?: number;
  diameterM?: number;
}

export interface ShotConditions {
  load: LoadSpec;
  sightHeightM: number;
  /** Launch elevation above the line of sight, radians. */
  elevationRad: number;
  /** Launch azimuth, + right, radians. */
  windageRad: number;
  atmosphere?: Atmosphere;
  /** Wind, m/s. +z is wind from the left (pushes bullet right). */
  windMps?: { x: number; y: number; z: number };
  /** Wind that changes along the way, by metres downrange. Replaces windMps. */
  windAt?: (xM: number) => { x: number; y: number; z: number };
  /** Where on Earth and which way the shot goes. Left out, the Earth stands still. */
  earth?: Earth;
  /** Line of sight above level, radians. Uphill is positive. Ranges stay measured along the line of sight. */
  slopeRad?: number;
  maxRangeM: number;
  dt?: number;
}

export interface Earth {
  latitudeDeg: number;
  /** Direction of fire, clockwise from north. */
  headingDeg: number;
}

const EARTH_RATE = 7.292115e-5;

/** The Earth's turn in the range frame: downrange, up, right. */
function earthSpin(earth: Earth): { x: number; y: number; z: number } {
  const lat = (earth.latitudeDeg * Math.PI) / 180;
  const az = (earth.headingDeg * Math.PI) / 180;
  return { x: EARTH_RATE * Math.cos(lat) * Math.cos(az), y: EARTH_RATE * Math.sin(lat), z: -EARTH_RATE * Math.cos(lat) * Math.sin(az) };
}

export interface TrajectorySample {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
}

export interface TrajectoryResult {
  samples: TrajectorySample[];
  zeroAngleRad: number;
}

export interface Impact {
  rangeM: number;
  /** Height relative to line of sight, metres. + high. */
  yM: number;
  /** Lateral, metres. + right. */
  zM: number;
  timeS: number;
  speedMps: number;
}

const G = 9.80665;

function accel(
  vx: number,
  vy: number,
  vz: number,
  wind: { x: number; y: number; z: number },
  rho: number,
  sos: number,
  bcSi: number,
  model: DragModel,
  spin: { x: number; y: number; z: number } | null,
  gx: number,
  gy: number,
): { ax: number; ay: number; az: number } {
  const vrx = vx - wind.x;
  const vry = vy - wind.y;
  const vrz = vz - wind.z;
  const vRel = Math.hypot(vrx, vry, vrz);
  if (vRel < 1e-6) return { ax: gx, ay: gy, az: 0 };
  const mach = vRel / sos;
  const cd = dragCoefficient(model, mach);
  // US BC uses sectional density m/d², not m/A, so the factor is π/8 rather than 1/2.
  const drag = ((Math.PI / 8) * rho * vRel * cd) / bcSi;
  if (!spin) return { ax: -drag * vrx + gx, ay: -drag * vry + gy, az: -drag * vrz };
  return {
    ax: -drag * vrx + gx - 2 * (spin.y * vz - spin.z * vy),
    ay: -drag * vry + gy - 2 * (spin.z * vx - spin.x * vz),
    az: -drag * vrz - 2 * (spin.x * vy - spin.y * vx),
  };
}

export function integrate(cond: ShotConditions): TrajectorySample[] {
  const atm = cond.atmosphere ?? ICAO_SEA_LEVEL;
  const rho = airDensity(atm);
  const sos = speedOfSound(atm);
  const bcSi = cond.load.bc * BC_LB_IN2_TO_KG_M2;
  let wind = cond.windMps ?? { x: 0, y: 0, z: 0 };
  const spin = cond.earth ? earthSpin(cond.earth) : null;
  const slope = cond.slopeRad ?? 0;
  const gx = slope ? -G * Math.sin(slope) : 0;
  const gy = -G * Math.cos(slope);
  const dt = cond.dt ?? 0.0004;
  const v0 = cond.load.muzzleVelocityMps;
  const ce = Math.cos(cond.elevationRad);
  const se = Math.sin(cond.elevationRad);
  const cw = Math.cos(cond.windageRad);
  const sw = Math.sin(cond.windageRad);

  let t = 0;
  let x = 0;
  let y = -cond.sightHeightM;
  let z = 0;
  let vx = v0 * ce * cw;
  let vy = v0 * se;
  let vz = v0 * ce * sw;

  const samples: TrajectorySample[] = [
    { t, x, y, z, vx, vy, vz, speed: v0 },
  ];

  const maxT = 8;
  while (x < cond.maxRangeM && t < maxT && vx > 30) {
    if (cond.windAt) wind = cond.windAt(x);
    const k1 = accel(vx, vy, vz, wind, rho, sos, bcSi, cond.load.dragModel, spin, gx, gy);

    const vx2 = vx + k1.ax * dt * 0.5;
    const vy2 = vy + k1.ay * dt * 0.5;
    const vz2 = vz + k1.az * dt * 0.5;
    const k2 = accel(vx2, vy2, vz2, wind, rho, sos, bcSi, cond.load.dragModel, spin, gx, gy);

    const vx3 = vx + k2.ax * dt * 0.5;
    const vy3 = vy + k2.ay * dt * 0.5;
    const vz3 = vz + k2.az * dt * 0.5;
    const k3 = accel(vx3, vy3, vz3, wind, rho, sos, bcSi, cond.load.dragModel, spin, gx, gy);

    const vx4 = vx + k3.ax * dt;
    const vy4 = vy + k3.ay * dt;
    const vz4 = vz + k3.az * dt;
    const k4 = accel(vx4, vy4, vz4, wind, rho, sos, bcSi, cond.load.dragModel, spin, gx, gy);

    x += (dt / 6) * (vx + 2 * vx2 + 2 * vx3 + vx4);
    y += (dt / 6) * (vy + 2 * vy2 + 2 * vy3 + vy4);
    z += (dt / 6) * (vz + 2 * vz2 + 2 * vz3 + vz4);
    vx += (dt / 6) * (k1.ax + 2 * k2.ax + 2 * k3.ax + k4.ax);
    vy += (dt / 6) * (k1.ay + 2 * k2.ay + 2 * k3.ay + k4.ay);
    vz += (dt / 6) * (k1.az + 2 * k2.az + 2 * k3.az + k4.az);
    t += dt;

    samples.push({ t, x, y, z, vx, vy, vz, speed: Math.hypot(vx, vy, vz) });
  }
  return samples;
}

export function sampleAtRange(samples: TrajectorySample[], rangeM: number): TrajectorySample {
  if (rangeM <= 0) return samples[0];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    if (b.x >= rangeM) {
      const span = b.x - a.x;
      const u = span > 1e-9 ? (rangeM - a.x) / span : 0;
      return {
        t: a.t + (b.t - a.t) * u,
        x: rangeM,
        y: a.y + (b.y - a.y) * u,
        z: a.z + (b.z - a.z) * u,
        vx: a.vx + (b.vx - a.vx) * u,
        vy: a.vy + (b.vy - a.vy) * u,
        vz: a.vz + (b.vz - a.vz) * u,
        speed: a.speed + (b.speed - a.speed) * u,
      };
    }
  }
  return samples[samples.length - 1];
}

export function impactAt(cond: ShotConditions, rangeM: number): Impact {
  const samples = integrate({ ...cond, maxRangeM: Math.max(cond.maxRangeM, rangeM + 1) });
  const s = sampleAtRange(samples, rangeM);
  return { rangeM, yM: s.y, zM: s.z, timeS: s.t, speedMps: s.speed };
}

/** Find launch elevation so the path crosses the line of sight at zeroRangeM. */
export function solveZeroAngle(
  load: LoadSpec,
  sightHeightM: number,
  zeroRangeM: number,
  atmosphere: Atmosphere = ICAO_SEA_LEVEL,
): number {
  let lo = -0.01;
  let hi = 0.05;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    const hit = impactAt(
      {
        load,
        sightHeightM,
        elevationRad: mid,
        windageRad: 0,
        atmosphere,
        maxRangeM: zeroRangeM + 2,
      },
      zeroRangeM,
    );
    if (hit.yM > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export interface ZeroedShot {
  load: LoadSpec;
  sightHeightM: number;
  zeroRangeM: number;
  /** Extra elevation from the turrets, radians. */
  dialElevationRad?: number;
  dialWindageRad?: number;
  atmosphere?: Atmosphere;
  windMps?: { x: number; y: number; z: number };
  windAt?: ShotConditions["windAt"];
  earth?: Earth;
  slopeRad?: number;
  /** Air on the day the rifle was zeroed. Left out, it was zeroed in the air of this shot. */
  zeroAtmosphere?: Atmosphere;
}

export function impactFromZero(shot: ZeroedShot, rangeM: number): Impact {
  const atm = shot.atmosphere ?? ICAO_SEA_LEVEL;
  const zero = solveZeroAngle(shot.load, shot.sightHeightM, shot.zeroRangeM, shot.zeroAtmosphere ?? atm);
  return impactAt(
    {
      load: shot.load,
      sightHeightM: shot.sightHeightM,
      elevationRad: zero + (shot.dialElevationRad ?? 0),
      windageRad: shot.dialWindageRad ?? 0,
      atmosphere: atm,
      windMps: shot.windMps,
      windAt: shot.windAt,
      earth: shot.earth,
      slopeRad: shot.slopeRad,
      maxRangeM: rangeM + 2,
    },
    rangeM,
  );
}

export function trajectoryFromZero(shot: ZeroedShot, maxRangeM: number): {
  zeroAngleRad: number;
  samples: TrajectorySample[];
} {
  const atm = shot.atmosphere ?? ICAO_SEA_LEVEL;
  const zero = solveZeroAngle(shot.load, shot.sightHeightM, shot.zeroRangeM, shot.zeroAtmosphere ?? atm);
  const samples = integrate({
    load: shot.load,
    sightHeightM: shot.sightHeightM,
    elevationRad: zero + (shot.dialElevationRad ?? 0),
    windageRad: shot.dialWindageRad ?? 0,
    atmosphere: atm,
    windMps: shot.windMps,
    windAt: shot.windAt,
    earth: shot.earth,
    slopeRad: shot.slopeRad,
    maxRangeM,
    dt: 0.0008,
  });
  return { zeroAngleRad: zero, samples };
}

/** Height of the path vs LOS at each range, for the lesson-7 diagram. */
export function pathVsLos(
  shot: ZeroedShot,
  rangesM: number[],
): { rangeM: number; yM: number }[] {
  const max = Math.max(...rangesM, shot.zeroRangeM) + 2;
  const { samples } = trajectoryFromZero(shot, max);
  return rangesM.map((rangeM) => ({ rangeM, yM: sampleAtRange(samples, rangeM).y }));
}

export function defaultLoad308(): LoadSpec {
  return {
    muzzleVelocityMps: 790,
    bc: 0.243,
    dragModel: "G7",
    massKg: 0.01134,
    diameterM: 0.00782,
  };
}

export function sightHeightDefaultM(): number {
  return inchesToMeters(1.75);
}

export function dialRadians(
  unit: "MOA" | "MRAD",
  clickValue: number,
  clicks: number,
): number {
  return clicks * clickRadians(unit, clickValue);
}

export { yardsToMeters };
