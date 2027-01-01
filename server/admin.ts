/** The owner's side: numbers, the review queue, sales, flags. Two steps to get in, and every look at a person is written down. */
import type { IncomingMessage } from "node:http";
import { EVENTS } from "./app";
import type { Boards } from "./boards";
import type { Config } from "./config";
import { DAY, hash, Refused, same, secret, totp, word, type Handler, type Kit } from "./kit";
import type { Pay } from "./pay";
import { itemById } from "../src/data/tiers";
import { readPlan } from "../src/game/challenge";
import { retention } from "./rules";

const STAY_MS = 30 * 60000;

export function adminRoutes(k: Kit, c: Pick<Config, "admin" | "adminTotp">, boards: Boards, pay: Pay, live: () => Record<string, unknown>): Record<string, Handler> {
  const { one, all, run, both, text, now, tell, log, limit } = k;
  const inside = new Map<string, number>();
  let lastStep = 0;
  const check = (req: IncomingMessage) => {
    const given = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? "";
    // With no second step set up (only a development server can be like that) the word itself is enough.
    if (c.admin && !c.adminTotp && same(given, c.admin)) return;
    if ((inside.get(hash(given)) ?? 0) < now()) throw new Refused(403, "admin");
  };
  const behind = (work: Handler): Handler => (call) => (check(call.req), work(call));
  const removed = (board: string, player: string, state: number, kind: string) => {
    if (!run("UPDATE scores SET review = ? WHERE board = ? AND player = ?", state, board, player)) throw new Refused(404, "board");
    boards.forget(board);
    tell(player, kind, board);
    log("admin", kind, `${player} ${board}`);
  };
  const number = (v: unknown, lo: number, hi: number, name: string) => {
    if (typeof v !== "number" || !(v >= lo && v <= hi)) throw new Refused(400, name);
    return v;
  };

  return {
    "POST admin/login": ({ body, ip }) => {
      limit(`admin ${ip}`, 5);
      const at = Math.floor(now() / 30000);
      const step = c.adminTotp ? [0, -1].find((s) => at + s > lastStep && same(String(body.code), totp(c.adminTotp, now(), s))) : 0;
      if (!c.admin || !same(String(body.word), c.admin) || step === undefined) {
        log("admin", "refused", "login");
        throw new Refused(403, "admin");
      }
      lastStep = at + step;
      const t = secret();
      for (const [h, until] of inside) if (until < now()) inside.delete(h);
      inside.set(hash(t), now() + STAY_MS);
      log("admin", "login", "");
      return { token: t, until: now() + STAY_MS };
    },
    "GET live-numbers": behind(live),
    "GET stats": behind(() => {
      const day = (t: unknown) => Math.floor(Number(t) / DAY);
      const seen = new Map<string, Set<number>>();
      for (const e of all("SELECT player, at FROM events WHERE name = 'open'")) seen.set(String(e.player), (seen.get(String(e.player)) ?? new Set()).add(day(e.at)));
      return {
        funnel: Object.fromEntries(EVENTS.map((n) => [n, Number(one("SELECT COUNT(DISTINCT player) AS n FROM events WHERE name = ?", n)?.n)])),
        retention: retention(new Map(all("SELECT id, created FROM players").map((p) => [String(p.id), day(p.created)])), seen, day(now())),
        lessons: all("SELECT detail AS lesson, name, COUNT(DISTINCT player) AS players FROM events WHERE name IN ('lesson_start', 'lesson_done') GROUP BY detail, name"),
        gpus: all("SELECT gpu, quality, ROUND(AVG(fps), 1) AS fps, COUNT(*) AS n FROM frames GROUP BY gpu, quality ORDER BY n DESC LIMIT 50"),
        errors: all("SELECT message, version, COUNT(*) AS n, MAX(at) AS last FROM errors GROUP BY message, version ORDER BY n DESC LIMIT 50"),
        feedback: all("SELECT words, at FROM feedback ORDER BY at DESC LIMIT 50"),
        waitlist: Number(one("SELECT COUNT(*) AS n FROM waitlist")?.n),
      };
    }),
    // Names and ids only. Who they are is a separate, written-down look.
    "GET admin/review": behind(() => ({
      scores: all("SELECT s.board, s.player, p.name, s.score, s.spread, s.review, s.at FROM scores s JOIN players p ON p.id = s.player WHERE s.review = 1 ORDER BY s.at LIMIT 100"),
      reports: all("SELECT id, about, match, why, at FROM reports WHERE state = 'open' ORDER BY id LIMIT 100"),
      appeals: all("SELECT a.id, a.player, p.name, a.board, a.words, a.at FROM appeals a JOIN players p ON p.id = a.player WHERE a.state = 'open' ORDER BY a.id LIMIT 100"),
    })),
    "POST admin/score": behind(({ body }) => {
      const [board, player] = [text(body.board, 5, 70, "board"), text(body.player, 12, 12, "player")];
      removed(board, player, body.keep === true ? 0 : 2, body.keep === true ? "kept" : "removed");
      return { ok: true };
    }),
    "POST admin/close": behind(({ body }) => {
      const id = number(body.id, 1, 1e12, "id");
      if (body.kind === "appeal") {
        const a = one("SELECT player, board FROM appeals WHERE id = ? AND state = 'open'", id);
        if (!a) throw new Refused(404, "appeal");
        both(() => {
          run("UPDATE appeals SET state = ? WHERE id = ?", body.grant === true ? "granted" : "closed", id);
          if (body.grant === true) removed(String(a.board), String(a.player), 0, "kept");
          else tell(String(a.player), "appeal-closed", String(a.board));
        });
      } else run("UPDATE reports SET state = 'closed' WHERE id = ?", id);
      log("admin", "close", `${String(body.kind)} ${id}`);
      return { ok: true };
    }),
    "GET admin/player": behind(({ query }) => {
      const id = text(query.get("id"), 12, 12, "player");
      const why = text(query.get("why"), 3, 200, "why");
      const p = one("SELECT id, name, email, plan, country, young, created, seen FROM players WHERE id = ?", id);
      if (!p) throw new Refused(404, "player");
      log("admin", `looked at a person: ${why}`, id);
      return { ...p, entitlements: all("SELECT item, source, state, until FROM entitlements WHERE player = ?", id), scores: Number(one("SELECT COUNT(*) AS n FROM scores WHERE player = ?", id)!.n) };
    }),
    "GET admin/audit": behind(() => all("SELECT who, what, about, at FROM audit ORDER BY id DESC LIMIT 200")),
    "GET admin/sales": behind(() => pay.books()),
    "POST admin/flag": behind(({ body }) => {
      // Only this one may be turned from here. "off" stops every purchase at once.
      if (body.name !== "checkout") throw new Refused(400, "flag");
      const value = body.value === "off" ? "off" : "on";
      run("INSERT INTO flags VALUES ('checkout', ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", value);
      log("admin", "checkout", value);
      return { value };
    }),
    "GET month": () => JSON.parse(k.flag(`month-${new Date(now()).toISOString().slice(0, 7)}`) ?? "null"),
    "POST admin/month": behind(({ body }) => {
      const plan = readPlan(body);
      if (!plan) throw new Refused(400, "month");
      run("INSERT INTO flags VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", plan.id, JSON.stringify(plan));
      log("admin", "month", JSON.stringify(plan));
      return plan;
    }),
    /** While the server itself was wrong, nothing counts: results of that time go and their owners are told. */
    "POST admin/fault": behind(({ body }) => {
      const [since, until] = [number(body.since, 1, 1e14, "since"), number(body.until, 1, 1e14, "until")];
      if (until <= since || until - since > 30 * DAY) throw new Refused(400, "until");
      const why = text(body.why, 3, 200, "why");
      run("INSERT INTO faults (since, until, why) VALUES (?, ?, ?)", since, until, why);
      const hit = all("SELECT board, player FROM scores WHERE at >= ? AND at < ? AND review = 0", since, until);
      both(() => hit.forEach((s) => {
        run("DELETE FROM scores WHERE board = ? AND player = ?", s.board, s.player);
        boards.forget(String(s.board));
        tell(String(s.player), "fault", String(s.board));
      }));
      log("admin", "fault", why);
      return { results: hit.length };
    }),
    "POST admin/promo": behind(({ body }) => {
      if (!itemById(body.item)) throw new Refused(400, "item");
      const code = word(10);
      run("INSERT INTO promo VALUES (?, ?, ?, ?, ?)", code, String(body.item), number(body.days, 1, 3650, "days"), number(body.most, 1, 10000, "most"), now() + number(body.openDays, 1, 365, "openDays") * DAY);
      log("admin", "promo", code);
      return { code };
    }),
    "GET admin/promo": behind(() => all("SELECT code, item, days, most, (SELECT COUNT(*) FROM promo_used u WHERE u.code = p.code) AS used, expires AS until FROM promo p WHERE expires > ? ORDER BY expires LIMIT 200", now())),
    "POST admin/promo-stop": behind(({ body }) => {
      const code = text(body.code, 6, 20, "code").toUpperCase();
      if (!one("SELECT 1 AS x FROM promo WHERE code = ?", code)) throw new Refused(404, "promo");
      run("UPDATE promo SET expires = 0 WHERE code = ?", code);
      const taken = all("SELECT player FROM entitlements WHERE ref = ? AND state IN ('active', 'grace')", `code-${code}`);
      taken.forEach((t) => pay.end(`code-${code}`, "ended", String(t.player)));
      log("admin", "promo-stop", code);
      return { players: taken.length };
    }),
    "POST admin/licence": behind(({ body }) => {
      const club = text(body.club, 8, 8, "club");
      if (!one("SELECT 1 AS x FROM clubs WHERE id = ?", club)) throw new Refused(404, "club");
      pay.licence(club, text(body.organisation, 2, 80, "organisation"));
      log("admin", "licence", club);
      return { ok: true };
    }),
  };
}
