/** One small API: accounts, saves, tables, clubs, duels, events, test sales. Node's own http and SQLite, and `ws` for the matches. */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { gunzipSync } from "node:zlib";
import { adminRoutes } from "./admin";
import { adminPage } from "./adminPage";
import { makeBoards, type Boards } from "./boards";
import { readConfig, type Config } from "./config";
import { DAY, handleOf, hash, makeKit, Page, Refused, secret, type Call, type Handler, type Me } from "./kit";
import { Live, type LiveOptions } from "./live";
import { MIGRATIONS } from "./migrations";
import { makePay, type Pay } from "./pay";
import { peopleRoutes, PROVIDERS, SESSION_DAYS, sweep } from "./people";

export interface Options extends Partial<Omit<Config, "db">> {
  db: string;
  /** Hands over a login code. Without a mail service this prints it, for testing only. */
  mail: (email: string, code: string) => void;
  now?: () => number;
  live?: Partial<LiveOptions>;
  providers?: typeof PROVIDERS;
  /** One line per request: id, call, answer, time. No tokens, no addresses, no words anybody wrote. */
  log?: (line: string) => void;
}

const MAX_BODY = 600_000;
export const EVENTS = ["open", "first_shot", "zeroed", "lesson_start", "lesson_done", "stage_done", "daily_done", "pricing_seen", "checkout_start", "pro", "shop"];

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;");
  const at = (db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
  for (let i = at; i < MIGRATIONS.length; i++) db.exec(`BEGIN; ${MIGRATIONS[i]} PRAGMA user_version = ${i + 1}; COMMIT;`);
  if (at && at < 6) {
    // Names from before they had to be one of a kind: the oldest keeps it, the others get it at their next change of name.
    for (const p of db.prepare("SELECT id, name FROM players WHERE handle IS NULL ORDER BY created").all() as { id: string; name: string }[]) db.prepare("UPDATE OR IGNORE players SET handle = ? WHERE id = ?").run(handleOf(p.name), p.id);
  }
  return db;
}

export interface App { server: Server; db: DatabaseSync; live: Live; boards: Boards; pay: Pay; calls: string[]; tidy: () => Record<string, unknown> }

