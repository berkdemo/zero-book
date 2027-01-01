import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeApp } from "./app";
import { Bot } from "./bot";
import { clean } from "./live";
import { oldFlight, type OldMatch } from "../src/matchReplay";
import { DEFAULT_MATCH, matchShot, matchWind, readToServer, cleanKit, type MatchSettings } from "../src/net/match";

const FAST = { count: 60, round: 4000, turn: 2000, lost: 900, idle: 60000, silent: 4000, tick: 10, between: 30 };
const make = (path = ":memory:", live = {}) => makeApp({ db: path, origins: ["http://game"], mail: () => {}, admin: "boss", live: { times: FAST, ...live } });
type App = ReturnType<typeof make>;
const listen = (a: App) => new Promise<string>((ok) => a.server.listen(0, "127.0.0.1", () => ok(`127.0.0.1:${(a.server.address() as AddressInfo).port}`)));
const stop = async (a: App) => {
  await a.live.close(0);
  await new Promise((ok) => a.server.close(ok));
  a.db.close();
};
let app: App;
let at = "";
const bots: Bot[] = [];
beforeAll(async () => void (at = await listen((app = make()))));
afterAll(async () => {
  for (const b of bots) b.close();
  await stop(app);
});
const bot = async (name: string, token?: string, where = at) => {
  const b = new Bot(`ws://${where}/v1/live`, name, token);
  bots.push(b);
  await b.connect();
  await b.until(() => b.heard("welcome") || b.heard("wait") || b.heard("no"));
  return b;
};
const settings = (s: Partial<MatchSettings> = {}): MatchSettings => ({ ...DEFAULT_MATCH, shots: 3, ...s });
const pair = async (s: Partial<MatchSettings> = {}, n = 2) => {
  const all = await Promise.all(Array.from({ length: n }, (_, i) => bot(`Bot ${i + 1}`)));
  all[0].send({ k: "make", settings: settings(s) });
  await all[0].until(() => all[0].room);
  for (const b of all.slice(1)) {
    b.send({ k: "join", code: all[0].room!.code });
    await b.until(() => b.room);
  }
  await all[0].until(() => all[0].room!.seats.length === n);
  return all;
};
const play = async (b: Bot, shots: number) => {
  for (let i = 0; i < shots; i++) {
    await b.until(() => b.mayShoot, 8000);
    const before = b.hits.filter((h) => h.pid === b.room!.me).length;
    b.shoot(0.002 * i, 0);
    await b.until(() => b.hits.filter((h) => h.pid === b.room!.me).length > before);
    await new Promise((ok) => setTimeout(ok, 310));
  }
};
const go = (all: Bot[]) => all.forEach((b) => b.send({ k: "ready", on: true }));

describe("rules both ends share", () => {
  it("fly the same bullet twice and give the same wind", () => {
    const s = settings();
    const kit = cleanKit(null, s);
    const shot = { aimX: 0.01, aimY: -0.02, up: 2, right: -1 };
    expect(matchShot(s, kit, 7, 1, 0, 1500, shot)).toEqual(matchShot(s, kit, 7, 1, 0, 1500, shot));
    expect(matchShot(s, kit, 7, 1, 1, 1500, shot)).not.toEqual(matchShot(s, kit, 7, 1, 0, 1500, shot));
    expect(matchWind(7, 1500, "club")).toEqual(matchWind(7, 1500, "club"));
    // Smooth: no jump between two moments.
    for (let t = 0; t < 60000; t += 100) expect(Math.abs(matchWind(7, t, "club").speedMps - matchWind(7, t + 100, "club").speedMps)).toBeLessThan(0.15);
  });
  it("lands in the black at the zero and moves with the clicks", () => {
    const s = settings({ distanceM: 100 });
    const kit = cleanKit(null, s);
    const mid = (up: number) => Array.from({ length: 40 }, (_, i) => matchShot(s, kit, 3, 1, i, 0, { aimX: 0, aimY: 0, up, right: 0 }).yM).reduce((a, b) => a + b) / 40;
    expect(Math.abs(mid(0))).toBeLessThan(0.006);
    // Ten half-minute clicks at 100 m.
    expect(mid(10) - mid(0)).toBeCloseTo(0.1454, 2);
  });
  it("turn away what no game would send", () => {
    for (const bad of ["", "{", "[]", "5", '{"k":"win"}', '{"k":"shot","seq":1}', '{"k":"shot","seq":1,"at":1,"aimX":1e9,"aimY":0,"up":0,"right":0}', '{"k":"chat","text":""}', `{"k":"chat","text":"${"a".repeat(201)}"}`, '{"k":"join","code":"AB"}', '{"k":"make","settings":{"mode":"precision","mapId":"nowhere"}}']) expect(readToServer(bad), bad).toBeNull();
    expect(clean("iyi atış amk")).toBe("iyi atış ***");
    expect(clean("kaptan")).toBe("kaptan");
  });
});

