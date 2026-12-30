export interface Atmosphere {
  /** Celsius */
  temperatureC: number;
  /** Station pressure, hPa */
  pressureHpa: number;
  /** 0–1 */
  humidity: number;
  altitudeM: number;
}

export const ICAO_SEA_LEVEL: Atmosphere = {
  temperatureC: 15,
  pressureHpa: 1013.25,
  humidity: 0,
  altitudeM: 0,
};

const R_DRY = 287.058;
const R_VAPOR = 461.495;

/** Saturation vapour pressure, hPa (Magnus). */
function satVaporHpa(tempC: number): number {
  return 6.1078 * Math.pow(10, (7.5 * tempC) / (tempC + 237.3));
}

export function airDensity(atm: Atmosphere): number {
  const tK = atm.temperatureC + 273.15;
  const p = atm.pressureHpa * 100;
  const pv = atm.humidity * satVaporHpa(atm.temperatureC) * 100;
  const pd = Math.max(0, p - pv);
  return pd / (R_DRY * tK) + pv / (R_VAPOR * tK);
}

export function speedOfSound(atm: Atmosphere): number {
  const tK = atm.temperatureC + 273.15;
  // Moist air: slightly faster than dry. Use dry-air gamma as the MVP default.
  return Math.sqrt(1.4 * R_DRY * tK);
}
