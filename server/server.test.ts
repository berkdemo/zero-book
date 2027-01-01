import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { makeApp, openDb } from "./app";
import { checkCall, SPEC, SPEC_CALLS } from "./spec";
// @ts-expect-error a plain script, run by npm run api:types
import { makeTypes } from "../scripts/api-types.mjs";
import made from "../src/net/api.gen.ts?raw";
import { divisions, judge, retention, weekDays } from "./rules";

const DAY = 86400000;
let clock = Date.UTC(2027, 0, 6, 12);
let sent = "";
const { server, db, calls } = makeApp({ db: ":memory:", origins: ["http://game"], mail: (_, code) => (sent = code), admin: "boss", pretend: true, now: () => clock });
let base = "";
beforeAll(() => new Promise<void>((ok) => server.listen(0, "127.0.0.1", () => ((base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/`), ok()))));
afterAll(() => new Promise<void>((ok) => server.close(() => (db.close(), ok()))));

const call = async (how: string, body?: unknown, token?: string) => {
  const [method, path] = how.split(" ");
  const r = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = (await r.json()) as any;
  checkCall(how, body, r.status, data);
  return { status: r.status, data };
};
const player = async (name: string): Promise<string> => {
  clock += 61000;
  return (await call("POST accounts", { name })).data.token;
};
const five = (off = 0) => [0, 1, 2, 3, 4].map((i) => ({ xM: off + i * 0.004, yM: i * 0.003, atS: 3 + i * 4 }));
const board = () => `day-${Math.floor(clock / DAY)}`;

describe("docs/openapi.json", () => {
  it("names every call of the server, and no other", () => expect([...SPEC_CALLS].sort()).toEqual([...calls].sort()));
  it("is what the game's types were made from", () => expect(made).toBe(makeTypes(SPEC)));
});

describe("rules", () => {
  it("counts the score from the holes and refuses what cannot be", () => {
    const b = board();
    expect(judge(b, five(), clock)).toMatchObject({ ok: true, review: false });
    expect(judge(b, five().map((s) => ({ ...s, xM: 0, yM: 0 })), clock)).toMatchObject({ ok: true, review: true, score: 50 });
    expect(judge(b, five().slice(1), clock)).toEqual({ ok: false, why: "count" });
    expect(judge(b, five().map((s) => ({ ...s, atS: 1 })), clock)).toEqual({ ok: false, why: "pace" });
    expect(judge(b, five().map((s) => ({ ...s, xM: "0" })), clock)).toEqual({ ok: false, why: "numbers" });
    expect(judge("day-5", five(), clock)).toEqual({ ok: false, why: "day" });
    expect(judge("x", five(), clock)).toEqual({ ok: false, why: "board" });
  });
  it("splits players into divisions of twenty and weeks at Monday", () => {
    const d = divisions(Array.from({ length: 41 }, (_, i) => ({ player: `p${i}`, total: 100 - i })));
    expect([d.get("p0"), d.get("p19"), d.get("p20"), d.get("p40")]).toEqual([1, 1, 2, 3]);
    expect(new Date(weekDays(clock)[0] * DAY).getUTCDay()).toBe(1);
  });
  it("counts who came back", () => {
    expect(retention(new Map([["a", 0], ["b", 0]]), new Map([["a", new Set([1, 7])]]), 9)).toEqual({ d1: 0.5, d7: 0.5, d30: null });
  });
});

describe("the API", () => {
  it("keeps one save for two devices and never loses the newer one", async () => {
    const t = await player("Ali");
    expect((await call("PUT save", { rev: 0, save: { a: 1 } }, t)).data).toEqual({ rev: 1 });
    expect((await call("PUT save", { rev: 0, save: { a: 2 } }, t)).status).toBe(409);
    expect(JSON.parse((await call("GET save", undefined, t)).data.body)).toEqual({ a: 1 });
    expect((await call("GET save")).status).toBe(401);
  });
  it("signs in by a mailed code, five tries at most", async () => {
    const t = await player("Veli");
    await call("POST login/start", { email: "V@example.com" });
    const right = sent;
    expect((await call("POST login/finish", { email: "v@example.com", code: "x" }, t)).status).toBe(400);
    const a = await call("POST login/finish", { email: "v@example.com", code: right }, t);
    expect(a.data.id).toBe((await call("GET me", undefined, t)).data.id);
    expect((await call("POST login/finish", { email: "v@example.com", code: right })).status).toBe(400);
    clock += 61000;
    await call("POST login/start", { email: "v@example.com" });
    for (let i = 0; i < 5; i++) await call("POST login/finish", { email: "v@example.com", code: "x" });
    expect((await call("POST login/finish", { email: "v@example.com", code: sent })).status).toBe(400);
  });
  it("ranks the day, the week and a private club", async () => {
    const [a, b] = [await player("Ayşe"), await player("Can")];
    expect((await call("POST scores", { board: board(), shots: five() }, a)).status).toBe(200);
    await call("POST scores", { board: board(), shots: five(0.1) }, b);
    const list = (await call(`GET boards/${board()}`)).data.rows;
    expect(list[0].name).toBe("Ayşe");
    expect(list[0].score).toBeGreaterThan(list[1].score);
    expect((await call("GET league", undefined, b)).data).toMatchObject({ division: 1 });
    const club = (await call("POST clubs", { name: "Kulüp" }, a)).data.id;
    expect((await call(`GET boards/${board()}?club=${club}`, undefined, b)).status).toBe(403);
    await call("POST clubs/join", { id: club }, b);
    expect((await call(`GET boards/${board()}?club=${club}`, undefined, b)).data.rows).toHaveLength(2);
  });
  it("hides a duel's result until both have shot", async () => {
    const [a, b, c] = [await player("Bir"), await player("Iki"), await player("Uc")];
    const duel = (await call("POST duels", {}, a)).data.board;
    await call("POST scores", { board: duel, shots: five() }, a);
    expect((await call(`GET duels/${duel}`, undefined, b)).data).toEqual({ done: 1, results: [] });
    await call("POST scores", { board: duel, shots: five(0.05) }, b);
    expect((await call(`GET duels/${duel}`, undefined, b)).data.results).toHaveLength(2);
    expect((await call("POST scores", { board: duel, shots: five() }, b)).status).toBe(409);
    expect((await call("POST scores", { board: duel, shots: five() }, c)).status).toBe(409);
  });
  it("sells only pretend things, gives them back, and deletes everything on request", async () => {
    const t = await player("Pro");
    const bill = (await call("POST checkout", { item: "pro-month", cents: 1 }, t)).data;
    expect(bill).toMatchObject({ mode: "pretend", cents: 599 });
    expect((await call("GET me", undefined, t)).data.plan).toBe("free");
    const { data } = await call("POST checkout/confirm", { id: bill.id }, t);
    expect((await call("GET me", undefined, t)).data.plan).toBe("pro");
    await call("POST refund", { receipt: data.receipt }, t);
    expect((await call("GET me", undefined, t)).data.plan).toBe("free");
    await call("POST events", { events: [{ name: "open" }, { name: "nonsense" }] }, t);
    expect((await call("GET me/export", undefined, t)).data.events).toHaveLength(1);
    await call("DELETE me", undefined, t);
    expect((await call("GET me", undefined, t)).status).toBe(401);
    expect(db.prepare("SELECT COUNT(*) AS n FROM receipts").get()).toEqual({ n: 0 });
  });
  it("shows numbers to the owner only, and survives nonsense", async () => {
    expect((await call("GET stats")).status).toBe(403);
    expect((await call("GET stats", undefined, "boss")).data.funnel).toHaveProperty("first_shot");
    expect((await fetch(`${base}accounts`, { method: "POST", body: "{" })).status).toBe(400);
    expect((await fetch(`${base}%zz`)).status).toBe(400);
    expect((await call("GET nothing")).status).toBe(404);
  });
  it("moves an old database forward once", () => {
    const d = openDb(":memory:");
    expect(d.prepare("PRAGMA user_version").get()).toEqual({ user_version: 7 });
    d.close();
  });
});
