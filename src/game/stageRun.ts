/** One attempt at a stage: which target is up, how much time is left, and what the shots are worth. */
import type { StageSpec } from "../data/stages";
import { onFace, targetById } from "../data/targets";
import { extremeSpreadM } from "./dispersion";
import { scoreRing } from "./scoring";

export interface StageShot {
  part: number;
  xM: number;
  yM: number;
  /** Seconds after the signal. */
  atS: number;
  points: number;
  hit: boolean;
  x: boolean;
}

export interface StageResult {
  score: number;
  max: number;
  xs: number;
  hits: number;
  shots: number;
  timeS: number;
  /** Mean of the groups, for group stages. */
  meanMoa: number | null;
  /** Help that was on: a steady trigger, or no clock. */
  help?: ("trigger" | "clock")[];
}

export interface StageRun {
  spec: StageSpec;
  state: "ready" | "running" | "done";
  part: number;
  startedAt: number;
  endedAt: number;
  /** The shooter is changing place until this moment. */
  movingTo: number;
  shots: StageShot[];
  /** Fired and still in the air. */
  inAir: number;
}

export function openStage(spec: StageSpec): StageRun {
  return { spec, state: "ready", part: 0, startedAt: 0, endedAt: 0, movingTo: 0, shots: [], inAir: 0 };
}

export function startStage(run: StageRun, now: number): void {
  Object.assign(run, { state: "running", part: 0, startedAt: now, endedAt: 0, movingTo: 0, shots: [], inAir: 0 });
}

export function elapsedS(run: StageRun, now: number): number {
  if (run.state === "ready") return 0;
  return ((run.state === "done" ? run.endedAt : now) - run.startedAt) / 1000;
}

export function leftInPart(run: StageRun): number {
  const part = run.spec.parts[run.part];
  return part ? part.shots - run.inAir - run.shots.filter((s) => s.part === run.part).length : 0;
}

/** Fire only between the signal and the end, with a round left for this target, and not while moving. */
export function mayFire(run: StageRun, now: number): boolean {
  if (run.state === "ready") return false;
  return run.state === "running" && now >= run.movingTo && leftInPart(run) > 0;
}

/** Time ran out. The stage ends by itself. */
export function tickStage(run: StageRun, now: number): boolean {
  if (run.state !== "running" || !run.spec.parS || elapsedS(run, now) < run.spec.parS) return false;
  finishStage(run, run.startedAt + run.spec.parS * 1000);
  return true;
}

export function finishStage(run: StageRun, now: number): void {
  run.state = "done";
  run.endedAt = now;
}

/** The trigger broke. The result waits until the bullet lands. */
export function fireShot(run: StageRun): void {
  run.inAir += 1;
}

/** Books a shot when it lands. True when the next target comes up or the stage is over. A shot fired in time counts. */
export function bookShot(run: StageRun, xM: number, yM: number, holeRadiusM: number, firedAt: number, now: number): boolean {
  const part = run.spec.parts[run.part];
  run.inAir = Math.max(0, run.inAir - 1);
  if (run.state === "ready" || !part) return false;
  const face = targetById(part.target);
  const on = onFace(face, xM, yM);
  const ring = face.rings.length ? scoreRing(xM, yM, face.rings, holeRadiusM).value : 0;
  run.shots.push({
    part: run.part,
    xM,
    yM,
    atS: (firedAt - run.startedAt) / 1000,
    hit: on,
    points: run.spec.scoring === "rings" ? (on ? ring : 0) : on ? run.spec.pointsPerHit : 0,
    x: face.xRingM !== undefined && Math.hypot(xM, yM) - holeRadiusM <= face.xRingM / 2,
  });
  if (run.state === "done") return true;
  if (leftInPart(run) > 0 || run.inAir) return false;
  const next = run.spec.parts[run.part + 1];
  if (!next) {
    finishStage(run, firedAt);
    return true;
  }
  const same = next.position === part.position && next.distanceM === part.distanceM && next.target !== part.target;
  run.part += 1;
  run.movingTo = now + (same ? 0 : run.spec.moveS * 1000);
  return true;
}

const moa = (m: number, rangeM: number) => (Math.atan2(m, rangeM) * 10800) / Math.PI;