describe("a match", () => {
  it("counts for both alike, keeps the result, offers a rematch", async () => {
    const [a, b] = await pair();
    go([a, b]);
    await Promise.all([play(a, 3), play(b, 3)]);
    await a.until(() => a.lastEnd && b.lastEnd);
    expect(a.lastEnd).toEqual(b.lastEnd);
    expect(a.room!.seats).toEqual(b.room!.seats);
    expect(a.room!.seats[0].shots).toHaveLength(3);
    expect(app.db.prepare("SELECT COUNT(*) AS n FROM matches WHERE id = ?").get(a.lastEnd!.id)).toEqual({ n: 1 });
    a.send({ k: "again" });
    await b.until(() => b.got.some((m) => m.k === "again" && m.yes === 1 && m.need === 2));
    b.send({ k: "again" });
    await b.until(() => b.room!.state === "play");
    expect(b.room!.seats.every((s) => s.score === 0)).toBe(true);
  });
  it("answers a shot sent twice once, and refuses haste, watchers and the wrong turn", async () => {
    const [a, b] = await pair({ turns: true });
    const w = await bot("Watcher");
    w.send({ k: "join", code: a.room!.code, watch: true });
    await w.until(() => w.room);
    go([a, b]);
    await a.until(() => a.mayShoot);
    expect(b.mayShoot).toBe(false);
    b.shoot();
    await b.until(() => b.why("turn"));
    w.shoot();
    await w.until(() => w.why("watch"));
    a.shoot();
    const same = JSON.stringify({ k: "shot", seq: 1, at: Date.now(), aimX: 9, aimY: 9, up: 0, right: 0 });
    a.send(same);
    a.send(same);
    a.shoot();
    await a.until(() => a.why("pace") && a.hits.length === 3);
    expect(new Set(a.hits.map((h) => h.n)).size).toBe(1);
    expect(w.hits).toHaveLength(1);
  });
  it("waits for a shooter who fell off the line, and seats them again", async () => {
    const [a, b] = await pair({ turns: true });
    go([a, b]);
    await a.until(() => a.mayShoot);
    await play(a, 1);
    a.close();
    await b.until(() => b.room!.paused && !b.room!.seats[0].here);
    await a.connect();
    await b.until(() => !b.room!.paused);
    await a.until(() => a.me?.shots.length === 1 && a.mayShoot);
    // The other one leaves for good: the match ends without them.
    b.close();
    await play(a, 2);
    await a.until(() => a.lastEnd, 4000);
    expect(a.room!.seats.find((s) => s.pid === 2)!.here).toBe(false);
  });
  it("hands the room on when the host goes", async () => {
    const [a, b] = await pair();
    expect(b.room!.host).toBe(1);
    a.close();
    await b.until(() => b.room!.host === 2);
    b.send({ k: "set", settings: settings({ distanceM: 50 }) });
    await b.until(() => b.room!.settings.distanceM === 50);
  });
  it("adds up teams", async () => {
    const all = await pair({ mode: "team" }, 4);
    go(all);
    await Promise.all(all.map((b) => play(b, 3)));
    await all[0].until(() => all[0].lastEnd);
    const sum = (t: number) => all[0].room!.seats.filter((s) => s.team === t).reduce((n, s) => n + s.score, 0);
    expect(all[0].lastEnd!.teams).toEqual([sum(0), sum(1)]);
  });
  it("lets others walk onto an open range while it runs", async () => {
    const a = await bot("Early");
    a.send({ k: "find", mode: "range" });
    await a.until(() => a.mayShoot);
    await play(a, 1);
    const b = await bot("Late");
    b.send({ k: "find", mode: "range" });
    await b.until(() => b.room);
    expect(b.room!.code).toBe(a.room!.code);
    expect(b.room!.seats[0].shots).toHaveLength(1);
    a.send({ k: "pose", yaw: 0.1, pitch: 0, stance: 1, press: false });
    await b.until(() => b.got.some((m) => m.k === "poses" && m.p[0][1] === 0.1));
  });
});

