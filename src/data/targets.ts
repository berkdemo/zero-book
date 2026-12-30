export type TargetId = "grid" | "zero" | "nra" | "ipsc" | "steel" | "mishen4" | "issf50" | "nraSr1";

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
  /** Intended distance, metres. Scoring still works at other lanes. */
  faceDistanceM: number | null;
}

const MISHEN4_RINGS: RingSpec[] = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((value) => ({
  value,
  // Official target No. 4 (50 m smallbore): 10-ring 50 mm, each ring +50 mm.
  diameterM: (11 - value) * 0.05,
}));

const ISSF50_MM = [10.4, 26.4, 42.4, 58.4, 74.4, 90.4, 106.4, 122.4, 138.4, 154.4];
const ISSF50_RINGS: RingSpec[] = ISSF50_MM.map((mm, i) => ({ value: 10 - i, diameterM: mm / 1000 }));

const SR1_IN = [3.35, 6.35, 9.35, 12.35, 15.35, 18.35];
const NRA_SR1_RINGS: RingSpec[] = SR1_IN.map((inches, i) => ({ value: 10 - i, diameterM: inches * 0.0254 }));

/** Faces used on the bench. Ring sizes are the published diameters. */
export const TARGETS: TargetPaper[] = [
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
    id: "mishen4",
    name: { tr: "Mişen No. 4 V, mavi halka", en: "Target No. 4 V, blue rings" },
    widthM: 0.55,
    heightM: 0.5,
    gridM: 0.01,
    kind: "paper",
    rings: MISHEN4_RINGS,
    faceDistanceM: 50,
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
    name: { tr: "Çelik gong, 32 cm", en: "Steel gong, 32 cm" },
    widthM: 0.32,
    heightM: 0.32,
    gridM: null,
    kind: "steel",
    rings: [],
    faceDistanceM: null,
  },
];

export function targetById(id: TargetId): TargetPaper {
  return TARGETS.find((t) => t.id === id) ?? TARGETS[0];
}
