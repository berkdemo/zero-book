/**
 * What two players tell each other: the scene, the aim, the shots, the calls. A recording is the same messages with their times,
 * so a live guest and a replay go down the same road. Plain rules, no page and no network.
 */
import { WEATHERS, type Weather } from "../game/valley";
import { MAPS_KNOWN, TARGET_IDS } from "./known";
import { STAGES, type StageSpec } from "../data/stages";

export type Zone = [speedMps: number, clock: number];

export interface Scene {
  k: "scene";
  mapId: string;
  valley: { stand: string; target: string } | null;
  distanceM: number;
  targetId: string;
  hour: "morning" | "midday" | "evening" | "night";
  weather: Weather;
  position: string;
  rifleId: string;
  ammoId: string;
  /** The shooter keeps the wind to the spotter. */
  hidden: boolean;
}

export type Msg =
  | Scene
  | { k: "wind"; zones: [Zone, Zone, Zone] }
  | { k: "aim"; yaw: number; pitch: number }
  | { k: "shot"; xM: number; yM: number; aimX: number; aimY: number; timeS: number }
  | { k: "clear" }
  | { k: "call"; up: number; right: number }
  | { k: "word"; text: string }
  | { k: "hello"; name: string };

export interface Recording {
  v: 1;
  title: string;
  date: string;
  events: { t: number; m: Msg }[];
}

const num = (v: unknown, max: number): number | null => (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max ? v : null);
const pick = <T extends string>(v: unknown, from: readonly T[]): T | null => (from.includes(v as T) ? (v as T) : null);
const words = (v: unknown, max: number): string | null => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, " ").trim().slice(0, max) : null);
const id = (v: unknown): string | null => (typeof v === "string" && /^[a-z0-9.-]{0,60}$/i.test(v) ? v : null);

/** Everything from the other side is checked before it is used. */
export function readMsg(raw: unknown): Msg | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  switch (r.k) {
    case "scene": {
      const mapId = pick(r.mapId, MAPS_KNOWN);
      const targetId = pick(r.targetId, TARGET_IDS);
      const distanceM = num(r.distanceM, 3000);
      const hour = pick(r.hour, ["morning", "midday", "evening", "night"] as const);
      const weather = pick(r.weather, WEATHERS);
      const position = pick(r.position, ["bench", "prone", "sitting", "kneeling", "standing", "barricade"] as const);
      const [rifleId, ammoId] = [id(r.rifleId), id(r.ammoId)];
      const place = r.valley as Record<string, unknown> | null;
      const stand = place && pick(place.stand, ["hut", "ridge", "rock", "grass"] as const);
      const target = place && id(place.target);
      if (!mapId || !targetId || !distanceM || distanceM <= 0 || !hour || !weather || !position || rifleId === null || ammoId === null) return null;
      if (mapId === "valley" && (!stand || !target)) return null;
      return { k: "scene", mapId, targetId, distanceM, hour, weather, position, rifleId, ammoId, valley: stand && target ? { stand, target } : null, hidden: r.hidden === true };
    }
    case "wind": {
      if (!Array.isArray(r.zones) || r.zones.length !== 3) return null;
      const zones = r.zones.map((z) => (Array.isArray(z) ? [num(z[0], 40), num(z[1], 13)] : [null, null]));
      return zones.some(([s, c]) => s === null || c === null || s < 0 || c < 0) ? null : { k: "wind", zones: zones as [Zone, Zone, Zone] };
    }
    case "aim": {
      const [yaw, pitch] = [num(r.yaw, 4), num(r.pitch, 2)];
      return yaw === null || pitch === null ? null : { k: "aim", yaw, pitch };
    }
    case "shot": {
      const [xM, yM, aimX, aimY, timeS] = [num(r.xM, 200), num(r.yM, 200), num(r.aimX, 200), num(r.aimY, 200), num(r.timeS, 10)];
      return xM === null || yM === null || aimX === null || aimY === null || timeS === null || timeS < 0 ? null : { k: "shot", xM, yM, aimX, aimY, timeS };
    }
    case "clear":
      return { k: "clear" };
    case "call": {
      const [up, right] = [num(r.up, 60), num(r.right, 60)];
      return up === null || right === null ? null : { k: "call", up, right };
    }
    case "word": {
      const text = words(r.text, 240);
      return text ? { k: "word", text } : null;
    }
    case "hello":
      return { k: "hello", name: words(r.name, 40) ?? "" };
    default:
      return null;
  }
}

const MAX_EVENTS = 120_000;

