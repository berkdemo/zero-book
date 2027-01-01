/**
 * What grows and lies on each range that is built from the shared ground, as plain data for any engine.
 * Colours are linear light, lengths metres. Plant names are the files in the asset list.
 */

type Rgb = [number, number, number];

export interface Land {
  /** Start of the random stream, so the same trees stand there every time. */
  seed: number;
  /** Grass in patches and loose tufts. Null: bare. `cover` 0 to 1. */
  patch: string | null;
  tuft: string | null;
  cover: number;
  /** Three kinds of tree and a shrub, with the size of each. */
  trees: [string, string, string, string];
  sizes: [number, number, number, number];
  /** Share of the ground under trees: higher is more. 0.38 is loose groups. */
  woods: number;
  /** Nothing taller than grass stands closer to the middle of the line than this. */
  clearM: number;
  /** Trees in groups as far as this. */
  woodsToM: number;
  /** A closed row of trees across the far end. */
  backRow: boolean;
  /** Tint of the plants: at the greenest and what straw adds. */
  tint: [Rgb, Rgb];
  /** Own colour of a plant over the common tint. */
  tones?: Record<string, Rgb>;
  /** The two grasses of the floor as tints, and how much bare earth shows: about -0.1 to 0.5. */
  lawn: Rgb;
  worn: Rgb;
  wear: number;
  /** Worn paths, lane numbers from the middle, half width and tint. */
  lanes: number[];
  laneHalfM: number;
  laneTint: string;
  /** Hills far out: woods, meadow, height against the usual. */
  hills: [string, string, number];
  /** Trees standing on the far ridges: how dense, share of conifers, height in metres. */
  ridge: [number, number, number];
  /** How much steeper the land rises beside the line. 1 is gentle. */
  relief: number;
  boulders: [string, string, string];
  boulderCount: number;
  /** More of the place: plants, logs, stones. `from` and `to` metres from the middle line, sideways. */
  more: { model: string; count: number; from: number; to: number; size: number }[];
  /** Open water on the right of the line, metres from its middle. */
  seaFromM?: number;
  /** White all year. */
  snow?: boolean;
  dry: boolean;
}

const LIMESTONE: Land["boulders"] = ["limestone-boulder-large", "limestone-boulder-medium", "limestone-boulder-small"];

const club: Land = {
  seed: 29, patch: "meadow-grass-patch", tuft: "grass-clump", cover: 1,
  trees: ["sugar-maple", "silver-birch", "plane-tree", "hazel-shrub"], sizes: [0.6, 0.6, 0.45, 0.6],
  woods: 0.38, clearM: 23, woodsToM: 1000, backRow: true,
  tint: [[0.54, 0.6, 0.56], [0.17, 0.1, 0]],
  lawn: [0.72, 0.8, 0.66], worn: [0.43, 0.52, 0.3], wear: -0.04,
  lanes: [-2, -1, 0, 1, 2, 3], laneHalfM: 1.15, laneTint: "#dcdcd0",
  hills: ["#34512b", "#7d9250", 1], ridge: [1, 0.15, 16], relief: 1, boulders: LIMESTONE, boulderCount: 70, dry: false,
  more: [
    { model: "wildflower-patch", count: 150, from: 6, to: 44, size: 0.9 },
    { model: "clover-patch", count: 260, from: 6, to: 30, size: 1.3 },
    { model: "grazed-grass-tussock", count: 110, from: 6, to: 36, size: 0.9 },
  ],
};

const texas: Land = {
  ...club, seed: 11, tuft: "grazed-grass-tussock",
  trees: ["olive-tree", "juniper-shrub", "plane-tree", "hazel-shrub"], sizes: [0.95, 1.25, 0.45, 0.95],
  woodsToM: 2400, backRow: false,
  tint: [[0.58, 0.62, 0.56], [0.3, 0.14, -0.06]],
  lawn: [0.92, 0.84, 0.72], worn: [0.66, 0.6, 0.36], wear: 0.12,
  lanes: [0], laneHalfM: 1.45, laneTint: "#c3cdbc", hills: ["#4d5a34", "#a59a62", 0.62], ridge: [0.4, 0.5, 8], dry: true,
  more: [
    { model: "thatching-grass-tussock", count: 120, from: 6, to: 46, size: 0.7 },
    { model: "red-oat-grass-clump", count: 260, from: 6, to: 42, size: 0.9 },
    { model: "wildflower-patch", count: 110, from: 6, to: 40, size: 0.8 },
  ],
};

