export interface WindState {
  /** m/s, meteorological: direction the wind comes FROM, degrees, 0 = from 12 o'clock / downrange? 
   *  Range convention here: 0 = from the right (3 o'clock), 90 = from behind? 
   *  We store clock hour 1–12 and speed. */
  speedMps: number;
  clock: number;
}

export function windComponents(w: WindState): { headMps: number; crossMps: number } {
  // Clock: 12 = headwind from the target, 6 = tailwind, 3 = from the right, 9 = from the left.
  const ang = ((w.clock % 12) / 12) * Math.PI * 2;
  // 3 o'clock -> cross from right, pushes bullet left? Wind FROM the right pushes the bullet left.
  // Solver +z is wind that pushes the bullet right, i.e. wind from the left (9 o'clock).
  const fromRight = Math.sin(ang); // 3 o'clock = +1
  const head = Math.cos(ang); // 12 o'clock = +1
  return { headMps: head * w.speedMps, crossMps: -fromRight * w.speedMps };
}

/** Full value at 3 or 9, half at 1–2 / 4–5 / 7–8 / 10–11, none at 12 or 6. */
export function windValue(clock: number): "full" | "half" | "none" {
  const c = ((clock % 12) + 12) % 12;
  if (c === 0 || c === 6) return "none";
  if (c === 3 || c === 9) return "full";
  return "half";
}

export function flagAngleDeg(speedMps: number): number {
  // Rough field rule: about 15° per m/s until the flag flies straight.
  return Math.max(0, Math.min(90, speedMps * 15));
}

export function holdMoa(driftM: number, rangeM: number): number {
  if (rangeM <= 0) return 0;
  return (Math.atan(driftM / rangeM) * 180 * 60) / Math.PI;
}
