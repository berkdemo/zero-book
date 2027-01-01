/**
 * What both ends of an online match agree on: the settings, the messages, the wind and the shot itself.
 * The same function flies the bullet in the game and on the server; only the server's answer counts.
 */
import { mapById, type MapId } from "../data/maps";
import { defaultLoadout, GEAR, profileFromLoadout } from "../data/gear";
import { AMMO_CATALOG } from "../data/defaults";
import { onFace, targetById } from "../data/targets";
import { ICAO_SEA_LEVEL } from "../ballistics/atmosphere";
import { dialRadians, impactFromZero } from "../ballistics/solver";
import { extremeSpreadM, sampleDispersionM } from "../game/dispersion";
import { scoreRing } from "../game/scoring";
import { windComponents, type WindState } from "../game/wind";

/** Raised when an old game and a new server would no longer understand each other. */
export const PROTOCOL = 1;
export const LANES = 8;
export const MODES = ["precision", "steel", "team", "range"] as const;
export type Mode = (typeof MODES)[number];
export const QUICK = ["ready", "good", "next", "thanks", "wait"] as const;
export type Quick = (typeof QUICK)[number];

export interface MatchSettings {
  mode: Mode;
  mapId: MapId;
  distanceM: number;
  /** Shots of one player in one round. */
  shots: 3 | 5;
  rounds: number;
  /** One after the other, or all at once. */
  turns: boolean;
  /** The owner's own rifle for everybody, or each player's own kit. */
  kit: "same" | "own";
  /** May the game show the corrections? */
  hints: boolean;
  /** Anybody may find it, or only those with the code. */
  open: boolean;
}

export const DEFAULT_MATCH: MatchSettings = { mode: "precision", mapId: "club", distanceM: 100, shots: 5, rounds: 1, turns: false, kit: "same", hints: true, open: false };

export interface MatchKit { rifleId: string; ammoId: string; suppressorId: string | null }

/** Both ends read the same wind: it depends only on the seed and the time since the start. */
export function matchWind(seed: number, atMs: number, mapId: MapId): WindState {
  const map = mapById(mapId);
  const part = (n: number) => draw(seed, n);
  const t = Math.max(0, atMs) / 7000;
  const i = Math.floor(t);
  const ease = (1 - Math.cos(Math.PI * (t - i))) / 2;
  const gust = part(i) + (part(i + 1) - part(i)) * ease;
  const base = map.defaultWindMps * (0.6 + part(-1) * 0.8);
  return { speedMps: Math.max(0, base * (0.6 + gust * 0.8)), clock: ((map.defaultWindClock + (part(-2) - 0.5) * 2 + 12) % 12) || 12 };
}

/** A number from 0 to 1 that depends only on what goes in. */
export function draw(...parts: number[]): number {
  let h = 2166136261;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 16777619);
    h ^= h >>> 15;
  }
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function dice(...parts: number[]): () => number {
  let n = 0;
  return () => draw(...parts, ++n) || 1e-9;
}

export const cleanKit = (k: MatchKit | null, settings: MatchSettings): MatchKit => {
  const own = defaultLoadout();
  const mine = { rifleId: own.rifleId, ammoId: own.ammoId, suppressorId: own.suppressorId };
  if (settings.kit === "same" || !k) return mine;
  const rifle = GEAR.rifles.find((r) => r.id === k.rifleId);
  const ammo = AMMO_CATALOG.find((a) => a.id === k.ammoId);
  const can = GEAR.suppressors.find((s) => s.id === k.suppressorId);
  // A load that does not belong in the barrel never reaches the line.
  if (!rifle || !ammo || ammo.caliber !== rifle.caliber) return mine;
  return { rifleId: rifle.id, ammoId: ammo.id, suppressorId: can?.calibers?.includes(rifle.caliber) ? can.id : null };
};

export interface ShotIn { aimX: number; aimY: number; up: number; right: number }
export interface ShotOut { xM: number; yM: number; timeS: number; value: number }

export const matchTarget = (s: MatchSettings) => targetById(s.mode !== "steel" ? "mishen4" : s.distanceM > 300 ? "gong60" : "steel");

const flights = new Map<string, { y: number; z: number; t: number }>();

/** What the solver is given for one shot: the kit, the dials and the wind of that moment. */
export function matchSolve(s: MatchSettings, kit: MatchKit, seed: number, atMs: number, shot: ShotIn) {
  const profile = profileFromLoadout({ ...defaultLoadout(), ...kit });
  const w = windComponents(matchWind(seed, atMs, s.mapId));
  return {
    profile,
    shot: {
      load: { muzzleVelocityMps: profile.muzzleVelocityMps, bc: profile.bc, dragModel: profile.dragModel },
      sightHeightM: profile.sightHeightIn * 0.0254,
      zeroRangeM: 100,
      dialElevationRad: dialRadians(profile.unit, profile.clickValue, shot.up),
      dialWindageRad: dialRadians(profile.unit, profile.clickValue, shot.right),
      windMps: { x: -w.headMps, y: 0, z: w.crossMps },
      atmosphere: ICAO_SEA_LEVEL,
    },
  };
}

