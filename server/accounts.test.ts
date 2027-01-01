import { createHmac, generateKeyPairSync, sign, verify, createPublicKey } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { monthlyCourse, setMonthPlan } from "../src/game/challenge";
import { FEATURES, GRACE_DAYS, ITEMS, mayUse, taxIn } from "../src/data/tiers";
import { makeApp, type App } from "./app";
import { readConfig } from "./config";
import { DAY, handleOf, totp } from "./kit";
import { MIGRATIONS } from "./migrations";
import { checkCall } from "./spec";
import { GUEST_DAYS, SESSION_DAYS } from "./people";

let clock = Date.UTC(2027, 0, 6, 12);
let sent = "";
const SECRET = "JBSWY3DPEHPK3PXP";
const HOOK = "whsec_pretend";
// A stand-in for Google, Apple and Stripe on this machine. Nothing here talks to them.
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const claims = { iss: "https://fake", aud: "gid", sub: "g-1", exp: 9e9, nonce: "", email: "new@example.com", email_verified: true as boolean };
const part = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
const sessions = new Map<string, Record<string, unknown>>();
let asked: URLSearchParams = new URLSearchParams();
let breakKey = false;
const fake = createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const form = new URLSearchParams(raw);
  const out = (v: unknown) => res.end(JSON.stringify(v));
  if (req.url === "/keys") return out({ keys: [{ ...keys.publicKey.export({ format: "jwk" }), kid: "k1" }] });
  if (req.url === "/token") {
    asked = form;
    const t = `${part({ alg: "RS256", kid: "k1" })}.${part(claims)}`;
    return out({ id_token: `${t}.${breakKey ? "AAAA" : sign("sha256", Buffer.from(t), keys.privateKey).toString("base64url")}` });
  }
  if (req.url === "/v1/checkout/sessions") {
    asked = form;
    const s = { id: `cs_${sessions.size}`, livemode: false, url: "https://pay.example/x", client_reference_id: form.get("client_reference_id"), payment_status: "unpaid", amount_subtotal: 599, subscription: form.get("mode") === "subscription" ? `sub_${sessions.size}` : null, payment_intent: `pi_${sessions.size}`, status: "open" };
    sessions.set(s.id, s);
    return out(s);
  }
  const one = /^\/v1\/checkout\/sessions\/(.+)$/.exec(req.url ?? "");
  if (one) return out(sessions.get(one[1]));
  res.writeHead(404).end("{}");
});

