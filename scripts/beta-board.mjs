// Adds up the files testers saved. `node scripts/beta-board.mjs <folder> [--skill beginner] [--device apple]`. Needs Node 22.18 or newer.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { board } from "../src/game/beta.ts";

const [folder, ...rest] = process.argv.slice(2);
if (!folder) throw new Error("Which folder?");
const only = {};
for (let i = 0; i < rest.length; i += 2) only[rest[i].replace("--", "")] = rest[i + 1];
const files = readdirSync(folder).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(folder, f), "utf8")));
const percent = (v) => (v === null ? "no data" : `${Math.round(v * 100)}%`);
const number = (v) => (v === null ? "no data" : v.toFixed(1));
const show = (name, b) => console.log([name.padEnd(12), String(b.testers).padStart(7), percent(b.firstLesson).padStart(12), number(b.minutesPerVisit).padStart(10), percent(b.crashFree).padStart(10), percent(b.cameBack).padStart(10), `${number(b.stars)} (${b.ratings})`.padStart(12)].join(""));
console.log(["".padEnd(12), "testers".padStart(7), "1st lesson".padStart(12), "min/visit".padStart(10), "no crash".padStart(10), "came back".padStart(10), "stars".padStart(12)].join(""));
show("all", board(files, only));
for (const skill of ["beginner", "mid", "senior"]) show(skill, board(files, { ...only, skill }));
const quotes = files.flatMap((f) => f.notes).filter((n) => n.quote && n.words);
if (quotes.length) console.log(`\nMay be quoted:\n${quotes.map((n) => `  "${n.words}" ${n.quote}, ${n.at}`).join("\n")}`);
