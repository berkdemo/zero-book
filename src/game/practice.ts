/** What to practise next, how the week went, and shooting done on a real range. Pure rules. */
import { dayNumber, moaAt, type GroupLog } from "./growth";

export type PracticeSkill = "zero" | "trigger" | "distance" | "wind" | "position";

/** One visit to a real range, typed in by the player. */
export interface RealSession {
  id: string;
  /** Local day, YYYY-MM-DD. */
  date: string;
  rifle: string;
  ammo: string;
  rangeM: number;
  rounds: number;
  /** Best group, widest hole to hole. Null when it was not measured. */
  spreadCm: number | null;
  groupShots: number;
  weather: string;
  /** Price of one round on that day, in the player's own money. */
  price: number;
}

export interface SkillRead {
  skill: PracticeSkill;
  /** Mean error in MOA over the last twenty groups that say something about it. */
  moa: number | null;
  groups: number;
  /** Error over what a good shooter with this kit manages. Above 1 there is work to do. */
  load: number | null;
}

const SOURCES: Record<PracticeSkill, { fits: (g: GroupLog) => boolean; error: (g: GroupLog) => number; goodMoa: number }> = {
  zero: { fits: (g) => g.rangeM <= 100 && Math.abs(g.crossMps) < 1.5, error: (g) => Math.hypot(g.offXMoa, g.offYMoa), goodMoa: 0.5 },
  trigger: { fits: (g) => g.shots >= 3, error: (g) => g.spreadMoa, goodMoa: 1.8 },
  distance: { fits: (g) => g.rangeM >= 200, error: (g) => Math.abs(g.offYMoa), goodMoa: 0.6 },
  wind: { fits: (g) => g.rangeM >= 100 && Math.abs(g.crossMps) >= 1, error: (g) => Math.abs(g.offXMoa), goodMoa: 0.6 },
  position: { fits: (g) => g.shots >= 3 && Boolean(g.pos) && g.pos !== "bench", error: (g) => g.spreadMoa, goodMoa: 3 },
};
const SKILLS = Object.keys(SOURCES) as PracticeSkill[];

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

export function readSkills(log: GroupLog[]): SkillRead[] {
  return SKILLS.map((skill) => {
    const { fits, error, goodMoa } = SOURCES[skill];
    const last = log.filter(fits).slice(-20);
    const moa = last.length ? mean(last.map(error)) : null;
    return { skill, moa, groups: last.length, load: moa === null ? null : moa / goodMoa };
  });
}

/** Three exercises: what has never been shot comes first after the worst one, then the rest by how far off it is. */
export function planFor(log: GroupLog[], skipped: PracticeSkill[] = []): PracticeSkill[] {
  const read = readSkills(log).filter((r) => !skipped.includes(r.skill));
  // Three groups are the least that say anything.
  const known = read.filter((r) => r.groups >= 3).sort((a, b) => b.load! - a.load!);
  const fresh = read.filter((r) => r.groups < 3);
  return [...known.slice(0, 1), ...fresh, ...known.slice(1)].slice(0, 3).map((r) => r.skill);
}

/** Days practised in a row, one day off in any seven forgiven. */
export function gentleStreak(days: number[], today: number): number {
  const set = new Set(days);
  let at = set.has(today) ? today : today - 1;
  let n = 0;
  let lastRest = Infinity;
  while (set.has(at) || (n > 0 && set.has(at - 1) && lastRest - at >= 7)) {
    if (set.has(at)) n++;
    else lastRest = at;
    at--;
  }
  return n;
}

export const dayOf = (date: string): number => dayNumber(new Date(`${date}T00:00:00Z`));

export interface Week {
  groups: number;
  moa: number | null;
}

/** The last seven days against the seven before. */
export function weeks(log: GroupLog[], today: number): { now: Week; before: Week } {
  const of = (from: number, to: number): Week => {
    const g = log.filter((x) => dayOf(x.date) > from && dayOf(x.date) <= to);
    return { groups: g.length, moa: g.length ? mean(g.map((x) => x.spreadMoa)) : null };
  };
  return { now: of(today - 7, today), before: of(today - 14, today - 7) };
}

/** Smallest group at each distance, five shots or the most that were fired. */
export function bests(log: GroupLog[]): { rangeM: number; spreadMoa: number; shots: number; date: string }[] {
  const by = new Map<number, GroupLog>();
  for (const g of log) {
    const old = by.get(g.rangeM);
    if (g.shots >= 3 && (!old || g.shots > old.shots || (g.shots === old.shots && g.spreadMoa < old.spreadMoa))) by.set(g.rangeM, g);
  }
  return [...by.values()].sort((a, b) => a.rangeM - b.rangeM).map(({ rangeM, spreadMoa, shots, date }) => ({ rangeM, spreadMoa, shots, date }));
}

/** Weeks of a month, Monday first. Null pads the ends. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

export const realMoa = (s: RealSession): number | null => (s.spreadCm === null ? null : moaAt(s.spreadCm / 100, s.rangeM));

export function realTotals(list: RealSession[]): { visits: number; rounds: number; cost: number; moa: number | null } {
  const moa = list.map(realMoa).filter((v) => v !== null);
  return { visits: list.length, rounds: list.reduce((s, r) => s + r.rounds, 0), cost: list.reduce((s, r) => s + r.rounds * r.price, 0), moa: moa.length ? mean(moa) : null };
}

/** The first thing wrong with a typed session, by field name. */
export function realFault(s: RealSession, today: string): keyof RealSession | null {
  const inside = (v: number, low: number, high: number) => Number.isFinite(v) && v >= low && v <= high;
  if (!/^\d{4}-\d\d-\d\d$/.test(s.date) || !Number.isFinite(dayOf(s.date)) || s.date > today) return "date";
  if (!s.rifle.trim()) return "rifle";
  if (!inside(s.rangeM, 5, 3000)) return "rangeM";
  if (!inside(s.rounds, 1, 5000)) return "rounds";
  if (s.spreadCm !== null && !inside(s.spreadCm, 0.1, 500)) return "spreadCm";
  if (!inside(s.price, 0, 100000)) return "price";
  return null;
}
