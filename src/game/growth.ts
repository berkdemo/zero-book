/** How the player grows: every finished group, the daily course, the first skill check, and what has been earned. Plain rules. */
import { STAGES, type StageSpec } from "../data/stages";
import type { SavedState } from "../data/schema";
import { extremeSpreadM, groupStats } from "./dispersion";

export interface GroupLog {
  date: string;
  rangeM: number;
  shots: number;
  spreadMoa: number;
  /** How far the centre of the group sat from the aim, sideways and up. */
  offXMoa: number;
  offYMoa: number;
  /** Crosswind while it was shot, m/s. */
  crossMps: number;
  /** Groups from before these were kept have none of them. */
  radiusMoa?: number;
  map?: string;
  kit?: string;
  tempC?: number;
  mapId?: string;
  cal?: string;
  pos?: string;
  /** Shot with every reading hidden. */
  bare?: boolean;
  /** Fired with the one-press trigger. */
  help?: boolean;
  /** Number of the box the rounds came from. */
  lot?: number;
  note?: string;
  /** Where the bullets went, cm right and up of the aim. */
  holes?: [number, number][];
  pinned?: boolean;
}

export const moaAt = (m: number, rangeM: number): number => (Math.atan2(m, rangeM) * 10800) / Math.PI;
const KEEP = 400;

export function logGroup(log: GroupLog[], shots: { xM: number; yM: number }[], rangeM: number, crossMps: number, date: Date, about: Pick<GroupLog, "map" | "kit" | "tempC" | "mapId" | "cal" | "pos" | "bare" | "help" | "lot"> = {}): GroupLog[] {
  if (shots.length < 2) return log;
  const mean = (k: "xM" | "yM") => shots.reduce((s, p) => s + p[k], 0) / shots.length;
  const round = (v: number) => Math.round(v * 100) / 100;
  const entry = {
    date: date.toISOString().slice(0, 10), rangeM, shots: shots.length, spreadMoa: round(moaAt(extremeSpreadM(shots), rangeM)),
    offXMoa: round(moaAt(mean("xM"), rangeM)), offYMoa: round(moaAt(mean("yM"), rangeM)), crossMps: round(crossMps),
    radiusMoa: round(moaAt(groupStats(shots).radiusM, rangeM)), holes: shots.map((s): [number, number] => [round(s.xM * 100), round(s.yM * 100)]), ...about,
  };
  const all: GroupLog[] = [...log, entry];
  // The oldest goes first, but never one the player pinned.
  while (all.length > KEEP) all.splice(Math.max(0, all.findIndex((g) => !g.pinned)), 1);
  return all;
}

export interface Trend {
  points: number[];
  /** Mean of the last ten against the ten before. Negative is better. Null while there is too little. */
  change: number | null;
}

const trend = (points: number[]): Trend => {
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const [now, before] = [points.slice(-10), points.slice(-20, -10)];
  return { points: points.slice(-60), change: before.length >= 5 ? mean(now) - mean(before) : null };
};

/** What the log can be split by: kits and distances with at least two groups. */
export function trendCuts(log: GroupLog[]): { kits: string[]; ranges: number[] } {
  const often = <T>(all: T[]): T[] => {
    const n = new Map<T, number>();
    for (const v of all) n.set(v, (n.get(v) ?? 0) + 1);
    return [...n].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).map(([v]) => v);
  };
  return { kits: often(log.flatMap((g) => (g.kit ? [g.kit] : []))), ranges: often(log.map((g) => g.rangeM)).sort((a, b) => a - b) };
}

/** The tightest group of three or more with this very kit at this very distance, if its holes were kept. */
export const bestSame = (log: GroupLog[], kit: string, rangeM: number): GroupLog | null =>
  log.filter((g) => g.kit === kit && g.rangeM === rangeM && g.shots >= 3 && g.holes).reduce<GroupLog | null>((a, g) => (!a || g.spreadMoa < a.spreadMoa ? g : a), null);

/** The smallest mean wind error over five groups in a row. One lucky group is no record. */
export function bestWind(log: GroupLog[]): number | null {
  const off = log.filter((g) => Math.abs(g.crossMps) >= 1 && g.rangeM >= 100).map((g) => Math.abs(g.offXMoa));
  const fives = off.slice(4).map((_, i) => off.slice(i, i + 5).reduce((s, v) => s + v, 0) / 5);
  return fives.length ? Math.min(...fives) : null;
}