export const LANDS: Record<string, Land> = {
  club,
  texas,
  // High plains: grass to the horizon, sagebrush, hardly a tree.
  wyoming: {
    ...texas, seed: 17, tuft: "thatching-grass-tussock", cover: 0.9,
    trees: ["juniper-shrub", "juniper-shrub", "spreading-thornbush", "juniper-shrub"], sizes: [0.5, 0.36, 0.5, 0.42],
    woods: 0.24, tint: [[0.66, 0.64, 0.52], [0.3, 0.16, -0.04]],
    tones: { "meadow-grass-patch": [1.55, 1.02, 0.6] },
    lawn: [1.2, 0.84, 0.6], worn: [0.9, 0.66, 0.36], wear: 0.12,
    hills: ["#6b6a45", "#a89a66", 1.25], ridge: [0.5, 1, 15], relief: 0.8, boulderCount: 46,
    more: [
      { model: "red-oat-grass-clump", count: 300, from: 6, to: 50, size: 0.85 },
      { model: "grazed-grass-tussock", count: 200, from: 6, to: 46, size: 0.9 },
      { model: "heather-clump", count: 110, from: 7, to: 60, size: 1.1 },
    ],
  },
  // A clearing between hardwoods in October.
  appalachia: {
    ...club, seed: 37, cover: 0.7,
    trees: ["sugar-maple@autumn", "european-beech@autumn", "silver-birch@autumn", "hazel-shrub@autumn"], sizes: [0.72, 0.8, 0.75, 0.8],
    woods: 0.78, clearM: 13, woodsToM: 700,
    tint: [[0.7, 0.6, 0.42], [0.3, 0.06, -0.08]],
    lawn: [0.98, 0.7, 0.42], worn: [0.74, 0.46, 0.22], wear: 0.14,
    lanes: [0], laneHalfM: 1.3, laneTint: "#b9ab94", hills: ["#7a5a2c", "#8c8a48", 1.1], ridge: [1, 0.1, 20], relief: 1.7, boulderCount: 60,
    more: [
      { model: "bracken-fern", count: 260, from: 9, to: 40, size: 0.8 },
      { model: "male-fern", count: 90, from: 11, to: 40, size: 0.7 },
      { model: "moss-tufts", count: 160, from: 7, to: 30, size: 1.2 },
      { model: "fallen-log", count: 12, from: 11, to: 40, size: 0.8 },
      { model: "tree-stump", count: 16, from: 8, to: 34, size: 0.8 },
    ],
  },
  // Sonora: gravel, saguaro, prickly pear, and no grass to speak of.
  arizona: {
    ...texas, seed: 41, patch: null, tuft: "thatching-grass-tussock", cover: 0.35,
    trees: ["spreading-thornbush", "juniper-shrub", "saguaro-cactus-giant", "spreading-thornbush"], sizes: [0.9, 0.6, 1.1, 0.7],
    woods: 0.36, clearM: 17, woodsToM: 1100,
    tint: [[0.78, 0.72, 0.56], [0.24, 0.14, 0]],
    lawn: [1.62, 0.74, 0.92], worn: [1.1, 0.72, 0.66], wear: 0.42, laneTint: "#d8c3a4",
    hills: ["#7a5a42", "#b08a62", 1.7], ridge: [0.12, 0.7, 6], relief: 1.2, boulderCount: 190,
    more: [
      { model: "saguaro-cactus-giant", count: 46, from: 12, to: 110, size: 1 },
      { model: "saguaro-cactus-young", count: 40, from: 9, to: 70, size: 1 },
      { model: "prickly-pear-cactus-large", count: 90, from: 6.5, to: 60, size: 1 },
      { model: "barrel-cactus", count: 70, from: 6, to: 44, size: 0.9 },
      { model: "agave-rosette", count: 80, from: 6, to: 50, size: 0.9 },
      { model: "grazed-grass-tussock", count: 130, from: 6, to: 40, size: 0.8 },
    ],
  },
  // Rolling pasture kept for matches: shorter grass, stones left where they lay.
  field: {
    ...texas, seed: 67, cover: 0.8, woods: 0.3, woodsToM: 1100, lanes: [0], laneHalfM: 1.6, relief: 1.15, boulderCount: 150,
  },
  // A meadow in the spruce belt of the Ukrainian Carpathians.
  carpathia: {
    ...club, seed: 53,
    trees: ["norway-spruce", "norway-spruce", "european-beech", "young-spruce"], sizes: [0.95, 0.7, 0.6, 1],
    woods: 0.62, clearM: 25, woodsToM: 1000,
    tint: [[0.5, 0.62, 0.54], [0.14, 0.1, 0]], lawn: [0.66, 0.82, 0.6], worn: [0.4, 0.54, 0.28], wear: -0.08,
    lanes: [-1, 0, 1], hills: ["#22402a", "#6b8a4c", 2.6], ridge: [1, 0.95, 26], relief: 2.3, boulderCount: 80,
    more: [
      { model: "bracken-fern", count: 120, from: 14, to: 46, size: 0.8 },
      { model: "wildflower-patch", count: 280, from: 6, to: 44, size: 1 },
      { model: "clover-patch", count: 240, from: 6, to: 30, size: 1.3 },
      { model: "moss-tufts", count: 90, from: 9, to: 34, size: 1.3 },
      { model: "tree-stump", count: 14, from: 12, to: 40, size: 0.9 },
      { model: "fallen-log", count: 8, from: 16, to: 44, size: 0.9 },
    ],
  },
  // Central Anatolia in August: bare hills, thyme cushions, stone.
  anatolia: {
    ...texas, seed: 71, patch: null, tuft: "grazed-grass-tussock", cover: 0.75,
    trees: ["juniper-shrub", "olive-tree", "spreading-thornbush", "juniper-shrub"], sizes: [0.4, 0.5, 0.5, 0.3],
    woods: 0.17, clearM: 28,
    tint: [[0.86, 0.76, 0.56], [0.26, 0.14, 0]],
    lawn: [1.42, 0.86, 0.8], worn: [1.0, 0.76, 0.5], wear: 0.24, laneTint: "#cfbf9f",
    hills: ["#8a7a4e", "#b7a06a", 1.6], ridge: [0.16, 0.5, 7], relief: 1.5, boulderCount: 240,
    more: [
      { model: "thatching-grass-tussock", count: 130, from: 6, to: 50, size: 0.55 },
      { model: "heather-clump", count: 300, from: 6, to: 50, size: 0.8 },
      { model: "wildflower-patch", count: 90, from: 6, to: 40, size: 0.7 },
      { model: "red-oat-grass-clump", count: 220, from: 6, to: 46, size: 0.7 },
    ],
  },
  // Dunes and shore grass, the sea on the right and its wind across the line.
  coast: {
    ...texas, seed: 83, patch: null, tuft: "thatching-grass-tussock", cover: 0.8,
    trees: ["juniper-shrub", "olive-tree", "spreading-thornbush", "juniper-shrub"], sizes: [0.7, 0.6, 0.6, 0.5],
    woods: 0.3, clearM: 26, woodsToM: 900,
    tint: [[0.72, 0.76, 0.56], [0.24, 0.12, 0]],
    lawn: [1.95, 1.12, 1.2], worn: [1.45, 1.1, 0.86], wear: 0.3, laneTint: "#e6d6b6",
    hills: ["#4e6048", "#a39a70", 0.7], ridge: [0.5, 0.25, 10], relief: 0.7, boulderCount: 40, seaFromM: 30,
    more: [
      { model: "heather-clump", count: 260, from: 6, to: 44, size: 0.9 },
      { model: "grazed-grass-tussock", count: 200, from: 6, to: 40, size: 1 },
      { model: "red-oat-grass-clump", count: 160, from: 6, to: 40, size: 0.9 },
      { model: "wildflower-patch", count: 80, from: 8, to: 36, size: 0.7 },
    ],
  },
  snow: {
    ...club, seed: 61, patch: null, tuft: "thatching-grass-tussock", cover: 0.16,
    trees: ["snowy-spruce", "snowy-pine", "snowy-spruce", "young-spruce"], sizes: [1.5, 1.4, 1, 0.8],
    woods: 0.56, clearM: 21, woodsToM: 900,
    tint: [[0.86, 0.82, 0.7], [0.1, 0.06, 0]], lanes: [], hills: ["#3c4c50", "#d6dde2", 2.8], ridge: [1, 1, 24], relief: 2, boulders: ["snowy-boulder", "snowy-boulder", "snowy-boulder"], boulderCount: 60, snow: true,
    more: [
      { model: "red-oat-grass-clump", count: 150, from: 6, to: 40, size: 0.8 },
      { model: "heather-clump", count: 120, from: 7, to: 44, size: 0.9 },
      { model: "grazed-grass-tussock", count: 120, from: 6, to: 36, size: 0.8 },
      { model: "bracken-fern", count: 50, from: 12, to: 40, size: 0.7 },
    ],
  },
};

/** The ranges whose trees stand bare in the cold, in winter colours. */
const BARE: Record<string, Partial<Land>> = {
  appalachia: {
    trees: ["sugar-maple@bare", "european-beech@bare", "silver-birch@bare", "hazel-shrub@bare"],
    lawn: [1.05, 0.6, 0.55], worn: [0.72, 0.45, 0.34], tint: [[0.66, 0.5, 0.42], [0.28, 0.1, 0]], hills: ["#5c5044", "#857a62", 1.1],
    more: [
      { model: "moss-tufts", count: 160, from: 7, to: 30, size: 1.2 },
      { model: "fallen-log", count: 12, from: 11, to: 40, size: 0.8 },
      { model: "tree-stump", count: 16, from: 8, to: 34, size: 0.8 },
    ],
  },
};

/** At this air temperature and below the leaves are down. */
export const BARE_BELOW_C = 2;
export const shedsLeaves = (mapId: string): boolean => mapId in BARE;
export const landOf = (mapId: string, bare = false): Land => ({ ...(LANDS[mapId] ?? LANDS.club), ...(bare ? BARE[mapId] : undefined) });
