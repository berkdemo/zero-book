import { MARKET } from "../data/market";
import { DUSK_MINUTES } from "./daylight";
import { PRESETS, readoutsFrom } from "./readouts";
import { POWDER_MPS_PER_C } from "./lot";
import { readOwn, shelve } from "./kits";
import "../data/packs";
import { mapById } from "../data/maps";
import { FRESH_ACCESS, readAccess } from "./access";
import { FRESH_BETA, readBeta } from "./beta";
import { FULL_LEVELS } from "./audio";
import { defaultLoadout, profileFromLoadout } from "../data/gear";
import { desktop } from "../desktop";
import type { SavedState } from "../data/schema";

const KEY = "zerobook.v2";

/** What went wrong with the save, told once: it could not be read, or it could not be written. */
export const saveTrouble: { kind: "unreadable" | "full" | null } = { kind: null };

/** Keeps the text of a save this version cannot read, so nothing is lost by starting afresh. */
function setAside(raw: string): SavedState {
  saveTrouble.kind = "unreadable";
  try {
    localStorage.setItem(`${KEY}.unreadable`, raw);
  } catch {
    // No room for the copy either.
  }
  return freshState();
}

/** Drops every entry whose kind is wrong, a word where a list belongs, so that its default takes over. */
function rightKinds(saved: SavedState): SavedState {
  if (!saved || typeof saved !== "object" || saved.version !== 2) return saved;
  const kind = (v: unknown) => (Array.isArray(v) ? "list" : v === null ? "null" : typeof v);
  const base = freshState() as unknown as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(saved).filter(([key, v]) => !(key in base) || key === "profile" || base[key] === null || kind(v) === kind(base[key])),
  ) as unknown as SavedState;
}

export function loadState(): SavedState {
  let raw: string | null = null;
  try {
    raw = (desktop ? desktop.save : localStorage.getItem(KEY)) || null;
    if (!raw) return freshState();
    const parsed = rightKinds(JSON.parse(raw) as SavedState);
    if (parsed.version !== 2 || !parsed.profile) return setAside(raw);
    const ownParts = (Array.isArray(parsed.ownParts) ? parsed.ownParts : []).map(readOwn).filter((p) => p !== null);
    shelve(ownParts);
    return {
      ...freshState(),
      ...parsed,
      ownParts,
      kits: (parsed.kits ?? []).filter((k) => k && typeof k.name === "string" && k.load),
      mapId: mapById(parsed.mapId).id,
      markers: { ...freshState().markers, ...parsed.markers },
      levels: { ...FULL_LEVELS, ...parsed.levels },
      growth: { ...freshState().growth, ...parsed.growth },
      readouts: readoutsFrom(parsed.readouts, parsed.units === "us" ? "us" : "metric"),
      groupSize: parsed.groupSize === 2 || parsed.groupSize === 3 ? parsed.groupSize : 5,
      loadout: migrateLoadout(parsed.loadout),
      duskMinutes: DUSK_MINUTES.find((m) => m === parsed.duskMinutes) ?? 0,
      timeOfDay: parsed.timeOfDay === "morning" || parsed.timeOfDay === "evening" || parsed.timeOfDay === "night" ? parsed.timeOfDay : !parsed.filmCurve && parsed.exposureEv !== undefined ? "evening" : "midday",
      instrumentTier: parsed.instrumentTier === "cheap" ? "cheap" : "good",
      // Saves from before lane targets carry the old defaults: the grid paper and a talking coach.
      targetId: (parsed.laneTargets && parsed.targetId) || "mishen4",
      laneTargets: parsed.laneTargets ?? {},
      earPro: parsed.earPro === "passive" || parsed.earPro === "electronic" ? parsed.earPro : "off",
      lastRange: wholeRange(parsed.lastRange) ? parsed.lastRange : null,
      volume: Number.isFinite(parsed.volume) ? parsed.volume : 0.8,
      access: readAccess(parsed.access, Boolean((parsed as { colorblind?: unknown }).colorblind)),
      beta: readBeta(parsed.beta),
      reticleStyle: parsed.reticleStyle === "factory" ? "factory" : "scale",
      tracer: parsed.tracer !== false,
      tracerInk: parsed.tracerInk === "green" || parsed.tracerInk === "yellow" ? parsed.tracerInk : "red",
      flightPath: parsed.flightPath !== false,
      missMark: parsed.missMark !== false,
      filmCurve: parsed.filmCurve === "aces" ? "aces" : "agx",
      gauges: parsed.gauges === "all" ? "all" : "brief",
      bodyMeters: parsed.bodyMeters === "on" || parsed.bodyMeters === "off" ? parsed.bodyMeters : "auto",
      flightPace: parsed.flightPace === "slowed" || parsed.flightPace === "real" ? parsed.flightPace : "auto",
      shotCard: parsed.shotCard === "offset" || parsed.shotCard === "hit" ? parsed.shotCard : "clicks",
      quality: ["low", "medium", "ultra"].includes(parsed.quality as string) ? parsed.quality! : "high",
      powderTempC: Number.isFinite(parsed.powderTempC) ? parsed.powderTempC : 20,
      lotDeltaMps: Number.isFinite(parsed.lotDeltaMps) ? parsed.lotDeltaMps : 0,
      lot: Number.isFinite(parsed.lot) ? parsed.lot : 0,
      powderPerC: Number.isFinite(parsed.powderPerC) ? Math.min(3, Math.max(0, parsed.powderPerC)) : POWDER_MPS_PER_C,
      chronoDays: parsed.chronoDays ?? {},
      pricePerRound: Number.isFinite(parsed.pricePerRound) ? parsed.pricePerRound : 0,
      roundsFired: Number.isFinite(parsed.roundsFired) ? parsed.roundsFired : 0,
      bestGroup: parsed.bestGroup ?? null,
      turretNotebook: parsed.turretNotebook ?? null,
      caps: parsed.caps?.elev && parsed.caps.wind ? parsed.caps : { elev: { zero: 0, line: null }, wind: { zero: 0, line: null } },
      profile: profileFromLoadout(migrateLoadout(parsed.loadout)),
    };
  } catch {
    return raw ? setAside(raw) : freshState();
  }
}

