/** One small API: accounts, saves, boards, clubs, duels, events, test payments. Node's own http and SQLite, nothing else. */
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { Live, type LiveOptions } from "./live";
import { MIGRATIONS } from "./migrations";
import { boardSpec, divisions, judge, retention, weekDays } from "./rules";

export interface Options {
  db: string;
  /** Who may call from a browser. */
  origins: string[];
  /** Hands over a login code. Without a mail service this prints it, for testing only. */
  mail: (email: string, code: string) => void;
  adminToken: string;
  /** "test" books pretend money; "off" sells nothing. There is no live mode here. */
  pay: "test" | "off";
  now?: () => number;
  live?: Partial<LiveOptions>;
}

type Row = Record<string, string | number | null>;
type Me = { id: string; name: string; plan: string; email: string | null };
class Refused extends Error {
  status: number;
  constructor(status: number, why: string) {
    super(why);
    this.status = status;
  }
}

const DAY = 86400000;
const MAX_BODY = 600_000;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const word = (n = 8) => Array.from({ length: n }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");
const PRICES = { "pro-month": 599, "pro-year": 4900 } as const;
export const EVENTS = ["open", "first_shot", "zeroed", "lesson_start", "lesson_done", "stage_done", "daily_done", "pricing_seen", "checkout_start", "pro"];

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  const at = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  for (let i = at; i < MIGRATIONS.length; i++) db.exec(`BEGIN; ${MIGRATIONS[i]} PRAGMA user_version = ${i + 1}; COMMIT;`);
  return db;
}

