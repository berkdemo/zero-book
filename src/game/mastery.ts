/** Certificates, and how well a range or a kind of rifle is known. Everything is read from the group log; nothing is bought. */
import type { SavedState } from "../data/schema";
import type { GroupLog } from "./growth";

type Words = { tr: string; en: string };
const centre = (g: GroupLog) => Math.hypot(g.offXMoa, g.offYMoa);
const good = (g: GroupLog, rangeM: number, moa: number) => Math.abs(g.rangeM - rangeM) <= 10 && g.shots >= 3 && centre(g) <= moa;

export interface Need {
  words: Words;
  met: (log: GroupLog[]) => boolean;
}
export interface Certificate {
  id: "zero" | "distance" | "position";
  name: Words;
  needs: Need[];
}

const from = (pos: string, tr: string, en: string, moa: number): Need => ({
  words: { tr: `${tr}, 100 m'de ${String(moa).replace(".", ",")} MOA içinde grup`, en: `A group inside ${moa} MOA at 100 m, ${en}` },
  met: (log) => log.some((g) => g.pos === pos && g.rangeM >= 90 && g.shots >= 3 && g.spreadMoa <= moa),
});

export const CERTIFICATES: Certificate[] = [
  {
    id: "zero",
    name: { tr: "Sıfırlama", en: "Zeroing" },
    needs: [{
      words: { tr: "Aynı mesafede art arda iki grup, ikisinin ortası da merkeze 1 MOA'dan yakın", en: "Two groups in a row at one distance, both centred within 1 MOA" },
      met: (log) => log.some((g, i) => i > 0 && g.rangeM === log[i - 1].rangeM && good(g, g.rangeM, 1) && good(log[i - 1], g.rangeM, 1)),
    }],
  },
  {
    id: "distance",
    name: { tr: "Mesafe geçişi", en: "Changing distance" },
    needs: [50, 100, 200].map((m, i, all) => ({
      words: i ? { tr: `Sonra ${m} m'de grubun ortası 1 MOA içinde`, en: `Then a group at ${m} m centred within 1 MOA` } : { tr: `${m} m'de grubun ortası 1 MOA içinde`, en: `A group at ${m} m centred within 1 MOA` },
      // In this order: the first good one at each distance after the one before it.
      met: (log: GroupLog[]) => all.slice(0, i + 1).reduce((after, d) => (after < 0 ? -1 : log.findIndex((g, k) => k >= after && good(g, d, 1)) + 1 || -1), 0) >= 0,
    })),
  },
  {
    id: "position",
    name: { tr: "Pozisyon atışı", en: "Shooting positions" },
    needs: [from("bench", "Masadan", "from the bench", 2), from("prone", "Yatarak", "prone", 2.5), from("kneeling", "Diz çökerek", "kneeling", 8), from("standing", "Ayakta", "standing", 14)],
  },
];

export const certified = (c: Certificate, log: GroupLog[]): boolean => c.needs.every((n) => n.met(log));

/** What there is to do on a range. Each counts once, so repeating one of them teaches nothing new here. */
const KINDS: { words: Words; ok: (g: GroupLog) => boolean }[] = [
  { words: { tr: "sıfır", en: "zero" }, ok: (g) => g.rangeM <= 110 && centre(g) <= 1 },
  { words: { tr: "dar grup", en: "tight group" }, ok: (g) => g.shots >= 5 && g.rangeM >= 100 && g.spreadMoa <= 1.5 },
  { words: { tr: "uzak", en: "far" }, ok: (g) => g.rangeM >= 300 && centre(g) <= 1.5 },
  { words: { tr: "rüzgâr", en: "wind" }, ok: (g) => Math.abs(g.crossMps) >= 2 && g.rangeM >= 100 && Math.abs(g.offXMoa) <= 1 },
  { words: { tr: "pozisyon", en: "position" }, ok: (g) => ["sitting", "kneeling", "standing"].includes(g.pos ?? "") && g.spreadMoa <= 10 },
];

export interface Mastery {
  id: string;
  /** Out of `of`. */
  level: number;
  of: number;
  left: Words[];
}

const levels = (log: GroupLog[], key: (g: GroupLog) => string | undefined): Mastery[] =>
  [...new Set(log.map(key))].filter((id) => id !== undefined).map((id) => {
    const mine = log.filter((g) => key(g) === id && g.shots >= 3);
    const left = KINDS.filter((k) => !mine.some(k.ok)).map((k) => k.words);
    return { id, level: KINDS.length - left.length, of: KINDS.length, left };
  });

export const mapMastery = (log: GroupLog[]): Mastery[] => levels(log, (g) => g.mapId);
/** By calibre, so a borrowed or a first rifle counts as much as a dear one. */
export const rifleMastery = (log: GroupLog[]): Mastery[] => levels(log, (g) => g.cal);

/** Hours on the range worth a word. */
export const HOURS = [1, 10, 50, 100];
export const hourMark = (before: number, after: number): number | null => HOURS.find((h) => before < h * 3600 && after >= h * 3600) ?? null;

export interface Milestone { hours: number; groups: number; rounds: number; best: GroupLog | null; ranges: number }
export function milestone(hours: number, s: Pick<SavedState, "growth" | "roundsFired">): Milestone {
  const log = s.growth.groups.filter((g) => g.shots >= 3 && g.rangeM >= 100);
  return { hours, groups: s.growth.groups.length, rounds: s.roundsFired, best: log.reduce<GroupLog | null>((a, g) => (!a || g.spreadMoa < a.spreadMoa ? g : a), null), ranges: new Set(s.growth.groups.map((g) => Math.round(g.rangeM))).size };
}

/** Fourteen whole days or more since the last visit. */
export const longAway = (seen: number | undefined, today: number): boolean => seen !== undefined && today - seen > 14;

/** Found by chance. Only how many there are is told beforehand. */
export const HIDDEN: { id: string; name: Words; how: Words; got: (s: SavedState) => boolean }[] = [
  { id: "same-hole", name: { tr: "Aynı delik", en: "Same hole" }, how: { tr: "Bir grupta iki mermi, birbirine 3 mm'den yakın.", en: "Two bullets of one group within 3 mm of each other." }, got: (s) => s.growth.groups.some((g) => g.rangeM >= 100 && g.holes?.some(([x, y], i, all) => all.slice(i + 1).some(([u, v]) => Math.hypot(x - u, y - v) < 0.3))) },
  { id: "deep-cold", name: { tr: "Eldivenle", en: "Gloves on" }, how: { tr: "Eksi 15 derecede bir grup.", en: "A group at minus 15 °C." }, got: (s) => s.growth.groups.some((g) => (g.tempC ?? 0) <= -15) },
  { id: "end-of-lane", name: { tr: "Hattın sonu", en: "End of the lane" }, how: { tr: "1500 m ve ötesinde bir grup.", en: "A group at 1500 m or further." }, got: (s) => s.growth.groups.some((g) => g.rangeM >= 1500) },
];