export function makeApp(o: Options): App {
  const c: Config = { ...readConfig({}), ...o };
  const db = openDb(o.db);
  const now = o.now ?? Date.now;
  const k = makeKit(db, now);
  const { one, all, run, limit, text, must } = k;
  const boards = makeBoards(k);
  const pay = makePay(k, c);

  const who = (req: IncomingMessage): Me | null => {
    const t = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
    if (!t) return null;
    const me = one("SELECT p.id, p.name, p.plan, p.email, p.young, t.used FROM tokens t JOIN players p ON p.id = t.player WHERE t.hash = ? AND MAX(t.used, t.created) > ?", hash(t), now() - SESSION_DAYS * DAY);
    if (!me) return null;
    if (now() - Number(me.used) > DAY / 24) {
      run("UPDATE tokens SET used = ? WHERE hash = ?", now(), hash(t));
      run("UPDATE players SET seen = ? WHERE id = ?", now(), me.id);
    }
    return { ...(me as unknown as Me), token: t };
  };

  const routes: Record<string, Handler> = {
    "GET health": () => ({ ok: true, schema: MIGRATIONS.length, mode: c.mode }),
    "GET ready": () => {
      if (!live.ready) throw new Refused(503, "closing");
      db.prepare("SELECT 1").get();
      return { ok: true };
    },
    "GET matches": ({ me }) =>
      all("SELECT m.id, m.settings, m.seats, m.at, p.pid, p.place, p.score FROM match_players p JOIN matches m ON m.id = p.match WHERE p.player = ? ORDER BY m.at DESC LIMIT 20", must(me).id).map((r) => ({ ...r, settings: JSON.parse(String(r.settings)), seats: JSON.parse(String(r.seats)) })),
    "GET matches/:": ({ me, path }) => {
      const r = one("SELECT m.id, m.settings, m.seed, m.solver, m.seats, m.shots, m.inputs, m.at, p.pid FROM match_players p JOIN matches m ON m.id = p.match WHERE p.player = ? AND m.id = ?", must(me).id, path[1]);
      if (!r) throw new Refused(404, "match");
      // Everybody's points, but only your own holes.
      const own = (all: unknown) => (all ? ((JSON.parse(String(all)) as Record<string, unknown>)[String(r.pid)] ?? null) : null);
      return { ...r, settings: JSON.parse(String(r.settings)), seats: JSON.parse(String(r.seats)), shots: own(r.shots) ?? [], inputs: own(r.inputs) };
    },
    ...peopleRoutes(k, c, o.mail, o.providers),
    ...boards.routes,
    ...pay.routes,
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
      // No yes, no address. The version says which text was on the page.
      if (body.yes !== true) throw new Refused(400, "consent");
      run("INSERT OR IGNORE INTO waitlist (email, at, policy) VALUES (?, ?, ?)", text(body.email, 5, 200, "email").toLowerCase(), now(), text(body.policy, 1, 20, "policy"));
      return { ok: true };
    },
    ...adminRoutes(k, c, boards, pay, () => ({ ...live.numbers, cpuS: Math.round((process.cpuUsage().user + process.cpuUsage().system) / 1e4) / 100, memoryMb: Math.round(process.memoryUsage().rss / 1048576), upS: Math.round(process.uptime()) })),
  };

  const readBody = async (req: IncomingMessage): Promise<string> => {
    const parts: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
      if ((size += chunk.length) > MAX_BODY) throw new Refused(413, "too big");
      parts.push(chunk);
    }
    const all = Buffer.concat(parts);
    if (req.headers["content-encoding"] !== "gzip") return all.toString("utf8");
    try {
      // A small packet may not unfold into a large one.
      return gunzipSync(all, { maxOutputLength: MAX_BODY }).toString("utf8");
    } catch (e) {
      throw (e as { code?: string }).code === "ERR_BUFFER_TOO_LARGE" ? new Refused(413, "too big") : new Refused(400, "gzip");
    }
  };

  const answer = async (req: IncomingMessage, res: ServerResponse, id: string): Promise<{ status: number; data: unknown }> => {
    const origin = req.headers.origin;
    if (origin && c.origins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, Content-Encoding, Idempotency-Key");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE");
      res.setHeader("Access-Control-Expose-Headers", "X-Request-Id");
      res.setHeader("Access-Control-Max-Age", "600");
    }
    res.setHeader("X-Request-Id", id);
    if (req.method === "OPTIONS") return { status: 204, data: null };
    const ip = (c.trustProxy && String(req.headers["x-forwarded-for"] ?? "").split(",").pop()?.trim()) || (req.socket.remoteAddress ?? "");
    limit(ip, 240);
    const url = new URL(req.url ?? "/", "http://x");
    if (url.pathname === "/admin" && req.method === "GET") return { status: 200, data: adminPage };
    const path = url.pathname.replace(/^\/v1\//, "").split("/").map(decodeURIComponent);
    const handler = url.pathname.startsWith("/v1/") ? (routes[`${req.method} ${path.join("/")}`] ?? (path.length === 2 ? routes[`${req.method} ${path[0]}/:`] : undefined)) : undefined;
    if (!handler) throw new Refused(404, "no such call");
    const raw = await readBody(req);
    let body: Record<string, unknown> = {};
    if (raw && !String(req.headers["content-type"]).startsWith("application/x-www-form-urlencoded")) {
      try {
        body = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        throw new Refused(400, "json");
      }
      if (!body || typeof body !== "object") throw new Refused(400, "json");
    }
    const me = who(req);
    const call: Call = { req, body, raw, me, path, query: url.searchParams, ip };
    // The same request sent again because the answer got lost gets the same answer, and nothing happens twice.
    const given = req.method !== "GET" && me ? req.headers["idempotency-key"] : undefined;
    const key = typeof given === "string" && given.length >= 8 && given.length <= 80 ? hash(`${me!.id} ${req.method} ${url.pathname} ${given}`) : null;
    const before = key ? one("SELECT status, body FROM answers WHERE key = ?", key) : undefined;
    if (before) return { status: Number(before.status), data: JSON.parse(String(before.body)) };
    const data = await handler(call);
    if (key) run("INSERT OR IGNORE INTO answers VALUES (?, 200, ?, ?)", key, JSON.stringify(data), now());
    return { status: 200, data };
  };

  const server = createServer(async (req, res) => {
    const from = performance.now();
    const id = secret(9);
    let out: { status: number; data: unknown };
    try {
      out = await answer(req, res, id);
    } catch (e) {
      if (!(e instanceof Refused) && !(e instanceof URIError)) console.error(id, e);
      out = { status: e instanceof Refused ? e.status : e instanceof URIError ? 400 : 500, data: { error: e instanceof Refused ? e.message : "server", id } };
    }
    if (out.data instanceof Page) res.writeHead(out.data.status, out.data.headers).end(out.data.body);
    else if (out.status === 204) res.writeHead(204).end();
    else {
      res.writeHead(out.status, { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      res.end(JSON.stringify(out.data));
    }
    // The first two words of a path name the call; the rest may be somebody's.
    o.log?.(`${id} ${req.method} ${(req.url ?? "").split(/[?]/)[0].split("/").slice(0, 3).join("/")} ${out.data instanceof Page ? out.data.status : out.status} ${Math.round(performance.now() - from)}ms`);
  });
  const live = new Live(server, { db, origins: c.origins, most: c.players, node: c.node, ...o.live });
  const tidy = () => {
    pay.sweepPlans();
    return { ...sweep(k), ...boards.recheck(20) };
  };
  return { server, db, live, boards, pay, calls: Object.keys(routes), tidy };
}