export function makeApp(o: Options): { server: Server; db: DatabaseSync; live: Live } {
  const db = openDb(o.db);
  const now = o.now ?? Date.now;
  const one = (sql: string, ...v: (string | number | null)[]) => db.prepare(sql).get(...v) as Row | undefined;
  const all = (sql: string, ...v: (string | number | null)[]) => db.prepare(sql).all(...v) as Row[];
  const run = (sql: string, ...v: (string | number | null)[]) => db.prepare(sql).run(...v);

  // Requests per minute from one address.
  const calls = new Map<string, { n: number; until: number }>();
  const limit = (key: string, most: number) => {
    const c = calls.get(key);
    if (!c || c.until < now()) {
      if (calls.size > 20000) calls.clear();
      calls.set(key, { n: 1, until: now() + 60000 });
    } else if (++c.n > most) throw new Refused(429, "slow down");
  };

  const text = (v: unknown, min: number, max: number, name: string): string => {
    const s = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").trim() : "";
    if (s.length < min || s.length > max) throw new Refused(400, name);
    return s;
  };
  const mailOf = (v: unknown) => {
    const s = text(v, 5, 200, "email").toLowerCase();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s)) throw new Refused(400, "email");
    return s;
  };
  const token = (player: string) => {
    const t = randomBytes(24).toString("base64url");
    run("INSERT INTO tokens VALUES (?, ?, ?)", hash(t), player, now());
    return t;
  };
  const who = (req: IncomingMessage): Me | null => {
    const t = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
    return t ? ((one("SELECT p.id, p.name, p.plan, p.email FROM tokens t JOIN players p ON p.id = t.player WHERE t.hash = ?", hash(t)) as Me | undefined) ?? null) : null;
  };
  const must = (me: Me | null): Me => {
    if (!me) throw new Refused(401, "sign in");
    return me;
  };
  const admin = (req: IncomingMessage) => {
    const [a, b] = [hash(req.headers.authorization ?? ""), hash(`Bearer ${o.adminToken}`)];
    if (!o.adminToken || !timingSafeEqual(Buffer.from(a), Buffer.from(b))) throw new Refused(403, "admin");
  };
  const inClub = (club: string, me: Me) => {
    if (!one("SELECT 1 AS x FROM members WHERE club = ? AND player = ?", club, me.id)) throw new Refused(403, "club");
  };
  const weekTotals = (back: number) => {
    const days = weekDays(now(), back).map((d) => `day-${d}`);
    return all(`SELECT s.player, p.name, SUM(s.score) AS total, COUNT(*) AS days FROM scores s JOIN players p ON p.id = s.player WHERE s.review = 0 AND s.board IN (${days.map(() => "?").join()}) GROUP BY s.player ORDER BY total DESC`, ...days) as { player: string; name: string; total: number; days: number }[];
  };

  type Handler = (c: { req: IncomingMessage; body: Record<string, unknown>; me: Me | null; path: string[]; query: URLSearchParams; ip: string }) => unknown;
  const routes: Record<string, Handler> = {
    "GET health": () => ({ ok: true, schema: MIGRATIONS.length }),
    "GET ready": () => {
      if (!live.ready) throw new Refused(503, "closing");
      db.prepare("SELECT 1").get();
      return { ok: true };
    },
    "GET matches": ({ me }) =>
      all("SELECT m.id, m.settings, m.seats, m.at, p.pid, p.place, p.score FROM match_players p JOIN matches m ON m.id = p.match WHERE p.player = ? ORDER BY m.at DESC LIMIT 20", must(me).id).map((r) => ({ ...r, settings: JSON.parse(String(r.settings)), seats: JSON.parse(String(r.seats)) })),
    "GET matches/:": ({ me, path }) => {
      const r = one("SELECT m.id, m.settings, m.seed, m.solver, m.seats, m.shots, m.at, p.pid FROM match_players p JOIN matches m ON m.id = p.match WHERE p.player = ? AND m.id = ?", must(me).id, path[1]);
      if (!r) throw new Refused(404, "match");
      // Everybody's points, but only your own holes.
      const shots = (JSON.parse(String(r.shots)) as Record<string, unknown>)[String(r.pid)];
      return { ...r, settings: JSON.parse(String(r.settings)), seats: JSON.parse(String(r.seats)), shots };
    },
    "POST accounts": ({ body, ip }) => {
      limit(`new ${ip}`, 5);
      const id = word(12);
      run("INSERT INTO players (id, name, created) VALUES (?, ?, ?)", id, text(body.name, 2, 24, "name"), now());
      return { id, token: token(id) };
    },
    "GET me": ({ me }) => must(me),
    "PATCH me": ({ me, body }) => {
      if (typeof body.young === "boolean") run("UPDATE players SET young = ? WHERE id = ?", body.young ? 1 : 0, must(me).id);
      if (body.name === undefined) return { ok: true };
      run("UPDATE players SET name = ? WHERE id = ?", text(body.name, 2, 24, "name"), must(me).id);
      return { ok: true };
    },
    "GET me/export": ({ me }) => {
      const id = must(me).id;
      return {
        player: one("SELECT id, name, email, plan, created FROM players WHERE id = ?", id), save: one("SELECT rev, body, at FROM saves WHERE player = ?", id) ?? null,
        scores: all("SELECT board, score, spread, shots, at FROM scores WHERE player = ?", id), events: all("SELECT name, detail, at FROM events WHERE player = ?", id),
        clubs: all("SELECT club FROM members WHERE player = ?", id), receipts: all("SELECT id, item, cents, currency, refunded, at FROM receipts WHERE player = ?", id), feedback: all("SELECT words, at FROM feedback WHERE player = ?", id),
      };
    },
    "DELETE me": ({ me }) => {
      run("DELETE FROM feedback WHERE player = ?", must(me).id);
      run("DELETE FROM players WHERE id = ?", must(me).id);
      return { ok: true };
    },
    "POST login/start": ({ body, ip }) => {
      const email = mailOf(body.email);
      limit(`mail ${ip}`, 5);
      limit(`mail ${email}`, 2);
      const code = String(randomInt(1e6)).padStart(6, "0");
      run("INSERT INTO codes VALUES (?, ?, ?, 0) ON CONFLICT (email) DO UPDATE SET hash = excluded.hash, expires = excluded.expires, tries = 0", email, hash(code), now() + 600000);
      o.mail(email, code);
      return { ok: true };
    },
    "POST login/finish": ({ body, me }) => {
      const email = mailOf(body.email);
      const c = one("SELECT hash, expires, tries FROM codes WHERE email = ?", email);
      run("UPDATE codes SET tries = tries + 1 WHERE email = ?", email);
      if (!c || Number(c.expires) < now() || Number(c.tries) >= 5 || c.hash !== hash(String(body.code))) throw new Refused(400, "code");
      run("DELETE FROM codes WHERE email = ?", email);
      const known = one("SELECT id FROM players WHERE email = ?", email);
      if (known) return { id: known.id, token: token(String(known.id)) };
      const id = me?.id ?? word(12);
      if (me) run("UPDATE players SET email = ? WHERE id = ?", email, id);
      else run("INSERT INTO players (id, name, email, created) VALUES (?, ?, ?, ?)", id, "Atıcı", email, now());
      return { id, token: token(id) };
    },
    "GET save": ({ me }) => one("SELECT rev, body, at FROM saves WHERE player = ?", must(me).id) ?? { rev: 0, body: null },
    "PUT save": ({ me, body }) => {
      const id = must(me).id;
      const kept = Number(one("SELECT rev FROM saves WHERE player = ?", id)?.rev ?? 0);
      // Two devices: the later one must first look at what the other wrote.
      if (body.rev !== kept) throw new Refused(409, "newer save");
      const text = JSON.stringify(body.save);
      if (!text?.startsWith("{")) throw new Refused(400, "save");
      run("INSERT INTO saves VALUES (?, ?, ?, ?) ON CONFLICT (player) DO UPDATE SET rev = excluded.rev, body = excluded.body, at = excluded.at", id, kept + 1, text, now());
      return { rev: kept + 1 };
    },
    "POST scores": ({ me, body }) => {
      const id = must(me).id;
      const board = text(body.board, 5, 60, "board");
      const duel = /^duel-([A-Z0-9]{8})-(day-\d+)$/.exec(board);
      const v = judge(duel ? duel[2] : board, body.shots, now(), body.diameterIn);
      if (!v.ok) throw new Refused(422, v.why);
      const old = one("SELECT score FROM scores WHERE board = ? AND player = ?", board, id);
      if (duel) {
        // A duel is one try each, two players.
        if (old) throw new Refused(409, "one try");
        if (Number(one("SELECT COUNT(*) AS n FROM scores WHERE board = ?", board)?.n) >= 2) throw new Refused(409, "full");
      }
      if (!old || v.score > Number(old.score)) run("INSERT OR REPLACE INTO scores VALUES (?, ?, ?, ?, ?, ?, ?)", board, id, v.score, v.spreadMoa, JSON.stringify(body.shots), v.review ? 1 : 0, now());
      return { score: v.score, review: v.review };
    },
    "GET boards/:": ({ path, query, me }) => {
      const club = query.get("club");
      if (club) inClub(club, must(me));
      return all(`SELECT p.name, s.score, s.spread FROM scores s JOIN players p ON p.id = s.player ${club ? "JOIN members m ON m.player = p.id AND m.club = ?" : ""} WHERE s.board = ? AND s.review = 0 ORDER BY s.score DESC, s.spread LIMIT 100`, ...(club ? [club] : []), path[1]);
    },
    "GET league": ({ me }) => {
      const id = must(me).id;
      const division = divisions(weekTotals(1));
      const last = Math.max(1, ...division.values());
      const mine = division.get(id) ?? last;
      return { division: mine, table: weekTotals(0).filter((p) => (division.get(p.player) ?? last) === mine).map(({ name, total, days }) => ({ name, total, days })) };
    },
    "POST duels": ({ me }) => {
      must(me);
      return { board: `duel-${word()}-day-${Math.floor(now() / DAY)}` };
    },
    "GET duels/:": ({ me, path }) => {
      const id = must(me).id;
      if (!boardSpec(path[1].slice(14))) throw new Refused(404, "duel");
      const both = all("SELECT s.player, p.name, s.score, s.spread, s.shots FROM scores s JOIN players p ON p.id = s.player WHERE s.board = ?", path[1]);
      // Until you have shot, you learn only that the other one has.
      const shown = both.some((r) => r.player === id);
      return { done: both.length, results: shown ? both.map(({ name, score, spread, shots }) => ({ name, score, spread, shots: JSON.parse(String(shots)) })) : [] };
    },
    "GET clubs": ({ me }) => all("SELECT c.id, c.name FROM clubs c JOIN members m ON m.club = c.id WHERE m.player = ?", must(me).id),
    "POST clubs": ({ me, body, ip }) => {
      limit(`club ${ip}`, 5);
      const id = word();
      run("INSERT INTO clubs VALUES (?, ?, ?)", id, text(body.name, 2, 40, "name"), must(me).id);
      run("INSERT INTO members VALUES (?, ?)", id, must(me).id);
      return { id };
    },
    "POST clubs/join": ({ me, body }) => {
      const id = text(body.id, 8, 8, "club").toUpperCase();
      if (!one("SELECT 1 AS x FROM clubs WHERE id = ?", id)) throw new Refused(404, "club");
      run("INSERT OR IGNORE INTO members VALUES (?, ?)", id, must(me).id);
      return { id };
    },
    "POST events": ({ me, body }) => {
      const list = Array.isArray(body.events) ? body.events.slice(0, 50) : [];
      for (const e of list) if (EVENTS.includes(e?.name)) run("INSERT INTO events VALUES (?, ?, ?, ?)", must(me).id, e.name, String(e.detail ?? "").slice(0, 60), now());
      return { ok: true };
    },
    "POST errors": ({ body, ip }) => {
      limit(`err ${ip}`, 10);
      run("INSERT INTO errors VALUES (?, ?, ?, ?, ?)", text(body.message, 1, 500, "message"), String(body.stack ?? "").slice(0, 4000), String(body.gpu ?? "").slice(0, 120), String(body.version ?? "").slice(0, 40), now());
      return { ok: true };
    },
    "POST frames": ({ body, ip }) => {
      limit(`fps ${ip}`, 5);
      const fps = Number(body.fps);
      if (!(fps > 0 && fps < 1000)) throw new Refused(400, "fps");
      run("INSERT INTO frames VALUES (?, ?, ?, ?)", String(body.gpu ?? "").slice(0, 120), String(body.quality ?? "").slice(0, 10), fps, now());
      return { ok: true };
    },
    "POST feedback": ({ me, body, ip }) => {
      limit(`say ${ip}`, 5);
      run("INSERT INTO feedback VALUES (?, ?, ?)", me?.id ?? null, text(body.words, 3, 2000, "words"), now());
      return { ok: true };
    },
    "POST waitlist": ({ body, ip }) => {
      limit(`wait ${ip}`, 5);
      run("INSERT OR IGNORE INTO waitlist VALUES (?, ?)", mailOf(body.email), now());
      return { ok: true };
    },
    "POST checkout": ({ me, body }) => {
      const id = must(me).id;
      const cents = PRICES[body.item as keyof typeof PRICES];
      if (o.pay !== "test") throw new Refused(503, "not on sale");
      if (!cents) throw new Refused(400, "item");
      const receipt = `T-${word(10)}`;
      run("INSERT INTO receipts VALUES (?, ?, ?, ?, 'EUR', 'test', NULL, ?)", receipt, id, String(body.item), cents, now());
      run("UPDATE players SET plan = 'pro' WHERE id = ?", id);
      return { receipt, cents, currency: "EUR", mode: "test" };
    },
    "POST refund": ({ me, body }) => {
      const id = must(me).id;
      const r = one("SELECT at, refunded FROM receipts WHERE id = ? AND player = ?", text(body.receipt, 3, 20, "receipt"), id);
      if (!r || r.refunded) throw new Refused(404, "receipt");
      if (now() - Number(r.at) > 14 * DAY) throw new Refused(409, "after 14 days");
      run("UPDATE receipts SET refunded = ? WHERE id = ?", now(), String(body.receipt));
      if (!one("SELECT 1 AS x FROM receipts WHERE player = ? AND refunded IS NULL", id)) run("UPDATE players SET plan = 'free' WHERE id = ?", id);
      return { ok: true };
    },
    "GET live-numbers": ({ req }) => {
      admin(req);
      return { ...live.numbers, memoryMb: Math.round(process.memoryUsage().rss / 1048576), upS: Math.round(process.uptime()) };
    },
    "GET stats": ({ req }) => {
      admin(req);
      const day = (t: unknown) => Math.floor(Number(t) / DAY);
      const seen = new Map<string, Set<number>>();
      for (const e of all("SELECT player, at FROM events WHERE name = 'open'")) seen.set(String(e.player), (seen.get(String(e.player)) ?? new Set()).add(day(e.at)));
      return {
        funnel: Object.fromEntries(EVENTS.map((n) => [n, Number(one("SELECT COUNT(DISTINCT player) AS n FROM events WHERE name = ?", n)?.n)])),
        retention: retention(new Map(all("SELECT id, created FROM players").map((p) => [String(p.id), day(p.created)])), seen, day(now())),
        lessons: all("SELECT detail AS lesson, name, COUNT(DISTINCT player) AS players FROM events WHERE name IN ('lesson_start', 'lesson_done') GROUP BY detail, name"),
        gpus: all("SELECT gpu, quality, ROUND(AVG(fps), 1) AS fps, COUNT(*) AS n FROM frames GROUP BY gpu, quality ORDER BY n DESC LIMIT 50"),
        errors: all("SELECT message, version, COUNT(*) AS n, MAX(at) AS last FROM errors GROUP BY message, version ORDER BY n DESC LIMIT 50"),
        review: all("SELECT board, player, score, spread FROM scores WHERE review = 1 LIMIT 100"),
        waitlist: Number(one("SELECT COUNT(*) AS n FROM waitlist")?.n),
      };
    },
  };

  const server = createServer(async (req, res) => {
    const send = (status: number, data: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      res.end(JSON.stringify(data));
    };
    try {
      const origin = req.headers.origin;
      if (origin && o.origins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE");
      }
      if (req.method === "OPTIONS") return void res.writeHead(204).end();
      const ip = req.socket.remoteAddress ?? "";
      limit(ip, 240);
      const url = new URL(req.url ?? "/", "http://x");
      const path = url.pathname.replace(/^\/v1\//, "").split("/").map(decodeURIComponent);
      const handler = url.pathname.startsWith("/v1/") ? (routes[`${req.method} ${path.join("/")}`] ?? (path.length === 2 ? routes[`${req.method} ${path[0]}/:`] : undefined)) : undefined;
      if (!handler) throw new Refused(404, "no such call");
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) if ((raw += chunk).length > MAX_BODY) throw new Refused(413, "too big");
      let body: Record<string, unknown> = {};
      if (raw) {
        try {
          body = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          throw new Refused(400, "json");
        }
        if (!body || typeof body !== "object") throw new Refused(400, "json");
      }
      send(200, handler({ req, body, me: who(req), path, query: url.searchParams, ip }));
    } catch (e) {
      if (!(e instanceof Refused)) console.error(e);
      send(e instanceof Refused ? e.status : e instanceof URIError ? 400 : 500, { error: e instanceof Refused ? e.message : "server" });
    }
  });
  const live = new Live(server, { db, origins: o.origins, ...o.live });
  return { server, db, live };
}
