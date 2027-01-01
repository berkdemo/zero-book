/** What a tester hands over: notes with stars, and a few counts. All of it stays on the computer until the player saves the file. Pure. */

export interface Note {
  at: string;
  /** One to five, or none given. */
  stars: number | null;
  words: string;
  /** What was played last. */
  about: string;
  /** May these words be shown to others with the name given here? */
  quote?: string;
}

export interface Beta {
  on: boolean;
  visits: number;
  /** Visits that were closed the normal way. */
  clean: number;
  open: boolean;
  days: string[];
  notes: Note[];
}

export const FRESH_BETA: Beta = { on: false, visits: 0, clean: 0, open: false, days: [], notes: [] };

export function readBeta(saved: unknown): Beta {
  const s = (saved && typeof saved === "object" ? saved : {}) as Partial<Beta>;
  const count = (v: unknown) => (typeof v === "number" && v >= 0 ? Math.floor(v) : 0);
  return {
    on: s.on === true, visits: count(s.visits), clean: count(s.clean), open: s.open === true,
    days: Array.isArray(s.days) ? s.days.filter((d) => typeof d === "string").slice(-120) : [],
    notes: Array.isArray(s.notes) ? s.notes.filter((n) => n && typeof n.words === "string").slice(-50) : [],
  };
}

/** The game opens. A visit still marked open was never closed: the game or the computer went down. */
export function visit(b: Beta, day: string): void {
  if (!b.on) return;
  b.visits += 1;
  b.open = true;
  if (!b.days.includes(day)) b.days = [...b.days, day].slice(-120);
}

export function leave(b: Beta): void {
  if (!b.on || !b.open) return;
  b.open = false;
  b.clean += 1;
}

/** Back from the background of a phone or tab: the visit goes on. */
export function back(b: Beta): void {
  if (!b.on || b.open || !b.clean) return;
  b.open = true;
  b.clean -= 1;
}

export interface BetaFile {
  kind: "zero-book-beta";
  build: string;
  device: string;
  skill: string;
  firstLesson: boolean;
  minutes: number;
  visits: number;
  clean: number;
  days: number;
  notes: Note[];
  picture?: string;
}

export interface Board {
  testers: number;
  /** Share of testers who finished the first lesson. */
  firstLesson: number | null;
  minutesPerVisit: number | null;
  crashFree: number | null;
  /** Came on a second day. */
  cameBack: number | null;
  stars: number | null;
  ratings: number;
}

const share = (a: number, b: number): number | null => (b ? a / b : null);

export function board(files: BetaFile[], only: { device?: string; skill?: string } = {}): Board {
  const all = files.filter((f) => f.kind === "zero-book-beta" && (!only.skill || f.skill === only.skill) && (!only.device || f.device.toLowerCase().includes(only.device.toLowerCase())));
  const sum = (of: (f: BetaFile) => number) => all.reduce((n, f) => n + of(f), 0);
  const stars = all.flatMap((f) => f.notes.map((n) => n.stars)).filter((v): v is number => v !== null);
  const visits = sum((f) => f.visits);
  return {
    testers: all.length,
    firstLesson: share(sum((f) => Number(f.firstLesson)), all.length),
    minutesPerVisit: share(sum((f) => f.minutes), visits),
    crashFree: share(sum((f) => f.clean), visits),
    cameBack: share(sum((f) => Number(f.days > 1)), all.length),
    stars: share(stars.reduce((n, v) => n + v, 0), stars.length),
    ratings: stars.length,
  };
}
