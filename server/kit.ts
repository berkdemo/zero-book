/** What every part of the server builds with: the database in short words, refusals, limits, and who is asking. */
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { DatabaseSync } from "node:sqlite";

export type Cell = string | number | null;
export type Row = Record<string, Cell>;
export type Me = { id: string; name: string; plan: string; email: string | null; young: number; token: string };
export type Call = { req: IncomingMessage; body: Record<string, unknown>; raw: string; me: Me | null; path: string[]; query: URLSearchParams; ip: string };
export type Handler = (c: Call) => unknown;
/** An answer that is not JSON, or sends the browser on. */
export class Page {
  readonly status: number;
  readonly headers: Record<string, string>;
  readonly body: string;
  constructor(status: number, headers: Record<string, string>, body = "") {
    this.status = status;
    this.headers = headers;
    this.body = body;
  }
}
export class Refused extends Error {
  status: number;
  constructor(status: number, why: string) {
    super(why);
    this.status = status;
  }
}

export const DAY = 86400000;
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const word = (n = 8) => Array.from({ length: n }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");
export const secret = (bytes = 24) => randomBytes(bytes).toString("base64url");
export const same = (a: string, b: string) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));

/** Names that look alike count as one: case, accents of width and the usual look-alike letters are folded. */
export function handleOf(name: string): string {
  const alike: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", х: "x", у: "y", і: "i", ı: "i", к: "k", м: "m", т: "t", в: "b", н: "h" };
  return [...name.normalize("NFKC").toLocaleLowerCase("en").normalize("NFKD").replace(/\p{M}/gu, "").replace(/[\s._-]+/g, "")].map((c) => alike[c] ?? c).join("");
}

/** The six digits an authenticator app shows for this secret (RFC 6238, base32). */
export function totp(base32: string, atMs: number, step = 0): string {
  const bits = [...base32.replace(/[\s=]/g, "").toUpperCase()].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
  const count = Buffer.alloc(8);
  count.writeBigUInt64BE(BigInt(Math.floor(atMs / 30000) + step));
  const mac = createHmac("sha1", key).update(count).digest();
  const at = mac[19] & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1e6).padStart(6, "0");
}

export function makeKit(db: DatabaseSync, now: () => number) {
  const calls = new Map<string, { n: number; until: number }>();
  const kit = {
    db,
    now,
    one: (sql: string, ...v: Cell[]) => db.prepare(sql).get(...v) as Row | undefined,
    all: (sql: string, ...v: Cell[]) => db.prepare(sql).all(...v) as Row[],
    run: (sql: string, ...v: Cell[]) => Number(db.prepare(sql).run(...v).changes),
    both: <T>(work: () => T): T => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const out = work();
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    /** Requests per minute under one name. */
    limit: (key: string, most: number) => {
      const c = calls.get(key);
      if (!c || c.until < now()) {
        if (calls.size > 20000) calls.clear();
        calls.set(key, { n: 1, until: now() + 60000 });
      } else if (++c.n > most) throw new Refused(429, "slow down");
    },
    text: (v: unknown, min: number, max: number, name: string): string => {
      const s = typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").trim() : "";
      if (s.length < min || s.length > max) throw new Refused(400, name);
      return s;
    },
    must: (me: Me | null): Me => {
      if (!me) throw new Refused(401, "sign in");
      return me;
    },
    tell: (player: string, kind: string, detail: string) => void kit.run("INSERT INTO notices (player, kind, detail, at) VALUES (?, ?, ?, ?)", player, kind, detail, now()),
    log: (who: string, what: string, about: string) => void kit.run("INSERT INTO audit (who, what, about, at) VALUES (?, ?, ?, ?)", who, what, about, now()),
    flag: (name: string): string | null => (kit.one("SELECT value FROM flags WHERE name = ?", name)?.value as string | undefined) ?? null,
  };
  return kit;
}
export type Kit = ReturnType<typeof makeKit>;
