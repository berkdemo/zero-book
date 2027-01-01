/** Free practice from noon to dusk. The time counts only while the range is open and not paused. */
import type { RangeMap } from "../data/maps";

/** Minutes a player may choose for the way from noon to dusk. 0 keeps the hour where it is. */
export const DUSK_MINUTES = [0, 5, 15, 30] as const;
export type DuskMinutes = (typeof DUSK_MINUTES)[number];

export class Daylight {
  private passedS = 0;

  restart(): void {
    this.passedS = 0;
  }

  tick(dt: number): void {
    this.passedS += Math.min(1, Math.max(0, dt));
  }

  /** 0 at noon, 1 at dusk. Undefined when the day stands still. */
  share(minutes: number): number | undefined {
    return minutes > 0 ? Math.min(1, this.passedS / (minutes * 60)) : undefined;
  }
}

/** Air cools on the way from noon to evening. */
export function airOnTheWay(map: Pick<RangeMap, "temperatureC">, share: number): number {
  const [, noon, evening] = map.temperatureC;
  return Math.round((noon + (evening - noon) * share) * 10) / 10;
}
