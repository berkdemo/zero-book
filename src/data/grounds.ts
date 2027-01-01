/**
 * What is built around the firing line of each range, as plain data for any engine: shed, rack, mats, drains, paths.
 * Metres. x right, y up, z toward the car park; the targets lie on -z and the player's bench stands at 0, 0.
 */

/** x from, x to, z from, z to. */
export type Plot = [number, number, number, number];

export interface Ground {
  /** Benches from the left; 0 is the player's. The plate shows lane + 3. */
  benches: number[];
  /** Concrete and gravel under the benches: x from, x to. */
  pad: [number, number];
  /** Posts of the roof, between the lanes so that none stands before a muzzle. */
  posts?: number[];
  /** Boarded panels between the lanes: x of each. */
  dividers?: number[];
  /** Boarded half wall behind the line: x from, x to. The gap is the way in. */
  rearWall?: [number, number][];
  /** Lamp over every bench, lit at dusk. */
  lamps?: boolean;
  shed?: { x: number; z: number; turnDeg: number };
  /** Steel rack with spare faces and plates. */
  rack?: { x: number; z: number; turnDeg: number };
  /** Shot-out backers and empty frames, leaning in a row. */
  spares?: { x: number; z: number; turnDeg: number; backers: number; frames: number };
  /** Mats for shooting prone. Each has a stand of its own at every distance of the range. */
  mats?: number[];
  /** Covered channels: from x, z to x, z. */
  drains?: [number, number, number, number][];
  /** Loose gravel with a soft edge. */
  gravel?: Plot[];
  clubhouse?: { x: number; z: number; w: number; d: number };
  /** Wet ground and the boards laid over it, along one line of points. */
  duckboards?: [number, number][][];
  /** Trodden snow: footprints or the two ruts of a sledge. */
  tracks?: { kind: "feet" | "sledge"; points: [number, number][] }[];
  /** Things to rest a rifle on at other places of the line. */
  props?: { kind: "barricade" | "roof" | "rocks" | "trap" | "spools"; x: number; z: number; turnDeg: number }[];
  /** Nothing grows here. */
  bare: Plot[];
  /** Nothing taller than grass stands here. */
  open: Plot[];
  /** A bench with the things of somebody who keeps notes. */
  notesLane: number;
}

const plain: Ground = { benches: [-2, -1, 0, 1, 2], pad: [-10, 10], posts: [-8, -4.8, 4.8, 8], bare: [], open: [], notesLane: -1 };

export const GROUNDS: Record<string, Ground> = {
  club: {
    benches: [-2, -1, 0, 1, 2, 3],
    pad: [-10, 12.2],
    posts: [-8.3, -4.8, 4.8, 8, 11.6],
    // Clear of the spotting scopes, and out of the side view of the shooter.
    dividers: [-5.25, -2.3, 1.85, 4.8, 8.08],
    rearWall: [[-8.3, -4.8], [4.8, 8], [8, 11.6]],
    lamps: true,
    shed: { x: 14.2, z: 3.5, turnDeg: -90 },
    rack: { x: 14.6, z: 0.1, turnDeg: -90 },
    spares: { x: 13.1, z: 1.75, turnDeg: 180, backers: 7, frames: 4 },
    mats: [-12, -14],
    drains: [[-15.5, 5.5, 17.4, 5.5], [12.5, 5.2, 12.5, -1.9]],
    gravel: [[-10.8, 13.1, -2.7, -1.5], [12, 16.2, -1.2, 5.4], [-15.8, 17.6, 4.3, 6.8], [-15.4, -10.6, -0.9, 2.6]],
    clubhouse: { x: -9.5, z: 20, w: 8.4, d: 5 },
    bare: [[-15.4, -10.4, -1, 5.4], [-10.4, 16.2, -2.4, 5.4], [-14.2, -4.8, 16.8, 23], [-16, 18, 4, 7]],
    open: [[-15.6, -10.4, -320, 6], [-18, 20, -3, 24]],
    notesLane: -1,
  },
  field: {
    ...plain, benches: [0], pad: [-10, 10],
    props: [
      { kind: "barricade", x: -3.4, z: -0.9, turnDeg: 0 }, { kind: "rocks", x: 3.6, z: -1.1, turnDeg: 20 }, { kind: "roof", x: -6.9, z: -0.8, turnDeg: 0 },
      { kind: "trap", x: 6.9, z: -1, turnDeg: 30 }, { kind: "spools", x: 9.4, z: -0.6, turnDeg: -15 },
    ],
  },
  carpathia: {
    ...plain,
    duckboards: [[[5.3, -2.2], [5.4, -9], [5.9, -17], [5.6, -27], [5.7, -40]], [[-3, 4.3], [-3.4, 6.7]]],
  },
  snow: {
    ...plain,
    lamps: true,
    shed: { x: 14.2, z: 3.2, turnDeg: -90 },
    tracks: [
      { kind: "feet", points: [[2.4, 3.6], [5.5, 4.9], [9.4, 4.6], [12.6, 3.3]] },
      { kind: "feet", points: [[-3.2, 3.2], [1.6, 5.3], [7.8, 5.6], [12.6, 3]] },
      { kind: "sledge", points: [[12.4, 3.6], [11.2, 0.4], [8.2, -3.5], [5.4, -12], [5.2, -30], [5.4, -60], [5.2, -99]] },
    ],
    bare: [[12.5, 16, 1.5, 5]],
    open: [[11, 18, -2, 7]],
  },
};

export const groundOf = (mapId: string): Ground => GROUNDS[mapId] ?? plain;

export const inside = (plots: Plot[], x: number, z: number, margin = 0): boolean => plots.some(([x0, x1, z0, z1]) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin);
