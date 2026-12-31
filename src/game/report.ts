/** What an instructor gets from a student: a small file, no account and no server. */
import type { SavedState } from "../data/schema";
import { LESSONS } from "../data/lessons";
import { STAGES } from "../data/stages";

export interface StudentReport {
  kind: "zero-book-student";
  version: 1;
  name: string;
  date: string;
  lessonsDone: string[];
  rounds: number;
  bestGroupMoa: number | null;
  rifle: string;
  zeroM: number | null;
  stages: { id: string; score: number; max: number; meanMoa: number | null }[];
}

/** The optional safety lesson does not hold up a certificate. */
export const NEEDED = LESSONS.filter((l) => l.id !== "safety").map((l) => l.id);

export function academyDone(lessonsDone: string[]): boolean {
  return NEEDED.every((id) => lessonsDone.includes(id));
}

export function reportOf(state: SavedState, name: string, now: Date): StudentReport {
  const best = state.bestGroup;
  return {
    kind: "zero-book-student",
    version: 1,
    name: name.trim().slice(0, 60),
    date: now.toISOString().slice(0, 10),
    lessonsDone: NEEDED.filter((id) => state.lessonsDone.includes(id)),
    rounds: state.roundsFired,
    bestGroupMoa: best ? (Math.atan2(best.spreadM, best.distanceM) * 10800) / Math.PI : null,
    rifle: state.profile.name,
    zeroM: state.zeroDistanceM,
    stages: STAGES.flatMap((s) => {
      const r = state.stageBest[s.id];
      return r ? [{ id: s.id, score: r.score, max: r.max, meanMoa: r.meanMoa }] : [];
    }),
  };
}

const num = (v: unknown, max = 1e9): number => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);

/** Files come from other people. Anything unknown is dropped. */
export function readReport(text: string): StudentReport | null {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (raw?.kind !== "zero-book-student" || typeof raw.name !== "string") return null;
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    kind: "zero-book-student",
    version: 1,
    name: raw.name.slice(0, 60) || "?",
    date: typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : "",
    lessonsDone: NEEDED.filter((id) => list(raw.lessonsDone).includes(id)),
    rounds: Math.round(num(raw.rounds)),
    bestGroupMoa: raw.bestGroupMoa === null || raw.bestGroupMoa === undefined ? null : num(raw.bestGroupMoa, 1000),
    rifle: typeof raw.rifle === "string" ? raw.rifle.slice(0, 80) : "",
    zeroM: raw.zeroM ? num(raw.zeroM, 3000) : null,
    stages: list(raw.stages).flatMap((s) => {
      const known = STAGES.find((k) => k.id === (s as { id?: unknown })?.id);
      return known ? [{ id: known.id, score: num(s.score), max: num(s.max), meanMoa: s.meanMoa === null ? null : num(s.meanMoa, 1000) }] : [];
    }),
  };
}

/** A cell that starts like a formula is quoted, so a spreadsheet shows it as text. */
const cell = (v: string | number) => {
  const s = String(v);
  return `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export function reportsCsv(rows: StudentReport[], heads: string[]): string {
  const body = rows.map((r) => [r.name, r.date, r.lessonsDone.length, NEEDED.length, r.rounds, r.bestGroupMoa === null ? "" : r.bestGroupMoa.toFixed(2), r.zeroM ?? "", r.rifle, r.stages.map((s) => `${s.id} ${s.meanMoa === null ? `${s.score}/${s.max}` : `${s.meanMoa.toFixed(2)} MOA`}`).join("; ")]);
  return `\uFEFF${[heads, ...body].map((row) => row.map(cell).join(",")).join("\r\n")}`;
}
