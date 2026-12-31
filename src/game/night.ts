/** Moon, lamp and sensor: how much of the target there is to see at night. */
import type { NightDevice } from "../data/night";

export type MoonChoice = "today" | "new" | "quarter" | "full";

const SYNODIC = 29.530588853;
/** A new moon: 2000-01-06 18:14 UTC. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14) / 86400000;

/** Age in the cycle, 0 new, 0.5 full. Good to about half a day. */
export function moonPhase(date: Date): number {
  const turns = (date.getTime() / 86400000 - NEW_MOON) / SYNODIC;
  return turns - Math.floor(turns);
}

/** Lit share of the disc. */
export const moonLit = (phase: number): number => (1 - Math.cos(phase * 2 * Math.PI)) / 2;

export const moonShare = (choice: MoonChoice, date = new Date()): number => (choice === "new" ? 0 : choice === "quarter" ? 0.5 : choice === "full" ? 1 : moonLit(moonPhase(date)));

/** Light on the ground, lux. A half moon gives about a tenth of a full one, not half. */
export const moonLux = (lit: number): number => 0.002 + 0.25 * lit ** 3.2;

export const lampLux = (candela: number, distanceM: number): number => candela / distanceM ** 2;

/** Sensor pixels across something of this size. Digital zoom adds none. */
export function pixelsOn(device: NightDevice, sizeM: number, distanceM: number): number | null {
  if (device.pitchUm === null) return null;
  return sizeM / ((distanceM * device.pitchUm) / 1000 / device.focalMm);
}

/** Johnson's criteria: 1, 4 and 6.4 line pairs across the target. A pair needs two pixels. */
export function johnson(pixels: number): "nothing" | "something" | "kind" | "certain" {
  return pixels < 2 ? "nothing" : pixels < 8 ? "something" : pixels < 12.8 ? "kind" : "certain";
}

/** Sensor rows left in the round picture at this magnification. */
export const rowsShown = (device: NightDevice, mag: number): number => device.sensor[1] / Math.max(1, mag / device.mag[0]);
