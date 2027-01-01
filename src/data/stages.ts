/**
 * Stages: a short course of fire with its own range, wind and clock. Matches, missions and the ranges players
 * build themselves are all written this way, so one engine runs them.
 */
import { demoStages } from "./demo";
import { WEATHERS, type Weather } from "../game/valley";
import type { Position } from "./schema";
import { TARGETS, type TargetId } from "./targets";

export interface StagePart {
  distanceM: number;
  target: TargetId;
  position: Position;
  shots: number;
}

export type StageScoring = "hits" | "rings" | "group" | "repair";

export interface StageSpec {
  id: string;
  name: { tr: string; en: string };
  brief: { tr: string; en: string };
  /** What is taken from a rule book, and what is not. */
  basis?: { tr: string; en: string };
  mapId: "club" | "texas" | "field";
  timeOfDay: "morning" | "midday" | "evening";
  weather: Weather;
  windMps: number;
  windClock: number;
  /** 0 to 1. */
  gust: number;
  /** The same seed gives every shooter the same wind, second by second. */
  seed: number;
  /** Seconds for the whole stage. 0 has no clock. */
  parS: number;
  scoring: StageScoring;
  pointsPerHit: number;
  /** Seconds lost while the shooter changes position. */
  moveS: number;
  parts: StagePart[];
  /** Calibres the course was written for. Empty: any. */
  calibers?: string[];
  /** Everybody shoots the same lent rifle. */
  oneRifle?: boolean;
}

const YD = 0.9144;
const part = (distanceM: number, target: TargetId, position: Position, shots: number): StagePart => ({ distanceM: Math.round(distanceM * 10) / 10, target, position, shots });

