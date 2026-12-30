import type { RingSpec } from "../data/targets";

export interface RingCall {
  /** 0 means off the scoring rings. */
  value: number;
  clock: number;
  radiusM: number;
}

/** Clock hour of a point. 12 is high, 3 is right, 9 is left. */
export function clockHour(xM: number, yM: number): number {
  if (Math.hypot(xM, yM) < 1e-6) return 12;
  const deg = (Math.atan2(xM, yM) * 180) / Math.PI;
  const hour = Math.round(((deg + 360) % 360) / 30);
  return hour === 0 ? 12 : hour;
}

/**
 * Inward gauge: the shot takes the higher ring if the hole cuts that ring's line.
 * Rings must be ordered from the 10 outward.
 */
export function scoreRing(xM: number, yM: number, rings: RingSpec[], holeRadiusM: number): RingCall {
  const radiusM = Math.hypot(xM, yM);
  const clock = clockHour(xM, yM);
  for (const ring of rings) {
    if (radiusM - holeRadiusM <= ring.diameterM / 2) return { value: ring.value, clock, radiusM };
  }
  return { value: 0, clock, radiusM };
}