export function resultOf(run: StageRun, now = run.endedAt): StageResult {
  const { spec, shots } = run;
  const groups = spec.parts.map((part, i) => {
    const own = shots.filter((s) => s.part === i);
    return own.length === part.shots && own.length > 1 ? moa(extremeSpreadM(own), part.distanceM) : null;
  });
  const planned = spec.parts.reduce((sum, p) => sum + p.shots, 0);
  return {
    score: shots.reduce((sum, s) => sum + s.points, 0),
    max: spec.scoring === "rings" ? planned * 10 : planned * spec.pointsPerHit,
    xs: shots.filter((s) => s.x).length,
    hits: shots.filter((s) => s.hit).length,
    shots: shots.length,
    timeS: elapsedS(run, now),
    // One unfinished group and there is no aggregate, as in a match.
    meanMoa: spec.scoring === "group" && groups.every((g) => g !== null) ? groups.reduce((a, b) => a! + b!, 0)! / groups.length : null,
  };
}

/** Is `a` the better attempt? Ties go to X's, then to the clock. */
export function better(spec: StageSpec, a: StageResult, b: StageResult | undefined): boolean {
  if (!b) return true;
  if (spec.scoring === "group") return a.meanMoa !== null && (b.meanMoa === null || a.meanMoa < b.meanMoa);
  if (spec.scoring === "repair") return a.shots < b.shots;
  return a.score - b.score || a.xs - b.xs ? (a.score - b.score || a.xs - b.xs) > 0 : a.timeS < b.timeS;
}

/** What a range is made of, in metres, m/s and clock hours. */
function plainStage(spec: StageSpec, votes: [count: number, sum: number]) {
  const { id, name, mapId, timeOfDay, weather, windMps, windClock, gust, seed, parS, scoring, parts } = spec;
  return { v: 1, id, name: name.tr, mapId, timeOfDay, weather, windMps, windClock, gust, seed, parS, scoring, parts, votes };
}

/** A stage as one line of text for a link. */
export function packStage(spec: StageSpec, votes: [count: number, sum: number] = [0, 0]): string {
  const text = JSON.stringify(plainStage(spec, votes));
  return btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unpackStage(code: string): { raw: unknown; votes: [number, number] } | null {
  try {
    const bin = atob(code.trim().replace(/-/g, "+").replace(/_/g, "/"));
    return withVotes(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  } catch {
    return null;
  }
}

function withVotes(raw: { votes?: unknown }): { raw: unknown; votes: [number, number] } {
  const votes = Array.isArray(raw?.votes) && raw.votes.length === 2 && raw.votes.every((n) => Number.isInteger(n) && n >= 0 && n < 1e6) ? raw.votes : [0, 0];
  return { raw, votes: votes as [number, number] };
}

/** The same range as a file for people and other programs. */
export function stageFile(spec: StageSpec, votes: [count: number, sum: number] = [0, 0]): string {
  return `${JSON.stringify({ kind: "zero-book-range", ...plainStage(spec, votes) }, null, 2)}\n`;
}

export function readStageFile(text: string): ReturnType<typeof unpackStage> {
  try {
    const raw = JSON.parse(text) as { kind?: unknown; votes?: unknown } | null;
    return raw?.kind === "zero-book-range" ? withVotes(raw) : null;
  } catch {
    return null;
  }
}

/** The lost turn, in clicks: one whole turn either way, so the cap reads the same. */
export function lostTurn(perRev: number, seed: number): number {
  return (Math.floor(seed) % 2 ? 1 : -1) * perRev;
}

/** The repair stands when the last three shots, all on this turret setting, sit within 1.5 MOA of the centre at 50 m. */
export function repaired(shots: { xM: number; yM: number; dial?: string }[], dial: string, rangeM: number): { ok: boolean; offMoa: number | null } {
  const last = shots.slice(-3);
  if (last.length < 3 || rangeM !== 50 || last.some((s) => s.dial !== dial)) return { ok: false, offMoa: null };
  const x = last.reduce((sum, s) => sum + s.xM, 0) / 3;
  const y = last.reduce((sum, s) => sum + s.yM, 0) / 3;
  const offMoa = moa(Math.hypot(x, y), rangeM);
  return { ok: offMoa <= 1.5, offMoa };
}