/** One bullet. `who` is the lane, `n` the shot of the match: nobody can draw a second time for a better spread. */
export function matchShot(s: MatchSettings, kit: MatchKit, seed: number, who: number, n: number, atMs: number, shot: ShotIn): ShotOut {
  const { profile: p, shot: solve } = matchSolve(s, kit, seed, atMs, shot);
  const wind = solve.windMps;
  const key = [kit.rifleId, kit.ammoId, kit.suppressorId, s.distanceM, shot.up, shot.right, wind.x.toFixed(2), wind.z.toFixed(2)].join();
  let hit = flights.get(key);
  if (!hit) {
    const at = impactFromZero(solve, s.distanceM);
    hit = { y: at.yM, z: at.zM, t: at.timeS };
    if (flights.size > 2000) flights.clear();
    flights.set(key, hit);
  }
  const off = sampleDispersionM(s.distanceM, { rifleMoa: 0.3, shooterMoa: 0.1 }, dice(seed, who, n));
  const [xM, yM] = [shot.aimX + hit.z + off.xM, shot.aimY + hit.y + off.yM];
  return { xM, yM, timeS: hit.t, value: valueOf(s, xM, yM, (p.diameterIn * 0.0254) / 2) };
}

export function valueOf(s: MatchSettings, xM: number, yM: number, holeRadiusM: number): number {
  const face = matchTarget(s);
  if (!onFace(face, xM, yM)) return 0;
  return s.mode === "steel" ? 1 : scoreRing(xM, yM, face.rings, holeRadiusM).value;
}

export interface Seat {
  pid: number;
  name: string;
  ready: boolean;
  /** Connected right now. */
  here: boolean;
  watch: boolean;
  team: 0 | 1;
  score: number;
  shots: { xM: number; yM: number; value: number }[];
}

export type RoomState = "lobby" | "count" | "play" | "done";

/** The order on the board: points, then the tighter group, then who sat down first. */
export function ranking(seats: Seat[]): Seat[] {
  const spread = (s: Seat) => (s.shots.length > 1 ? extremeSpreadM(s.shots) : Infinity);
  return seats.filter((s) => !s.watch).sort((a, b) => b.score - a.score || spread(a) - spread(b) || a.pid - b.pid);
}
export const teamScores = (seats: Seat[]): [number, number] => [0, 1].map((t) => seats.filter((s) => !s.watch && s.team === t).reduce((n, s) => n + s.score, 0)) as [number, number];

export type ToServer =
  | { k: "hello"; v: number; name: string; token?: string; resume?: string }
  | { k: "ping"; t: number }
  | { k: "find"; mode: Mode; mapId?: MapId }
  | { k: "make"; settings: MatchSettings; password?: string; club?: string }
  | { k: "join"; code: string; password?: string; watch?: boolean }
  | { k: "set"; settings: MatchSettings }
  | { k: "kit"; kit: MatchKit }
  | { k: "ready"; on: boolean }
  | { k: "start" }
  | { k: "team"; team: 0 | 1 }
  | { k: "pose"; yaw: number; pitch: number; stance: number; press: boolean }
  | ({ k: "shot"; seq: number; at: number } & ShotIn)
  | { k: "quick"; say: Quick }
  | { k: "chat"; text: string }
  | { k: "report"; pid: number; why: string }
  | { k: "again" }
  | { k: "recode" }
  | { k: "cup"; size: 8 | 16 | 32 | 64 }
  | { k: "leave" };

export type ToGame =
  | { k: "welcome"; v: number; resume: string; now: number }
  | { k: "pong"; t: number; now: number }
  | { k: "room"; code: string; settings: MatchSettings; state: RoomState; me: number; /** Shots of mine the server has flown in this match. */ fired: number; host: number; seats: Seat[]; seed: number; startsAt: number; round: number; turn: number | null; until: number; paused: boolean }
  | { k: "hit"; pid: number; seq: number; n: number; x: number; y: number; t: number; value: number }
  | { k: "poses"; p: [pid: number, yaw: number, pitch: number, stance: number, press: 0 | 1][] }
  | { k: "end"; id: string; order: number[]; teams: [number, number] | null }
  | { k: "said"; pid: number; say?: Quick; text?: string }
  | { k: "again"; yes: number; need: number }
  | { k: "wait"; place: number }
  | { k: "cup"; size: number; here: number; round: number; out: boolean; won: boolean }
  | { k: "gone" }
  | { k: "move"; url: string; code: string }
  | { k: "closing" }
  | { k: "no"; why: "version" | "code" | "password" | "full" | "started" | "watch" | "host" | "pace" | "turn" | "form" | "slow" | "club" | "closing" | "seq" };

