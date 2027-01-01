/** Many players at once against a running server. `npm run load -- --bots 100 --minutes 30`. Prints what it measured as JSON. */
import { Bot } from "./bot";
import { DEFAULT_MATCH, type Mode } from "../src/net/match";

const arg = (name: string, or: number) => Number(process.argv[process.argv.indexOf(`--${name}`) + 1] || or) || or;
const [BOTS, MINUTES] = [arg("bots", 100), arg("minutes", 30)];
const at = process.env.ZB_AT ?? "127.0.0.1:8787";
const admin = process.env.ZB_ADMIN ?? "";
const end = Date.now() + MINUTES * 60000;
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];


const ends = new Map<string, number>();
const samples: Record<string, number>[] = [];
const bots: Bot[] = [];
let [failed, matches, tries] = [0, 0, 0];

async function shootOut(b: Bot): Promise<void> {
  // As fast as a careful person on a bench: one shot every two to four seconds.
  const stop = Date.now() + 200000;
  while (b.room && b.room.state !== "done" && Date.now() < stop) {
    if (b.mayShoot) b.shoot((Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02);
    b.send({ k: "pose", yaw: Math.random() * 0.01, pitch: 0, stance: 1, press: false });
    await pause(2000 + Math.random() * 2000);
  }
}

/** Four or eight friends: one opens, the rest join by the code. */
async function table(crew: Bot[], mode: Mode): Promise<void> {
  while (Date.now() < end) {
    tries++;
    try {
      const [host, ...rest] = crew;
      for (const b of crew) Object.assign(b, { lastEnd: null, room: null });
      host.send({ k: "make", settings: { ...DEFAULT_MATCH, mode, shots: 5, rounds: mode === "precision" ? 2 : 1, turns: mode === "precision" && crew.length <= 4 } });
      await host.until(() => host.room?.state === "lobby" && host.room.seats.length === 1, 15000);
      for (const b of rest) b.send({ k: "join", code: host.room!.code });
      await host.until(() => host.room!.seats.length === crew.length, 15000);
      for (const b of crew) b.send({ k: "ready", on: true });
      // Now and then somebody's line drops in the middle and comes back.
      const drops = Math.random() < 0.3 ? pick(rest) : null;
      const cut = drops && pause(9000).then(async () => (drops.close(), await pause(1500), await drops.connect()));
      await host.until(() => host.room!.state === "play", 15000);
      await Promise.all([...crew.map(shootOut), cut]);
      await Promise.all(crew.map((b) => b.until(() => b.lastEnd || b.room?.state === "done", 20000)));
      const ids = new Set(crew.flatMap((b) => (b.lastEnd ? [b.lastEnd.id] : [])));
      const boards = new Set(crew.map((b) => JSON.stringify(b.room?.seats.map((s) => [s.pid, s.score]))));
      if (ids.size !== 1 || boards.size !== 1) throw new Error(`boards differ: ${ids.size} results, ${boards.size} boards`);
      ends.set([...ids][0], (ends.get([...ids][0]) ?? 0) + 1);
      matches++;
      for (const b of crew) b.send({ k: "leave" });
      await pause(500);
    } catch (e) {
      if (Date.now() < end) {
        failed++;
        console.error(String(e));
      }
      for (const b of crew) {
        if (b.ws.readyState !== 1) await b.connect().catch(() => {});
        b.send({ k: "leave" });
      }
      await pause(3000);
    }
  }
}

/** Walks on and off an open range for as long as it lasts, and sends a wrong or double message now and then. */
async function stroll(b: Bot): Promise<void> {
  while (Date.now() < end) {
    b.send({ k: "find", mode: "range" });
    const off = Date.now() + 60000;
    while (Date.now() < Math.min(off, end)) {
      if (b.mayShoot) b.shoot((Math.random() - 0.5) * 0.03, 0);
      if (Math.random() < 0.02) b.send('{"k":"nonsense"}');
      if (Math.random() < 0.02 && b.seq) b.send({ k: "shot", seq: b.seq, at: Date.now(), aimX: 0, aimY: 0, up: 0, right: 0 });
      await pause(2500 + Math.random() * 1500);
    }
    b.send({ k: "leave" });
    await pause(500);
  }
}

for (let i = 0; i < BOTS; i++) {
  const b = new Bot(`ws://${at}/v1/live`, `Bot ${i + 1}`);
  await b.connect();
  bots.push(b);
}
await pause(1000);
const inside = bots.filter((b) => b.heard("welcome"));
const waiting = bots.length - inside.length;
const beat = setInterval(() => bots.forEach((b) => b.send({ k: "ping", t: Date.now() })), 5000);
const ask = async () => {
  if (admin) samples.push((await (await fetch(`http://${at}/v1/live-numbers`, { headers: { Authorization: `Bearer ${admin}` } })).json()) as Record<string, number>);
};
const probe = setInterval(ask, 5000);

const jobs: Promise<void>[] = [];
const oneRoom = process.argv.includes("--one-room");
const quarter = oneRoom ? 0 : Math.floor(inside.length / 4);
// Bytes each player got in every second, for the worst second of the worst line.
let peak = 0;
const before = new Map<Bot, number>();
const meter = setInterval(() => {
  for (const b of inside) {
    peak = Math.max(peak, b.bytes - (before.get(b) ?? b.bytes));
    before.set(b, b.bytes);
  }
}, 1000);
const shooters = inside.slice(quarter);
for (const b of inside.slice(0, quarter)) jobs.push(stroll(b));
const modes: Mode[] = ["precision", "steel", "team"];
for (let i = 0, n = 0; i < shooters.length; n++) {
  const size = oneRoom ? 8 : [2, 4, 8][n % 3];
  const crew = shooters.slice(i, i + size);
  i += size;
  jobs.push(crew.length > 1 ? table(crew, modes[n % 3]) : stroll(crew[0]));
}
await Promise.all(jobs);
clearInterval(beat);
clearInterval(meter);
clearInterval(probe);
await ask();

const lat = bots.flatMap((b) => b.latency).sort((a, b) => a - b);
const q = (p: number) => Math.round((lat[Math.floor(lat.length * p)] ?? 0) * 10) / 10;
const last = samples.at(-1) ?? {};
const kept = admin ? ends.size : 0;
console.log(JSON.stringify({
  bots: BOTS, minutes: MINUTES, inside: inside.length, waiting, matchesStarted: tries, matchesFinished: matches, resultsSeen: kept, failed,
  shots: lat.length, latencyMs: { median: q(0.5), p95: q(0.95), p99: q(0.99), worst: q(0.9999) },
  bytesPerSecondPerPlayer: Math.round(bots.reduce((n, b) => n + b.bytes, 0) / bots.length / (MINUTES * 60)),
  worstSecondBytes: peak,
  cpuSecondsPerMinute: Math.round(((last.cpuS - (samples[0]?.cpuS ?? 0)) / MINUTES) * 100) / 100,
  serverErrors: last.errors, messages: last.messages, refused: last.refused, errorRate: last.messages ? last.errors / last.messages : null,
  tickMs: last.tickMs, worstTickMs: last.worstTickMs, memoryMb: Math.max(...samples.map((s) => s.memoryMb)), memoryFirstMb: samples[0]?.memoryMb, mostRooms: Math.max(...samples.map((s) => s.rooms)), finishedOnServer: last.finished,
}, null, 2));
for (const b of bots) b.close();
process.exit(0);
