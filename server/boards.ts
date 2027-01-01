/** Scores, tables, duels and the second look at ranked results. */
import { cleanKit, matchShot, type MatchKit, type MatchSettings, type ShotIn } from "../src/net/match";
import { DAY, Refused, word, type Handler, type Kit } from "./kit";
import { boardSpec, divisions, judge, weekDays, type SentShot } from "./rules";

/** Shot with the game's correction advice on, a result goes to its own table. */
export const HELPED = "+help";
/** Who stands first when the points are equal. The screen shows the same words. */
export const TIES = "score DESC, spread ASC, at ASC";
const KEEP_MS = 10000;

export function makeBoards(k: Kit) {
  const { one, all, run, both, limit, text, must, now, tell } = k;
  const pages = new Map<string, { at: number; rows: Record<string, unknown>[] }>();
  const forget = (board: string) => [...pages.keys()].filter((p) => p.startsWith(`${board}|`)).forEach((p) => pages.delete(p));
  const dayOf = (board: string) => board.replace(HELPED, "").replace(/^duel-[A-Z0-9]{8}-/, "");
  const duelOf = (board: string) => /^duel-[A-Z0-9]{8}-day-\d+$/.test(board);
  const inClub = (club: string, player: string) => {
    if (!one("SELECT 1 AS x FROM members WHERE club = ? AND player = ?", club, player)) throw new Refused(403, "club");
  };

  const table = (board: string, scope: string, id: string) => {
    const key = `${board}|${scope}${scope === "friends" ? id : ""}`;
    const kept = pages.get(key);
    if (kept && now() - kept.at < KEEP_MS) return kept.rows;
    const friends = scope === "friends";
    const club = scope.startsWith("club ") ? scope.slice(5) : null;
    const rows = all(
      `SELECT s.player, p.name, s.score, s.spread, ROW_NUMBER() OVER (ORDER BY ${TIES}) AS place FROM scores s JOIN players p ON p.id = s.player
       WHERE s.board = ? AND s.review = 0
       ${club ? "AND s.player IN (SELECT player FROM members WHERE club = ?)" : ""}
       ${friends ? "AND (s.player = ? OR s.player IN (SELECT CASE WHEN asker = ? THEN other ELSE asker END FROM friends WHERE state = 'friends' AND (asker = ? OR other = ?)))" : ""}
       ORDER BY place`, board, ...(club ? [club] : []), ...(friends ? [id, id, id, id] : []));
    if (pages.size > 500) pages.clear();
    pages.set(key, { at: now(), rows });
    return rows;
  };
  const weekTotals = (back: number) => {
    const days = weekDays(now(), back).map((d) => `day-${d}`);
    // One result a day counts, with the advice on or off, whichever is better.
    const both = days.flatMap((d) => [d, d + HELPED]);
    return all(`SELECT s.player, p.name, SUM(s.top) AS total, COUNT(*) AS days FROM (SELECT player, REPLACE(board, '${HELPED}', '') AS day, MAX(score) AS top FROM scores WHERE review = 0 AND board IN (${both.map(() => "?").join()}) GROUP BY player, day) s JOIN players p ON p.id = s.player GROUP BY s.player ORDER BY total DESC, days ASC, p.name`, ...both) as { player: string; name: string; total: number; days: number }[];
  };

  const routes: Record<string, Handler> = {
    "POST scores": ({ me, body }) => {
      const id = must(me).id;
      limit(`score ${id}`, 12);
      const asked = text(body.board, 5, 60, "board");
      const duel = duelOf(asked);
      const board = !duel && body.helped === true ? `${asked}${HELPED}` : asked;
      const v = judge(dayOf(asked), body.shots, now(), body.diameterIn);
      if (!v.ok) throw new Refused(422, v.why);
      const fault = one("SELECT why FROM faults WHERE since <= ? AND until > ?", now(), now());
      if (fault) throw new Refused(503, "fault");
      return both(() => {
        const old = one("SELECT score, spread, review FROM scores WHERE board = ? AND player = ?", board, id);
        if (duel) {
          // A duel is one try each, two players.
          if (old) throw new Refused(409, "one try");
          if (Number(one("SELECT COUNT(*) AS n FROM scores WHERE board = ?", board)?.n) >= 2) throw new Refused(409, "full");
        }
        // Taken off by a person: a new try does not put it back by itself.
        if (Number(old?.review) === 2) throw new Refused(409, "removed");
        if (!old || v.score > Number(old.score) || (v.score === Number(old.score) && v.spreadMoa < Number(old.spread))) {
          run("INSERT OR REPLACE INTO scores (board, player, score, spread, shots, review, at, assist) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", board, id, v.score, v.spreadMoa, JSON.stringify({ shots: body.shots, diameterIn: Number(body.diameterIn) || 0.224 }), v.review ? 1 : 0, now(), board === asked ? 0 : 1);
          forget(board);
          if (v.review) tell(id, "looked-at", board);
        }
        return { score: v.score, review: v.review };
      });
    },
    "GET boards/:": ({ path, query, me }) => {
      const board = path[1];
      if (!boardSpec(dayOf(board))) throw new Refused(404, "board");
      const club = query.get("club");
      const scope = club ? `club ${club}` : query.get("scope") === "friends" ? "friends" : "all";
      if (club) inClub(club, must(me).id);
      if (scope === "friends") must(me);
      const rows = table(board, scope, me?.id ?? "");
      const show = (r: Record<string, unknown>) => ({ place: r.place, name: r.name, score: r.score, spread: r.spread, ...(r.player === me?.id ? { me: true } : {}) });
      const at = me ? rows.findIndex((r) => r.player === me.id) : -1;
      return { rows: rows.slice(0, 100).map(show), of: rows.length, near: at >= 100 ? rows.slice(at - 2, at + 3).map(show) : [], ties: TIES };
    },
    "GET league": ({ me }) => {
      const id = must(me).id;
      const division = divisions(weekTotals(1));
      const last = Math.max(1, ...division.values());
      const mine = division.get(id) ?? last;
      return { division: mine, table: weekTotals(0).filter((p) => (division.get(p.player) ?? last) === mine).map(({ name, total, days }) => ({ name, total, days })) };
    },
    "POST duels": ({ me, ip }) => {
      must(me);
      limit(`duel ${ip}`, 20);
      return { board: `duel-${word()}-day-${Math.floor(now() / DAY)}` };
    },
    "GET duels/:": ({ me, path }) => {
      const id = must(me).id;
      if (!duelOf(path[1])) throw new Refused(404, "duel");
      const two = all("SELECT s.player, p.name, s.score, s.spread, s.shots FROM scores s JOIN players p ON p.id = s.player WHERE s.board = ?", path[1]);
      // Until you have shot, you learn only that the other one has.
      const shown = two.some((r) => r.player === id);
      return { done: two.length, results: shown ? two.map(({ name, score, spread, shots }) => ({ name, score, spread, shots: shotsOf(shots).shots })) : [] };
    },
    "POST appeals": ({ me, body }) => {
      const id = must(me).id;
      limit(`appeal ${id}`, 3);
      const board = text(body.board, 5, 60, "board");
      if (!one("SELECT 1 AS x FROM scores WHERE board = ? AND player = ? AND review > 0", board, id)) throw new Refused(404, "board");
      if (one("SELECT 1 AS x FROM appeals WHERE player = ? AND board = ? AND state = 'open'", id, board)) throw new Refused(409, "already");
      run("INSERT INTO appeals (player, board, words, at) VALUES (?, ?, ?, ?)", id, board, text(body.words, 3, 1000, "words"), now());
      return { ok: true };
    },
  };

  /** Flies some finished matches again from what was sent. A difference waits for a person; nobody loses an account over it. */
  const recheck = (most = 5): { looked: number; odd: number } => {
    let odd = 0;
    const list = all("SELECT id, settings, seed, shots, inputs FROM matches WHERE checked IS NULL ORDER BY RANDOM() LIMIT ?", most);
    for (const m of list) {
      const settings = JSON.parse(String(m.settings)) as MatchSettings;
      const inputs = JSON.parse(String(m.inputs)) as Record<string, { kit: MatchKit; sent: (ShotIn & { at: number })[] }>;
      const shots = JSON.parse(String(m.shots)) as Record<string, { xM: number; yM: number }[]>;
      const people = Object.entries(shots).filter(([, s]) => s.length);
      // After a restart in the middle the first shots are missing, and there is nothing to fly.
      let word = people.every(([pid, s]) => inputs[pid]?.sent.length === s.length) ? "same" : "no record";
      if (word === "same" && !people.every(([pid, s]) => s.every((hole, n) => {
        const i = inputs[pid].sent[n];
        const f = matchShot(settings, cleanKit(inputs[pid].kit, settings), Number(m.seed), Number(pid), n, i.at, i);
        return Math.hypot(f.xM - hole.xM, f.yM - hole.yM) < 0.001;
      }))) {
        word = "odd";
        odd++;
        run("INSERT INTO reports (by_player, about, match, why, at) VALUES (NULL, '—', ?, 'the second flight differs', ?)", m.id, now());
      }
      run("UPDATE matches SET checked = ? WHERE id = ?", word, m.id);
    }
    return { looked: list.length, odd };
  };

  /** Counts every kept score again from its holes. */
  const rebuild = (): { scores: number; changed: number } => {
    let changed = 0;
    const list = all("SELECT board, player, score, shots, at FROM scores");
    for (const s of list) {
      const { shots, diameterIn } = shotsOf(s.shots);
      const v = judge(dayOf(String(s.board)), shots, Number(s.at), diameterIn);
      if (!v.ok || v.score === s.score) continue;
      run("UPDATE scores SET score = ?, spread = ? WHERE board = ? AND player = ?", v.score, v.spreadMoa, s.board, s.player);
      tell(String(s.player), "corrected", `${s.board} ${s.score} ${v.score}`);
      changed++;
    }
    pages.clear();
    return { scores: list.length, changed };
  };
  return { routes, recheck, rebuild, forget };
}
export type Boards = ReturnType<typeof makeBoards>;

/** Early rows hold the bare list. */
export function shotsOf(v: unknown): { shots: SentShot[]; diameterIn: number } {
  const s = JSON.parse(String(v)) as SentShot[] | { shots: SentShot[]; diameterIn: number };
  return Array.isArray(s) ? { shots: s, diameterIn: 0.224 } : s;
}
