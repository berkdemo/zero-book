/** Colours for the furniture of the rifle: grip, stock and handguard. Looks only, nothing in the shot changes. */
export interface Finish {
  id: string;
  name: { tr: string; en: string };
  /** Linear light, 0 to 1. Null keeps the black it came with. */
  rgb: [number, number, number] | null;
  /** Achievements needed. */
  from: number;
}

export const FINISHES: Finish[] = [
  { id: "black", name: { tr: "Siyah", en: "Black" }, rgb: null, from: 0 },
  { id: "earth", name: { tr: "Toprak", en: "Dark earth" }, rgb: [0.205, 0.138, 0.078], from: 4 },
  { id: "olive", name: { tr: "Zeytin", en: "Olive" }, rgb: [0.058, 0.066, 0.031], from: 8 },
  { id: "grey", name: { tr: "Kurşun grisi", en: "Lead grey" }, rgb: [0.085, 0.092, 0.1], from: 14 },
  { id: "winter", name: { tr: "Kış", en: "Winter" }, rgb: [0.52, 0.53, 0.52], from: 20 },
];

export const openFinishes = (achievements: number): Finish[] => FINISHES.filter((f) => f.from <= achievements);
export const nextFinish = (achievements: number): Finish | null => FINISHES.find((f) => f.from > achievements) ?? null;
/** The chosen one while it is earned, else the black. */
export const finishOf = (id: string | undefined, achievements: number): Finish => openFinishes(achievements).find((f) => f.id === id) ?? FINISHES[0];