export const spreadTrend = (log: GroupLog[]): Trend => trend(log.map((g) => g.spreadMoa));
/** Only groups shot in a wind that matters tell anything about reading it. */
export const windTrend = (log: GroupLog[]): Trend => trend(log.filter((g) => Math.abs(g.crossMps) >= 1 && g.rangeM >= 100).map((g) => Math.abs(g.offXMoa)));

export type Skill = "beginner" | "mid" | "senior";

/** Three shots at 100 m from the bench: their spread and their distance from the centre. */
export function skillOf(shots: { xM: number; yM: number }[], rangeM: number): Skill {
  const spread = moaAt(extremeSpreadM(shots), rangeM);
  const miss = moaAt(Math.max(...shots.map((s) => Math.hypot(s.xM, s.yM))), rangeM);
  return spread <= 2 && miss <= 3 ? "senior" : spread <= 5 && miss <= 8 ? "mid" : "beginner";
}

/** Whole days since 1970, UTC. The whole world has the same day. */
export const dayNumber = (date: Date): number => Math.floor(date.getTime() / 86400000);

/** One short course a day. The same for everybody, wind included. */
export function dailyChallenge(date: Date): StageSpec {
  const day = dayNumber(date);
  const roll = (n: number, salt: number) => ((day * 2654435 + salt * 40503) >>> 3) % n;
  const distanceM = [100, 200, 300, 100, 200, 400][roll(6, 1)];
  const windMps = 1 + roll(9, 2) * 0.5;
  const [d, m] = [date.getUTCDate(), date.getUTCMonth() + 1];
  return {
    ...STAGES[0],
    id: `day-${day}`,
    basis: undefined,
    name: { tr: `Günün görevi, ${d}.${String(m).padStart(2, "0")}`, en: `Today's course, ${m}/${d}` },
    brief: { tr: `${distanceM} m, beş atış. Bugün herkes aynı rüzgârda atar.`, en: `${distanceM} m, five shots. Everybody has the same wind today.` },
    mapId: distanceM > 300 || roll(2, 3) ? "texas" : "club",
    timeOfDay: (["morning", "midday", "evening"] as const)[roll(3, 4)],
    weather: "clear",
    windMps,
    windClock: 1 + roll(12, 5),
    gust: 0.35,
    seed: day % 1000,
    parS: 0,
    scoring: "rings",
    pointsPerHit: 0,
    moveS: 0,
    parts: [{ distanceM, target: "mishen4", position: "bench", shots: 5 }],
    calibers: [],
  };
}

/** Days in a row with the daily course finished, up to today or yesterday. */
export function streak(days: number[], today: number): number {
  const set = new Set(days);
  let at = set.has(today) ? today : today - 1;
  let n = 0;
  while (set.has(at--)) n++;
  return n;
}

export interface Achievement {
  id: string;
  name: { tr: string; en: string };
  how: { tr: string; en: string };
  got: (s: SavedState) => boolean;
}

const group = (s: SavedState, rangeM: number, moa: number, shots = 5) => s.growth.groups.some((g) => g.rangeM >= rangeM && g.shots >= shots && g.spreadMoa <= moa);

const runOf = (s: SavedState, n: number, ok: (run: GroupLog[]) => boolean) => s.growth.groups.some((_, i, all) => i + n <= all.length && ok(all.slice(i, i + n)));
const best = (s: SavedState, id: string, share: number) => {
  const r = s.stageBest[id];
  return Boolean(r && r.max > 0 && r.score / r.max >= share);
};

