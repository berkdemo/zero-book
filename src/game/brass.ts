/**
 * The spent case: thrown out to the right, bounces on the bench and on the ground, and rolls to rest.
 * Plain numbers in the frame of the bench: x right, y up, z toward the shooter, metres and seconds.
 */

export interface Board { x0: number; x1: number; z0: number; z1: number; topM: number }

export interface Case {
  at: [number, number, number];
  move: [number, number, number];
  /** Turn about the upright axis and tumble end over end, radians, with their speeds. */
  yaw: number;
  tumble: number;
  yawSpeed: number;
  tumbleSpeed: number;
  lengthM: number;
  radiusM: number;
  rests: boolean;
}

/** Length and head radius of the empty case, metres, from the SAAMI and C.I.P. drawings. */
const CASES: Record<string, [number, number]> = {
  ".223 Rem / 5.56": [0.0447, 0.0048],
  ".308 Win": [0.0512, 0.006],
  "6.5 Creedmoor": [0.0488, 0.006],
  ".300 Win Mag": [0.0665, 0.0068],
  ".338 Lapua": [0.0693, 0.0075],
  ".50 BMG": [0.0991, 0.0102],
  ".22 LR": [0.0156, 0.0035],
};

export function throwCase(caliber: string, port: [number, number, number], manual: boolean, luck: () => number): Case {
  const [lengthM, radiusM] = CASES[caliber] ?? CASES[".223 Rem / 5.56"];
  const wide = (v: number) => (luck() - 0.5) * 2 * v;
  // A gas gun flings it, a hand on the bolt drops it beside the rifle.
  const force = manual ? 0.55 : 1;
  return {
    at: [...port],
    move: [(2.5 + wide(0.5)) * force, (1.5 + wide(0.35)) * force, (0.55 + wide(0.5)) * force],
    yaw: wide(0.5),
    tumble: 0,
    yawSpeed: wide(9),
    tumbleSpeed: 16 + wide(9),
    lengthM,
    radiusM,
    rests: false,
  };
}

/** Moves one case on. Steps are cut to 8 ms, so a slow picture cannot drop it through the board. */
export function moveCase(c: Case, dt: number, board: Board | null, groundM: number): void {
  for (let left = Math.min(dt, 0.2); left > 0 && !c.rests; left -= 0.008) {
    const h = Math.min(left, 0.008);
    const above = board && c.at[0] > board.x0 && c.at[0] < board.x1 && c.at[2] > board.z0 && c.at[2] < board.z1 && c.at[1] > board.topM - 0.03;
    const floor = (above ? board!.topM : groundM) + c.radiusM;
    c.move[1] -= 9.81 * h;
    for (let i = 0; i < 3; i++) c.at[i] += c.move[i] * h;
    c.yaw += c.yawSpeed * h;
    c.tumble += c.tumbleSpeed * h;
    if (c.at[1] > floor) continue;
    c.at[1] = floor;
    const hit = -c.move[1];
    if (hit > 0.25) {
      // Wood gives brass a good part of its speed back, gravel swallows most of it.
      c.move[1] = hit * (above ? 0.42 : 0.2);
      const keep = above ? 0.72 : 0.35;
      c.move[0] *= keep;
      c.move[2] *= keep;
      c.yawSpeed = c.yawSpeed * 0.6 + c.move[0] * 4;
      c.tumbleSpeed *= 0.35;
      continue;
    }
    // Lying on its side it rolls out, slower on the ground.
    c.move[1] = 0;
    c.tumbleSpeed = 0;
    c.tumble = Math.round(c.tumble / Math.PI) * Math.PI;
    const drag = Math.exp(-h * (above ? 3 : 14));
    c.move[0] *= drag;
    c.move[2] *= drag;
    c.yawSpeed *= drag;
    if (Math.hypot(c.move[0], c.move[2]) < 0.02) c.rests = true;
  }
}
