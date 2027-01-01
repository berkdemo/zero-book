/** Putting a scope on: where the rings sit, how far the eye is, whether the cross stands straight. */

/** Lengths along the tube in mm, counted from the front lens. */
export interface Tube {
  long: number;
  /** Straight tube in front of the turrets and behind them: from, to. */
  front: [number, number];
  back: [number, number];
}

export interface Pose {
  front: number;
  back: number;
  /** Eye to the rear lens, mm. */
  eye: number;
  /** Lean of the cross against a plumb line, degrees. */
  roll: number;
}

const RING_MM = 18;
/** About what hunting scopes of this size give. The maker's sheet has the real figure of each scope. */
export const EYE_MM = 90;
const EYE_ROOM_MM = 8;
/** Less than this nobody sees against a string. */
const LEVEL_DEG = 0.5;
/** Rings closer than this hold the tube badly. */
const APART_MM = 70;

/** The tube as `render/kitModel.ts` draws it. */
export function tubeOf(magMax: number): Tube {
  const long = Math.min(400, 240 + magMax * 5.5);
  return { long, front: [long * 0.25, long * 0.43], back: [long * 0.56, long * 0.74] };
}

/** Rings in the middle of their free tube, as the kit is drawn. */
export const seatOf = (t: Tube): Pick<Pose, "front" | "back"> => ({ front: t.long * 0.33, back: t.long * 0.66 });

export type Fault = "front" | "back" | "apart" | "close" | "far" | "lean";

export function faultsOf(p: Pose, t: Tube): Fault[] {
  const clear = (at: number, [from, to]: [number, number]) => at - RING_MM / 2 >= from && at + RING_MM / 2 <= to;
  return [
    ...(clear(p.front, t.front) ? [] : ["front" as const]),
    ...(clear(p.back, t.back) ? [] : ["back" as const]),
    ...(p.back - p.front >= APART_MM ? [] : ["apart" as const]),
    ...(p.eye < EYE_MM - EYE_ROOM_MM ? ["close" as const] : p.eye > EYE_MM + EYE_ROOM_MM ? ["far" as const] : []),
    ...(Math.abs(p.roll) <= LEVEL_DEG ? [] : ["lean" as const]),
  ];
}

/** How much of the picture the eye gets, 0 to 1. Away from the right place a black ring closes in. */
export const pictureShare = (eye: number): number => Math.max(0.3, 1 - Math.max(0, Math.abs(eye - EYE_MM) - EYE_ROOM_MM) / 55);

/** Turning the turret up by this much on a leaning cross also moves the shot sideways by: */
export const sideways = (up: number, rollDeg: number): number => up * Math.sin((rollDeg * Math.PI) / 180);
