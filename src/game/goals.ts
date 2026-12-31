/** Five goals a week over several skills, the player's division, and what one visit to the range brought. Plain rules. */
import type { GroupLog } from "./growth";
import { dayNumber } from "./growth";

export type GoalSkill = "trigger" | "zero" | "distance" | "steady" | "course";
type Words = { tr: string; en: string };

export interface Goal {
  id: string;
  skill: GoalSkill;
  words: Words;
  /** Judged from what was shot this week alone. */
  met: (groups: GroupLog[], courses: number[]) => boolean;
}

export const GOAL_SKILLS: Record<GoalSkill, Words> = {
  trigger: { tr: "Tetik", en: "Trigger" },
  zero: { tr: "Sıfır", en: "Zero" },
  distance: { tr: "Mesafe", en: "Distance" },
  steady: { tr: "İstikrar", en: "Consistency" },
  course: { tr: "Günün görevi", en: "Daily course" },
};

const tight = (rangeM: number, shots: number, moa: number) => (g: GroupLog) => g.rangeM >= rangeM && g.shots >= shots && g.spreadMoa <= moa;
const centred = (rangeM: number, moa: number) => (g: GroupLog) => g.rangeM >= rangeM && g.shots >= 3 && Math.hypot(g.offXMoa, g.offYMoa) <= moa;
const some = (id: string, skill: GoalSkill, tr: string, en: string, ok: (g: GroupLog) => boolean, times = 1): Goal => ({ id, skill, words: { tr, en }, met: (groups) => groups.filter(ok).length >= times });

export const GOALS: Goal[] = [
  some("t100", "trigger", "100 m'de beş atış, 1,5 MOA içinde", "Five shots inside 1.5 MOA at 100 m", tight(100, 5, 1.5)),
  some("t3", "trigger", "100 m'de üç atış, 1 MOA içinde", "Three shots inside 1 MOA at 100 m", tight(100, 3, 1)),
  some("t2", "trigger", "Üç grup, her biri 2 MOA içinde", "Three groups, each inside 2 MOA", tight(50, 3, 2), 3),
  some("z100", "zero", "100 m'de grubun ortası merkeze 0,5 MOA'dan yakın", "A group at 100 m centred within 0.5 MOA", centred(100, 0.5)),
  some("z200", "zero", "200 m'de grubun ortası merkeze 0,75 MOA'dan yakın", "A group at 200 m centred within 0.75 MOA", centred(200, 0.75)),
  some("z2", "zero", "İki grup, ikisinin ortası da 1 MOA içinde", "Two groups, both centred within 1 MOA", centred(50, 1), 2),
  some("d200", "distance", "200 m'de beş atış, 2 MOA içinde", "Five shots inside 2 MOA at 200 m", tight(200, 5, 2)),
  some("d300", "distance", "300 m'de beş atış, 2,5 MOA içinde", "Five shots inside 2.5 MOA at 300 m", tight(300, 5, 2.5)),
  { id: "d3", skill: "distance", words: { tr: "Üç ayrı mesafede birer grup", en: "One group at each of three distances" }, met: (groups) => new Set(groups.map((g) => g.rangeM)).size >= 3 },
  { id: "s5", skill: "steady", words: { tr: "Art arda beş grup, en büyüğü en küçüğünün iki katını geçmesin", en: "Five groups in a row, the largest no more than twice the smallest" }, met: (groups) => groups.some((_, i) => {
    const run = groups.slice(i, i + 5).map((g) => g.spreadMoa);
    return run.length === 5 && Math.max(...run) <= 2 * Math.min(...run);
  }) },
  { id: "s3", skill: "steady", words: { tr: "Aynı mesafede üç grup, ortalaması 2 MOA içinde", en: "Three groups at one distance, averaging inside 2 MOA" }, met: (groups) => [...new Set(groups.map((g) => g.rangeM))].some((m) => {
    const sizes = groups.filter((g) => g.rangeM === m).map((g) => g.spreadMoa);
    return sizes.length >= 3 && sizes.reduce((a, b) => a + b, 0) / sizes.length <= 2;
  }) },
  { id: "c2", skill: "course", words: { tr: "Günün görevini iki ayrı günde at", en: "Shoot the daily course on two days" }, met: (_, courses) => courses.length >= 2 },
  { id: "c40", skill: "course", words: { tr: "Bir günün görevinde 50 üzerinden 40", en: "40 of 50 in a daily course" }, met: (_, courses) => courses.some((v) => v >= 40) },
];