let app: App;
let base = "";
beforeAll(async () => {
  await new Promise<void>((ok) => fake.listen(0, "127.0.0.1", () => ok()));
  const f = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
  const p = { auth: `${f}/auth`, token: `${f}/token`, keys: `${f}/keys`, issuer: ["https://fake"], form: false };
  app = makeApp({
    db: ":memory:", origins: ["http://game"], mail: (_, code) => (sent = code), admin: "boss", adminTotp: SECRET, now: () => clock, self: "http://server", game: "http://game/",
    google: { id: "gid", secret: "gs" }, providers: { google: p, apple: { ...p, form: true } },
    stripe: { key: "sk_test_x", hook: HOOK, prices: Object.fromEntries(ITEMS.map((i) => [i.id, `price_${i.id}`])), api: f },
  });
  await new Promise<void>((ok) => app.server.listen(0, "127.0.0.1", () => ok()));
  base = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}/v1/`;
});
afterAll(async () => {
  await new Promise<void>((ok) => app.server.close(() => ok()));
  app.db.close();
  fake.close();
});

const call = async (how: string, body?: unknown, token?: string, headers: Record<string, string> = {}) => {
  const [method, path] = how.split(" ");
  const r = await fetch(base + path, { method, redirect: "manual", headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : body instanceof Uint8Array ? (body as BodyInit) : JSON.stringify(body) });
  const data = (await r.json().catch(() => null)) as any;
  if (!(body instanceof Uint8Array)) checkCall(how, body, r.status, data);
  return { status: r.status, where: r.headers.get("location"), data };
};
const player = async (name: string): Promise<{ id: string; token: string }> => {
  clock += 61000;
  return (await call("POST accounts", { name })).data;
};
const five = (off = 0) => [0, 1, 2, 3, 4].map((i) => ({ xM: off + i * 0.004, yM: i * 0.003, atS: 3 + i * 4 }));
const board = () => `day-${Math.floor(clock / DAY)}`;
const count = (table: string) => Number((app.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n);
const boss = async (): Promise<string> => {
  clock += 61000;
  return (await call("POST admin/login", { word: "boss", code: totp(SECRET, clock) })).data.token;
};

describe("accounts", () => {
  it("keeps names one of a kind, look-alikes included", async () => {
    const a = await player("Ali Kaya");
    clock += 61000;
    expect((await call("POST accounts", { name: "ali  kaya" })).status).toBe(409);
    expect((await call("POST accounts", { name: "Аli Kaya" })).status).toBe(409);
    expect(handleOf("Ali\u0301 Kaya")).toBe("alikaya");
    expect((await call("POST accounts", { name: "\u202e\u200b" })).status).toBe(400);
    expect((await call("PATCH me", { name: "ALİ KAYA", avatar: 3, country: "TR", open: true }, a.token)).status).toBe(200);
    expect((await call("PATCH me", { avatar: 99 }, a.token)).status).toBe(400);
    expect((await call("GET players/Ali%20Kaya")).data).toMatchObject({ avatar: 3, country: "TR" });
    await call("PATCH me", { young: true, open: true }, a.token);
    expect((await call("GET players/Ali%20Kaya")).data).toMatchObject({ closed: true });
  });
  it("signs in through a provider with state, PKCE and a one-time hand-over", async () => {
    const begin = async (token?: string) => new URL((await call("POST auth/begin", { provider: "google" }, token)).data.url);
    const finish = async (u: URL) => {
      claims.nonce = u.searchParams.get("nonce")!;
      const back = await call(`GET auth/google?code=c&state=${u.searchParams.get("state")}`);
      return new URL(back.where!);
    };
    const u = await begin();
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    const home = await finish(u);
    expect(asked.get("code_verifier")!.length).toBeGreaterThan(40);
    const got = (await call("POST auth/finish", { code: home.searchParams.get("handoff") })).data;
    expect((await call("GET me", undefined, got.token)).data).toMatchObject({ email: "new@example.com", ways: ["email", "google"] });
    // Neither the state nor the hand-over works twice, and a made-up state does not work at all.
    expect((await finish(u)).searchParams.get("signin")).toBe("failed");
    expect((await call("POST auth/finish", { code: home.searchParams.get("handoff") })).status).toBe(400);
    breakKey = true;
    expect((await finish(await begin())).searchParams.get("signin")).toBe("failed");
    breakKey = false;
    // Somebody else's Google cannot be tied to a second account.
    const other = await player("Baskasi");
    expect((await finish(await begin(other.token))).searchParams.get("signin")).toBe("taken");
    clock += 61000;
    expect((await call("DELETE ways/google", undefined, got.token)).status).toBe(200);
    expect((await call("DELETE ways/email", undefined, got.token)).status).toBe(409);
    // A guest who ties a Google keeps what they had, and older sign-ins end.
    claims.sub = "g-2";
    claims.email = "guest@example.com";
    const guest = await player("Misafir");
    await call("PUT save", { rev: 0, save: { mine: 1 } }, guest.token);
    const tied = (await call("POST auth/finish", { code: (await finish(await begin(guest.token))).searchParams.get("handoff") })).data;
    expect(tied.id).toBe(guest.id);
    expect((await call("GET me", undefined, guest.token)).status).toBe(401);
    expect(JSON.parse((await call("GET save", undefined, tied.token)).data.body)).toEqual({ mine: 1 });
  });
  it("ends sign-ins: here, everywhere, and by age", async () => {
    const a = await player("Cikan");
    await call("POST login/start", { email: "c@example.com" });
    await call("POST login/finish", { email: "c@example.com", code: sent }, a.token);
    clock += 61000;
    await call("POST login/start", { email: "c@example.com" });
    const b = (await call("POST login/finish", { email: "c@example.com", code: sent })).data;
    await call("POST logout", undefined, b.token);
    expect([(await call("GET me", undefined, b.token)).status, (await call("GET me", undefined, a.token)).status]).toEqual([401, 200]);
    await call("POST logout/all", undefined, a.token);
    expect((await call("GET me", undefined, a.token)).status).toBe(401);
    const old = await player("Eski");
    clock += (SESSION_DAYS + 1) * DAY;
    expect((await call("GET me", undefined, old.token)).status).toBe(401);
    expect(app.tidy()).toMatchObject({ guests: 0 });
    clock += GUEST_DAYS * DAY;
    expect(Number(app.tidy().guests)).toBeGreaterThan(0);
  });
  it("keeps five older saves, unfolds packed ones, and refuses too much", async () => {
    const a = await player("Kayit");
    for (let i = 0; i < 8; i++) expect((await call("PUT save", gzipSync(JSON.stringify({ rev: i, save: { i } })), a.token, { "Content-Encoding": "gzip" })).data).toEqual({ rev: i + 1 });
    const list = (await call("GET saves", undefined, a.token)).data;
    expect(list.map((s: { rev: number }) => s.rev)).toEqual([7, 6, 5, 4, 3]);
    expect(JSON.parse((await call("GET saves/4", undefined, a.token)).data.body)).toEqual({ i: 3 });
    expect((await call("PUT save", gzipSync(JSON.stringify({ rev: 8, save: { x: "a".repeat(5e6) } })), a.token, { "Content-Encoding": "gzip" })).data.error).toBe("too big");
    expect((await call("PUT save", { rev: 8, save: { x: "a".repeat(520_000) } }, a.token)).data.error).toBe("save too big");
  });
  it("answers the same request once", async () => {
    const a = await player("Tekrar");
    const key = { "Idempotency-Key": "0123456789" };
    expect((await call("PUT save", { rev: 0, save: { a: 1 } }, a.token, key)).data).toEqual({ rev: 1 });
    expect((await call("PUT save", { rev: 0, save: { a: 1 } }, a.token, key)).data).toEqual({ rev: 1 });
    expect((await call("GET save", undefined, a.token)).data.rev).toBe(1);
  });
  it("names every refusal and gives it a number", async () => {
    const r = await call("GET me");
    expect(r.data).toMatchObject({ error: "sign in", id: expect.stringMatching(/^.{12}$/) });
  });
});

describe("other people", () => {
  it("asks, takes, and blocks friends", async () => {
    const [a, b] = [await player("Ada"), await player("Bora")];
    expect((await call("POST friends", { name: "Bora" }, a.token)).data.state).toBe("asked");
    expect((await call("POST friends", { name: "Ada" }, b.token)).data.state).toBe("friends");
    await call("POST scores", { board: board(), shots: five() }, a.token);
    await player("Yabanci").then((c) => call("POST scores", { board: board(), shots: five(0.02) }, c.token));
    clock += 11000;
    expect((await call(`GET boards/${board()}?scope=friends`, undefined, b.token)).data.rows.map((r: { name: string }) => r.name)).toEqual(["Ada"]);
    await call("POST friends/block", { name: "Ada" }, b.token);
    expect((await call("GET friends", undefined, a.token)).data).toEqual([]);
    expect((await call("POST friends", { name: "Bora" }, a.token)).data.state).toBe("asked");
    await call("POST friends/remove", { name: "Bora" }, a.token);
    expect((await call("GET friends", undefined, b.token)).data).toMatchObject([{ state: "blocked" }]);
  });
  it("gives club work to the right people and writes it down", async () => {
    const [o, m, x] = [await player("Kurucu"), await player("Yardimci"), await player("Uye")];
    const club = (await call("POST clubs", { name: "Kulup" }, o.token)).data.id;
    for (const p of [m, x]) await call("POST clubs/join", { id: club }, p.token);
    expect((await call("POST clubs/role", { club, name: "Uye", role: "moderator" }, x.token)).status).toBe(403);
    await call("POST clubs/role", { club, name: "Yardimci", role: "moderator" }, o.token);
    expect((await call("POST clubs/remove", { club, name: "Kurucu" }, m.token)).status).toBe(409);
    expect((await call("POST clubs/remove", { club, name: "Uye" }, m.token)).status).toBe(200);
    expect((await call(`GET clubs/${club}`, undefined, x.token)).status).toBe(403);
    expect((await call(`GET clubs/${club}`, undefined, o.token)).data.log).toHaveLength(2);
  });
  it("adds up a club's month without saying whose groups they are", async () => {
    const [o, m] = [await player("Hedefci"), await player("Katilan")];
    const club = (await call("POST clubs", { name: "Ayin" }, o.token)).data.id;
    await call("POST clubs/join", { id: club }, m.token);
    const month = new Date(clock).toISOString().slice(0, 7);
    for (const [p, n] of [[o, 2], [m, 3]] as const) await call("PUT save", { rev: 0, save: { growth: { groups: [...Array.from({ length: n }, () => ({ date: `${month}-02` })), { date: "2020-01-01" }] } } }, p.token);
    expect((await call("POST clubs/goal", { club, groups: 40 }, m.token)).status).toBe(403);
    await call("POST clubs/goal", { club, groups: 40 }, o.token);
    const d = (await call(`GET clubs/${club}`, undefined, m.token)).data;
    expect(d.goal).toEqual({ groups: 40, done: 5 });
    expect(JSON.stringify(d.members)).not.toMatch(/\d/);
  });
  it("shows a student to a teacher only while the student wants it", async () => {
    const [t, s] = [await player("Hoca"), await player("Cirak")];
    await call("PUT save", { rev: 0, save: { lessonsDone: ["a", "b"], growth: { groups: [{ spreadMoa: 1.2, date: "2027-01-05T10:00" }] }, secret: 5 } }, s.token);
    const id = (await call("POST classes", { name: "Pazar" }, t.token)).data.id;
    expect((await call(`GET classes/${id}`, undefined, t.token)).data.students).toEqual([]);
    await call("POST classes/join", { id }, s.token);
    expect((await call(`GET classes/${id}`, undefined, s.token)).status).toBe(403);
    expect((await call(`GET classes/${id}`, undefined, t.token)).data.students).toEqual([{ name: "Cirak", lessons: 2, groups: 1, best: 1.2, last: "2027-01-05" }]);
    expect(JSON.stringify((await call(`GET classes/${id}?demo=1`, undefined, t.token)).data)).not.toContain("Cirak");
    await call("POST classes/leave", { id }, s.token);
    expect((await call(`GET classes/${id}`, undefined, t.token)).data.students).toEqual([]);
  });
  it("lets nobody at another person's things", async () => {
    const [a, b] = [await player("Sahip"), await player("Merakli")];
    const club = (await call("POST clubs", { name: "Kapali" }, a.token)).data.id;
    await call("PUT save", { rev: 0, save: { mine: true } }, a.token);
    expect((await call("GET save", undefined, b.token)).data.body).toBeNull();
    expect((await call("GET me/export", undefined, b.token)).data.save).toBeNull();
    for (const how of [`GET clubs/${club}`, `GET boards/${board()}?club=${club}`, `GET licences/${club}`, "GET stats", "GET admin/review", "GET admin/audit", "GET live-numbers"]) expect((await call(how, undefined, b.token)).status, how).toBe(403);
    expect((await call("GET saves/1", undefined, b.token)).status).toBe(404);
  });
});

describe("tables", () => {
  it("orders by points, then the tighter group, then who came first, and shows my place past a hundred", async () => {
    const b = `day-${Math.floor(clock / DAY) + 1}`;
    for (let i = 0; i < 120; i++) app.db.prepare("INSERT INTO players (id, name, handle, created) VALUES (?, ?, ?, ?)").run(`seed${i}`, `S${i}`, `s${i}`, clock);
    for (let i = 0; i < 120; i++) app.db.prepare("INSERT INTO scores (board, player, score, spread, shots, review, at) VALUES (?, ?, ?, ?, '[]', 0, ?)").run(b, `seed${i}`, 50, i < 2 ? 1 : 1 + i / 100, clock - i);
    const me = await player("Sonuncu");
    await call("POST scores", { board: b, shots: five(0.1) }, me.token);
    const t = (await call(`GET boards/${b}`, undefined, me.token)).data;
    expect([t.rows.length, t.of, t.rows[0].name, t.rows[1].name]).toEqual([100, 121, "S1", "S0"]);
    expect(t.near.at(-1)).toMatchObject({ name: "Sonuncu", place: 121, me: true });
    // With the advice on, the result stands in another table.
    await call("POST scores", { board: b, shots: five(), helped: true }, me.token);
    expect((await call(`GET boards/${encodeURIComponent(`${b}+help`)}`)).data.rows).toHaveLength(1);
  });
  it("finds rows by index", () => {
    const plan = (sql: string) => JSON.stringify(app.db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all());
    expect(plan("SELECT * FROM scores WHERE board = 'x' AND review = 0 ORDER BY score DESC, spread")).toMatch(/USING INDEX scores_order/);
    expect(plan("SELECT * FROM scores WHERE player = 'x'")).toMatch(/scores_player/);
    expect(plan("SELECT * FROM tokens WHERE player = 'x'")).toMatch(/tokens_player/);
    expect(plan("SELECT * FROM match_players WHERE player = 'x'")).toMatch(/match_mine/);
  });
  it("sends an odd result to a person, and the player hears and may answer", async () => {
    const p = await player("Supheli");
    expect((await call("POST scores", { board: board(), shots: five().map((s) => ({ ...s, xM: 0, yM: 0 })) }, p.token)).data.review).toBe(true);
    const t = await boss();
    expect((await call("GET admin/review", undefined, t)).data.scores).toContainEqual(expect.objectContaining({ player: p.id }));
    await call("POST admin/score", { board: board(), player: p.id }, t);
    expect((await call("GET me", undefined, p.token)).data.notices.map((n: { kind: string }) => n.kind)).toEqual(["looked-at", "removed"]);
    await call("POST appeals", { board: board(), words: "Mengenede attim" }, p.token);
    const [a] = (await call("GET admin/review", undefined, t)).data.appeals;
    await call("POST admin/close", { kind: "appeal", id: a.id, grant: true }, t);
    clock += 11000;
    expect((await call(`GET boards/${board()}`)).data.rows[0]).toMatchObject({ name: "Supheli" });
  });
  it("takes back the results of a time when the server was wrong", async () => {
    const t = await boss();
    clock += 2 * DAY;
    const p = await player("Arizali");
    await call("POST scores", { board: board(), shots: five() }, p.token);
    const t2 = await boss();
    expect((await call("POST admin/fault", { since: clock - DAY, until: clock + 1, why: "wrong target" }, t2)).data).toEqual({ results: 1 });
    expect((await call("GET me", undefined, p.token)).data.notices).toMatchObject([{ kind: "fault" }]);
    expect((await call("GET stats", undefined, t)).status).toBe(403);
  });
  it("lets the owner set the month's course within its limits", async () => {
    const id = `month-${new Date(clock).toISOString().slice(0, 7)}`;
    expect((await call("GET month")).data).toBeNull();
    const t = await boss();
    expect((await call("POST admin/month", { id, farM: 900, windMps: 1 }, t)).status).toBe(400);
    await call("POST admin/month", { id, farM: 400, windMps: 2, trick: 1 }, t);
    const got = (await call("GET month")).data;
    expect(got).toEqual({ id, farM: 400, windMps: 2 });
    setMonthPlan(got);
    expect(monthlyCourse(new Date(clock))).toMatchObject({ windMps: 2, parts: [{ distanceM: 100 }, { distanceM: 100 }, { distanceM: 400 }, { distanceM: 400 }] });
    setMonthPlan(null);
  });
  it("counts kept scores again", async () => {
    const p = await player("Sayilan");
    await call("POST scores", { board: board(), shots: five() }, p.token);
    app.db.prepare("UPDATE scores SET score = 3 WHERE player = ?").run(p.id);
    expect(app.boards.rebuild().changed).toBe(1);
    expect(app.boards.rebuild().changed).toBe(0);
  });
});

describe("the owner's door", () => {
  it("knows the published six digits", () => {
    // RFC 6238, appendix B: this secret at 59 s gives 94287082, of which an app shows the last six.
    expect(totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 59000)).toBe("287082");
  });
  it("wants both steps, takes a code once, and writes down who was looked at", async () => {
    clock += 61000;
    expect((await call("GET stats", undefined, "boss")).status).toBe(403);
    expect((await call("POST admin/login", { word: "boss", code: "000000" })).status).toBe(403);
    const code = totp(SECRET, clock);
    const t = (await call("POST admin/login", { word: "boss", code })).data.token;
    expect((await call("POST admin/login", { word: "boss", code })).status).toBe(403);
    const p = await player("Bakilan");
    expect((await call(`GET admin/player?id=${p.id}`, undefined, t)).status).toBe(400);
    expect((await call(`GET admin/player?id=${p.id}&why=appeal`, undefined, t)).data.name).toBe("Bakilan");
    expect((await call("GET admin/audit", undefined, t)).data[0]).toMatchObject({ what: "looked at a person: appeal", about: p.id });
    clock += 31 * 60000;
    expect((await call("GET stats", undefined, t)).status).toBe(403);
  });
});

describe("test sales", () => {
  const hook = (type: string, object: Record<string, unknown>, id = `evt_${Math.random()}`, key = HOOK, livemode = false) => {
    const raw = JSON.stringify({ id, type, livemode, data: { object } });
    const t = Math.floor(clock / 1000);
    return call("POST hook/stripe", new TextEncoder().encode(raw), undefined, { "Stripe-Signature": `t=${t},v1=${createHmac("sha256", key).update(`${t}.${raw}`).digest("hex")}` });
  };
  const plan = async (t: string) => (await call("GET me", undefined, t)).data.plan;
  const sale = async (p: { token: string }, item = "pro-month") => {
    const { data } = await call("POST checkout", { item, cents: 1 }, p.token);
    return [...sessions.values()].find((s) => s.client_reference_id === data.id)!;
  };
  it("opens only after a signed event, once, for the price on our list", async () => {
    const p = await player("Alici");
    const s = await sale(p);
    expect(asked.get("line_items[0][price]")).toBe("price_pro-month");
    const done = { ...s, payment_status: "paid" };
    expect((await hook("checkout.session.completed", done, "e1", "wrong")).status).toBe(400);
    expect((await hook("checkout.session.completed", done, "e2", HOOK, true)).status).toBe(400);
    await hook("checkout.session.completed", { ...done, amount_subtotal: 1 });
    expect(await plan(p.token)).toBe("free");
    await hook("checkout.session.completed", done, "e3");
    await hook("checkout.session.completed", done, "e3");
    await hook("checkout.session.completed", done, "e4");
    expect(await plan(p.token)).toBe("pro");
    expect((await call("GET receipts", undefined, p.token)).data).toHaveLength(1);
  });
  it("keeps the door open for a while when a renewal fails, then closes it and keeps the save", async () => {
    const p = await player("Yenileyen");
    await call("PUT save", { rev: 0, save: { zero: 1 } }, p.token);
    const s = await sale(p);
    await hook("checkout.session.completed", { ...s, payment_status: "paid" });
    const sub = { id: s.subscription, status: "past_due", metadata: { player: p.id, item: "pro-month" }, items: { data: [{ current_period_end: clock / 1000 }] } };
    await hook("customer.subscription.updated", sub);
    expect((await call("GET rights", undefined, p.token)).data).toMatchObject({ pro: true, grace: true });
    expect((await call("GET me", undefined, p.token)).data.notices).toMatchObject([{ kind: "grace", detail: String(GRACE_DAYS) }]);
    clock += (GRACE_DAYS + 1) * DAY;
    app.tidy();
    expect(await plan(p.token)).toBe("free");
    expect((await call("GET save", undefined, p.token)).data.rev).toBe(1);
    await hook("customer.subscription.updated", { ...sub, status: "active", items: { data: [{ current_period_end: clock / 1000 + 30 * 86400 }] } });
    expect(await plan(p.token)).toBe("pro");
    await hook("customer.subscription.deleted", sub);
    expect(await plan(p.token)).toBe("free");
  });
  it("closes after a refund, and finds a payment whose browser was shut", async () => {
    const p = await player("Kapatan");
    const s = await sale(p, "pro-once");
    Object.assign(s, { payment_status: "paid", amount_subtotal: 8900, status: "complete", subscription: null });
    expect((await call("POST checkout/settle", {}, p.token)).data).toMatchObject({ pro: true, until: null });
    await hook("charge.refunded", { payment_intent: s.payment_intent, refunded: true });
    expect(await plan(p.token)).toBe("free");
    expect((await call("GET receipts", undefined, p.token)).data[0].refunded).toBeTruthy();
  });
  it("sells nothing to the young, nothing when shut, and nothing with a live key", async () => {
    const p = await player("Kucuk");
    await call("PATCH me", { young: true }, p.token);
    expect((await call("POST checkout", { item: "pro-month" }, p.token)).data.error).toBe("young");
    await call("PATCH me", { young: false }, p.token);
    const t = await boss();
    await call("POST admin/flag", { name: "checkout", value: "off" }, t);
    expect((await call("POST checkout", { item: "pro-month" }, p.token)).status).toBe(503);
    await call("POST admin/flag", { name: "checkout", value: "on" }, t);
    expect(() => readConfig({ ZB_STRIPE_KEY: "sk_live_1", ZB_STRIPE_HOOK: "x" })).toThrow(/test keys/);
    expect(() => readConfig({ ZB_MODE: "staging" })).toThrow();
    expect(readConfig({}).pretend).toBe(false);
  });
  it("takes a code once each and not past its number", async () => {
    const t = await boss();
    const { code } = (await call("POST admin/promo", { item: "pro-month", days: 30, most: 1, openDays: 10 }, t)).data;
    const [a, b] = [await player("Birinci"), await player("Ikinci")];
    expect((await call("POST promo", { code }, a.token)).status).toBe(200);
    expect((await call("POST promo", { code }, a.token)).status).toBe(409);
    expect((await call("POST promo", { code }, b.token)).status).toBe(409);
    expect([await plan(a.token), await plan(b.token)]).toEqual(["pro", "free"]);
  });
  it("takes a code back, from those who used it too", async () => {
    const t = await boss();
    const { code } = (await call("POST admin/promo", { item: "pro-month", days: 30, most: 5, openDays: 10 }, t)).data;
    const [a, b] = [await player("Kodlu"), await player("Geciken")];
    await call("POST promo", { code }, a.token);
    expect((await call("GET admin/promo", undefined, t)).data).toContainEqual(expect.objectContaining({ code, used: 1, most: 5 }));
    expect((await call("POST admin/promo-stop", { code })).status).not.toBe(200);
    expect((await call("POST admin/promo-stop", { code }, t)).data).toEqual({ players: 1 });
    expect(await plan(a.token)).toBe("free");
    expect((await call("POST promo", { code }, b.token)).status).toBe(404);
  });
  it("keeps an address only with a yes, and which text it was for", async () => {
    expect((await call("POST waitlist", { email: "a@example.com", policy: "draft-1" })).status).toBe(400);
    expect((await call("POST waitlist", { email: "a@example.com", policy: "draft-1", yes: true })).status).toBe(200);
    expect(app.db.prepare("SELECT policy FROM waitlist WHERE email = 'a@example.com'").get()).toEqual({ policy: "draft-1" });
  });
  it("seats a club and takes a seat back at once", async () => {
    const [o, s] = [await player("Baskan"), await player("Ogrenci")];
    const club = (await call("POST clubs", { name: "Kulüp" }, o.token)).data.id;
    await call("POST clubs/join", { id: club }, s.token);
    await call("POST admin/licence", { club, organisation: "Kulüp A.Ş." }, await boss());
    await call("POST licences/seat", { club, name: "Ogrenci" }, o.token);
    expect(await plan(s.token)).toBe("pro");
    expect((await call("POST licences/seat", { club, name: "Ogrenci" }, s.token)).status).toBe(403);
    expect((await call(`GET licences/${club}`, undefined, o.token)).data).toMatchObject({ organisation: "Kulüp A.Ş.", seats: [{ name: "Ogrenci" }], free: ["Baskan"] });
    await call("POST licences/free", { club, name: "Ogrenci" }, o.token);
    expect(await plan(s.token)).toBe("free");
  });
  it("signs the note a game keeps without a connection", async () => {
    const p = await player("Dagda");
    const r = (await call("GET rights", undefined, p.token)).data;
    expect(verify("sha256", Buffer.from(r.note), { key: createPublicKey({ key: r.key, format: "jwk" }), dsaEncoding: "ieee-p1363" }, Buffer.from(r.mark, "base64url"))).toBe(true);
    expect(JSON.parse(Buffer.from(r.note, "base64url").toString())).toMatchObject({ player: p.id, pro: false, until: clock + 14 * DAY });
  });
  it("never sells a better shot", () => {
    for (const f of Object.values(FEATURES)) expect(f.name.en).not.toMatch(/accura|sway|recoil|precis/i);
    expect(FEATURES.academy.tier).toBe("free");
    expect(FEATURES["first-kit"].tier).toBe("free");
    expect(FEATURES.online.tier).toBe("free");
    expect(mayUse("hunting", { pro: false, looks: false })).toBe(true);
    expect([taxIn(1200, "TR"), taxIn(1200, null)]).toEqual([200, null]);
  });
});

describe("leaving", () => {
  it("hands out everything and then removes it", async () => {
    const p = await player("Giden");
    const friend = await player("Kalan");
    await call("PUT save", { rev: 0, save: { a: 1 } }, p.token);
    await call("PUT save", { rev: 1, save: { a: 2 } }, p.token);
    await call("POST scores", { board: board(), shots: five() }, p.token);
    await call("POST friends", { name: "Kalan" }, p.token);
    await call("POST clubs", { name: "Kulubum" }, p.token);
    await call("POST classes", { name: "Sinifim" }, p.token);
    await call("POST feedback", { words: "guzel" }, p.token);
    await call("POST events", { events: [{ name: "open" }] }, p.token);
    app.db.prepare("INSERT INTO matches (id, settings, seed, solver, seats, shots, at) VALUES ('m1', '{}', 1, '1', ?, '{}', 1)").run(JSON.stringify([{ pid: 1, name: "Giden" }, { pid: 2, name: "Kalan" }]));
    app.db.prepare("INSERT INTO match_players VALUES ('m1', ?, 1, 1, 30)").run(p.id);
    const all = (await call("GET me/export", undefined, p.token)).data;
    for (const k of ["sessions", "olderSaves", "scores", "friends", "clubs", "teaches", "feedback", "events", "matches"]) expect(all[k].length, k).toBeGreaterThan(0);
    // Every table that points at a person is in the file.
    const tables = (app.db.prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND sql LIKE '%REFERENCES players%'").all() as { name: string }[]).map((t) => t.name);
    const shown: Record<string, string> = { tokens: "sessions", saves: "save", old_saves: "olderSaves", members: "clubs", clubs: "clubs", students: "classes", classes: "teaches", identities: "signIn", match_players: "matches", promo_used: "promo", seats: "entitlements", handoffs: "sessions", checkouts: "receipts" };
    for (const t of tables) expect(all, t).toHaveProperty(shown[t] ?? t);
    await call("DELETE me", undefined, p.token);
    expect((await call("GET me", undefined, p.token)).status).toBe(401);
    for (const t of tables) {
      const col = (app.db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name).filter((c) => ["player", "owner", "teacher", "asker", "other"].includes(c));
      for (const c of col) expect((app.db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE ${c} = ?`).get(p.id) as { n: number }).n, `${t}.${c}`).toBe(0);
    }
    expect((app.db.prepare("SELECT seats FROM matches WHERE id = 'm1'").get() as { seats: string }).seats).not.toContain("Giden");
    expect((await call("GET me", undefined, friend.token)).status).toBe(200);
  });
  it("moves a filled database of the version before", () => {
    const d = new DatabaseSync(":memory:");
    for (const m of MIGRATIONS.slice(0, 5)) d.exec(m);
    d.exec("INSERT INTO players (id, name, created) VALUES ('a', 'Ali', 1), ('b', 'ali', 2); INSERT INTO clubs VALUES ('c', 'K', 'a'); INSERT INTO members VALUES ('c', 'a'), ('c', 'b');");
    d.exec(MIGRATIONS[5]);
    expect(d.prepare("SELECT player, role FROM members ORDER BY player").all()).toEqual([{ player: "a", role: "owner" }, { player: "b", role: "member" }]);
    expect(count("players")).toBeGreaterThan(0);
  });
});