export function saveState(state: SavedState): void {
  try {
    const text = JSON.stringify(state);
    if (desktop) desktop.store(text);
    else localStorage.setItem(KEY, text);
  } catch {
    // Storage can be blocked or full. The session still plays, it just is not remembered.
    saveTrouble.kind ??= "full";
  }
}

function migrateLoadout(parsed: SavedState["loadout"] | undefined): SavedState["loadout"] {
  const base = defaultLoadout();
  const merged = { ...base, ...parsed, baffleCount: parsed?.baffleCount || base.baffleCount };
  // It was the first default, in saves that knew no click value. Whoever picks it today keeps it.
  if (!parsed?.scopeId || (parsed.scopeId === "club-quarter" && parsed.clickMoa === undefined)) {
    merged.scopeId = base.scopeId;
    merged.clickMoa = base.clickMoa;
    merged.reticle = parsed?.reticle || base.reticle;
  }
  if (merged.clickMoa !== 0.25 && merged.clickMoa !== 0.5) merged.clickMoa = 0.5;
  if (!merged.reticle) merged.reticle = "Quadplex";
  if (merged.ammoId === "223-55-fmj") merged.ammoId = "sts-223-55";
  if (merged.levelId === undefined) merged.levelId = null;
  return merged;
}

export function freshState(): SavedState {
  return {
    version: 2,
    language: MARKET.language,
    units: MARKET.units,
    readouts: { ...PRESETS[MARKET.units] },
    leftHanded: false,
    guided: true,
    bodyMeters: "auto",
    targetCamera: false,
    dark: false,
    largeText: false,
    dominantEye: "right",
    sensitivity: 1,
    invertX: false,
    cardStep: 0,
    cardFull: false,
    invertY: false,
    position: "bench",
    bipod: true,
    rearBag: true,
    sling: false,
    targetId: "mishen4",
    laneTargets: {},
    mapId: "club",
    valley: null,
    weather: "clear",
    sinceClean: 60,
    pistol: { pistolId: "glock-17", ammoId: "ae9-115", sightId: "irons", coWitness: true, hand: "right", grip: 0.65, distanceM: 10, lessons: [], best: {} },
    realGroups: [],
    stageBest: {},
    ranges: [],
    markers: { style: null, light: 0.7 },
    groupSize: 5,
    loadout: defaultLoadout(),
    // The low sun: long shadows and warm light from the first picture on.
    timeOfDay: "evening",
    duskMinutes: 0,
    night: { device: "stellar-sq50", palette: "white", light: false, moon: "today" },
    instrumentTier: "good",
    earPro: "electronic",
    volume: 0.8,
    access: { ...FRESH_ACCESS },
    beta: { ...FRESH_BETA },
    reticleStyle: "scale",
    reticleGrid: false,
    reticleInk: "white",
    levels: { ...FULL_LEVELS },
    nightListening: false,
    exposureEv: 0,
    filmCurve: "agx",
    gauges: "brief",
    reticleOpacity: 1,
    reticleOutline: true,
    zeros: {},
    zeroUnsure: false,
    mags: {},
    renderScale: 0,
    fpsCap: 0,
    batterySaver: "auto",
    batteryFps: 60,
    wideSensitivity: 1,
    pointer: "mouse",
    rumble: true,
    measured: false,
    tutorialDone: false,
    lastPlace: null,
    coachOpen: false,
    windFolded: false,
    recent: [],
    newsSeen: 0,
    locale: null,
    captions: false,
    kits: [],
    ownParts: [],
    gearMarks: {},
    gearLog: [],
    growth: { groups: [], daily: {}, windBest: null, skill: null, cleanKills: 0, roundsToZero: null },
    keys: {},
    air: {},
    zeroAir: null,
    spinDrift: false,
    coriolis: false,
    windJump: false,
    tracer: true,
    tracerInk: "red",
    flightPath: true,
    missMark: true,
    flightPace: "auto",
    shotCard: "clicks",
    quality: "high",
    powderTempC: 20,
    lotDeltaMps: 0,
    lot: 0,
    powderPerC: POWDER_MPS_PER_C,
    chronoDays: {},
    pricePerRound: 0,
    roundsFired: 0,
    bestGroup: null,
    turretNotebook: null,
    caps: { elev: { zero: 0, line: null }, wind: { zero: 0, line: null } },
    profile: profileFromLoadout(defaultLoadout()),
    zeroDistanceM: null,
    lastRange: null,
    lessonsDone: [],
    workbook: { level: "standard", done: [], at: {}, missed: [] },
    dope: [],
    setups: [],
    coldShots: [],
  };
}

/** A half-written range state would put the camera nowhere. Every number has to be there. */
function wholeRange(range: SavedState["lastRange"] | undefined): boolean {
  if (!range) return false;
  if (range.group && !(Array.isArray(range.group.shots) && range.group.shots.every((s) => s && Number.isFinite(s.xM) && Number.isFinite(s.yM)))) delete range.group;
  return [range.distanceM, range.mag, range.elevClicks, range.windClicks, range.windMps, range.windClock].every(Number.isFinite);
}