/** The Monday of that day, as a day number. 1 January 1970 was a Thursday. */
export const weekStart = (day: number): number => day - ((day + 3) % 7);

/** The same five for everybody, one from each skill. */
export function weekGoals(monday: number): Goal[] {
  return (Object.keys(GOAL_SKILLS) as GoalSkill[]).map((skill, i) => {
    const pool = GOALS.filter((g) => g.skill === skill);
    return pool[Math.floor(monday / 7 + i) % pool.length];
  });
}

/** Which of a week's goals are met by what is in the log. `daily` holds the best score of each course by its id. */
export function weekMet(monday: number, log: GroupLog[], daily: Record<string, number>): boolean[] {
  const inside = (day: number) => day >= monday && day < monday + 7;
  const groups = log.filter((g) => g.date && inside(dayNumber(new Date(g.date))));
  const courses = Object.entries(daily).filter(([id]) => inside(Number(id.slice(4)))).map(([, v]) => v);
  return weekGoals(monday).map((g) => g.met(groups, courses));
}

/** Best result of each week. The log forgets old groups, this does not. */
export function keepWeek(weeks: Record<string, number>, monday: number, met: number): Record<string, number> {
  const had = weeks[monday] ?? 0;
  return met > had ? { ...weeks, [monday]: met } : weeks;
}

export type Division = "beginner" | "intermediate" | "advanced" | "expert";
export const DIVISIONS: Record<Division, Words> = {
  beginner: { tr: "Başlangıç", en: "Beginner" },
  intermediate: { tr: "Orta", en: "Intermediate" },
  advanced: { tr: "İleri", en: "Advanced" },
  expert: { tr: "Uzman", en: "Expert" },
};

/** From the middle of the last twenty groups at 100 m or further: size plus distance from the centre, MOA. Null under five. */
export function division(log: GroupLog[]): { id: Division; moa: number } | null {
  const errors = log.filter((g) => g.rangeM >= 100 && g.shots >= 3).slice(-20).map((g) => g.spreadMoa / 2 + Math.hypot(g.offXMoa, g.offYMoa)).sort((a, b) => a - b);
  if (errors.length < 5) return null;
  const moa = errors[Math.floor(errors.length / 2)];
  return { id: moa <= 0.8 ? "expert" : moa <= 1.6 ? "advanced" : moa <= 3 ? "intermediate" : "beginner", moa };
}

export interface Visit { groups: number; rounds: number; meanMoa: number; bestMoa: number; bestRangeM: number; before: number | null }

/** What one visit brought, against the last ten groups before it. Null when no group was finished. */
export function visitOf(log: GroupLog[], from: number): Visit | null {
  const mine = log.slice(from);
  if (!mine.length) return null;
  const mean = (a: GroupLog[]) => a.reduce((s, g) => s + g.spreadMoa, 0) / a.length;
  const best = mine.reduce((a, b) => (b.spreadMoa < a.spreadMoa ? b : a));
  const old = log.slice(Math.max(0, from - 10), from);
  return { groups: mine.length, rounds: mine.reduce((s, g) => s + g.shots, 0), meanMoa: mean(mine), bestMoa: best.spreadMoa, bestRangeM: best.rangeM, before: old.length >= 3 ? mean(old) : null };
}

/** The last group in the log beats every earlier one of at least as many shots at that distance. The first one is no record. */
export function isRecord(log: GroupLog[]): boolean {
  const now = log[log.length - 1];
  const old = log.slice(0, -1).filter((g) => g.rangeM === now?.rangeM && g.shots >= now.shots);
  return old.length > 0 && now.shots >= 3 && old.every((g) => g.spreadMoa > now.spreadMoa);
}
