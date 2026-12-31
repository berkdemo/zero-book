export const YD_TO_M = 0.9144;
export const IN_TO_M = 0.0254;
export const FT_TO_M = 0.3048;
export const GR_TO_KG = 0.00006479891;
export const FPS_TO_MPS = 0.3048;
export const MPH_TO_MPS = 0.44704;

export function yardsToMeters(yd: number): number {
  return yd * YD_TO_M;
}
export function metersToYards(m: number): number {
  return m / YD_TO_M;
}
export function inchesToMeters(inches: number): number {
  return inches * IN_TO_M;
}
export function metersToInches(m: number): number {
  return m / IN_TO_M;
}
export function metersToCm(m: number): number {
  return m * 100;
}
export function fpsToMps(fps: number): number {
  return fps * FPS_TO_MPS;
}
export function mpsToFps(mps: number): number {
  return mps / FPS_TO_MPS;
}
export function grainsToKg(gr: number): number {
  return gr * GR_TO_KG;
}

/** True minute of angle: 1 MOA = 1.04719755 in at 100 yd. */
export const INCHES_PER_MOA_AT_100YD = (100 * 36 * Math.PI) / (180 * 60);

export function moaToRadians(moa: number): number {
  return (moa * Math.PI) / (180 * 60);
}
export function mradToRadians(mrad: number): number {
  return mrad / 1000;
}
export function radiansToMoa(rad: number): number {
  return (rad * 180 * 60) / Math.PI;
}
export function radiansToMrad(rad: number): number {
  return rad * 1000;
}

export function clickRadians(unit: "MOA" | "MRAD", clickValue: number): number {
  return unit === "MOA" ? moaToRadians(clickValue) : mradToRadians(clickValue);
}

/** Linear size of one click at a given range, metres. */
export function clickSizeM(unit: "MOA" | "MRAD", clickValue: number, rangeM: number): number {
  return Math.tan(clickRadians(unit, clickValue)) * rangeM;
}

export function offsetToMoa(offsetM: number, rangeM: number): number {
  if (rangeM <= 0) return 0;
  return radiansToMoa(Math.atan(offsetM / rangeM));
}
export function offsetToMrad(offsetM: number, rangeM: number): number {
  if (rangeM <= 0) return 0;
  return radiansToMrad(Math.atan(offsetM / rangeM));
}

export type UnitSystem = "us" | "metric";

export function formatRange(yards: number, units: UnitSystem): string {
  if (units === "us") return `${Math.round(yards)} yd`;
  return `${Math.round(yardsToMeters(yards))} m`;
}

export function formatLengthInches(inches: number, units: UnitSystem, digits = 1): string {
  if (units === "us") return `${plainFixed(inches, digits)} in`;
  return `${plainFixed(inches * 2.54, digits)} cm`;
}

export function formatAngle(moa: number, unit: "MOA" | "MRAD", digits = 2): string {
  if (unit === "MOA") return `${moa.toFixed(digits)} MOA`;
  const mrad = moa * (Math.PI / (180 * 60)) * 1000;
  return `${mrad.toFixed(digits)} MRAD`;
}

/** Lane labels: stored as yards, shown with metric equivalent. */
export const LANES_M = [25, 50, 100, 200, 300] as const;
export const LANES_YD = [25, 50, 100, 200, 300] as const;

export function lanesFor(units: UnitSystem): number[] {
  return units === "metric" ? [...LANES_M] : LANES_YD.map(yardsToMeters);
}

export function formatRangeM(rangeM: number, units: UnitSystem): string {
  if (units === "metric") return `${Math.round(rangeM)} m`;
  return `${Math.round(metersToYards(rangeM))} yd`;
}

function plainFixed(value: number, digits: number): string {
  const rounded = Number(value.toFixed(digits));
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(digits);
}

/** The decimal mark on screen. The language sets it. */
let mark = ".";
export function setDecimalMark(m: "." | ","): void {
  mark = m;
}

export function formatLengthM(metres: number, units: UnitSystem, digits = 1): string {
  if (units === "metric") return `${plainFixed(metres * 100, digits).replace(".", mark)} cm`;
  return `${plainFixed(metersToInches(metres), digits).replace(".", mark)} in`;
}

export function laneMetricLabel(yd: number): string {
  const m = Math.round(yardsToMeters(yd));
  return `${yd} yd · ${m} m`;
}
