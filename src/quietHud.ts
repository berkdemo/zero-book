/**
 * Two readings stay on the glass: the wind and the rounds. Everything else shows for two seconds when it changes,
 * when the free mouse moves, or while the keyboard is on it. A touch screen keeps its buttons, they are its keys.
 */

export const GAUGES = ["turret", "zoom", "parallax", "compass", "meters", "bar", "fire"] as const;
export type Gauge = (typeof GAUGES)[number];
export const SHOWN_MS = 2000;

/** What each reading last said and until when it stays. Pure, so a test can run the clock. */
export class GaugeTimes {
  private last = new Map<Gauge, string>();
  private until = new Map<Gauge, number>();
  /** `says`: the reading as text. A first reading stays for its two seconds too. */
  tell(gauge: Gauge, says: string, now: number): void {
    if (this.last.get(gauge) === says) return;
    this.last.set(gauge, says);
    this.show(gauge, now);
  }
  show(gauge: Gauge, now: number): void {
    this.until.set(gauge, now + SHOWN_MS);
  }
  quiet(now: number): Gauge[] {
    return GAUGES.filter((g) => now >= (this.until.get(g) ?? 0));
  }
}

const times = new GaugeTimes();
let shown = "";
const touch = matchMedia("(hover: none), (pointer: coarse)");

/** The free mouse looks for a button: all of them come back. */
export function wakeGauges(): void {
  const now = performance.now();
  for (const g of GAUGES) times.show(g, now);
}

/** Once per picture. `off`: the player wants everything on screen, or is not on the range. */
export function tickGauges(says: Partial<Record<Gauge, string>>, off: boolean): void {
  const now = performance.now();
  for (const [g, text] of Object.entries(says) as [Gauge, string][]) times.tell(g, text, now);
  const next = off || touch.matches ? "" : times.quiet(now).join(" ");
  if (next === shown) return;
  shown = next;
  document.body.dataset.quiet = next;
}