/** Only for something shot or understood. None for time spent or rounds burned. */
export const ACHIEVEMENTS: Achievement[] = [
  { id: "zeroed", name: { tr: "Sıfırlandı", en: "Zeroed" }, how: { tr: "Tüfeğini sıfırla ve kaydet.", en: "Zero your rifle and save it." }, got: (s) => s.zeroDistanceM !== null },
  { id: "two-moa", name: { tr: "2 MOA", en: "2 MOA" }, how: { tr: "100 m ve ötesinde beş atış, 2 MOA içinde.", en: "Five shots inside 2 MOA at 100 m or further." }, got: (s) => group(s, 100, 2) },
  { id: "one-moa", name: { tr: "1 MOA", en: "1 MOA" }, how: { tr: "100 m ve ötesinde beş atış, 1 MOA içinde.", en: "Five shots inside 1 MOA at 100 m or further." }, got: (s) => group(s, 100, 1) },
  { id: "far-one", name: { tr: "Uzakta da 1 MOA", en: "1 MOA, far out" }, how: { tr: "300 m ve ötesinde beş atış, 1 MOA içinde.", en: "Five shots inside 1 MOA at 300 m or further." }, got: (s) => group(s, 300, 1) },
  { id: "wind-held", name: { tr: "Rüzgâr okundu", en: "Wind read" }, how: { tr: "En az 3 m/s yan rüzgârda, 200 m ve ötesinde grubun ortası 0,5 MOA içinde.", en: "In 3 m/s of crosswind or more, at 200 m or further, a group centred within 0.5 MOA." }, got: (s) => s.growth.groups.some((g) => g.rangeM >= 200 && g.shots >= 3 && Math.abs(g.crossMps) >= 3 && Math.abs(g.offXMoa) <= 0.5) },
  { id: "centred", name: { tr: "Tam ortada", en: "Dead centre" }, how: { tr: "100 m ve ötesinde beş atışlık grubun ortası her yönde 0,25 MOA içinde.", en: "A five-shot group at 100 m or further, centred within 0.25 MOA both ways." }, got: (s) => s.growth.groups.some((g) => g.rangeM >= 100 && g.shots >= 5 && Math.hypot(g.offXMoa, g.offYMoa) <= 0.25) },
  { id: "lost-turn", name: { tr: "Tur bulundu", en: "Turn found" }, how: { tr: "Hocamın sıfırı görevini çöz.", en: "Solve My instructor's zero." }, got: (s) => Boolean(s.stageBest["lost-turn"]) },
  { id: "wind-school", name: { tr: "Rüzgâr okulu", en: "Wind school" }, how: { tr: "Sınavda en az 8 doğru.", en: "At least 8 right in the test." }, got: (s) => (s.growth.windBest ?? 0) >= 8 },
  { id: "academy", name: { tr: "Akademi", en: "Academy" }, how: { tr: "Yirmi dersi bitir.", en: "Finish twenty lessons." }, got: (s) => s.lessonsDone.length >= 20 },
  { id: "barricade", name: { tr: "Barikat temiz", en: "Clean barricade" }, how: { tr: "PRS barikatta sekizde sekiz.", en: "Eight for eight on the PRS barricade." }, got: (s) => s.stageBest["prs-barricade"]?.hits === 8 },
  { id: "daily-45", name: { tr: "Günün iyisi", en: "Good day" }, how: { tr: "Günün görevinde 50 üzerinden en az 45.", en: "45 of 50 or better in a daily course." }, got: (s) => Object.values(s.growth.daily).some((v) => v >= 45) },
  { id: "pistol-lessons", name: { tr: "İki elle", en: "Two hands" }, how: { tr: "On tabanca dersinin hepsini geç.", en: "Pass all ten pistol lessons." }, got: (s) => s.pistol.lessons.length >= 10 },
  { id: "first-group", name: { tr: "İlk grup", en: "First group" }, how: { tr: "Poligonda bir grubu tamamla.", en: "Finish one group on the range." }, got: (s) => s.growth.groups.length > 0 },
  { id: "half-moa", name: { tr: "Yarım MOA", en: "Half MOA" }, how: { tr: "100 m ve ötesinde beş atış, 0,5 MOA içinde.", en: "Five shots inside 0.5 MOA at 100 m or further." }, got: (s) => group(s, 100, 0.5) },
  { id: "two-hundred", name: { tr: "200 m, 1 MOA", en: "1 MOA at 200 m" }, how: { tr: "200 m ve ötesinde beş atış, 1 MOA içinde.", en: "Five shots inside 1 MOA at 200 m or further." }, got: (s) => group(s, 200, 1) },
  { id: "five-hundred", name: { tr: "500 m'de grup", en: "A group at 500 m" }, how: { tr: "500 m ve ötesinde beş atış, 2 MOA içinde.", en: "Five shots inside 2 MOA at 500 m or further." }, got: (s) => group(s, 500, 2) },
  { id: "three-in-row", name: { tr: "Üçü de", en: "All three" }, how: { tr: "100 m ve ötesinde art arda üç grup, her biri 1,5 MOA içinde.", en: "Three groups in a row inside 1.5 MOA at 100 m or further." }, got: (s) => runOf(s, 3, (r) => r.every((g) => g.rangeM >= 100 && g.shots >= 3 && g.spreadMoa <= 1.5)) },
  { id: "steady-five", name: { tr: "Aynı el", en: "Same hand" }, how: { tr: "Art arda beş grup, en büyüğü en küçüğünün bir buçuk katını geçmesin.", en: "Five groups in a row, the largest no more than one and a half times the smallest." }, got: (s) => runOf(s, 5, (r) => Math.max(...r.map((g) => g.spreadMoa)) <= 1.5 * Math.min(...r.map((g) => g.spreadMoa))) },
  { id: "zero-holds", name: { tr: "Sıfır duruyor", en: "The zero holds" }, how: { tr: "Üç ayrı günde, 100 m ve ötesinde grubun ortası 0,5 MOA içinde.", en: "On three days, a group at 100 m or further centred within 0.5 MOA." }, got: (s) => new Set(s.growth.groups.filter((g) => g.rangeM >= 100 && g.shots >= 3 && Math.hypot(g.offXMoa, g.offYMoa) <= 0.5).map((g) => g.date)).size >= 3 },
  { id: "quick-zero", name: { tr: "Az mermiyle", en: "Few rounds" }, how: { tr: "İlk sıfırını en çok altı mermiyle yap.", en: "Get your first zero in six rounds or fewer." }, got: (s) => s.growth.roundsToZero !== null && s.growth.roundsToZero <= 6 },
  { id: "four-ranges", name: { tr: "Dört mesafe", en: "Four distances" }, how: { tr: "Dört ayrı mesafede 2 MOA içinde grup at.", en: "Shoot a group inside 2 MOA at four distances." }, got: (s) => new Set(s.growth.groups.filter((g) => g.shots >= 3 && g.spreadMoa <= 2).map((g) => g.rangeM)).size >= 4 },
  { id: "own-card", name: { tr: "Kendi kartın", en: "Your own card" }, how: { tr: "DOPE defterine bir kart kaydet.", en: "Save a card in the DOPE book." }, got: (s) => s.dope.length > 0 },
  { id: "cold-frost", name: { tr: "Ayazda", en: "In the frost" }, how: { tr: "Sıfırın altında, 100 m ve ötesinde beş atış, 1,5 MOA içinde.", en: "Below freezing, five shots inside 1.5 MOA at 100 m or further." }, got: (s) => s.growth.groups.some((g) => (g.tempC ?? 9) < 0 && g.rangeM >= 100 && g.shots >= 5 && g.spreadMoa <= 1.5) },
  { id: "clean-kill", name: { tr: "Tek atış", en: "One shot" }, how: { tr: "Bir hayvanı tek ve temiz atışla al.", en: "Take one animal with a single clean shot." }, got: (s) => s.growth.cleanKills > 0 },
  { id: "clean-five", name: { tr: "Beş temiz", en: "Five clean" }, how: { tr: "Beş hayvanı tek ve temiz atışla al.", en: "Take five animals, each with a single clean shot." }, got: (s) => s.growth.cleanKills >= 5 },
  { id: "bench-club", name: { tr: "Tezgâh ustası", en: "Bench hand" }, how: { tr: "Benchrest etabında ortalama 1 MOA'nın altı.", en: "Average under 1 MOA on the benchrest stage." }, got: (s) => (s.stageBest["benchrest-100"]?.meanMoa ?? 99) < 1 },
  { id: "f-class", name: { tr: "600 yarda", en: "600 yards" }, how: { tr: "F-Class 600 yarda etabında en az %90.", en: "90% or better in F-Class at 600 yards." }, got: (s) => best(s, "f-class-600", 0.9) },
  { id: "week-five", name: { tr: "Tam hafta", en: "Full week" }, how: { tr: "Bir haftanın beş hedefini de tamamla.", en: "Meet all five goals of one week." }, got: (s) => Object.values(s.growth.weeks ?? {}).some((n) => n >= 5) },
  { id: "week-four", name: { tr: "Dört hafta", en: "Four weeks" }, how: { tr: "Dört ayrı haftada en az üç hedef.", en: "At least three goals in each of four weeks." }, got: (s) => Object.values(s.growth.weeks ?? {}).filter((n) => n >= 3).length >= 4 },
  { id: "real-day", name: { tr: "Gerçek poligon", en: "A real range" }, how: { tr: "Gerçek poligondaki bir gününü, ölçtüğün grupla deftere yaz.", en: "Log a day on a real range with the group you measured." }, got: (s) => (s.growth.real ?? []).some((r) => r.spreadCm !== null) },
  { id: "patient", name: { tr: "Sabırlı", en: "Patient" }, how: { tr: "Tek atışa bakıp kule çevirmeden, en az üç atışlık grupla sıfır kaydet.", en: "Save a zero from a group of three or more, without turning a turret after a single shot." }, got: (s) => Boolean(s.growth.patient) },
  { id: "pro-300", name: { tr: "Yardımsız 300", en: "300, unaided" }, how: { tr: "Göstergeler gizliyken, 300 m ve ötesinde beş atış, 1 MOA içinde.", en: "With the readings hidden, five shots inside 1 MOA at 300 m or further." }, got: (s) => s.growth.groups.some((g) => g.bare && !g.help && g.rangeM >= 300 && g.shots >= 5 && g.spreadMoa <= 1) },
];

