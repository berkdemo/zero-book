/** Weight without changing a result: a stop at the hit, a shake that dies down, moves that wind up and overshoot, a lens that opens with speed. */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** One move in three parts: a little the other way, a quick stroke, a tenth too far and back. 0 to 1, starts and ends at rest. */
export function strike(t: number, over = 0.1, back = 0.06): number {
  const k = clamp01(t);
  if (k < 0.2) return -back * smooth(k / 0.2);
  if (k < 0.6) return -back + (1 + over + back) * (1 - (1 - (k - 0.2) / 0.4) ** 3);
  return 1 + over * (1 - smooth((k - 0.6) / 0.4));
}

/** The same without the wind-up, for whatever answers the player's own key. */
export function snap(t: number, over = 0.1): number {
  const k = clamp01(t);
  return k < 0.45 ? (1 + over) * (1 - (1 - k / 0.45) ** 3) : 1 + over * (1 - smooth((k - 0.45) / 0.55));
}

/** Perlin noise along a line, -1 to 1. */
export function perlin(x: number, seed = 0): number {
  const grad = (i: number) => {
    const s = Math.sin((i + seed * 57.31) * 127.1) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const i = Math.floor(x);
  const f = x - i;
  const fade = f * f * f * (f * (f * 6 - 15) + 10);
  return 2 * (grad(i) * f * (1 - fade) + grad(i + 1) * (f - 1) * fade);
}

/** What the camera still feels, 0 to 1. The shake is its square: small knocks stay small, large ones end softly. */
export class Trauma {
  private level = 0;
  add(amount: number): void {
    this.level = clamp01(this.level + amount);
  }
  tick(dt: number, perS = 1): void {
    this.level = Math.max(0, this.level - dt * perS);
  }
  get value(): number {
    return this.level;
  }
  /** Three numbers from -1 to 1, already weighed: turn, tilt, roll. */
  shake(timeS: number): [number, number, number] {
    const k = this.level ** 2;
    return k ? [k * perlin(timeS * 17, 1), k * perlin(timeS * 19, 2), k * perlin(timeS * 15, 3)] : [0, 0, 0];
  }
}

export type Weight = "light" | "normal" | "heavy";

/** The picture of shooter and target stands still for a few sixtieths of a second. Dust and sound go on. */
export class HitStop {
  private until = 0;
  private from = 0;
  /** Pictures at 60 a second. Nothing for a miss. */
  hit(frames: number, nowS: number): void {
    this.from = nowS;
    this.until = nowS + frames / 60;
  }
  holds(nowS: number): boolean {
    // The clock can start again with a new range.
    return nowS < this.until && nowS >= this.from;
  }
  /** How the struck thing trembles meanwhile, in pixels to the side. */
  tremble(nowS: number, px: number): number {
    return this.holds(nowS) ? (Math.floor((nowS - this.from) * 60) % 2 ? -px : px) : 0;
  }
}

/** Opens from the still field to the fast one and closes again, most of the way within `seconds`. */
export function easeLens(now: number, goal: number, dt: number, seconds: number): number {
  const next = now + (goal - now) * (1 - Math.exp((-3 * dt) / seconds));
  return Math.abs(goal - next) < 0.02 ? goal : next;
}
