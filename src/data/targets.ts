export type TargetId = "grid" | "zero" | "nra" | "ipsc" | "steel" | "mishen4" | "issf50" | "nraSr1" | "bull" | "ipscSteel" | "gong60" | "plate100" | "plate200" | "disc1" | "disc1h" | "disc2" | "disc3" | "disc6" | "disc8" | "disc10" | "mr1fc" | "lrfc";

export interface RingSpec {
  value: number;
  /** Outer diameter of the ring, metres. A hole scores this ring if it cuts the line. */
  diameterM: number;
}

export interface TargetPaper {
  id: TargetId;
  name: { tr: string; en: string };
  /** Face width and height, metres. */
  widthM: number;
  heightM: number;
  gridM: number | null;
  kind: "paper" | "silhouette" | "steel";
  /** Highest score first. Empty when the face is not a ring target. */
  rings: RingSpec[];
  /** A round plate or board. Its corners are air. */
  round?: boolean;
  /** Diameter of the X ring, metres. It breaks ties. */
  xRingM?: number;
  /** Diameter of the black, metres. */
  blackM?: number;
  /** Intended distance, metres. Scoring still works at other lanes. */
  faceDistanceM: number | null;
}

/**
 * "Мішень №4 V" by VBULL. The maker's page (vbull.cc) gives A2 paper with a 1 cm grid.
 * Ring sizes are measured on the maker's picture against that grid: white 10 is 10 cm across, each ring adds 10 cm.
 */
const MISHEN4_RINGS: RingSpec[] = [10, 9, 8, 7, 6].map((value) => ({ value, diameterM: (11 - value) * 0.1 }));

const BULL_RINGS: RingSpec[] = [10, 9, 8, 7, 6].map((value) => ({ value, diameterM: (11 - value) * 0.1 }));

/** IPSC-style steel outline, metres from the aim point, right half from the top down. */
const IPSC_HALF: [number, number][] = [[0.05, 0.3], [0.05, 0.2], [0.1, 0.2], [0.15, 0.13], [0.15, -0.1], [0.1, -0.2]];
export const IPSC_OUTLINE: [number, number][] = [
  ...IPSC_HALF,
  ...[...IPSC_HALF].reverse().map(([x, y]): [number, number] => [-x, y]),
];

const ISSF50_MM = [10.4, 26.4, 42.4, 58.4, 74.4, 90.4, 106.4, 122.4, 138.4, 154.4];
const ISSF50_RINGS: RingSpec[] = ISSF50_MM.map((mm, i) => ({ value: 10 - i, diameterM: mm / 1000 }));

const SR1_IN = [3.35, 6.35, 9.35, 12.35, 15.35, 18.35];
const NRA_SR1_RINGS: RingSpec[] = SR1_IN.map((inches, i) => ({ value: 10 - i, diameterM: inches * 0.0254 }));

const ringsIn = (inches: number[]): RingSpec[] => inches.map((d, i) => ({ value: 10 - i, diameterM: d * 0.0254 }));

/** Round match plates, named by their size in inches as the rule books do. */
function disc(id: TargetId, inches: number): TargetPaper {
  const m = inches * 0.0254;
  const cm = String(Math.round(m * 1000) / 10);
  return { id, name: { tr: `Çelik daire, ${cm.replace(".", ",")} cm (${String(inches).replace(".", ",")} in)`, en: `Steel circle, ${inches} in` }, widthM: m, heightM: m, gridM: null, kind: "steel", round: true, rings: [], faceDistanceM: null };
}

/** F-Class centres pasted on the old high power sheets. Ring diameters in inches from NRA High Power Rules 4.6 and 4.7. */
function fclass(id: TargetId, tr: string, en: string, inches: number[], xIn: number, blackIn: number, faceDistanceM: number): TargetPaper {
  return { id, name: { tr, en }, widthM: 72 * 0.0254, heightM: 72 * 0.0254, gridM: null, kind: "paper", rings: ringsIn(inches), xRingM: xIn * 0.0254, blackM: blackIn * 0.0254, faceDistanceM };
}

