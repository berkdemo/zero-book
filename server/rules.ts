/** What the server decides by itself: whether a set of shots can be real, what it is worth, and who plays in which division. */
import { onFace, targetById } from "../src/data/targets";
import { extremeSpreadM } from "../src/game/dispersion";
import { dailyChallenge } from "../src/game/growth";
import { scoreRing } from "../src/game/scoring";

export interface SentShot { xM: number; yM: number; atS: number }
export type Verdict = { ok: true; score: number; spreadMoa: number; review: boolean } | { ok: false; why: string };

const DAY = 86400000;
export const DIVISION_SIZE = 20;

export function boardSpec(board: string) {
  const day = /^day-(\d{1,6})$/.exec(board);
  return day ? dailyChallenge(new Date(Number(day[1]) * DAY)) : null;
}

/** The score is counted here from the holes. What the player's own copy says it scored is never asked. */
export function judge(board: string, shots: unknown, now: number, diameterIn: unknown = 0.224): Verdict {
  const spec = boardSpec(board);
  if (!spec) return { ok: false, why: "board" };
  if (Math.abs(Number(board.slice(4)) - Math.floor(now / DAY)) > 1) return { ok: false, why: "day" };
  const [part] = spec.parts;
  if (!Array.isArray(shots) || shots.length !== part.shots) return { ok: false, why: "count" };
  const holeRadiusM = (Math.min(0.51, Math.max(0.17, Number(diameterIn) || 0.224)) * 0.0254) / 2;
  let last = -Infinity;
  for (const s of shots as SentShot[]) {
    if (![s?.xM, s?.yM, s?.atS].every((v) => typeof v === "number" && Number.isFinite(v))) return { ok: false, why: "numbers" };
    if (s.atS < 0 || s.atS > 7200 || s.atS - last < 0.15) return { ok: false, why: "pace" };
    last = s.atS;
  }
  const clean = shots as SentShot[];
  const face = targetById(part.target);
  const score = clean.reduce((sum, s) => sum + (onFace(face, s.xM, s.yM) ? scoreRing(s.xM, s.yM, face.rings, holeRadiusM).value : 0), 0);
  const spreadMoa = (Math.atan2(extremeSpreadM(clean), part.distanceM) * 10800) / Math.PI;
  // No rifle in the catalogue holds five shots inside this. It waits for a person to look.
  return { ok: true, score, spreadMoa, review: spreadMoa < 0.15 };
}

/** Twenty to a division by last week's total. The top four and the bottom four of each will meet others next week by themselves. */
export function divisions(lastWeek: { player: string; total: number }[]): Map<string, number> {
  const order = [...lastWeek].sort((a, b) => b.total - a.total || (a.player < b.player ? -1 : 1));
  return new Map(order.map((p, i) => [p.player, Math.floor(i / DIVISION_SIZE) + 1]));
}

/** Monday to Sunday as day numbers, UTC. */
export function weekDays(now: number, back = 0): number[] {
  const today = Math.floor(now / DAY);
  const monday = today - ((today + 3) % 7) - back * 7;
  return Array.from({ length: 7 }, (_, i) => monday + i);
}

export function retention(firsts: Map<string, number>, seen: Map<string, Set<number>>, today: number): Record<"d1" | "d7" | "d30", number | null> {
  const share = (n: number) => {
    const old = [...firsts].filter(([, first]) => first + n < today);
    return old.length ? old.filter(([p, first]) => seen.get(p)?.has(first + n)).length / old.length : null;
  };
  return { d1: share(1), d7: share(7), d30: share(30) };
}