export const STAGES: StageSpec[] = demoStages([
  {
    id: "prs-barricade",
    name: { tr: "PRS barikat", en: "PRS barricade" },
    brief: {
      tr: "366 m'de 25 cm çelik. Barikatın dört ayrı yerinden ikişer atış, toplam 90 saniye.",
      en: "A 10 inch plate at 400 yards. Two shots from each of four places on the barricade, 90 seconds in all.",
    },
    basis: {
      tr: "PRS'in 2024 öncesi barikat etabından: tek 10 inç hedef, 400 yarda, 90 saniye. Yer değiştirme süresi tahmini.",
      en: "From the PRS barricade skills stage before 2024: one 10 inch target, 400 yards, 90 seconds. The time to change places is our estimate.",
    },
    mapId: "texas", timeOfDay: "midday", weather: "clear", windMps: 3, windClock: 2.5, gust: 0.4, seed: 11, parS: 90, scoring: "hits", pointsPerHit: 1, moveS: 5,
    parts: [1, 2, 3, 4].map(() => part(400 * YD, "disc10", "barricade", 2)),
  },
  {
    id: "prs-big-small",
    name: { tr: "PRS büyük küçük", en: "PRS big and small" },
    brief: {
      tr: "366 m'de 20 cm ve 15 cm iki çelik. Dört yerden önce büyüğe, sonra küçüğe birer atış.",
      en: "Two plates at 400 yards, 8 and 6 inches. One shot at the big one, then one at the small, from four places.",
    },
    basis: {
      tr: "PRS 2024 barikat seçeneği \"Big-Small\". Kurallar süre vermiyor; 105 saniye bizim seçimimiz.",
      en: "The PRS 2024 barricade option \"Big-Small\". The rules give no par time; 105 seconds is our choice.",
    },
    mapId: "texas", timeOfDay: "midday", weather: "clear", windMps: 3.5, windClock: 9.5, gust: 0.45, seed: 23, parS: 105, scoring: "hits", pointsPerHit: 1, moveS: 5,
    parts: [1, 2, 3, 4].flatMap(() => [part(400 * YD, "disc8", "barricade", 1), part(400 * YD, "disc6", "barricade", 1)]),
  },
  {
    id: "prs-positions",
    name: { tr: "PRS dört mesafe", en: "PRS four distances" },
    brief: {
      tr: "200, 300, 400 ve 500 m. Önce yatarak, sonra diz çökerek. On atış, iki dakika.",
      en: "200, 300, 400 and 500 m. Prone first, then kneeling. Ten shots in two minutes.",
    },
    basis: { tr: "PRS tarzında kendi etabımız.", en: "Our own stage in the PRS style." },
    mapId: "texas", timeOfDay: "morning", weather: "clear", windMps: 2.5, windClock: 4, gust: 0.35, seed: 37, parS: 120, scoring: "hits", pointsPerHit: 1, moveS: 4,
    parts: [part(200, "disc8", "prone", 2), part(300, "steel", "prone", 2), part(400, "steel", "prone", 2), part(500, "gong60", "prone", 2), part(200, "steel", "kneeling", 2)],
  },
  {
    id: "field-numbers",
    name: { tr: "Numaralı hedefler", en: "Numbered targets" },
    brief: {
      tr: "Hedef 1, 3, 4 ve 2, bu sırayla. Mesafeler yazmaz; başlamadan ölç (F). İlk ikisi yatarak, sonrası barikattan. Sekiz atış, iki buçuk dakika.",
      en: "Targets 1, 3, 4 and 2, in that order. No distances are given; range them first (F). The first two prone, the rest from the barricade. Eight shots in two and a half minutes.",
    },
    basis: { tr: "PRS tarzında kendi etabımız.", en: "Our own stage in the PRS style." },
    mapId: "field", timeOfDay: "midday", weather: "clear", windMps: 3, windClock: 2, gust: 0.4, seed: 71, parS: 150, scoring: "hits", pointsPerHit: 1, moveS: 6,
    parts: [part(172, "disc8", "prone", 2), part(318, "steel", "prone", 2), part(366, "steel", "barricade", 2), part(236, "disc10", "barricade", 2)],
  },
  {
    id: "f-class-600",
    name: { tr: "F-Class, 600 yarda", en: "F-Class, 600 yards" },
    brief: {
      tr: "549 m'de yatarak, bipod ve arka torbayla 20 atış. En yüksek puan 200, X'ler eşitliği bozar.",
      en: "Twenty shots prone at 600 yards with bipod and rear bag. 200 is the most, X's break ties.",
    },
    basis: {
      tr: "Hedef ölçüleri NRA MR-1FC. 20 dakika bizim süremiz.",
      en: "Ring sizes are the NRA MR-1FC. The 20 minute clock is ours.",
    },
    mapId: "texas", timeOfDay: "morning", weather: "clear", windMps: 2.5, windClock: 3, gust: 0.5, seed: 41, parS: 1200, scoring: "rings", pointsPerHit: 1, moveS: 0,
    parts: [part(600 * YD, "mr1fc", "prone", 20)],
  },
  {
    id: "f-class-1000",
    name: { tr: "F-Class, 1000 yarda", en: "F-Class, 1000 yards" },
    brief: {
      tr: "914 m'de yatarak 20 atış. 10 halkası 25 cm. .308 ya da 6.5 Creedmoor ile dene; .223 burada ses hızının altındadır.",
      en: "Twenty shots prone at 1000 yards. The 10 ring is 10 inches. Use .308 or 6.5 Creedmoor; a .223 is subsonic here.",
    },
    basis: {
      tr: "Hedef ölçüleri NRA LR-FC. 20 dakika bizim süremiz.",
      en: "Ring sizes are the NRA LR-FC. The 20 minute clock is ours.",
    },
    mapId: "texas", timeOfDay: "morning", weather: "clear", windMps: 3, windClock: 9, gust: 0.5, seed: 43, parS: 1200, scoring: "rings", pointsPerHit: 1, moveS: 0,
    calibers: [".308 Win", "6.5 Creedmoor", ".300 Win Mag"],
    parts: [part(1000 * YD, "lrfc", "prone", 20)],
  },
  {
    id: "benchrest-100",
    name: { tr: "Benchrest, 100 yarda", en: "Benchrest, 100 yards" },
    brief: {
      tr: "Tezgâhtan beş atışlık beş grup. Sonuç, beş grubun MOA ortalaması. Küçük olan kazanır.",
      en: "Five groups of five from the bench. The result is the mean of the five groups in MOA. Smaller wins.",
    },
    basis: {
      tr: "Benchrest kuralı: grup, en uzak iki deliğin merkezleri arasından ölçülür. IBS'te beş atışlık bir grup 7 dakika; burada beş gruba 35 dakika.",
      en: "Benchrest rule: a group is measured between the centres of its two widest holes. IBS allows 7 minutes for five shots; here it is 35 minutes for all five.",
    },
    mapId: "club", timeOfDay: "morning", weather: "clear", windMps: 1.5, windClock: 3, gust: 0.35, seed: 59, parS: 2100, scoring: "group", pointsPerHit: 0, moveS: 0,
    parts: [1, 2, 3, 4, 5].map(() => part(100 * YD, "issf50", "bench", 5)),
  },
  {
    id: "rimfire",
    name: { tr: "Rimfire PRS", en: "Rimfire PRS" },
    brief: {
      tr: ".22 ile 46 ve 69 m'de 2,5 cm'den 7,6 cm'ye dört çelik. On atış, 120 saniye, vuruş başına 10 puan.",
      en: "Four plates from 1 to 3 inches at 50 and 75 yards with a .22. Ten shots, 120 seconds, 10 points a hit.",
    },
    basis: {
      tr: "NRL22 tarzı: hedef ölçüleri 2019 şampiyona belgesinden, 120 saniye ve 10 puan ligin olağan düzeni. Sıra bizim.",
      en: "In the NRL22 style: plate sizes from its 2019 championship sheet, 120 seconds and 10 points as usual in the league. The order is ours.",
    },
    mapId: "club", timeOfDay: "midday", weather: "clear", windMps: 2, windClock: 3, gust: 0.35, seed: 61, parS: 120, scoring: "hits", pointsPerHit: 10, moveS: 4,
    calibers: [".22 LR"],
    parts: [part(50 * YD, "disc1h", "prone", 2), part(50 * YD, "disc1", "prone", 2), part(75 * YD, "disc3", "prone", 2), part(75 * YD, "disc2", "prone", 2), part(50 * YD, "disc1h", "kneeling", 2)],
  },
]);