/** Faces used on the bench. Ring sizes are the published diameters. */
export const TARGETS: TargetPaper[] = [
  {
    id: "mishen4",
    name: { tr: "Мішень №4 V (kulüp hedefi)", en: "Мішень №4 V (club target)" },
    widthM: 0.42,
    heightM: 0.594,
    gridM: 0.01,
    kind: "paper",
    rings: MISHEN4_RINGS,
    faceDistanceM: 100,
  },
  {
    id: "bull",
    round: true,
    name: { tr: "Yuvarlak hedef, 50 cm", en: "Round bullseye, 50 cm" },
    widthM: 0.5,
    heightM: 0.5,
    gridM: null,
    kind: "paper",
    rings: BULL_RINGS,
    faceDistanceM: null,
  },
  {
    id: "ipscSteel",
    name: { tr: "Çelik siluet, 30 × 50 cm", en: "Steel silhouette, 30 × 50 cm" },
    widthM: 0.3,
    heightM: 0.6,
    gridM: null,
    kind: "steel",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "grid",
    name: { tr: "1 in kareli sıfır kâğıdı", en: "1 in grid zeroing paper" },
    widthM: 0.2159,
    heightM: 0.2794,
    gridM: 0.0254,
    kind: "paper",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "zero",
    name: { tr: "100 m sıfır hedefi, 26 cm", en: "100 m zero target, 26 cm" },
    widthM: 0.26,
    heightM: 0.26,
    gridM: 0.01,
    kind: "paper",
    rings: [],
    faceDistanceM: 100,
  },
  {
    id: "issf50",
    name: { tr: "ISSF 50 m tüfek hedefi", en: "ISSF 50 m rifle target" },
    widthM: 0.25,
    heightM: 0.25,
    gridM: null,
    kind: "paper",
    rings: ISSF50_RINGS,
    faceDistanceM: 50,
  },
  {
    id: "nra",
    name: { tr: "NRA tipi nişan kâğıdı", en: "NRA-style bull target" },
    widthM: 0.3556,
    heightM: 0.3556,
    gridM: null,
    kind: "paper",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "nraSr1",
    name: { tr: "NRA SR-1, 100 yd", en: "NRA SR-1, 100 yd" },
    widthM: 0.5334,
    heightM: 0.5334,
    gridM: null,
    kind: "paper",
    rings: NRA_SR1_RINGS,
    faceDistanceM: 91.44,
  },
  {
    id: "ipsc",
    name: { tr: "IPSC karton, 45 × 57 cm", en: "IPSC cardboard, 45 × 57 cm" },
    widthM: 0.45,
    heightM: 0.57,
    gridM: null,
    kind: "silhouette",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "steel",
    round: true,
    name: { tr: "Çelik gong, 32 cm", en: "Steel gong, 32 cm" },
    widthM: 0.32,
    heightM: 0.32,
    gridM: null,
    kind: "steel",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "gong60",
    round: true,
    name: { tr: "Çelik gong, 60 cm", en: "Steel gong, 60 cm" },
    widthM: 0.6,
    heightM: 0.6,
    gridM: null,
    kind: "steel",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "plate100",
    name: { tr: "Çelik levha, 1 × 1 m", en: "Steel plate, 1 × 1 m" },
    widthM: 1,
    heightM: 1,
    gridM: null,
    kind: "steel",
    rings: [],
    faceDistanceM: null,
  },
  {
    id: "plate200",
    name: { tr: "Çelik levha, 2 × 2 m", en: "Steel plate, 2 × 2 m" },
    widthM: 2,
    heightM: 2,
    gridM: null,
    kind: "steel",
    rings: [],
    faceDistanceM: null,
  },
  disc("disc1", 1),
  disc("disc1h", 1.5),
  disc("disc2", 2),
  disc("disc3", 3),
  disc("disc6", 6),
  disc("disc8", 8),
  disc("disc10", 10),
  fclass("mr1fc", "F-Class, 600 yarda (MR-1FC)", "F-Class, 600 yards (MR-1FC)", [6, 12, 18, 24, 36, 48], 3, 36, 548.64),
  fclass("lrfc", "F-Class, 1000 yarda (LR-FC)", "F-Class, 1000 yards (LR-FC)", [10, 20, 30, 44, 60], 5, 44, 914.4),
];

export function targetById(id: TargetId): TargetPaper {
  return TARGETS.find((t) => t.id === id) ?? TARGETS[0];
}

/** True when the bullet centre meets the face itself. */
export function onFace(target: TargetPaper, xM: number, yM: number): boolean {
  if (target.round) return Math.hypot(xM, yM) <= target.widthM / 2;
  if (target.id === "ipscSteel") {
    let inside = false;
    for (let i = 0, j = IPSC_OUTLINE.length - 1; i < IPSC_OUTLINE.length; j = i++) {
      const [xi, yi] = IPSC_OUTLINE[i];
      const [xj, yj] = IPSC_OUTLINE[j];
      if (yi > yM !== yj > yM && xM < ((xj - xi) * (yM - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  return Math.abs(xM) <= target.widthM / 2 && Math.abs(yM) <= target.heightM / 2;
}