describe("rooms", () => {
  it("keep strangers out", async () => {
    const a = await bot("Owner");
    a.send({ k: "make", settings: settings(), password: "kar" });
    await a.until(() => a.room);
    const b = await bot("Guesser");
    for (let i = 0; i < 5; i++) b.send({ k: "join", code: a.room!.code, password: `x${i}` });
    await b.until(() => b.got.filter((m) => m.k === "no" && m.why === "password").length === 5);
    b.send({ k: "join", code: a.room!.code, password: "kar" });
    await b.until(() => b.why("slow"));
    const old = a.room!.code;
    a.send({ k: "recode" });
    await a.until(() => a.room!.code !== old);
    b.send({ k: "join", code: old });
    await b.until(() => b.why("code"));
    a.send({ k: "set", settings: settings({ kit: "own" }) });
    await a.until(() => a.room!.settings.kit === "own");
    expect(JSON.stringify(a.room)).not.toContain("resume");
  });
  it("send old games away and drop those who talk nonsense", async () => {
    const old = new Bot(`ws://${at}/v1/live`, "Old");
    await old.connect(99);
    await old.until(() => old.why("version"));
    const b = await bot("Noise");
    for (let i = 0; i < 25; i++) b.send("{nonsense");
    await b.until(() => b.ws.readyState === 3);
    expect(app.live.numbers.refused).toBeGreaterThan(20);
  });
  it("let only signed-in grown-ups write", async () => {
    const sign = async (name: string) => (await (await fetch(`http://${at}/v1/accounts`, { method: "POST", body: JSON.stringify({ name }) })).json()) as { id: string; token: string };
    const [grown, young] = [await sign("Büyük"), await sign("Küçük")];
    app.db.prepare("UPDATE players SET young = 1 WHERE id = ?").run(young.id);
    const a = await bot("x1", grown.token);
    a.send({ k: "make", settings: settings() });
    await a.until(() => a.room);
    const b = await bot("x2", young.token);
    b.send({ k: "join", code: a.room!.code });
    await b.until(() => b.room);
    expect(b.room!.seats.map((s) => s.name)).toEqual(["Büyük", "Küçük"]);
    a.send({ k: "chat", text: "selam amk" });
    await b.until(() => b.got.some((m) => m.k === "said" && m.text === "selam ***"));
    b.send({ k: "chat", text: "selam" });
    await b.until(() => b.why("form"));
    b.send({ k: "quick", say: "good" });
    await a.until(() => a.got.some((m) => m.k === "said" && m.say === "good"));
    for (let i = 0; i < 8; i++) a.send({ k: "quick", say: "next" });
    await a.until(() => a.why("slow"));
    b.send({ k: "report", pid: 1, why: "kötü söz" });
    await b.until(() => (app.db.prepare("SELECT COUNT(*) AS n FROM reports WHERE about = ?").get(grown.id) as { n: number }).n === 1);
    a.send({ k: "set", settings: settings({ shots: 3 }) });
    // New settings take everybody's "ready" back, so the other one waits for them.
    await b.until(() => b.room!.settings.shots === 3);
    go([a, b]);
    await Promise.all([play(a, 3), play(b, 3)]);
    await a.until(() => a.lastEnd);
    const mine = (await (await fetch(`http://${at}/v1/matches`, { headers: { Authorization: `Bearer ${grown.token}` } })).json()) as { id: string; seats: unknown[] }[];
    expect(mine[0]).toMatchObject({ id: a.lastEnd!.id, seats: [{}, {}] });
    const one = (await (await fetch(`http://${at}/v1/matches/${mine[0].id}`, { headers: { Authorization: `Bearer ${grown.token}` } })).json()) as OldMatch;
    expect(one.shots).toHaveLength(3);
    // The page can fly each of my shots again, and only mine are in the answer.
    expect(one.inputs!.sent).toHaveLength(3);
    expect(Object.keys(one.inputs!).sort()).toEqual(["kit", "sent"]);
    const again = one.shots.map((_, i) => oldFlight(one, i)!);
    again.forEach((f, i) => expect([f.hit.xM, f.hit.yM]).toEqual([one.shots[i].xM, one.shots[i].yM]));
    const calc = matchShot(one.settings, one.inputs!.kit, one.seed, a.room!.me, 0, one.inputs!.sent[0].at, one.inputs!.sent[0]);
    expect(calc.xM).toBeCloseTo(one.shots[0].xM, 3);
    expect(again[0].timeS).toBeCloseTo(calc.timeS, 3);
    expect(oldFlight({ ...one, inputs: null }, 0)).toBeNull();
  }, 15000);
});