/** Career steps. Each opens with the one before; what counts is the result, not the time. */
export interface CareerStep {
  id: string;
  name: { tr: string; en: string };
  needs: { words: { tr: string; en: string }; met: (s: SavedState) => boolean }[];
  /** Where to go for it. */
  path: string;
}

export const CAREER: CareerStep[] = [
  {
    id: "licence", name: { tr: "Avcı yeterliliği", en: "Hunter's proficiency" }, path: "/sandbox",
    needs: [
      { words: { tr: "Tüfeği sıfırla", en: "Zero the rifle" }, met: (s) => s.zeroDistanceM !== null },
      { words: { tr: "100 m'de üç atış, 3 MOA içinde", en: "Three shots inside 3 MOA at 100 m" }, met: (s) => group(s, 100, 3, 3) },
      { words: { tr: "Bir hayvanı tek ve temiz atışla al", en: "Take one animal with a single clean shot" }, met: (s) => s.growth.cleanKills > 0 },
    ],
  },
  {
    id: "club", name: { tr: "Kulüp yarışması", en: "Club match" }, path: "/stage/benchrest-100",
    needs: [
      { words: { tr: "Benchrest etabını bitir", en: "Finish the benchrest stage" }, met: (s) => s.stageBest["benchrest-100"]?.meanMoa != null },
      { words: { tr: "Rimfire PRS'te en az yarısı", en: "Half the points in Rimfire PRS" }, met: (s) => best(s, "rimfire", 0.5) },
    ],
  },
  {
    id: "regional", name: { tr: "Bölge maçı", en: "Regional match" }, path: "/stage/f-class-600",
    needs: [
      { words: { tr: "F-Class 600 yarda, en az %85", en: "F-Class at 600 yards, 85% or better" }, met: (s) => best(s, "f-class-600", 0.85) },
      { words: { tr: "PRS büyük küçük, en az %60", en: "PRS big and small, 60% or better" }, met: (s) => best(s, "prs-big-small", 0.6) },
    ],
  },
  {
    id: "prs", name: { tr: "PRS günü", en: "PRS match day" }, path: "/stage/prs-positions",
    needs: [
      { words: { tr: "PRS barikat, en az %75", en: "PRS barricade, 75% or better" }, met: (s) => best(s, "prs-barricade", 0.75) },
      { words: { tr: "PRS dört mesafe, en az %75", en: "PRS four distances, 75% or better" }, met: (s) => best(s, "prs-positions", 0.75) },
      { words: { tr: "F-Class 1000 yarda, en az %80", en: "F-Class at 1000 yards, 80% or better" }, met: (s) => best(s, "f-class-1000", 0.8) },
    ],
  },
];

export const careerAt = (s: SavedState): number => {
  const i = CAREER.findIndex((step) => !step.needs.every((n) => n.met(s)));
  return i < 0 ? CAREER.length : i;
};