/** The owner's own day at the range: 50 m zero, a whole turret turn lost, shots off the paper. */
export const LOST_TURN: StageSpec = {
  id: "lost-turn",
  name: { tr: "Hocamın sıfırı", en: "My instructor's zero" },
  brief: {
    tr: "Hocan bu tüfeği 50 m'ye sıfırladı. Biri kuleyi çevirmiş, kapakta yine 0 yazıyor ama atışlar kâğıda gelmiyor. Sorunu bul, düzelt, üç atışla göster.",
    en: "Your instructor zeroed this rifle at 50 m. Someone turned the turret. The cap says 0 again, but the shots miss the paper. Find the fault, fix it, and prove it with three shots.",
  },
  mapId: "club", timeOfDay: "midday", weather: "clear", windMps: 1, windClock: 3, gust: 0, seed: 7, parS: 0, scoring: "repair", pointsPerHit: 0, moveS: 0,
  parts: [part(50, "zero", "bench", 999)],
};

const POSITIONS: Position[] = ["bench", "prone", "sitting", "kneeling", "standing", "barricade"];

/** Targets one range may have. */
export const MAX_PARTS = 20;
/** Where the earth wall stands behind the last target line, metres. */
export const BACKSTOP_M: Record<StageSpec["mapId"], number> = { club: 300, texas: 2000, field: 583 };
/** Two frames closer than this would stand in each other. Parts at the very same distance share one frame. */
export const STAND_GAP_M = 2;

export type LayoutFault = { part: number; kind: "behind"; maxM: number } | { part: number; kind: "overlap"; with: number };

/** What keeps a layout from being set up on its ground. Empty: it stands. */
export function layoutFaults({ mapId, parts }: Pick<StageSpec, "mapId" | "parts">): LayoutFault[] {
  return parts.flatMap((p, i): LayoutFault[] => {
    if (p.distanceM > BACKSTOP_M[mapId]) return [{ part: i, kind: "behind", maxM: BACKSTOP_M[mapId] }];
    const other = parts.findIndex((q, j) => j < i && q.distanceM !== p.distanceM && Math.abs(q.distanceM - p.distanceM) < STAND_GAP_M);
    return other < 0 ? [] : [{ part: i, kind: "overlap", with: other }];
  });
}

/** Reads a stage that came from outside. Every field is checked and held within what the range can show. */
export function cleanStage(raw: unknown): StageSpec | null {
  if (typeof raw !== "object" || raw === null) return null;
  const s = raw as Record<string, unknown>;
  const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
  const pick = <T,>(v: unknown, all: readonly T[], or: T): T => (all.includes(v as T) ? (v as T) : or);
  const label = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");
  if (!Array.isArray(s.parts)) return null;
  const parts = s.parts.slice(0, MAX_PARTS).flatMap((p): StagePart[] => {
    if (typeof p !== "object" || p === null) return [];
    const q = p as Record<string, unknown>;
    const target = TARGETS.find((t) => t.id === q.target);
    if (!target) return [];
    return [{ distanceM: Math.round(num(q.distanceM, 10, 2000, 100)), target: target.id, position: pick(q.position, POSITIONS, "prone"), shots: Math.round(num(q.shots, 1, 20, 3)) }];
  });
  if (!parts.length) return null;
  const name = label(s.name, 40) || label((s.name as { tr?: unknown } | undefined)?.tr, 40) || "Poligon";
  const far = Math.max(...parts.map((p) => p.distanceM));
  return {
    id: `own-${label(s.id, 40).replace(/^own-/, "").replace(/[^a-z0-9-]/gi, "") || "range"}`,
    name: { tr: name, en: name },
    brief: { tr: `${parts.length} hedef, en uzağı ${far} m.`, en: `${parts.length} targets, the farthest at ${far} m.` },
    mapId: far > 300 ? "texas" : pick(s.mapId, ["club", "texas"] as const, "club"),
    timeOfDay: pick(s.timeOfDay, ["morning", "midday", "evening"] as const, "midday"),
    weather: pick(s.weather, WEATHERS, "clear"),
    windMps: num(s.windMps, 0, 12, 2),
    windClock: num(s.windClock, 0, 12, 3),
    gust: num(s.gust, 0, 1, 0.3),
    seed: num(s.seed, 0, 10000, 1),
    parS: Math.round(num(s.parS, 0, 3600, 0)),
    scoring: pick(s.scoring, ["hits", "rings", "group"] as const, "hits"),
    pointsPerHit: 1,
    moveS: 3,
    parts,
  };
}