describe("a cup of eight", () => {
  it("goes on when one falls off, and has one winner", async () => {
    const all = await Promise.all(Array.from({ length: 8 }, (_, i) => bot(`Cup ${i}`)));
    for (const b of all) {
      b.onMsg = (m) => {
        if (m.k === "room" && m.state === "play" && !b.me?.shots.length) void play(b, 3).catch(() => {});
      };
      b.send({ k: "cup", size: 8 });
    }
    await all[3].until(() => all[3].room);
    all[3].close();
    const won = (b: Bot) => b.got.some((m) => m.k === "cup" && m.won);
    await all[0].until(() => all.some(won), 15000);
    expect(all.filter(won)).toHaveLength(1);
    // Each player has an own line to the server, so the last loser may hear of it just after the winner.
    const out = () => all.filter((b) => b.got.some((m) => m.k === "cup" && m.out)).length;
    await all[0].until(() => out() >= 6);
    expect(out()).toBe(6);
  }, 20000);
});

describe("the server itself", () => {
  it("puts the surplus in line", async () => {
    const small = make(":memory:", { most: 2 });
    const where = await listen(small);
    const [a, b, c] = [await bot("1a", undefined, where), await bot("2b", undefined, where), await bot("3c", undefined, where)];
    expect(c.got).toContainEqual({ k: "wait", place: 1 });
    a.close();
    await c.until(() => c.heard("welcome"));
    b.close();
    c.close();
    await stop(small);
  });
  it("finds the match again after a restart", async () => {
    const path = join(tmpdir(), `zb-live-${process.pid}.db`);
    const first = make(path);
    const where = await listen(first);
    const [a, b] = [await bot("Stay 1", undefined, where), await bot("Stay 2", undefined, where)];
    a.send({ k: "make", settings: settings() });
    await a.until(() => a.room);
    b.send({ k: "join", code: a.room!.code });
    await b.until(() => b.room);
    go([a, b]);
    await play(a, 2);
    const held = a.me!.pid;
    await stop(first);
    const second = make(path);
    const there = await listen(second);
    for (const x of [a, b]) {
      Object.assign(x, { url: `ws://${there}/v1/live`, room: null });
      await x.connect();
      await x.until(() => x.room);
    }
    expect(a.me).toMatchObject({ pid: held, shots: [{}, {}] });
    await Promise.all([play(a, 1), play(b, 3)]);
    await a.until(() => a.lastEnd);
    await stop(second);
    rmSync(path, { force: true });
  }, 15000);
  it("sends a player to the other server that holds the room", async () => {
    const path = join(tmpdir(), `zb-two-${process.pid}.db`);
    const [one, two] = [make(path, { node: "ws://one" }), make(path, { node: "ws://two" })];
    const [w1, w2] = [await listen(one), await listen(two)];
    const a = await bot("Here", undefined, w1);
    a.send({ k: "find", mode: "steel" });
    await a.until(() => a.room);
    const b = await bot("There", undefined, w2);
    b.send({ k: "find", mode: "steel" });
    await b.until(() => b.got.some((m) => m.k === "move" && m.url === "ws://one" && m.code === a.room!.code));
    await stop(one);
    await stop(two);
    rmSync(path, { force: true });
  });
  it("lets a running match finish before it stops", async () => {
    const mine = make();
    const where = await listen(mine);
    const [a, b] = [await bot("End 1", undefined, where), await bot("End 2", undefined, where)];
    a.send({ k: "make", settings: settings() });
    await a.until(() => a.room);
    b.send({ k: "join", code: a.room!.code });
    await b.until(() => b.room);
    go([a, b]);
    await a.until(() => a.mayShoot);
    const shut = mine.live.close(8000);
    await a.until(() => a.heard("closing"));
    expect((await fetch(`http://${where}/v1/ready`)).status).toBe(503);
    const late = await bot("Late", undefined, where);
    expect(late.why("closing")).toBe(true);
    await Promise.all([play(a, 3), play(b, 3)]);
    await a.until(() => a.lastEnd);
    await shut;
    await new Promise((ok) => mine.server.close(ok));
    mine.db.close();
  }, 15000);
});

describe("a bad line", () => {
  it("gives the same result with 100 ms delay, 30 ms jitter and lost packets", async () => {
    const [a, b] = await pair();
    // A lost packet on a TCP line arrives late instead: about two hundred milliseconds more.
    for (const x of [a, b]) x.lag = () => 100 + (Math.random() - 0.5) * 60 + (Math.random() < 0.02 ? 200 : 0);
    go([a, b]);
    await Promise.all([play(a, 3), play(b, 3)]);
    await a.until(() => a.lastEnd && b.lastEnd);
    await a.until(() => JSON.stringify(a.room!.seats) === JSON.stringify(b.room!.seats));
    expect(a.hits.map((h) => [h.n, h.x, h.y])).toEqual(b.hits.map((h) => [h.n, h.x, h.y]));
  }, 15000);
});
