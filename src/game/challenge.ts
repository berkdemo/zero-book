/** Courses shot against others without a server: a code that carries one attempt, and the month's course with one rifle for all. Pure rules. */
import { STAGES, type StageSpec } from "../data/stages";
import { dailyChallenge, dayNumber } from "./growth";
import { bookShot, openStage, resultOf, startStage, type StageResult } from "./stageRun";

/** One attempt at a day's course. Holes in centimetres right and up of the centre. */
export interface Attempt {
  day: number;
  name: string;
  kit: string;
  /** Bullet diameter, inches. A wider hole touches the next ring sooner. */
  holeIn: number;
  holes: [number, number][];
}

/** Somebody else's attempt, and ours at the same course. */
export interface Rival extends Attempt {
  id: string;
  mine?: Attempt;
}

/** How long a challenge may be answered, days after the course. */
export const OPEN_DAYS = 7;
const PREFIX = "ZBC1.";

export const dayDate = (day: number): Date => new Date(day * 86400000);

/** Two digits from the text itself: a code cut short or mistyped is noticed. */
const sum = (text: string): string => ([...text].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381) % 1296).toString(36).padStart(2, "0");

export function challengeCode(a: Attempt): string {
  const bytes = new TextEncoder().encode(JSON.stringify([a.day, a.name, a.kit, a.holeIn, a.holes]));
  const body = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${PREFIX}${body}.${sum(body)}`;
}

/** Reads what a friend sent. The points are never read from it: they are counted again from the holes. */
export function readChallenge(given: string, today: number): Rival | "broken" | "late" {
  const [, body, check] = /ZBC1\.([\w-]+)\.([0-9a-z]{2})\b/.exec(given.replace(/\s/g, "")) ?? [];
  if (!body || body.length > 4000 || sum(body) !== check) return "broken";
  try {
    const bin = atob(body.replace(/-/g, "+").replace(/_/g, "/"));
    const [day, name, kit, holeIn, holes] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as unknown[];
    const words = (v: unknown) => (typeof v === "string" ? v.replace(/\p{C}/gu, " ").trim().slice(0, 60) : "");
    const near = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
    if (!near(day, 20000, today + 1) || !Number.isInteger(day) || !near(holeIn, 0.17, 0.51)) return "broken";
    if (!Array.isArray(holes) || holes.length !== 5 || !holes.every((h) => Array.isArray(h) && h.length === 2 && h.every((v) => near(v, -2000, 2000)))) return "broken";
    if ((day as number) + OPEN_DAYS < today) return "late";
    return { id: `${day}-${check}${sum(body + check)}`, day: day as number, name: words(name) || "?", kit: words(kit), holeIn: holeIn as number, holes: holes as [number, number][] };
  } catch {
    return "broken";
  }
}

/** The points of an attempt, by the same rules as on the line. */
export function scoreOf(a: Attempt): StageResult {
  const run = openStage(dailyChallenge(dayDate(a.day)));
  startStage(run, 0);
  for (const [x, y] of a.holes) bookShot(run, x / 100, y / 100, (a.holeIn * 0.0254) / 2, 0, 0);
  return resultOf(run);
}

/** Above zero: `a` won. Points first, then X's. */
export const compare = (a: Attempt, b: Attempt): number => {
  const [p, q] = [scoreOf(a), scoreOf(b)];
  return p.score - q.score || p.xs - q.xs;
};

/** The course of a rival's day under its own name, so that it can be answered on another day. */
export const rivalSpec = (r: Rival): StageSpec => ({ ...dailyChallenge(dayDate(r.day)), id: `vs-${r.id}`, name: { tr: `Rakip: ${r.name}`, en: `Against ${r.name}` } });

/** Keeps the newest. */
export const keepRival = (list: Rival[], r: Rival): Rival[] => (list.some((x) => x.id === r.id) ? list : [r, ...list].slice(0, 20));

export const monthId = (date: Date): string => `month-${date.toISOString().slice(0, 7)}`;

/** What the server's owner may set for a month instead of the usual far distance. Nothing else can change, so every month stays comparable. */
export interface MonthPlan { id: string; farM: number; windMps: number }
export const readPlan = (v: unknown): MonthPlan | null => {
  const p = (v ?? {}) as Partial<MonthPlan>;
  return /^month-\d{4}-\d{2}$/.test(String(p.id)) && [200, 300, 400].includes(Number(p.farM)) && typeof p.windMps === "number" && p.windMps >= 0 && p.windMps <= 6 ? { id: p.id!, farM: Number(p.farM), windMps: p.windMps } : null;
};
let plan: MonthPlan | null = null;
export const setMonthPlan = (v: unknown): void => void (plan = readPlan(v));

/** One course a month, for everybody with the same lent rifle. Smaller groups win; nothing about the player's own kit counts. */
export function monthlyCourse(date: Date): StageSpec {
  const [y, m] = [date.getUTCFullYear(), date.getUTCMonth()];
  const n = y * 12 + m;
  const own = plan?.id === monthId(date) ? plan : null;
  const far = own?.farM ?? [200, 300, 400][n % 3];
  const name = (lang: string) => new Date(Date.UTC(y, m, 1)).toLocaleDateString(lang, { month: "long", timeZone: "UTC" });
  return {
    ...STAGES[0],
    id: monthId(date),
    basis: undefined,
    name: { tr: `Ayın isabeti, ${name("tr")}`, en: `Accuracy of the month, ${name("en")}` },
    brief: { tr: `100 m'de ve ${far} m'de beşer atışlık ikişer grup. Herkes aynı ödünç tüfekle atar, sonuç grupların ortalamasıdır.`, en: `Two groups of five at 100 m and two at ${far} m. Everybody shoots the same lent rifle; the result is the mean of the groups.` },
    mapId: far > 300 ? "texas" : "club",
    timeOfDay: "morning",
    weather: "clear",
    windMps: own?.windMps ?? 1,
    windClock: 1 + (n % 12),
    gust: 0.2,
    seed: n % 1000,
    parS: 0,
    scoring: "group",
    pointsPerHit: 0,
    moveS: 0,
    oneRifle: true,
    calibers: [],
    parts: [100, 100, far, far].map((distanceM) => ({ distanceM, target: "mishen4", position: "bench", shots: 5 })),
  };
}

/** Hours and minutes until the day changes everywhere at once. */
export function untilTomorrow(now: Date): { h: number; m: number } {
  const left = Math.ceil(((dayNumber(now) + 1) * 86400000 - now.getTime()) / 60000);
  return { h: Math.floor(left / 60), m: left % 60 };
}
