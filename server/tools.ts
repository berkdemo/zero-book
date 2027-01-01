/**
 * Work on a database from the command line: npm run server:tool -- <what> …
 *   seed <file>                 fictional players and results, development only
 *   backup <file> <copy>        a whole copy while the server runs
 *   check <copy>                opens a copy, counts it, starts a server on it
 *   rebuild <file>              counts every kept score again from its holes
 *   reset-sales <file> <player> forgets one account's test purchases
 *   reset-staging <file>        empties a staging database and fills it with fictional players
 *   load <address>              a hundred people saving and reading for a while; the server needs ZB_TRUST_PROXY=1
 */
import { existsSync, renameSync } from "node:fs";
import { backup, DatabaseSync } from "node:sqlite";
import { dailyChallenge } from "../src/game/growth";
import { makeApp, openDb } from "./app";
import { DAY, handleOf } from "./kit";

const [what, file = "", more = ""] = process.argv.slice(2);
const appOn = (db: string) => makeApp({ db, origins: [], mail: () => {} });
const counts = (db: DatabaseSync): Record<string, number> =>
  Object.fromEntries((db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]).map(({ name }) => [name, Number((db.prepare(`SELECT COUNT(*) AS n FROM ${name}`).get() as { n: number }).n)]));

/** The same people every time. */
export function seed(path: string, now = Date.now()): number {
  const db = openDb(path);
  const first = ["Arda", "Derin", "Deniz", "Ece", "Kerem", "Lina", "Mira", "Oleh", "Sofia", "Taras"];
  const last = ["Örnek", "Deneme", "Kurgu", "Sahte", "Uydurma"];
  const today = Math.floor(now / DAY);
  let dice = 7;
  const roll = () => ((dice = (dice * 16807) % 2147483647) / 2147483647 - 0.5);
  db.exec("BEGIN");
  for (let i = 0; i < 50; i++) {
    const name = `${first[i % 10]} ${last[Math.floor(i / 10)]}`;
    db.prepare("INSERT OR IGNORE INTO players (id, name, handle, avatar, created, seen) VALUES (?, ?, ?, ?, ?, ?)").run(`SEED${String(i).padStart(8, "0")}`, name, handleOf(name), i % 12, now - 40 * DAY, now);
    for (let d = today - 9; d <= today; d++) {
      const part = dailyChallenge(new Date(d * DAY)).parts[0];
      const wide = (0.4 + (i % 9) * 0.2) * 0.000291 * part.distanceM;
      const shots = Array.from({ length: part.shots }, (_, n) => ({ xM: roll() * wide, yM: roll() * wide, atS: 4 + n * 6 }));
      db.prepare("INSERT OR IGNORE INTO scores (board, player, score, spread, shots, review, at) VALUES (?, ?, 0, 0, ?, 0, ?)").run(`day-${d}`, `SEED${String(i).padStart(8, "0")}`, JSON.stringify({ shots, diameterIn: 0.224 }), d * DAY + i * 60000);
    }
  }
  db.exec("COMMIT");
  db.close();
  const app = appOn(path);
  const { scores } = app.boards.rebuild();
  app.db.exec("DELETE FROM notices WHERE player LIKE 'SEED%'");
  app.db.close();
  return scores;
}

async function load(address: string): Promise<void> {
  const times: Record<string, number[]> = { save: [], board: [] };
  let bad = 0;
  const ask = async (kind: string | null, method: string, path: string, person: number, token = "", body?: unknown) => {
    const from = performance.now();
    const r = await fetch(`${address}/v1/${path}`, { method, headers: { Authorization: `Bearer ${token}`, "X-Forwarded-For": `10.0.0.${person}` }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = (await r.json()) as Record<string, unknown>;
    if (kind) times[kind].push(performance.now() - from);
    if (!r.ok) bad++;
    return data;
  };
  const day = Math.floor(Date.now() / DAY);
  const save = { lessonsDone: Array.from({ length: 30 }, (_, i) => `lesson-${i}`), growth: { groups: Array.from({ length: 300 }, () => ({ date: "2027-01-01T10:00", spreadMoa: 1.234, shots: 5, distanceM: 100 })) } };
  const people = [];
  for (let i = 0; i < 100; i++) people.push((await ask(null, "POST", "accounts", i, "", { name: `Yuk ${i} ${Date.now() % 1e6}` })).token as string);
  const from = performance.now();
  await Promise.all(people.map(async (token, i) => {
    await new Promise((ok) => setTimeout(ok, i * 40));
    for (let rev = 0; rev < 10; rev++) {
      await ask("save", "PUT", "save", i, token, { rev, save });
      await ask("board", "GET", `boards/day-${day}`, i, token);
      await new Promise((ok) => setTimeout(ok, 3000 + (i % 10) * 20));
    }
  }));
  const at = (list: number[], p: number) => Math.round(list.sort((a, b) => a - b)[Math.floor(list.length * p)] * 10) / 10;
  console.log(JSON.stringify({ people: 100, seconds: Math.round((performance.now() - from) / 1000), refused: bad, ...Object.fromEntries(Object.entries(times).map(([k, v]) => [k, { n: v.length, middleMs: at(v, 0.5), p95Ms: at(v, 0.95), worstMs: at(v, 0.9999) }])) }));
}

const staging = /staging/i;
if (what === "seed") {
  if (/production|staging/i.test(file) || !file) throw new Error("name a development database");
  console.log(`${seed(file)} results`);
} else if (what === "backup") {
  const db = new DatabaseSync(file, { readOnly: true });
  await backup(db, more);
  console.log(JSON.stringify(counts(db)));
  db.close();
} else if (what === "check") {
  const before = new DatabaseSync(file, { readOnly: true });
  const sound = (before.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check;
  const n = counts(before);
  before.close();
  const app = appOn(file);
  await new Promise<void>((ok) => app.server.listen(0, "127.0.0.1", () => ok()));
  const r = await fetch(`http://127.0.0.1:${(app.server.address() as { port: number }).port}/v1/ready`);
  await new Promise<void>((ok) => app.server.close(() => ok()));
  app.db.close();
  console.log(JSON.stringify({ sound, starts: r.ok, ...n }));
  if (sound !== "ok" || !r.ok) process.exit(1);

} else if (what === "rebuild") {
  const app = appOn(file);
  console.log(JSON.stringify(app.boards.rebuild()));

} else if (what === "reset-sales") {
  if (/production/i.test(file)) throw new Error("not on production");
  const app = appOn(file);
  app.pay.reset(more);

} else if (what === "reset-staging") {
  // The name of the file is the lock: nothing that is not called staging can be emptied.
  if (!staging.test(file) || /production/i.test(file)) throw new Error("only a file with staging in its name");
  const old = `${file}.before-reset`;
  if (existsSync(file)) {
    const db = new DatabaseSync(file);
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    db.close();
    renameSync(file, old);
  }
  console.log(`${seed(file)} results; the one before is ${old}`);
} else if (what === "load") await load(file.replace(/\/$/, ""));
else if (what) throw new Error("seed, backup, check, rebuild, reset-sales, reset-staging or load");
process.exit(0);