export class Recorder {
  readonly events: Recording["events"] = [];
  private start: number | null = null;
  add(m: Msg, nowMs: number): void {
    this.start ??= nowMs;
    if (this.events.length < MAX_EVENTS) this.events.push({ t: Math.round(nowMs - this.start), m });
  }
  get shots(): number {
    return this.events.filter((e) => e.m.k === "shot").length;
  }
  pack(title: string, date: Date): string {
    return JSON.stringify({ v: 1, title, date: date.toISOString().slice(0, 10), events: this.events } satisfies Recording);
  }
}

export function readRecording(text: string): Recording | null {
  try {
    const raw = JSON.parse(text) as Record<string, unknown>;
    if (raw.v !== 1 || !Array.isArray(raw.events) || raw.events.length > MAX_EVENTS) return null;
    let last = 0;
    const events: Recording["events"] = [];
    for (const e of raw.events as { t?: unknown; m?: unknown }[]) {
      const [t, m] = [num(e?.t, 1e8), readMsg(e?.m)];
      if (t === null || t < last || !m) return null;
      last = t;
      events.push({ t, m });
    }
    if (!events.some((e) => e.m.k === "scene")) return null;
    return { v: 1, title: words(raw.title, 80) ?? "", date: words(raw.date, 10) ?? "", events };
  } catch {
    return null;
  }
}

/** Hands out the messages of a recording as its clock runs. */
export class Playback {
  readonly recording: Recording;
  timeMs = 0;
  speed = 1;
  paused = false;
  private next = 0;
  constructor(recording: Recording) {
    this.recording = recording;
  }
  get lengthMs(): number {
    return this.recording.events.at(-1)?.t ?? 0;
  }
  get ended(): boolean {
    return this.next >= this.recording.events.length;
  }
  tick(dtMs: number): Msg[] {
    if (this.paused || this.ended) return [];
    this.timeMs = Math.min(this.lengthMs, this.timeMs + dtMs * this.speed);
    return this.due();
  }
  /** Everything that led up to this moment, without the aim in between. */
  seek(ms: number): Msg[] {
    this.timeMs = Math.max(0, Math.min(this.lengthMs, ms));
    this.next = 0;
    const all = this.due();
    const aim = all.filter((m) => m.k === "aim").at(-1);
    return [{ k: "clear" }, ...all.filter((m) => m.k !== "aim"), ...(aim ? [aim] : [])];
  }
  private due(): Msg[] {
    const out: Msg[] = [];
    const { events } = this.recording;
    while (this.next < events.length && events[this.next].t <= this.timeMs) out.push(events[this.next++].m);
    return out;
  }
}

/** ISO week of a date in UTC, so the whole world turns the page together. */
export function weekOf(date: Date): { year: number; week: number } {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return { year: d.getUTCFullYear(), week: Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7) };
}

const FOCUS: { tr: string; en: string }[] = [
  { tr: "İlk mermi: kur, nefes ver, tek atışta vur.", en: "First round: set up, breathe out, hit with one shot." },
  { tr: "Rüzgâr: her atıştan önce değerini yüksek sesle söyle.", en: "Wind: say its value out loud before every shot." },
  { tr: "Tetik: atış seni şaşırtsın, artı kıpırdamasın.", en: "Trigger: let the shot surprise you, keep the cross still." },
  { tr: "Kule: çevirmeden önce say, çevirdikten sonra oku.", en: "Turret: count before you turn, read after you turn." },
  { tr: "Tempo: acele etme, aynı hareketi aynı sürede yap.", en: "Rhythm: do not rush, take the same time for the same moves." },
  { tr: "Takip: atıştan sonra yarım saniye nişanda kal.", en: "Follow through: stay on the target half a second after the shot." },
];

/** One course a week, the same for everybody: same targets, same wind second by second. */
export function weeklyEvent(date: Date): { spec: StageSpec; focus: { tr: string; en: string } } {
  const { year, week } = weekOf(date);
  const open = STAGES.filter((s) => s.scoring !== "repair");
  const turn = year * 53 + week;
  const base = open[turn % open.length];
  const seed = (turn * 7919) % 1000;
  return {
    spec: {
      ...base,
      id: `week-${year}-${week}`,
      name: { tr: `${week}. hafta: ${base.name.tr}`, en: `Week ${week}: ${base.name.en}` },
      seed,
      windMps: 1 + ((seed * 13) % 9) * 0.5,
      windClock: 1 + (seed % 12),
    },
    focus: FOCUS[turn % FOCUS.length],
  };
}
