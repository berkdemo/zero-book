/** Cartridge lots. Each box has its own number, and the number alone decides how far its speed is off. */
import { bell, seeded } from "./dispersion";

/** One standard deviation between lots, m/s. Approximate: makers do not print it. */
export const LOT_SD_MPS = 6;

/** What warm or cold powder does to the speed, m/s for a degree. Approximate unless measured. */
export const POWDER_MPS_PER_C = 0.75;

export const newLot = (rng: () => number = Math.random): number => 10000 + Math.floor(rng() * 90000);

/** Whole m/s, and the same every time for the same lot. */
export function lotVelocityMps(lot: number): number {
  // The first numbers of near seeds are alike, so they are stirred first.
  return Math.round(bell(seeded(lot * 7919 + 13)) * LOT_SD_MPS);
}