const num = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;
const int = (v: unknown, lo: number, hi: number): v is number => num(v, lo, hi) && Number.isInteger(v);
const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.length <= max ? v.replace(/\p{C}/gu, " ").trim() : null);

export function readSettings(v: unknown): MatchSettings | null {
  const s = v as Partial<MatchSettings> | null;
  if (!s || typeof s !== "object" || !MODES.includes(s.mode as Mode)) return null;
  const map = mapById(s.mapId as MapId);
  if (map.id !== s.mapId || map.status !== "open" || map.id === "valley" || !map.distancesM.includes(s.distanceM as number)) return null;
  if ((s.shots !== 3 && s.shots !== 5) || !int(s.rounds, 1, 5) || (s.kit !== "same" && s.kit !== "own")) return null;
  return { mode: s.mode!, mapId: map.id, distanceM: s.distanceM!, shots: s.shots, rounds: s.rounds, turns: s.turns === true && s.mode === "precision", kit: s.kit, hints: s.hints !== false, open: s.open === true };
}

/** Anything a stranger may send, or null. Unknown kinds and odd numbers go no farther than this. */
export function readToServer(raw: unknown): ToServer | null {
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(String(raw)) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!m || typeof m !== "object") return null;
  switch (m.k) {
    case "hello": {
      const name = str(m.name, 40);
      if (!name || name.length < 2 || !int(m.v, 0, 1e6)) return null;
      return { k: "hello", v: m.v, name: name.slice(0, 24), token: str(m.token, 80) || undefined, resume: str(m.resume, 60) || undefined };
    }
    case "ping": return num(m.t, 0, 1e15) ? { k: "ping", t: m.t } : null;
    case "find": return MODES.includes(m.mode as Mode) ? { k: "find", mode: m.mode as Mode, mapId: typeof m.mapId === "string" && mapById(m.mapId as MapId).id === m.mapId ? (m.mapId as MapId) : undefined } : null;
    case "make": {
      const settings = readSettings(m.settings);
      return settings && { k: "make", settings, password: str(m.password, 40) || undefined, club: str(m.club, 8) || undefined };
    }
    case "join": {
      const code = str(m.code, 12)?.toUpperCase();
      return code && /^[A-Z0-9]{6}$/.test(code) ? { k: "join", code, password: str(m.password, 40) || undefined, watch: m.watch === true } : null;
    }
    case "set": {
      const settings = readSettings(m.settings);
      return settings && { k: "set", settings };
    }
    case "kit": {
      const k = m.kit as Record<string, unknown> | null;
      const [rifleId, ammoId] = [str(k?.rifleId, 60), str(k?.ammoId, 60)];
      return rifleId && ammoId ? { k: "kit", kit: { rifleId, ammoId, suppressorId: str(k?.suppressorId, 60) || null } } : null;
    }
    case "ready": return typeof m.on === "boolean" ? { k: "ready", on: m.on } : null;
    case "start": case "again": case "leave": case "recode": return { k: m.k };
    case "team": return m.team === 0 || m.team === 1 ? { k: "team", team: m.team } : null;
    case "pose": return num(m.yaw, -10, 10) && num(m.pitch, -2, 2) && int(m.stance, 0, 5) ? { k: "pose", yaw: m.yaw, pitch: m.pitch, stance: m.stance, press: m.press === true } : null;
    case "shot": return int(m.seq, 1, 1e6) && num(m.at, 0, 1e15) && num(m.aimX, -50, 50) && num(m.aimY, -50, 50) && int(m.up, -600, 600) && int(m.right, -600, 600) ? { k: "shot", seq: m.seq, at: m.at, aimX: m.aimX, aimY: m.aimY, up: m.up, right: m.right } : null;
    case "quick": return QUICK.includes(m.say as Quick) ? { k: "quick", say: m.say as Quick } : null;
    case "chat": {
      const text = str(m.text, 200);
      return text ? { k: "chat", text } : null;
    }
    case "report": {
      const why = str(m.why, 300);
      return int(m.pid, 1, 1e6) && why ? { k: "report", pid: m.pid, why } : null;
    }
    case "cup": return m.size === 8 || m.size === 16 || m.size === 32 || m.size === 64 ? { k: "cup", size: m.size } : null;
    default: return null;
  }
}
