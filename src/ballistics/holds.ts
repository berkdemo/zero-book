/** The same correction said three ways: dialled, held, and what whole clicks leave over. Engine-independent. */
import type { Atmosphere } from "./atmosphere";
import { clickRadians } from "./units";

/** Where to hold, as an angle in the scope's own unit, when nothing is dialled. Plus is up and right. */
export function holdover(offset: { xM: number; yM: number }, unit: "MOA" | "MRAD", rangeM: number): { up: number; right: number } {
  const one = clickRadians(unit, 1);
  const angle = (m: number) => Math.atan2(-m, rangeM) / one || 0;
  return { up: angle(offset.yM), right: angle(offset.xM) };
}

/** What whole clicks cannot take away, metres at that range. Plus is high and right. */
export function leftover(offset: { xM: number; yM: number }, clicks: { up: number; right: number }, unit: "MOA" | "MRAD", clickValue: number, rangeM: number): { xM: number; yM: number } {
  const size = Math.tan(clickRadians(unit, clickValue)) * rangeM;
  return { xM: offset.xM + clicks.right * size, yM: offset.yM + clicks.up * size };
}

/** How far the bullet has fallen under the line of the bore. `zeroAngleRad` is the bore's angle to the line of sight. */
export function fromBoreM(yM: number, sightHeightM: number, zeroAngleRad: number, rangeM: number): number {
  return yM - (Math.tan(zeroAngleRad) * rangeM - sightHeightM);
}

/**
 * Pressure as an airport or a phone gives it: taken down to sea level with the standard lapse of 6.5 °C a kilometre.
 * The solver never uses it. It wants what a gauge reads on the spot.
 */
export function seaLevelHpa(air: Atmosphere): number {
  const fall = 0.0065 * air.altitudeM;
  return air.pressureHpa * (1 - fall / (air.temperatureC + fall + 273.15)) ** -5.257;
}

