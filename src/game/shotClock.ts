/**
 * Bullets on their way. The solver has already said where each one lands; this only decides when the
 * player gets to see it. Runs on the game's own clock, so a menu stops the bullet in the air.
 */

import { SHOT_FEEL } from "../data/shotFeel";

/** `slowed` stretches a short flight until the eye can follow it. `real` takes the time it really takes. */
export type FlightPace = "slowed" | "real";
export type PaceChoice = "auto" | FlightPace;

export function paceFor(choice: PaceChoice, at: { kind: "lesson" | "sandbox" | "stage"; distanceM: number }): FlightPace {
  // A course is timed and scored, so it always runs in real time.
  if (at.kind === "stage") return "real";
  if (choice !== "auto") return choice;
  return at.kind === "lesson" || at.distanceM <= SHOT_FEEL.trainingUpToM ? "slowed" : "real";
}

export function shownFlightS(realS: number, pace: FlightPace): number {
  return pace === "slowed" ? Math.max(realS, SHOT_FEEL.minVisualFlight) : realS;
}

export interface Airborne {
  realS: number;
  shownS: number;
  delayS: number;
  elapsed: number;
  pace: FlightPace;
}

/** Seconds of true flight behind the bullet at this moment of the showing. */
export function trueTime(a: Airborne): number {
  return a.shownS > 0 ? a.realS * Math.min(1, Math.max(0, (a.elapsed - a.delayS) / a.shownS)) : a.realS;
}

/** How many times slower than life. 1 is real time. */
export function slowness(a: Airborne): number {
  return a.realS > 0 ? a.shownS / a.realS : 1;
}

export class ShotClock<T> {
  private air: { a: Airborne; what: T; land: (what: T) => void }[] = [];

  fire(realS: number, pace: FlightPace, what: T, land: (what: T) => void): Airborne {
    const a: Airborne = { realS, shownS: shownFlightS(realS, pace), delayS: pace === "slowed" ? SHOT_FEEL.presenterDelay : 0, elapsed: 0, pace };
    this.air.push({ a, what, land });
    return a;
  }

  /** Moves every bullet on and lands those that are there, in the order they arrive. */
  tick(dt: number): void {
    for (const s of this.air) s.a.elapsed += dt;
    const left = (a: Airborne) => a.delayS + a.shownS - a.elapsed;
    const there = this.air.filter((s) => left(s.a) <= 1e-9).sort((p, q) => left(p.a) - left(q.a));
    if (!there.length) return;
    this.air = this.air.filter((s) => !there.includes(s));
    for (const s of there) s.land(s.what);
  }

  get count(): number {
    return this.air.length;
  }

  /** The bullet fired last, for the label beside it. */
  get latest(): { a: Airborne; what: T } | null {
    return this.air.at(-1) ?? null;
  }

  /** The trigger waits for a slowed bullet, never for a real one. */
  get locked(): boolean {
    return this.air.some((s) => s.a.pace === "slowed");
  }

  /** 0 to 1 of the showing, for the ring around the button. */
  get share(): number {
    const a = this.latest?.a;
    return a ? Math.min(1, a.elapsed / (a.delayS + a.shownS)) : 0;
  }

  clear(): void {
    this.air = [];
  }
}

/** "50 m / 0.056 s". Always the true time. */
export function flightLabel(rangeM: number, x: number, t: number, lang: "tr" | "en"): string {
  const s = t.toFixed(rangeM > 300 ? 2 : 3);
  return `${Math.round(x)} m / ${lang === "tr" ? s.replace(".", ",") : s} s`;
}
