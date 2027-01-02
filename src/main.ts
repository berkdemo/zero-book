import { CLOSED_IN_DEMO, DEMO } from "./data/demo";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
import "@fontsource/caveat/600.css";
import "./styles.css";

import { correctionForGroup, clickTravelAtRange, dialWords } from "./ballistics/clicks";
import { impactFromZero, shotProblem, solveZeroAngle, SOLVER_VERSION, trajectoryFromZero, dialRadians, type Earth, type ZeroedShot } from "./ballistics/solver";
import {
  formatLengthM,
  formatRangeM,
  grainsToKg,
  offsetToMoa,
  offsetToMrad,
  metersToYards,
  yardsToMeters,
  clickSizeM,
} from "./ballistics/units";
import { rangefinder } from "./data/accessories";
import { calmNow, FRESH_ACCESS, groupInks, helpUsed, type Access } from "./game/access";
import { back, leave, visit } from "./game/beta";
import { diagnosis, type Machine } from "./game/diagnostics";
import { keepOnComputer, lineNotice, watchLine, workerState } from "./offline";
import { focusFirst, focusNamed, keepTabInside, nameOf, PAD_EXTRA, padKind, padName, speak, stepFocus, type PadKind } from "./focus";
import { AMMO_CATALOG, STS_BOX_ATM, STS_BOX_TABLE } from "./data/defaults";
import { GEAR, LEVELS, defaultLoadout, mountedSuppressor, profileFromLoadout, zeroKey, type GearLoadout } from "./data/gear";
import { LESSONS, lessonById } from "./data/lessons";
import { REAL_CASES } from "./data/cases";
import type { DopeEntry, SavedState } from "./data/schema";
import { analyzeGroup } from "./game/analysis";
import { barrelHaze, chrono, cleanBarrel, coolBarrel, freshBarrel, velocitySdMps, walkMoa, type BarrelState } from "./game/barrel";
import { extremeSpreadM, bell, groupStats, groupCentre, seeded, turretError } from "./game/dispersion";
import { type ShotTrace, breathDebrief, faultWords, readTrace, TraceRecorder, wanderMoa, type AirState } from "./game/trace";
import { coldMean, keepCold, keepSetup, SETUP_KEYS, setupOf } from "./game/training";
import { DrillRun } from "./drillRun";
import { WORN_TRACKING } from "./game/drills";
import { lotVelocityMps, newLot } from "./game/lot";
import { fromBoreM, holdover, leftover, seaLevelHpa } from "./ballistics/holds";
import { trainingSheet } from "./trainingDesk";
import { dialDesk } from "./dialDesk";
import { bcTruing, comparison, type NamedLoad } from "./loadDesk";
import { pairSize } from "./game/pair";
import { pairBar, pairCard, pairGroup, pairOn } from "./pairDesk";
import { SpottingScope } from "./spotting";
import { TargetCamera } from "./targetCamera";
import { capReading, capSvg, TurretFace } from "./turretFace";
import { paintGroupSheet } from "./render/groupSheet";
import { emptyReplay, type ShotReplay } from "./game/replay";
import {
  applyDial,
  fireRound,
  freshRifle,
  loadFromProfile,
  saveMechanicalZero,
  settleTurret,
  undoDial,
  type LiveRifle,
  type ShotParts,
} from "./game/rifle";
import {
  aimLimits,
  aimPitch,
  aimPointM,
  aimYaw,
  freshAim,
  kickAim,
  leanAim,
  moveAim,
  radiansPerPixel,
  startOffTarget,
  stickRate,
  swaySizeMoa,
  tickAim,
  type AimState,
} from "./game/aim";
import { cleanSheet } from "./cleanDesk";
import { BARE_BELOW_C, shedsLeaves } from "./data/lands";
import { NIGHT_DEVICES, nightDevice, WEAPON_LIGHT } from "./data/night";
import { johnson, lampLux, moonShare, pixelsOn } from "./game/night";
import { BUILDS, type Species } from "./hunt/anatomy";
import { startHunt } from "./hunt/view";
import { monthlyCourse, rivalSpec, setMonthPlan } from "./game/challenge";
import { finishOf } from "./data/finishes";
import { setFinish } from "./render/rifleModel";
import { ACHIEVEMENTS, bestSame, dailyChallenge, dayNumber, logGroup, skillOf } from "./game/growth";
import { mapPicture, mapsPage } from "./mapsDesk";
import type { WorkHost } from "./workDesk";
import { glossaryCard, growthPage, SKILL_CHECK, windPage, type GrowthHost } from "./growthDesk";
import { paintDopeSheet } from "./dope/dopeSheet";
import type { AccountHost } from "./accountDesk";
import { fetchRest, later } from "./later";
import { account, api, note, online, sendScore, watchErrors } from "./net/api";
import { loadRights, rights } from "./net/rights";
import { changed } from "./net/sync";
import { loc, type Locale, LOCALES, offered, setLocale, setPseudo } from "./i18n/locale";
import { titleCamera, titleScreen } from "./titleScreen";
import { Callouts } from "./callouts";
import { paintSketch, type SketchKind } from "./render/sketch";
import { lessonVideo, videoCard } from "./coachVideoDesk";
import { weeklyEvent, type Zone } from "./net/relay";
import { MatchDesk } from "./matchDesk";
import { matchTarget } from "./net/match";
import { Together } from "./togetherDesk";
import { certificateCard, clubCard } from "./clubDesk";
import { clickLogLine, clicksPerRev, firstZeroFromStop, halfTravelClicks, repeatingMark, turnsAndClicksFromStop } from "./game/turret";
import {
  beginPress,
  catchUp,
  freshShooter,
  HOLD_S,
  inRespiratoryPause,
  releasePress,
  tickShooter,
  type ShooterState,
} from "./game/shooter";
import { freshState, loadState, saveState, saveTrouble } from "./game/storage";
import { holdMoa, windComponents, windValue, type WindState } from "./game/wind";
import { coachLine } from "./i18n/coach";
import { getLanguage, setLanguage, t } from "./i18n";
import { buildDopeCard } from "./dope/card";
import { canvasPdf, saveFile } from "./dope/picturePdf";
import { changes } from "./game/kits";
import { catalogueCard, extrasCard, kitTools } from "./extrasDesk";
import { kitCard, marksCard, ownCard, type KitHost } from "./kitDesk";
import { type TargetPaper, onFace, TARGETS, targetById, type TargetId } from "./data/targets";
import { mapById, type RangeMap } from "./data/maps";
import { compareEars, leaveRange, onSoundNote, playClick, playSignal, playDryFire, playThud, playMagInsert, playMagRelease, playMagRing, playMove, pauseAudio, playPress, playDone, playSample, playImpact, playShot, playSide, preloadAudio, setAudioScene, unlockAudio, windHeard } from "./game/audio";
import { sfpHoldError } from "./game/focal";
import { glassTier } from "./render/scopeOptics";
import { paintReticle } from "./render/reticleArt";
import { ambienceOf } from "./data/ambience";
import { speedOf, speedText, type Speed } from "./game/speedTest";
import { airOnTheWay, Daylight, DUSK_MINUTES } from "./game/daylight";
import { atmosphereFor, mirageMoa, rangeReading, type AirChoice } from "./game/instruments";
import { airDensity, speedOfSound, type Atmosphere } from "./ballistics/atmosphere";
import { explainSession } from "./game/explain";
import { drawTrajectory } from "./render/diagram";
import { drawFlight, probeFlight } from "./render/flightDiagram";
import { paceFor as flightPaceFor, ShotClock, slowness, trueTime } from "./game/shotClock";
import { SHOT_FEEL } from "./data/shotFeel";
import { toggleFeelPanel } from "./feelPanel";
import { tickGauges, wakeGauges } from "./quietHud";
import { paintFlightHud } from "./render/flightHud";
import { MARKET } from "./data/market";
import { ASK_BUTTONS, askByPad, afterFirstShots } from "./firstVisit";
import { watchTips } from "./tips";
import { escapeDoes, unlockPauses } from "./game/escape";
import { buildFlight, clicksToCentre, flightTable, type Flight } from "./game/flight";
import { advice, aimAdvice, groupVerdict, length, missLine, num, placeLine } from "./game/hitReport";
import { leapFilter } from "./game/jump";
import { scoreRing } from "./game/scoring";
import type { Vector3 } from "three";
import { desktop } from "./desktop";
import { frameDue, paceFor, presetFor, trackpadGain } from "./game/pace";
import { type ShotRecord, ShotUi } from "./shotUi";
import { ICONS, RangeHud } from "./rangeHud";
import { actionFor, canBind, CONTROLS, keyFor, keyName, rebind, type Action } from "./game/controls";
import { firstTarget, headingDeg as headingOf, isOpen, laserReading, markerFade, meanAltitudeM, nextTarget, rebase, shelter, soundLimits, valleyTarget, valleyWind, weatherAir, type Weather } from "./game/valley";
import { standById, STANDS, targetsOf, type Stand, type ValleyTarget } from "./data/valley";
import { paintMarkers, type MarkerStyle } from "./render/markers";
import { certified, CERTIFICATES, HIDDEN, hourMark, milestone } from "./game/mastery";
import { bulletText, PRESETS, pressureText, setReadouts, tempText, windText, type Readouts } from "./game/readouts";
import { notices, pastNotices } from "./notice";
import { markTerms } from "./terms";
import { isRecord, keepWeek, visitOf, weekMet, weekStart, type Visit } from "./game/goals";
import { bindScout, valleyMap } from "./valleyMap";
import { canFire, freshMagazine, startReload, tickMagazine, type Magazine } from "./game/magazine";
import { meanCross, windAlong, windZones, type WindZones } from "./game/windField";
import { spinDriftM, windJumpRad } from "./ballistics/spin";
import { fitVelocity, pointBlank, VELOCITY_ROOM } from "./ballistics/fit";
import { drawReticle, RangeWorld } from "./render/range3d";
import { paintLessonVisual, type LessonPicture } from "./render/lessonVisual";
import { paintReticleCard } from "./render/reticleArt";
import { clickBench, type ClickBench } from "./clickBench";
import { TurretCutaway } from "./render/turretCutaway";
import { residualCantDeg, supportFactor, type SupportGear } from "./game/support";
import { glassSide, SCOPE_RADIUS, scopeFovDeg } from "./render/fov";
import { compareCard, filterChoices, filterGear, fitCard, freshFilter, kitFacts } from "./gearDesk";
import { SCALE_CROSS, publishedReticle } from "./data/reticles";
import { gearStage, type GearStage } from "./render/gearPreview";
import { btn, choiceRow, el, escapeHtml, labeled, text } from "./dom";
import { bookShot, better, elapsedS, fireShot, finishStage, lostTurn, mayFire, openStage, repaired, resultOf, startStage, tickStage, type StageRun } from "./game/stageRun";
import type { StageSpec } from "./data/stages";
import { editorPage, paintStageClock, stageById, stagePanel, stagesPage, takeCode, type RepairView, type StageHost } from "./stageDesk";

import { paperCanvas, type PaperKind } from "./render/textures";

type Route =
  | { name: "home" }
  | { name: "academy" }
  | { name: "lesson"; id: string }
  | { name: "sandbox" }
  | { name: "stages" }
  | { name: "stage"; id: string }
  | { name: "stage-edit"; id: string }
  | { name: "dope" }
  | { name: "paper" }
  | { name: "pistol" }
  | { name: "together" }
  | { name: "online" }
  | { name: "progress" }
  | { name: "maps" }
  | { name: "workbook"; id: string }
  | { name: "wind" }
  | { name: "account" }
  | { name: "pro" }
  | { name: "rifle" }
  | { name: "safe" }
  | { name: "missing" }
  | { name: "settings" }
  | { name: "help" };

interface Shot {
  xM: number;
  yM: number;
  aimM?: { xM: number; yM: number };
  /** Turret setting at the break. */
  dial?: string;
  air?: AirState;
  /** What a chronograph at the muzzle would read. */
  speedMps?: number;
  /** The player called it a bad shot. It stays on the paper and out of the sums. */
  flyer?: boolean;
}

interface Session {
  kind: "lesson" | "sandbox" | "stage";
  stage?: StageRun;
  lessonId?: string;
  step: number;
  distanceM: number;
  shots: Shot[];
  marker: { xM: number; yM: number } | null;
  measuring: boolean;
  message: string;
  detail: string;
  flash: number;
  notes: string;
  review: boolean;
  prevShots: Shot[];
  lastHit: string;
}

const app = document.querySelector<HTMLDivElement>("#app")!;
let state: SavedState = loadState();
setLanguage(state.language);
setLocale(state.locale);
setPseudo(new URLSearchParams(location.search).has("pseudo"));
let rifle: LiveRifle = freshRifle(state.profile, state.zeroDistanceM);
let shooter: ShooterState = freshShooter(state.position);
let barrel: BarrelState = freshBarrel();
let wind: WindState = { speedMps: 0, clock: 3 };
let eyeOffsetM = 0;
let gearFilter = freshFilter();
let looseMount = false;
let eyesShut = false;
let cutaway: TurretCutaway | null = null;
/** The lesson whose drawer the player has opened. */
let drawerOf: typeof session = null;
/** The sheets of the click lesson, and where the turret stood when it began. */
let bench: { view: ClickBench; of: object; from: number } | null = null;
const shotUi = new ShotUi({ lang: () => lang(), units: () => state.units, world: () => world, detail: () => state.shotCard, tools: () => kitTools(state.loadout, session?.distanceM ?? 0), locked: () => aimLocked(), freeMouse: () => freeMouse(), takeMouse: () => void lockAim() });
let replay: ShotReplay = emptyReplay();
let replaying = false;
let replayT = 0;
let hudHidden = false;
let laneView = false;
/** Bench camera level with the shooter, one press of V after the first. */
let sideView = false;
/** False when looking over the scope with the bare eye. */
let scopedIn = true;
let aim: AimState = freshAim();
let baseCantDeg = 0;
const held = new Set<Action>();
/** Set when the browser refuses pointer lock. Dragging the picture aims instead. */
let dragAim = false;
/** Below this width the panels stack over the glass, so they start folded. */
let coachCollapsed = true;
let turretOpen = false;
let session: Session | null = null;
let world: RangeWorld | null = null;
let heldRangeCanvas: HTMLCanvasElement | null = null;
let holdTimer: number | null = null;
let lastFrame = performance.now();
let lastBreakAt = 0;
let showTrace = false;
let padPrev: boolean[] = [];
let usedRangeM: number | null = null;
/** Last rangefinder reading on this lane. */
let ranged: { shownM: number; bandM: number } | null = null;
let magazine: Magazine = freshMagazine();
let windSeed = Math.random() * 1000;
type Sheet = null | "training" | "clean" | "map" | "dope" | "computer" | "dial" | "setup" | "air" | "help" | "pause" | "settings";
let sheet: Sheet = null;
let menuOpen = false;
const camera = new TargetCamera({
  lang: () => lang(),
  on: () => state.targetCamera && Boolean(session) && !session?.stage && !match.on && guestDistanceM === null && !laneView && !shotUi.watching && !world?.scouting,
  target: () => activeTarget(),
  shots: () => session?.shots ?? [],
  holeRadiusM: () => (rifle.profile.diameterIn * 0.0254) / 2,
});
const hud = new RangeHud({
  lang: () => lang(),
  zones: () => windNow(),
  air: () => currentAir(),
  headingDeg: () => (openTarget() ? headingOf(openTarget()!) : rangeMap().headingDeg) + (aimYaw(aim) * 180) / Math.PI,
  magazine: () => magazine,
  barrelC: () => currentAir().temperatureC + barrel.riseC,
  breath: () => ({ left: Math.max(0, 1 - shooter.holdS / HOLD_S), holding: shooter.holding }),
  trigger: () => shooter.trigger,
  meters: () => state.bodyMeters === "on" || (state.bodyMeters === "auto" && state.guided),
  reload: () => reload(),
  openAir: () => openSheet("air"),
  folded: () => state.windFolded,
  fold: (on) => {
    state.windFolded = on;
    persist();
  },
});
let troublePick: string | null = null;
let dirAnswered = 0;
let eyeRelief = 0.5;
let diopter = 0;
let illum = 0.7;

let quick = false;

function parseHash(): Route {
  const h = location.hash.replace(/^#\/?/, "");
  if (h.startsWith("lesson/")) return { name: "lesson", id: h.slice(7) };
  if (h.startsWith("workbook/")) return { name: "workbook", id: h.slice(9) };
  if (h === "academy") return { name: "academy" };
  if (h === "stages") return { name: "stages" };
  if (h.startsWith("stage/")) return { name: "stage", id: h.slice(6) };
  if (h.startsWith("stage-edit/")) return { name: "stage-edit", id: h.slice(11) };
  if (h.startsWith("stage-in/")) {
    const spec = takeCode(stageHost(), h);
    history.replaceState(null, "", spec ? `#/stage/${spec.id}` : "#/stages");
    return spec ? { name: "stage", id: spec.id } : { name: "stages" };
  }
  if (h === "sandbox") return { name: "sandbox" };
  if (h === "quick") {
    // Fifty metres with the player's own rifle, whatever was left on the line.
    history.replaceState(null, "", "#/sandbox");
    if (state.mapId === "valley") state.mapId = "club";
    quick = true;
    return { name: "sandbox" };
  }
  if (h === "dope") return { name: "dope" };
  if (h === "paper") return { name: "paper" };
  if (h === "pistol") return { name: "pistol" };
  if (h === "rifle" || h === "safe") return { name: h };
  if (h === "together" || h === "progress" || h === "maps" || h === "wind" || (online() && h === "online") || (online() && (h === "account" || h === "pro"))) return { name: h };
  if (h === "settings") return { name: "settings" };
  if (h === "help") return { name: "help" };
  if (h && h !== "home" && h !== "account" && h !== "pro" && h !== "online") return { name: "missing" };
  return { name: "home" };
}

/** Is this a page where the rifle is in hand? */
function onLine(route: Route): boolean {
  return route.name === "sandbox" || route.name === "lesson" || route.name === "stage";
}

function go(path: string): void {
  location.hash = path;
}

const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
lessMotion.addEventListener("change", () => applyDisplay());
keepTabInside();
function applyDisplay(): void {
  desktop?.setLanguage(lang());
  setReadouts(state.readouts);
  setFinish(finishOf(state.growth.finish, state.growth.finish ? (rights().looks ? 99 : ACHIEVEMENTS.filter((a) => a.got(state)).length) : 0).rgb);
  document.documentElement.classList.toggle("dark", state.dark);
  document.documentElement.classList.toggle("large-text", state.largeText);
  const { access } = state;
  const root = document.documentElement;
  root.classList.toggle("contrast", access.contrast);
  root.classList.toggle("calm", calmNow(access, lessMotion.matches));
  if (access.vision === "off") delete root.dataset.vision;
  else root.dataset.vision = access.vision;
  root.style.setProperty("--ui", String(access.scale));
  root.dataset.captions = access.captionSize;
  document.documentElement.lang = state.language;
  const route = parseHash();
  const area =
    route.name === "academy" || route.name === "pistol" || route.name === "together" || route.name === "online" || route.name === "progress" || route.name === "maps" || route.name === "workbook" || route.name === "wind" || route.name === "account" || route.name === "pro" || route.name === "stages" || route.name === "stage-edit"
      ? "train"
      : onLine(route)
        ? "range"
        : route.name === "rifle" || route.name === "safe"
          ? "gear"
          : route.name === "dope" || route.name === "paper"
            ? "logbook"
            : route.name === "settings"
              ? "settings"
              : "home";
  document.body.dataset.area = area;
  if (area === "range") preloadAudio();
  else if (area !== "home") leaveRange();
}

function armRangeAudio(): void {
  tuneAudio();
  unlockAudio();
}

function tuneAudio(): void {
  const map = rangeMap();
  setAudioScene({
    indoor: map.coveredLine,
    tunnel: map.id === "tunnel",
    // The partitions of the tunnel reach the ceiling. The boards of a covered line only hide who lies down.
    walled: map.id === "tunnel" || (map.coveredLine && shooter.position === "prone"),
    earPro: state.earPro,
    windMps: wind.speedMps,
    volume: state.volume,
    levels: state.levels,
    night: state.nightListening,
    weather: weatherNow(),
    ambience: ambienceOf(map.id, hourNow(), weatherNow(), map.temperatureC[hourNow() === "midday" ? 1 : hourNow() === "evening" ? 2 : 0]),
  });
}

/** The target in use on the open valley. Null on every other range. */
function openTarget(): ValleyTarget | null {
  return session?.kind === "sandbox" && state.mapId === "valley" ? valleyTarget(state.valley?.target) : null;
}

/** How much wind the wood lets through on the way to each target. It takes a moment to work out, so it is kept. */
const covers = new Map<string, [number, number, number]>();
function coverOf(target: ValleyTarget): [number, number, number] {
  let cover = covers.get(target.id);
  if (!cover) covers.set(target.id, (cover = shelter(target)));
  return cover;
}

/** Holes stay on the target they were shot into while the shooter works another one. */
const valleyShots = new Map<string, Shot[]>();
interface Fired {
  shot: Shot;
  /** The list it belongs to. A new group or a new lane starts a new list, and the bullet is then forgotten. */
  into: Shot[];
  flight: Flight;
}
const flights = new ShotClock<Fired>();
let firedAt = -1e9;
/** The last place a bullet came to rest, marked on the picture until the next shot. */
let hitMark: { flight: Flight; spot: Vector3; endS: number; on: boolean; steel: boolean; at: number; into: Shot[]; ring: number } | null = null;

function pickTarget(target: ValleyTarget, keepAim = false): void {
  const from = openTarget();
  if (!session || !from) return;
  if (!isOpen(target, rifle.profile)) {
    session.message = word("Bu mesafe .223 için fazla. .308, 6.5 Creedmoor, .300 Win Mag, .338 veya .50 ile açılır.", "This is too far for a .223. It opens with .308, 6.5 Creedmoor, .300 Win Mag, .338 or .50.");
    paintCoach();
    return;
  }
  valleyShots.set(from.id, session.shots);
  const moved = target.stand !== from.stand;
  state.valley = { stand: target.stand, target: target.id };
  session.distanceM = target.rangeM;
  session.shots = valleyShots.get(target.id) ?? [];
  session.prevShots = [];
  session.marker = null;
  session.measuring = false;
  shotUi.reset();
  rifle.parallaxM = rifle.profile.parallaxFixedM ?? target.rangeM;
  ranged = null;
  usedRangeM = null;
  if (moved) shooter = freshShooter(standById(target.stand).position);
  if (keepAim) {
    Object.assign(aim, rebase(aim, from, target));
    syncRange();
    // A full redraw would swallow a click that is under way. The two numbers on the bar are enough.
    const read = document.querySelector(".dist-readout");
    if (read) read.textContent = rangeLabel(target.rangeM);
    const list = document.querySelector<HTMLSelectElement>("#valley-target");
    if (list) list.value = target.id;
    persist();
    return;
  }
  resetAim();
  rememberRange();
  syncRange();
  render();
}

function goToStand(id: Stand["id"]): void {
  if (id !== openTarget()?.stand) pickTarget(firstTarget(id));
}

/** Swinging the rifle onto another target makes it the one in use. */
function followAim(): void {
  const now = openTarget();
  if (guestDistanceM !== null || !now || flights.count || shotUi.watching || shooter.pressing) return;
  const next = nextTarget(aim, now, (t) => isOpen(t, rifle.profile));
  if (next !== now) pickTarget(next, true);
}

function rangeMap(): RangeMap {
  if (session?.stage) return mapById(session.stage.spec.mapId);
  return mapById(session?.kind === "lesson" ? "club" : state.mapId);
}

const daylight = new Daylight();
/** How far free practice has come from noon to dusk. Undefined: the hour stands still. */
function duskNow(): number | undefined {
  return session?.kind === "sandbox" && !session.stage && state.timeOfDay === "midday" && !indoors() ? daylight.share(state.duskMinutes) : undefined;
}

/** A stage brings its own hour and weather. */
function hourNow(): SavedState["timeOfDay"] {
  return session?.stage?.spec.timeOfDay ?? (duskNow() === 1 ? "evening" : state.timeOfDay);
}

/** In the tunnel there is no weather, no wind and no boiling air. */
const indoors = () => rangeMap().id === "tunnel";

function weatherNow(): Weather {
  if (indoors()) return "clear";
  return session?.stage?.spec.weather ?? (session?.kind === "sandbox" || openTarget() ? state.weather : "clear");
}

/** Lessons keep one steady wind, so the numbers on the page stay true. On the range it moves, and the card shows it. */
function windNow(): WindZones {
  if (match.on) return [match.wind(), match.wind(), match.wind()];
  if (guestDistanceM !== null && together.zones) return together.zones.map(([speedMps, clock]) => ({ speedMps, clock })) as WindZones;
  const run = session?.stage;
  // On a stage the wind follows the stage clock, so every attempt and every shooter gets the same one.
  if (run) return windZones(wind, run.spec.gust, run.spec.seed, elapsedS(run, performance.now()));
  const zones = windZones(wind, session?.kind === "sandbox" ? rangeMap().gust : 0, windSeed, performance.now() / 1000);
  if (indoors()) return zones.map((z) => ({ ...z, speedMps: 0 })) as WindZones;
  const target = openTarget();
  return target ? valleyWind(zones, target, coverOf(target)) : zones;
}

function currentAir(): Atmosphere {
  if (lessonBoxAir()) return STS_BOX_ATM;
  const choice = session?.kind === "sandbox" ? state.air : {};
  const target = openTarget();
  const map = rangeMap();
  const plain = atmosphereFor(map, hourNow(), target ? { ...choice, altitudeM: choice.altitudeM ?? meanAltitudeM(map.altitudeM, target) } : choice);
  const dusk = duskNow();
  if (dusk !== undefined && choice.temperatureC === undefined) plain.temperatureC = airOnTheWay(map, dusk);
  // What the player set by hand stands. The rest follows the weather.
  const moved = weatherAir(weatherNow(), plain.temperatureC, plain.humidity);
  return { ...plain, temperatureC: choice.temperatureC === undefined ? moved.temperatureC : plain.temperatureC, humidity: moved.humidity };
}

/** No sun on the ground, no boiling air over it. */
function airMirage(): number {
  if (weatherNow() !== "clear" || indoors()) return 0;
  // Cold ground hardly boils. A desert at noon boils far more than a meadow.
  const place = currentAir().temperatureC < 5 ? 0.35 : 1 + Math.max(0, rangeMap().heatHaze - 0.55) * 2.4;
  return (mirageMoa(hourNow()) + (mirageMoa("evening") - mirageMoa("midday")) * ((duskNow() ?? 0) % 1)) * place;
}

function currentEarth(): Earth | undefined {
  const { latitudeDeg, headingDeg: heading } = rangeMap();
  const target = openTarget();
  return state.coriolis && !lessonBoxAir() ? { latitudeDeg, headingDeg: target ? headingOf(target) : heading } : undefined;
}

function applyMapWind(): void {
  const map = mapById(state.mapId);
  wind = { speedMps: map.defaultWindMps, clock: map.defaultWindClock };
}

/** A save from the server has been written and the page is about to start again with it. */
let adopting = false;

function persist(): void {
  if (guestDistanceM !== null || match.on || adopting) return;
  // A stage may be shot with a lent rifle, or with a turret someone else turned. Neither belongs in the save.
  if (!session?.stage) {
    state.profile = rifle.profile;
    state.zeroDistanceM = rifle.zeroDistanceM;
    if (state.zeroDistanceM !== null && state.growth.roundsToZero === null && state.roundsFired) state.growth.roundsToZero = state.roundsFired;
  }
  state.language = getLanguage();
  saveState(state);
  changed(state);
}

function lang() {
  return getLanguage();
}

function lessonBoxAir(): boolean {
  return session?.lessonId === "fifty-hundred" || session?.lessonId === "wind";
}

function rememberBestGroup(): void {
  if (!session || session.shots.length < 2) return;
  const spreadM = extremeSpreadM(session.shots);
  if (state.bestGroup && state.bestGroup.distanceM === session.distanceM && state.bestGroup.spreadM <= spreadM) return;
  state.bestGroup = { distanceM: session.distanceM, spreadM, shots: session.shots.map((s) => ({ xM: s.xM, yM: s.yM })) };
  persist();
}

function elevStop(): number {
  return -halfTravelClicks(rifle.profile.clickValue, rifle.profile.travelMoa ?? 90);
}

function storyFirstZero(): number {
  return firstZeroFromStop(elevStop(), 1, clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12));
}

const spotting = new SpottingScope();
function toggleSpotting(): void {
  if (!world || !session || openTarget() || match.on || guestDistanceM !== null || shotUi.watching || rangeLoading()) return;
  if (spotting.on) spotting.close(world);
  else {
    openSheet(null);
    laneView = false;
    spotting.open(world);
  }
  document.body.classList.toggle("spotting", spotting.on);
  syncRange();
}

const face = new TurretFace();
let faceAxis: "elev" | "wind" = "elev";
/** The cap that was turned last, drawn large beside the panel. */
function showFace(axis = faceAxis): void {
  faceAxis = axis;
  // The lesson about turns asks the player to count them.
  if (session?.lessonId === "turret-turns" && (session.step ?? 0) < 4) return;
  const { clickValue, unit } = rifle.profile;
  const per = clicksPerRev(clickValue, rifle.profile.moaPerRev ?? 12);
  const clicks = axis === "elev" ? rifle.elevClicks : rifle.windClicks;
  const { mark, turns, lineOff } = capReading(clicks, per, state.caps[axis]);
  const name = axis === "elev" ? word("Yükseklik", "Elevation") : word("Yan", "Windage");
  const line = lineOff === null ? "" : lineOff ? word(` · çizgi ${Math.abs(lineOff)} tık ayrık`, ` · line ${Math.abs(lineOff)} clicks apart`) : word(" · çizgi düz", " · line straight");
  face.show(capSvg(clicks, per, clickValue, state.caps[axis], axis === "elev" ? "UP" : "R"), `${name}: ${num(mark * clickValue, 1, lang())} ${unit}${session?.stage?.spec.scoring === "repair" ? "" : ` · ${turns} ${word("tur", "turns")}`}${line}`);
}

/** Paint line and loose cap. Neither moves the point of impact. */
function capRows(): HTMLElement[] {
  const now = () => (faceAxis === "elev" ? rifle.elevClicks : rifle.windClicks);
  const set = (change: Partial<{ zero: number; line: number | null }>) => {
    state.caps = { ...state.caps, [faceAxis]: { ...state.caps[faceAxis], ...change } };
    persist();
    showFace();
  };
  const tools = el("div", "cap-tools");
  const tool = (label: string, what: string, change: () => Partial<{ zero: number; line: number | null }>) => {
    const b = btn(label, () => set(change()), "quiet");
    b.title = what;
    tools.append(b);
  };
  tool(word("0'a getir", "Set to 0"), word("Kapağı gevşetip 0'a getirir. Vuruş yeri değişmez.", "Loosens the cap and sets it to 0. The point of impact stays."), () => ({ zero: now() }));
  tool(word("Çizgi çek", "Draw line"), word("Kapakla gövdeye boya çizgisi çeker", "Draws a paint line across cap and body"), () => ({ line: now() }));
  tool(word("Çizgiyi sil", "Wipe line"), word("Boya çizgisini siler", "Wipes the paint line"), () => ({ line: null }));
  return [
    choiceRow(word("Kapak", "Cap"), [["elev", word("Yükseklik", "Elevation")], ["wind", word("Yan", "Windage")]], faceAxis, (v) => showFace(v as "elev" | "wind")),
    tools,
  ];
}

function capLine(): string {
  const per = clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12);
  const elev = repeatingMark(rifle.elevClicks, per);
  const wind = repeatingMark(rifle.windClicks, per);
  const hideTurns = session?.lessonId === "turret-turns" && (session.step ?? 0) < 4;
  if (hideTurns) {
    return lang() === "tr" ? `Kapak: yükseklik ${elev}, yan ${wind}. Tur sayısı görünmüyor.` : `Cap: elevation ${elev}, windage ${wind}. The turn count is hidden.`;
  }
  const fromStop = turnsAndClicksFromStop(0, elevStop(), per);
  return lang() === "tr"
    ? `Kapak ${elev}. Gerçek yer: sıfırdan ${rifle.elevClicks} tık. Duraktan sıfıra ${fromStop.turns} tur + ${fromStop.clicks} tık.`
    : `Cap ${elev}. True place: ${rifle.elevClicks} clicks from zero. From the stop to zero: ${fromStop.turns} turns + ${fromStop.clicks} clicks.`;
}

function rangeLabel(m: number): string {
  return formatRangeM(m, state.units);
}

function startLesson(id: string): void {
  const lesson = lessonById(id);
  if (!lesson) return;
  const zeroed =
    id === "fifty-hundred" ||
    id === "confirm" ||
    id === "wind" ||
    id === "turret-turns" ||
    id === "reindex" ||
    id === "cold-confirm" ||
    id === "travel" ||
    id === "turret-dir";
  const lessonProfile =
    id === "fifty-hundred" || id === "wind" || id === "turret-turns" || id === "travel"
      ? profileFromLoadout({ ...state.loadout, rifleId: "saint-223", ammoId: "sts-223-55", suppressorId: null, mountId: "mount-ar" })
      : state.profile;
  const zeroAt = id === "wind" || id === "fifty-hundred" || id === "confirm" || id === "travel" ? 100 : 50;
  rifle = freshRifle(lessonProfile, zeroed ? zeroAt : state.zeroDistanceM);
  if (zeroed) saveMechanicalZero(rifle, zeroAt);
  looseMount = id === "loose-mount";
  eyesShut = false;
  if (id === "fouling") cleanBarrel(barrel);
  if (id === "ammo-lot") state.lotDeltaMps = 6;
  if (id === "mirage") {
    state.timeOfDay = "midday";
    rifle.mag = rifle.profile.magMax;
  }
  dirAnswered = 0;
  if (id === "travel") {
    const max = halfTravelClicks(rifle.profile.clickValue, rifle.profile.travelMoa ?? 90);
    rifle.elevClicks = max - 4;
  }
  if (id === "groups" || id === "measure" || id === "clicks") {
    rifle.zeroDistanceM = null;
    rifle.boreElevRad = 0.0009;
    rifle.boreWindRad = -0.00055;
  }
  if (id === "bore") {
    rifle.zeroDistanceM = null;
    rifle.boreElevRad = 0.0024;
    rifle.boreWindRad = 0.0011;
  }
  if (id === "suppressor") {
    rifle = freshRifle(profileFromLoadout({ ...state.loadout, suppressorId: null }), 50);
    saveMechanicalZero(rifle, 50);
  }
  if (id === "wind") wind = { speedMps: 2, clock: 3 };
  else wind = { speedMps: mapById("club").defaultWindMps, clock: mapById("club").defaultWindClock };
  if (id === "bipod") {
    state.position = "prone";
    state.loadout = { ...state.loadout, bipodLoaded: false, groundCantDeg: 6, bipodCantDeg: 0, surface: "dirt" };
    shooter = freshShooter("prone");
  } else shooter = freshShooter(state.position);
  barrel = freshBarrel();
  if (id === "fouling") cleanBarrel(barrel);
  eyeOffsetM = 0;
  session = {
    kind: "lesson",
    lessonId: id,
    step: 0,
    distanceM: id === "fifty-hundred" ? 50 : id === "travel" ? 300 : lesson.distanceM,
    shots: [],
    marker: null,
    measuring: id === "measure",
    message: coachLine(id, 0, lang()),
    detail: lessonDetail(id, 0),
    flash: 0,
    notes: "",
    review: false,
    prevShots: [],
    lastHit: "",
  };
  // The page of a lesson is its instruction. On a small screen it opens from its button.
  coachCollapsed = window.innerWidth < 960;
  rifle.parallaxM = rifle.profile.parallaxFixedM ?? lesson.distanceM;
  baseCantDeg = id === "mount" ? 8 : id === "bipod" ? residualCantDeg(state.loadout) : 0;
  rifle.cantDeg = baseCantDeg;
  if (id === "focal-plane") rifle.mag = 4;
  resetAim();
  armRangeAudio();
  playMagInsert();
  magazine = freshMagazine();
  ranged = null;
  usedRangeM = null;
  sheet = null;
  coachCollapsed = !state.coachOpen || window.innerWidth < 960;
  windSeed = Math.random() * 1000;
  render();
}

/** What the first visit to the range points at. The marks are where each number stood when its step began. */
let tutorial = { yaw: NaN, mag: NaN, shots: NaN, clicks: NaN };
const moved = (key: keyof typeof tutorial, now: number, by: number): boolean => {
  if (Number.isNaN(tutorial[key])) tutorial[key] = now;
  return Math.abs(now - tutorial[key]) > by;
};
const callouts = new Callouts(
  [
    { at: ".compass", words: () => inHand ? word("Çubuğu it, tüfek döner. Hedefi camın ortasına getir.", "Push the stick to swing the rifle. Bring the target to the middle.") : word("Fareyi oynat, tüfek döner. Hedefi camın ortasına getir.", "Move the mouse to swing the rifle. Bring the target to the middle."), done: () => moved("yaw", aim.yaw + aim.pitch, 0.004) },
    { at: ".side-slider.zoom", words: () => inHand ? word(`${inHand === "xbox" ? "Y / A" : "△ / ✕"} yakınlaştırır, uzaklaştırır.`, `${inHand === "xbox" ? "Y / A" : "△ / ✕"} zooms in and out.`) : word("Tekerlek yakınlaştırır.", "The wheel zooms."), done: () => moved("mag", rifle.mag, 0.4) },
    { at: ".fire-btn", words: () => (inHand ? `${padName("fire", inHand)}: ` : "") + word("Basılı tut, tetik yavaşça dolar. Dolunca bırak, atış o an çıkar.", "Hold it down while the trigger fills. Let go when it is full: that fires the shot."), done: () => moved("shots", state.roundsFired, 0.5) },
    { at: ".turret-col .turret", left: true, words: () => inHand ? word("Vuruş yana ya da yukarı kaçtıysa kuleyi ok tuşlarıyla çevir.", "If the hit is off, turn the turret with the arrows of the pad.") : word("Vuruş yana ya da yukarı kaçtıysa kuleyi buradan çevir.", "If the hit is off, turn the turret here."), done: () => moved("clicks", rifle.elevClicks * 1000 + rifle.windClicks, 0.5) },
  ],
  () => (inHand ? `${word("Geç", "Skip")} (${padName("reload", inHand)})` : word("Geç (Enter)", "Skip (Enter)")),
  () => {
    state.tutorialDone = true;
    persist();
    askAfterShot = true;
    firstQuestion();
  },
);
/** Set when the pointers of the first visit are over. The question waits for a shot. */
let askAfterShot = false;
function firstQuestion(): void {
  if (!askAfterShot || !state.roundsFired || session?.kind !== "sandbox" || match.on || guestDistanceM !== null) return;
  askAfterShot = false;
  afterFirstShots({
    word, public: MARKET.public,
    level: (skill) => {
      state.growth.skill = skill;
      persist();
    },
    take: (kit) => applyLoadout(kit, true),
  });
}

/** The other player's range, painted here. The guest's own save is set aside and comes back untouched. */
let guestDistanceM: number | null = null;
/** The guest's world from here on is a copy; the player's own save is not touched until `goHome`. */
function goHome(): void {
  guestDistanceM = null;
  state = loadState();
  session = null;
  rifle = freshRifle(state.profile, state.zeroDistanceM);
}

let matchDistanceM = 100;
const match = new MatchDesk({
  lang, go,
  units: () => state.units,
  render: () => render(),
  kit: () => {
    const { rifleId, ammoId, suppressorId } = state.loadout;
    return { rifleId, ammoId, suppressorId };
  },
  enter: (s, kit, watch) => {
    together.leave();
    state = structuredClone(state);
    const loadout = { ...defaultLoadout(), ...kit };
    const profile = profileFromLoadout(loadout);
    Object.assign(state, {
      mapId: s.mapId, valley: null, targetId: matchTarget(s).id, laneTargets: {}, timeOfDay: "midday", weather: "clear", position: "bench", loadout,
      profile: watch ? { ...profile, magMin: 12, magMax: 45, parallaxFixedM: null } : profile, zeroDistanceM: 100, zeroAir: null, lastRange: null, sinceClean: 0, ...(s.hints ? {} : { shotCard: "hit" as const }),
    });
    matchDistanceM = s.distanceM;
    guestDistanceM = watch ? s.distanceM : null;
    session = null;
    drill.start("free");
    if (parseHash().name === "sandbox") startSandbox();
    else go("/sandbox");
  },
  leave: () => {
    goHome();
    if (onLine(parseHash())) go("/online");
  },
  holes: (shots) => {
    if (!session) return;
    flights.clear();
    session.shots = shots.map((h) => ({ xM: h.xM, yM: h.yM, aimM: { xM: 0, yM: 0 }, dial: "", shooterMoa: 0, cold: false, timeS: 0 }) as unknown as Shot);
    syncRange();
  },
  aim: () => ({ yaw: aimYaw(aim), pitch: aimPitch(aim), press: shooter.pressing }),
});

const together = new Together({
  lang,
  go,
  scene: () =>
    session && session.kind !== "lesson" && together.role === "host"
      ? {
          k: "scene",
          mapId: rangeMap().id,
          valley: openTarget() ? { ...state.valley! } : null,
          distanceM: session.distanceM,
          targetId: activeTarget().id,
          hour: hourNow(),
          weather: weatherNow(),
          position: shooter.position,
          rifleId: rifle.profile.id,
          ammoId: rifle.profile.ammoId,
          hidden: together.hideWind,
        }
      : null,
  zones: () => windNow().map((z) => [z.speedMps, z.clock]) as [Zone, Zone, Zone],
  aim: () => ({ yaw: aimYaw(aim), pitch: aimPitch(aim) }),
  shots: () => session?.shots.length ?? 0,
  showScene: (s) => {
    if (guestDistanceM === null) state = structuredClone(state);
    guestDistanceM = s.distanceM;
    const profile = profileFromLoadout({ ...defaultLoadout(), rifleId: s.rifleId, ammoId: s.ammoId });
    // Looking on is done through a spotting scope.
    Object.assign(state, {
      mapId: s.mapId, valley: s.valley, targetId: s.targetId, laneTargets: {}, timeOfDay: s.hour, weather: s.weather, position: s.position,
      profile: { ...profile, magMin: 12, magMax: 45, parallaxFixedM: null }, zeroDistanceM: 100, lastRange: null,
    });
    session = null;
    if (parseHash().name === "sandbox") startSandbox();
    else go("/sandbox");
  },
  showShot: (m) => {
    if (!session) return;
    const seen = { xM: m.xM, yM: m.yM, timeS: m.timeS, aimM: { xM: m.aimX, yM: m.aimY }, dial: "", shooterMoa: 0, cold: false } as unknown as Shot;
    const flight = buildFlight(solverShot(), session.distanceM, rifle.profile.bulletWeightGr, { xM: m.aimX, yM: m.aimY }, { xM: m.xM, yM: m.yM });
    const air = flights.fire(m.timeS, "real", { shot: seen, into: session.shots, flight }, () => {
      session?.shots.push(seen);
      syncRange();
    });
    world?.shotFired(flight, air, { ink: state.tracerInk, path: state.flightPath });
    playShot({
      suppressed: false, blastDb: rifle.profile.blastDb, caliber: rifle.profile.caliber, manualAction: rifle.profile.manualAction,
      distanceM: session.distanceM, timeOfFlightS: m.timeS, speedOfSoundMps: speedOfSound(currentAir()), muzzleVelocityMps: rifle.profile.muzzleVelocityMps, impact: "none",
    });
  },
  clearShots: () => {
    if (!session) return;
    session.shots = [];
    syncRange();
  },
  leaveGuest: () => {
    if (guestDistanceM === null) return;
    goHome();
    if (location.hash === "#/together") render();
    else go("/together");
  },
});

function gearKey(): string {
  const { name, scopeName, ammoId, suppressorPoiMoa } = rifle.profile;
  return [name, scopeName, ammoId, suppressorPoiMoa ?? 0, rifle.zeroDistanceM ?? 0].join("|");
}

/** Free practice starts where it was left, on any later visit. */
function rememberRange(): void {
  if (session?.kind !== "sandbox") return;
  state.lastRange = {
    mapId: state.mapId,
    gear: gearKey(),
    distanceM: session.distanceM,
    mag: rifle.mag,
    elevClicks: rifle.elevClicks,
    windClicks: rifle.windClicks,
    windMps: wind.speedMps,
    windClock: wind.clock,
    ...(session.shots.length && session.shots.length < state.groupSize && state.mapId !== "valley" && !match.on && guestDistanceM === null ? { group: { paper: activeTarget().id, shots: session.shots.map((s) => ({ ...s })) } } : {}),
  };
  persist();
}

function startSandbox(): void {
  daylight.restart();
  rifle = freshRifle(state.profile, state.zeroDistanceM);
  shooter = freshShooter(state.position);
  barrel = freshBarrel(state.sinceClean);
  eyeOffsetM = 0;
  applyMapWind();
  armRangeAudio();
  playMagInsert();
  window.setTimeout(() => world?.startReload(), 300);
  const map = mapById(state.mapId);
  if (map.id === "valley") {
    valleyShots.clear();
    const place = state.valley?.stand ?? "hut";
    const kept = targetsOf(place).find((t) => t.id === state.valley?.target);
    const target = kept && isOpen(kept, state.profile) ? kept : firstTarget(place);
    state.valley = { stand: target.stand, target: target.id };
    shooter = freshShooter(standById(target.stand).position);
  }
  const left = state.lastRange?.mapId === map.id ? state.lastRange : null;
  if (left) wind = { speedMps: left.windMps, clock: left.windClock };
  if (left) rifle.mag = Math.min(rifle.profile.magMax, Math.max(rifle.profile.magMin, left.mag));
  if (left && left.gear === gearKey()) {
    applyDial(rifle, left.elevClicks, left.windClicks);
    settleTurret(rifle);
  }
  drill.start("free");
  groupStart = null;
  session = {
    kind: "sandbox",
    step: 0,
    distanceM: map.id === "valley"
      ? valleyTarget(state.valley!.target).rangeM
      : quick && map.distancesM.includes(50)
      ? 50
      : left && map.distancesM.includes(left.distanceM)
      ? left.distanceM
      : !state.zeroDistanceM && map.distancesM.includes(25)
        ? 25
        : map.distancesM.includes(100)
          ? 100
          : map.distancesM[0],
    shots: [],
    marker: null,
    measuring: false,
    message:
      !state.zeroDistanceM
        ? lang() === "tr"
          ? map.id === "valley" ? "Tüfek henüz sıfırlanmadı. Kulüpte 25 m’de sıfırla ya da en yakın hedeften başla." : "Önce 25 m’de kâğıda gir. Sonra mesafeyi aç. Mermi bitmez."
          : map.id === "valley" ? "The rifle is not zeroed yet. Zero it at 25 m on the club range, or start with the nearest target." : "Get on paper at 25 m first. Then move out. Ammo does not run out."
        : state.zeroUnsure
          ? word("Dürbün yeniden takıldı, sıfırın doğrulanmadı. Üç atış yap, sonra sıfırı kaydet.", "The scope was mounted again and your zero is not confirmed. Fire three shots, then save the zero.")
        : lang() === "tr"
          ? map.id === "valley" ? "Vadi. Tüfeği çevir, hedefi bul. Yakınlaştırdıkça mesafe yazıları kaybolur." : "Antrenman. Mesafe, hedef, rüzgâr ve tüfek serbest. Mermi bitmez."
          : map.id === "valley" ? "The valley. Swing the rifle and find a target. The range markers fade as you zoom in." : "Training. Distance, target, wind and rifle are free. Ammo does not run out.",
    detail:
      lang() === "tr"
        ? "Tüfeği sen gezdirirsin. Atış, tetik kırıldığında artı neredeyse oraya gider. Her atıştan sonra hedefi yeniden bul."
        : "You move the rifle. The shot goes wherever the reticle is when the trigger breaks. Find the target again after each shot.",
    flash: 0,
    notes: "",
    review: false,
    prevShots: [],
    lastHit: "",
  };
  quick = false;
  if (guestDistanceM !== null) {
    session.distanceM = guestDistanceM;
    session.message = word("Atıcının poligonu. Tekerlekle yaklaş, bayraklara ve seraba bak.", "The shooter's range. Zoom with the wheel, watch the flags and the mirage.");
    session.detail = "";
    rifle.mag = 25;
    rifle.parallaxM = guestDistanceM;
  }
  if (match.on) {
    session.distanceM = matchDistanceM;
    session.message = word("Maç. Kuleler sıfırda, tüfek 100 m’ye ayarlı. Rüzgâr herkese aynı.", "Match. Turrets at zero, rifle zeroed at 100 m. The wind is the same for all.");
    session.detail = "";
    rifle.parallaxM = rifle.profile.parallaxFixedM ?? matchDistanceM;
    match.sheet();
  }
  const half = left?.group;
  if (half && !match.on && guestDistanceM === null && left.gear === gearKey() && session.distanceM === left.distanceM && half.paper === activeTarget().id) {
    session.shots = half.shots as unknown as Shot[];
    session.message = word(`Yarım kalan grubun duruyor: ${half.shots.length} / ${state.groupSize} atış. Kaldığın yerden sür.`, `Your unfinished group is still up: ${half.shots.length} of ${state.groupSize} shots. Carry on.`);
  }
  resetAim();
  render();
}

function lessonDetail(id: string, step: number): string {
  if (id === "turret-turns") {
    const per = clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12);
    const known = turnsAndClicksFromStop(0, elevStop(), per);
    if (step <= 3) {
      return lang() === "tr"
        ? "Kapak yalnız 0–23 arası sayıyı gösterir. Bir tur 24 tık, 12 MOA. Bu adımda tur sayacı kapalı."
        : "The cap only shows a number from 0 to 23. One turn is 24 clicks, 12 MOA. The turn counter is hidden on this step.";
    }
    return lang() === "tr"
      ? `Kesitte tur görünür. Bu tezgahta gerçek sıfır, alt duraktan ${known.turns} tur + ${known.clicks} tık uzaktadır. Bir tur 50 m’de yaklaşık 17 cm, iki tur yaklaşık 35 cm kaydırır.`
      : `The cutaway shows the turn. On this bench the true zero is ${known.turns} turns + ${known.clicks} clicks from the down stop. One turn moves the hit about 17 cm at 50 m, two turns about 35 cm.`;
  }
  if (id === "fifty-hundred" && step === 0) {
    return lang() === "tr"
      ? "Kutu şartı: 16 inç namlu, 20 °C, 1013 hPa, yüzde 50 nem, 100 m sıfır, nişan yüksekliği 7,0 cm. 50 m’de düşüş 1,9 cm. Susturucu takılıysa hız değişir; kutu tablosu susturucusuzdur."
      : "Box conditions: 16 in barrel, 20 °C, 1013 hPa, 50% humidity, 100 m zero, 7.0 cm sight height. Drop at 50 m is 1.9 cm. A mounted can changes speed; the box table is without the can.";
  }
  if (id === "fifty-hundred" && step === 1) {
    return lang() === "tr"
      ? "3,8 cm ÷ 1,5 cm ≈ 2,6 tık. Yarım tık yok, bu yüzden 3 tık aşağı. 50 m’deki 0,7 cm’lik tık boyunu 100 m’de kullanma."
      : "3.8 cm ÷ 1.5 cm ≈ 2.6 clicks. There is no half click, so use 3 clicks down. Do not use the 0.7 cm click size from 50 m at 100 m.";
  }
  if (id === "clicks" || (id === "fifty-hundred" && step >= 2)) {
    const scope = { unit: rifle.profile.unit, clickValue: rifle.profile.clickValue };
    return lang() === "tr"
      ? `Bir tık 25 m’de ${clickTravelAtRange(scope, 25, state.units)}, 50 m’de ${clickTravelAtRange(scope, 50, state.units)}, 100 m’de ${clickTravelAtRange(scope, 100, state.units)} yürür. 50 m’deki boy 100 m’dekinin yarısıdır.`
      : `One click moves ${clickTravelAtRange(scope, 25, state.units)} at 25 m, ${clickTravelAtRange(scope, 50, state.units)} at 50 m, and ${clickTravelAtRange(scope, 100, state.units)} at 100 m. The 50 m size is half the 100 m size.`;
  }
  if (id === "wind" && step >= 1) {
    const box =
      lang() === "tr"
        ? "Kutu satırı, 2 m/s: 100 m 1,6 cm · 200 m 7,1 cm · 300 m 17,2 cm."
        : "Box row, 2 m/s: 100 m 1.6 cm · 200 m 7.1 cm · 300 m 17.2 cm.";
    return `${box} ${windHolds()}`;
  }
  if (id === "scope") {
    const scope = { unit: rifle.profile.unit, clickValue: rifle.profile.clickValue };
    if (step <= 1) {
      return lang() === "tr"
        ? `Bir tık 100 m’de ${clickTravelAtRange(scope, 100, state.units)}, 50 m’de ${clickTravelAtRange(scope, 50, state.units)}. Kapaklı düğme, bir turda 24 tık, sıfırda duran kilit yok.`
        : `One click is ${clickTravelAtRange(scope, 100, state.units)} at 100 m and ${clickTravelAtRange(scope, 50, state.units)} at 50 m. Capped knobs, 24 clicks in one turn, no stop at zero.`;
    }
    if (step === 2) {
      return lang() === "tr"
        ? "Büyütünce hedef büyür, artı aynı kalır. Alt çizgiler yalnız 7× büyütmede doğru mesafeyi gösterir."
        : "When you zoom, the target grows and the cross stays the same size. The lower marks show the right distance only at 7×.";
    }
    return lang() === "tr"
      ? "Göz camın ortasında değilse artı hedefte yürür. 50 m ve 200 m’de bu daha çok belli olur. Göz kaydırıcısını dene."
      : "If the eye is not in the middle of the glass, the cross walks on the target. This shows more at 50 m and 200 m. Try the eye slider.";
  }
  if (id === "bipod") {
    return lang() === "tr"
      ? "Yüklemeden atılan grup daha dağınık olur. Eğri zemin artıyı yatırır ve vuruşu yana kaydırır."
      : "A group fired without loading spreads more. Uneven ground tilts the cross and walks the hit sideways.";
  }
  return lang() === "tr" ? "Dürbün camı açık kalsın. Ben bu paneldeyim." : "Keep the scope view clear. I will stay in this panel.";
}

function windHolds(): string {
  const load = loadFromProfile(rifle.profile);
  const sight = rifle.profile.sightHeightIn * 0.0254;
  const parts = [100, 200, 300].map((m) => {
    const air = lessonBoxAir() ? STS_BOX_ATM : undefined;
    const calm = impactFromZero({ load, sightHeightM: sight, zeroRangeM: 100, atmosphere: air }, m);
    const blown = impactFromZero(
      { load, sightHeightM: sight, zeroRangeM: 100, atmosphere: air, windMps: { x: 0, y: 0, z: -wind.speedMps } },
      m,
    );
    const drift = blown.zM - calm.zM;
    return `${m} m: ${formatLengthM(Math.abs(drift), state.units)} · ${holdMoa(drift, m).toFixed(1)} MOA`;
  });
  const value = windValue(wind.clock);
  const head =
    lang() === "tr"
      ? `${windText(wind.speedMps, "tr")}, saat ${wind.clock}, ${value === "full" ? "tam" : value === "half" ? "yarım" : "yok"} değer.`
      : `${windText(wind.speedMps, "en")}, ${wind.clock} o’clock, ${value} value.`;
  return `${head} ${parts.join(" · ")}`;
}

function explainShot(shooterMoa: number, triggerQuality: number, aimM: { xM: number; yM: number }) {
  const paper = activeTarget();
  const zero = rifle.zeroDistanceM;
  let predictedYM: number | null = null;
  if (zero != null && session) {
    predictedYM = impactFromZero(
      {
        load: loadFromProfile(rifle.profile),
        sightHeightM: rifle.profile.sightHeightIn * 0.0254,
        zeroRangeM: zero,
      },
      session.distanceM,
    ).yM;
  }
  return explainSession({
    lang: lang(),
    units: state.units,
    rangeM: session?.distanceM ?? 100,
    angularUnit: rifle.profile.unit,
    clickValue: rifle.profile.clickValue,
    target: paper,
    holeRadiusM: (rifle.profile.diameterIn * 0.0254) / 2,
    shots: shotsOnThisDial(),
    groupSize: state.groupSize,
    zeroDistanceM: zero,
    predictedYM,
    shooterMoa,
    breathMoving: !inRespiratoryPause(shooter),
    triggerQuality,
    aimM,
  });
}

/** Holes from before the last turret click say nothing about the setting now on the rifle. */
function shotsOnThisDial(): Shot[] {
  const shots = session?.shots ?? [];
  const dial = shots.at(-1)?.dial;
  return shots.filter((s) => s.dial === dial && !s.flyer);
}

function currentGroupLine(): string {
  if (!session || session.shots.length < 2) return "";
  const c = turretError(shotsOnThisDial(), session.distanceM);
  const { line } = correctionForGroup(
    { xM: c.xM, yM: c.yM, rangeM: session.distanceM },
    { unit: rifle.profile.unit, clickValue: rifle.profile.clickValue },
    state.units,
    rangeLabel(session.distanceM),
    lang(),
  );
  if (!c.heldOff) return line;
  return `${lang() === "tr" ? "Artı merkezde değildi. O pay çıkarıldı." : "The reticle was off centre. That part is left out."} ${line}`;
}

const tracer = new TraceRecorder();
const moaOf = (rad: number) => (rad * 10800) / Math.PI;

function airState(): AirState {
  if (shooter.holding) return shooter.holdS > 6 ? "empty" : "hold";
  return inRespiratoryPause(shooter) ? "pause" : "moving";
}

/** Everything that made the last shot land where it did. In the console: copy(__zbShot()). */
let lastShot: { solver: number; seed: number; rangeM: number; shot: ZeroedShot; aimM: { xM: number; yM: number }; hit: { xM: number; yM: number; timeS: number }; parts: ShotParts } | null = null;
(window as unknown as { __zbShot: () => string }).__zbShot = () => {
  if (!lastShot) return "null";
  const { windAt, ...shot } = lastShot.shot;
  const { samples } = trajectoryFromZero(lastShot.shot, lastShot.rangeM);
  const windEvery10M = windAt && Array.from({ length: Math.floor(lastShot.rangeM / 10) + 1 }, (_, i) => windAt(i * 10));
  return JSON.stringify({ ...lastShot, shot: { ...shot, windEvery10M }, samples: samples.filter((_, i) => i % 10 === 0 || i === samples.length - 1) }, null, 1);
};

function breakShot(quality: number): void {
  if (!session) return;
  if (session.lessonId === "safety") return;
  if (session.kind === "sandbox" && !session.shots.length) groupStart = { wind: { ...wind }, elev: rifle.elevClicks, side: rifle.windClicks, riseC: barrel.riseC, shots: barrel.shots };
  const support = currentSupport();
  const spreadMps = bell() * velocitySdMps(AMMO_CATALOG.find((a) => a.id === rifle.profile.ammoId) ?? { name: "", caliber: rifle.profile.caliber });
  const aimM = aimPointM(aim, world?.eyeToTargetM() ?? session.distanceM);
  const seed = Math.floor(Math.random() * 2147483646) + 1;
  const online = match.on ? match.fire(aimM, rifle.elevClicks, rifle.windClicks) : null;
  const { solved, ...fired } = fireRound(
    rifle,
    session.distanceM,
    {
      shooter,
      triggerQuality: quality,
      wind,
      barrel,
      support: supportGear(),
      aimM,
      swayMoa: swaySizeMoa(shooter, support),
      loadout: state.loadout,
      eyeOffsetM,
      now: performance.now(),
      windAt: windAlong(windNow(), session.distanceM),
      earth: currentEarth(),
      slopeRad: ((openTarget()?.slopeDeg ?? 0) * Math.PI) / 180,
      spinDrift: state.spinDrift && !lessonBoxAir(),
      windJump: state.windJump && !lessonBoxAir(),
      zeroAtmosphere: lessonBoxAir() ? undefined : state.zeroAir ?? undefined,
      atmosphere: currentAir(),
      mirageMoa: session.lessonId === "mirage" ? 0.22 : lessonBoxAir() ? 0 : airMirage(),
      velocityDeltaMps: (state.powderTempC - 20) * state.powderPerC + state.lotDeltaMps + spreadMps,
      looseMount,
      trackingError: drill.worn && !match.on && session.kind === "sandbox" ? WORN_TRACKING : 0,
    },
    seeded(seed),
  );
  if (online) Object.assign(fired, { xM: online.xM, yM: online.yM, timeS: online.timeS });
  lastShot = { solver: SOLVER_VERSION, seed, rangeM: session.distanceM, shot: solved, aimM, hit: { xM: fired.xM, yM: fired.yM, timeS: fired.timeS }, parts: fired.parts };
  magazine.rounds -= 1;
  rumble();
  state.roundsFired += 1;
  const nowMs = performance.now();
  const split = lastBreakAt ? (nowMs - lastBreakAt) / 1000 : 0;
  lastBreakAt = nowMs;
  const trace = tracer.fire(lastFrame / 1000, airState(), (nowMs - pressedAt) / 1000);
  const lungs = { breath: shooter.breath, held: shooter.holding };
  const shot = { ...fired, aimM, air: trace.air, dial: `${rifle.elevClicks}/${rifle.windClicks}`, speedMps: solved.load.muzzleVelocityMps };
  if (session.kind === "sandbox") state.sinceClean = barrel.dirty;
  if (session.stage) fireShot(session.stage);
  together.shot(shot, aimM);
  const flight = buildFlight(solved, session.distanceM, rifle.profile.bulletWeightGr, aimM, { xM: shot.xM, yM: shot.yM });
  const paper = activeTarget();
  const steel = paper.kind === "steel";
  const on = onFace(paper, shot.xM, shot.yM) ? (steel ? "steel" : "paper") : "miss";
  const suppressed = Boolean(rifle.profile.suppressorPoiMoa);
  const pace = match.on ? "real" : flightPaceFor(state.flightPace, { kind: session.kind, distanceM: session.distanceM });
  const strike = on === "miss" ? world?.groundStrike(flight) : null;
  const into = session.shots;
  const air = flights.fire(strike?.timeS ?? shot.timeS, pace, { shot, into, flight }, () => landShot({ shot, flight, trace, quality, paper, on, strikeM: strike?.rangeM ?? null, firedMs: nowMs, splitS: split, lungs }));
  // The page says so at once, not with the next picture: a slow machine draws seldom.
  document.body.classList.add("flying");
  world?.shotFired(flight, air, state.tracer ? { ink: state.tracerInk, path: state.flightPath } : null, suppressed, { caliber: rifle.profile.caliber, manual: Boolean(rifle.profile.manualAction) });
  firedAt = nowMs;
  hitMark = null;
  shotUi.hide();
  replay = { samples: replay.samples.slice(-40), quality, xM: shot.xM, yM: shot.yM, cold: shot.cold };
  replaying = true;
  replayT = 0;
  playShot({
    suppressed,
    blastDb: rifle.profile.blastDb,
    caliber: rifle.profile.caliber,
    manualAction: rifle.profile.manualAction,
    distanceM: session.distanceM,
    timeOfFlightS: shot.timeS,
    speedOfSoundMps: speedOfSound(currentAir()),
    muzzleVelocityMps: rifle.profile.muzzleVelocityMps,
    impact: "none",
  });
  kickAim(aim, {
    position: shooter.position,
    support,
    suppressed,
    bipodLoaded: state.loadout.bipodLoaded,
    recoil: rifle.profile.kickFactor,
    jump: Math.min(state.access.kick, calmNow(state.access, lessMotion.matches) ? 0.15 : 1),
    soft: pace === "slowed" ? { peakMoa: SHOT_FEEL.recoilPeakMoa, stiffness: SHOT_FEEL.recoilStiffness } : undefined,
  });
}

/** What the holes of this turret setting say together. Shots called bad stay out. */
function groupSays(): Pick<ShotRecord, "advice" | "verdict"> {
  const same = shotsOnThisDial();
  const rangeM = session!.distanceM;
  const last = session!.shots.at(-1);
  const cross = last?.aimM;
  const wide = cross && [last, cross].every((p) => !onFace(activeTarget(), p.xM, p.yM));
  return { advice: wide ? aimAdvice(cross, state.units, lang()) : advice(turretError(same, rangeM), same.length, rifle.profile, rangeM, lang()), verdict: groupVerdict(same, rangeM, lang()) };
}

interface Landing {
  shot: Shot & Omit<ReturnType<typeof fireRound>, "solved">;
  flight: Flight;
  trace: ShotTrace;
  quality: number;
  paper: TargetPaper;
  on: "steel" | "paper" | "miss";
  /** Where a low bullet met the ground, metres out. */
  strikeM: number | null;
  firedMs: number;
  splitS: number;
  lungs: { breath: number; held: boolean };
}

/** The bullet arrives. Nobody knows the result before this. */
function landShot({ shot, flight, trace, quality, paper, on, strikeM, firedMs, splitS, lungs }: Landing): void {
  if (!session) return;
  const steel = paper.kind === "steel";
  session.shots.push(shot);
  syncRange();
  const spot = world?.landed(flight, on);
  // In the lost-turn mission the player has to find it in the dust.
  hitMark = spot && (session.stage?.spec.scoring !== "repair" || on === "paper") ? { flight, spot, endS: strikeM ? (flight.points.find((p) => p.x >= strikeM)?.t ?? flight.timeS) : flight.timeS, on: on !== "miss", steel: on === "steel", at: performance.now(), into: session.shots, ring: on === "miss" ? 0 : scoreRing(shot.xM, shot.yM, paper.rings, (rifle.profile.diameterIn * 0.0254) / 2).value } : null;
  playImpact(on === "miss" ? "dirt" : on, strikeM ?? session.distanceM, speedOfSound(currentAir()), steel ? paper.widthM : undefined);
  if (on === "steel") buzz([30, 60, 30]);
  if (session.shots.length >= 2) rememberBestGroup();
  session.lastHit = on === "steel" ? t("steelHit") : on === "paper" ? "" : steel ? t("steelMiss") : t("offPaper");
  const record: ShotRecord = {
    flight,
    trace,
    target: paper,
    holeRadiusM: (rifle.profile.diameterIn * 0.0254) / 2,
    before: session.shots.slice(0, -1).filter((s) => !s.flyer),
    zeroM: rifle.zeroDistanceM,
    strikeM,
    ...groupSays(),
    flyer: session.stage ? undefined : { on: false, turn: () => {
      shot.flyer = !shot.flyer;
      Object.assign(record, groupSays(), { flyer: { ...record.flyer, on: shot.flyer } });
    } },
  };
  if (session.kind === "lesson") afterLessonShot();
  const coldBefore = state.coldShots.length;
  if (session.kind === "sandbox" && shot.cold && !pairOn() && !match.on) {
    state.coldShots = keepCold(state.coldShots, { date: new Date().toISOString().slice(0, 10), gear: gearKey(), rangeM: session.distanceM, xM: shot.xM - shot.aimM!.xM, yM: shot.yM - shot.aimM!.yM });
    persist();
  }
  if (!session.stage) {
    const note = explainShot(shot.shooterMoa, quality, shot.aimM!);
    session.message = note.short;
    session.detail = note.detail;
  }
  if (session.kind === "sandbox") {
    const said = drill.landed({ shots: session.shots, aimM: shot.aimM, rangeM: session.distanceM, splitS, ...lungs, up: rifle.elevClicks, right: rifle.windClicks, scope: rifle.profile }, lang());
    if (said) session.message = said;
  }
  if (drill.kind === "cold" && session.kind === "sandbox") {
    session.detail = state.coldShots.length > coldBefore
      ? word("Soğuk atış yazıldı. Bugünlük bu kadar: kuleye dokunma, yarın yine gel.", "Cold shot written down. That is all for today: leave the turret, come back tomorrow.")
      : word("Bu atış yazılmadı. Günün ilk atışı zaten kayıtlı ya da namlu artık soğuk değil.", "Not written down. Today's first shot is already there, or the barrel is no longer cold.");
  }
  if (barrel.riseC > 45) {
    const [hot, walk] = [tempText(currentAir().temperatureC + barrel.riseC), num(walkMoa(barrel), 1, lang())];
    session.detail += ` ${word(`Namlu ${hot}. Bu sıcaklıkta vuruş yaklaşık ${walk} MOA yürür ve camda hava titrer. Soğumadan sıfır değiştirme.`, `The barrel is at ${hot}. At this heat the hits walk about ${walk} MOA and the picture shimmers. Do not touch the zero until it cools.`)}`;
  }
  if (!session.stage && !match.on && session.shots.length >= state.groupSize) session.measuring = true;
  const pairMoa = pairOn() && session.kind === "sandbox" && session.shots.length === state.groupSize ? pairSize(session.shots, session.distanceM, session.shots.every((s) => onFace(paper, s.xM, s.yM))) : null;
  // Two players' groups are nobody's own progress.
  if (!pairOn() && !match.on && session.kind === "sandbox" && session.shots.length === state.groupSize) {
    state.growth.groups = logGroup(state.growth.groups, session.shots, session.distanceM, windComponents(wind).crossMps, new Date(), { map: rangeMap().name[lang()], kit: kitLine(), tempC: Math.round(currentAir().temperatureC), mapId: state.mapId, cal: state.profile.caliber, pos: state.position, ...(hudHidden ? { bare: true } : {}), ...(state.access.easyTrigger ? { help: true } : {}), ...(state.lot ? { lot: state.lot } : {}) });
    state.growth.seen = dayNumber(new Date());
    visitGroups += 1;
    persist();
    afterGroup();
  }
  if (on === "steel") world?.struck("normal");
  else if (on === "paper") world?.struck(paper.rings.length && Math.hypot(shot.xM, shot.yM) <= paper.rings[0].diameterM / 2 ? "heavy" : "light");
  firstQuestion();
  if (splitS > 0) {
    session.detail = `${session.detail} ${lang() === "tr" ? "Atış aralığı" : "Split"} ${splitS.toFixed(2)} s.`;
  }
  if (session.stage) stageLanded(session.stage, shot, firedMs);
  // In the lost-turn mission the player has to work out from the dust where the shots go.
  if (session.stage?.spec.scoring !== "repair" || on === "paper") shotUi.show(record, Boolean(session.stage?.spec.parS));
  if (pairMoa !== null) pairGroup(pairMoa);
  if (state.access.speak) speak(shotUi.sentence(record));
  render();
  paintHitCard();
}

let visitGroups = 0;
let visitS = 0;
let visitAt = 0;
let lastVisit: Visit | null = null;
/** Achievements already told in this run of the game. Those from earlier days are not told again. */
const EARNED = [...ACHIEVEMENTS, ...HIDDEN, ...CERTIFICATES.map((c) => ({ id: `cert-${c.id}`, name: { tr: `${c.name.tr} belgesi`, en: `${c.name.en} certificate` }, got: () => certified(c, state.growth.groups) }))];
const told = new Set(EARNED.filter((a) => a.got(state)).map((a) => a.id));

/** What just became true: a record, a goal of the week, an achievement. Said after the group, never during it. */
function afterGroup(): void {
  const log = state.growth.groups;
  if (isRecord(log)) {
    const g = log[log.length - 1];
    notices.add({ words: word(`En iyi grubun, ${formatRangeM(g.rangeM, state.units)}: ${num(g.spreadMoa, 2, "tr")} MOA.`, `Your best group at ${formatRangeM(g.rangeM, state.units)}: ${num(g.spreadMoa, 2, "en")} MOA.`), keep: true });
  }
  countWeek();
  tellAchievements();
}

function countWeek(): void {
  const monday = weekStart(dayNumber(new Date()));
  const met = weekMet(monday, state.growth.groups, state.growth.daily).filter(Boolean).length;
  const weeks = keepWeek(state.growth.weeks ?? {}, monday, met);
  if (weeks === state.growth.weeks || !met) return;
  state.growth.weeks = weeks;
  persist();
  notices.add({ words: word(`Haftanın hedefleri: ${met}/5.`, `Goals of the week: ${met}/5.`), link: { words: word("Gör", "See"), go: () => go("/progress") }, keep: true });
}

function tellAchievements(): void {
  for (const a of EARNED) {
    if (told.has(a.id) || !a.got(state)) continue;
    told.add(a.id);
    notices.add({ words: word(`Başarım: ${a.name.tr}`, `Achievement: ${a.name.en}`), keep: true });
  }
}

/** The player left the range: what the visit brought, in one line, and the rest on the progress page. */
function closeVisit(): void {
  if (visitS > 0) {
    const before = state.growth.playS ?? 0;
    state.growth.playS = Math.round(before + visitS);
    visitS = 0;
    const hours = hourMark(before, state.growth.playS);
    if (hours) {
      const m = milestone(hours, state);
      notices.add({ words: word(`Hatta ${hours} saat: ${m.rounds} mermi, ${m.groups} grup.`, `${hours} hour${hours === 1 ? "" : "s"} on the line: ${m.rounds} rounds, ${m.groups} groups.`), link: { words: word("Gör", "See"), go: () => go("/progress") }, keep: true });
    }
    persist();
  }
  const visit = visitOf(state.growth.groups, state.growth.groups.length - visitGroups);
  visitGroups = 0;
  if (!visit) return;
  lastVisit = visit;
  notices.add({
    words: word(`${visit.groups} grup attın, ortalama ${num(visit.meanMoa, 2, "tr")} MOA.`, `You shot ${visit.groups} group${visit.groups === 1 ? "" : "s"}, averaging ${num(visit.meanMoa, 2, "en")} MOA.`),
    link: { words: word("Özet", "Summary"), go: () => go("/progress") },
    keep: true,
  });
}

function supportGear(): SupportGear {
  return { bipod: state.bipod || Boolean(state.loadout.bipodId), rearBag: state.rearBag, sling: state.sling || Boolean(state.loadout.slingId) };
}

function currentSupport(): number {
  return supportFactor(shooter.position, supportGear(), state.loadout) * (rifle.profile.swayFactor ?? 1);
}

function currentLimits() {
  const limits = aimLimits(shooter.position, state.loadout);
  // On open ground the shooter turns with the rifle. Past the last target of the position he stops.
  return openTarget() ? { ...limits, yaw: Math.max(limits.yaw, 0.45), pitchUp: 0.3, pitchDown: 0.3 } : limits;
}

function resetAim(): void {
  aim = startOffTarget(scopeFovDeg(session?.distanceM ?? 100, paperSize().h, rifle.mag), currentLimits());
}

/** Current picture angle and its size on screen. Sensitivity follows both. */
function viewScale(): { fovDeg: number; px: number } {
  const box = world?.canvas.getBoundingClientRect();
  const short = glassSide(box?.width ?? 700, box?.height ?? 700);
  const fovDeg = world?.fovDeg() ?? 2;
  return scopedIn && !laneView ? { fovDeg, px: short * SCOPE_RADIUS * 2 } : { fovDeg, px: box?.height ?? 700 };
}

/** Mouse and stick alike: the player's own directions, and half the speed while the fine-aim key is down. */
function handAim(dYaw: number, dPitch: number): void {
  const k = held.has("fine") ? 0.5 : 1;
  moveAim(aim, dYaw * (state.invertX ? -k : k), dPitch * (state.invertY ? -k : k), currentLimits());
}

function aimByPixels(dx: number, dy: number): void {
  const { fovDeg, px } = viewScale();
  const wide = scopedIn && !laneView ? 1 : state.wideSensitivity;
  const touch = state.pointer === "trackpad" ? trackpadGain(Math.hypot(dx, dy)) : 1;
  const k = radiansPerPixel(fovDeg, px, state.sensitivity) * wide * touch;
  if (spotting.on) return world?.turnSpotting(dx * k, -dy * k);
  handAim(dx * k, -dy * k);
}

/** What stands beside the mark: "İSABET 8 · merkezden 4,2 cm sağ". */
function hitWords(m: NonNullable<typeof hitMark>): string {
  const where = (m.on ? placeLine : missLine)(m.flight.hit, state.units, lang());
  return `${m.on ? word("İSABET", "HIT") : word("ISKA", "MISS")}${m.ring ? ` ${m.ring}` : ""} · ${where}`;
}

/** True while the game itself gives the mouse back. Otherwise the player pressed Esc, which the browser keeps to itself. */
let freeing = false;
function freeMouse(): void {
  freeing = true;
  document.exitPointerLock();
}

function aimLocked(): boolean {
  return document.pointerLockElement === app;
}

async function lockAim(): Promise<void> {
  if (aimLocked()) return;
  try {
    // The app root survives HUD redraws. Locking the canvas would drop the lock after every shot.
    // A mouse is read raw. A trackpad keeps the system's own smoothing.
    try {
      await app.requestPointerLock({ unadjustedMovement: state.pointer === "mouse" });
    } catch (err) {
      if ((err as DOMException).name !== "NotSupportedError") throw err;
      await app.requestPointerLock();
    }
    dragAim = false;
  } catch {
    dragAim = true;
  }
}

function pressTrigger(): void {
  // The first press only brings the eye back to the rifle.
  if (spotting.on) return toggleSpotting();
  if (!session || guestDistanceM !== null || session.lessonId === "safety" || shooter.pressing || shotUi.watching || shotUi.enlarged || rangeLoading()) return;
  if (match.on && !match.mayFire) return playDryFire();
  const run = session.stage;
  if (run?.state === "ready") return beginStage();
  if (run && !mayFire(run, performance.now())) return;
  // A press that comes a blink too early is kept until the rifle is ready.
  if (flights.locked || magazine.readyAt !== null) {
    early = performance.now();
    return;
  }
  early = 0;
  if (!canFire(magazine)) {
    // An empty rifle only clicks. The next press should not do the same, so the magazine is changed.
    playDryFire();
    reload();
    return;
  }
  replay = emptyReplay();
  pressedAt = performance.now();
  beginPress(shooter);
  // The easy trigger squeezes by itself once it is touched.
  squeezing = state.access.easyTrigger;
}

let squeezing = false;
/** When the trigger was pressed on a rifle that was not ready yet. 0: nothing waits. */
let early = 0;
const EARLY_MS = 100;
/** The kept press goes off once the rifle is ready. After a tenth of a second it was an empty click. */
function keptPress(now: number): void {
  if (!early) return;
  if (!flights.locked && magazine.readyAt === null) return pressTrigger();
  if (now - early <= EARLY_MS) return;
  early = 0;
  playDryFire();
}

/** A finger that slips off the breath key for a tenth of a second has not let go. */
let breathSlip = 0;
function dropBreath(): void {
  window.clearTimeout(breathSlip);
  breathSlip = window.setTimeout(() => (shooter.holding = false), EARLY_MS);
}
function takeBreath(): void {
  window.clearTimeout(breathSlip);
  shooter.holding = true;
}

let pressedAt = 0;
function releaseTrigger(): void {
  // The easy trigger needs no finger on it, so a short early press still counts.
  if (early && !state.access.easyTrigger) {
    early = 0;
    playDryFire();
  }
  if (!shooter.pressing || squeezing) return;
  if (shooter.trigger < 0.82) catchUp(shooter, (performance.now() - pressedAt) / 1000);
  const result = releasePress(shooter, performance.now());
  if (!result.broke) return;
  if (drill.kind === "dry" && session?.kind === "sandbox") breakDry(result.quality);
  else breakShot(result.quality);
}

/** Losing the window or the pointer must not fire the rifle. */
function dropTrigger(): void {
  early = 0;
  window.clearTimeout(breathSlip);
  squeezing = false;
  shooter.pressing = false;
  shooter.trigger = 0;
  shooter.holding = false;
  held.clear();
}

/** Scope, bare eye, bench from the front, bench from the side, scope again. */
function cycleView(): void {
  if (!laneView && scopedIn) scopedIn = false;
  else if (!laneView) [laneView, sideView] = [true, false];
  else if (!sideView) sideView = true;
  else [laneView, scopedIn] = [false, true];
}

function toggleScope(on = !scopedIn): void {
  if (scopedIn === on && !laneView) return;
  scopedIn = on;
  laneView = false;
  syncRange();
}

function setMag(next: number): void {
  const mag = Math.min(rifle.profile.magMax, Math.max(rifle.profile.magMin, next));
  if (mag === rifle.mag) return;
  rifle.mag = mag;
  playMagRing();
  syncRange();
  paintFocalLesson();
  const input = document.querySelector<HTMLInputElement>("#mag-ring");
  if (!input) return;
  input.value = String(mag);
  const label = input.parentElement?.querySelector("output");
  if (label) label.textContent = magLabel();
}

/** What the eye sees while the ring turns. It catches up within a tenth of a second or so. */
let shownMag = 0;
function easeMag(dt: number): void {
  const left = rifle.mag - shownMag;
  if (!shownMag || calmNow(state.access, lessMotion.matches) || Math.abs(left) < 0.01) shownMag = rifle.mag;
  else shownMag += left * (1 - Math.exp(-dt / 0.035));
  world?.setMag(shownMag);
}

function magLabel(): string {
  return `${num(rifle.mag, 1, lang())}×`;
}

function afterLessonShot(): void {
  if (!session?.lessonId) return;
  const id = session.lessonId;
  const n = session.shots.length;
  if (id === "mount" && session.step === 1 && n >= 3) {
    session.step = 2;
    session.message = coachLine(id, 2, lang());
    session.shots = [];
  } else if (id === "mount" && session.step === 2 && n >= 3) {
    completeLesson(id);
  }
  if (id === "bore" && n >= 1) {
    session.message = t("onPaper");
    session.step = 1;
  }
  if (id === "groups") {
    if (n === 1) session.message = t("stopOne");
    else if (n >= 5) {
      session.step = 1;
      session.message = coachLine(id, 1, lang());
      session.detail = currentGroupLine();
    }
  }
  if ((id === "measure" || id === "clicks") && n >= 3) {
    session.measuring = true;
    const note = analyzeGroup(session.shots)[0];
    session.detail = `${currentGroupLine()} ${note ? note[lang()] : ""}`;
  }
  if (id === "fifty-hundred") {
    if (session.step === 1 && n >= 3) {
      session.step = 2;
      session.measuring = true;
      session.message = coachLine(id, 2, lang());
      session.detail =
        lang() === "tr"
          ? "Sık hatalar: tek atışı kovalamak, yanlış yön, 50 m klik boyunu 100 m’de kullanmak, yanak kaynağını değiştirmek, paralaksı unutmak."
          : "Common mistakes: chasing one shot, dialing the wrong way, using 50 m click sizes at 100 m, changing cheek weld, leaving parallax wrong.";
    } else if (session.step === 3 && n >= 3) {
      session.detail = currentGroupLine();
      completeLesson(id);
    }
  }
  if (id === "confirm" && session.step === 0 && n >= 3) {
    session.step = 1;
    session.message = coachLine(id, 1, lang());
    session.detail = currentGroupLine();
  }
  if (id === "wind" && session.step >= 1 && n >= 3) {
    session.detail = currentGroupLine();
    completeLesson(id);
  }
  if (id === "turret-turns" && session.step === 3 && n >= 1) {
    const paper = activeTarget();
    const shot = session.shots[session.shots.length - 1];
    const off = Math.abs(shot.xM) > paper.widthM / 2 || Math.abs(shot.yM) > paper.heightM / 2;
    session.detail = off
      ? lang() === "tr"
        ? "Atış kâğıdın dışında. Kapak 0 diyor ama sıfır bu değil."
        : "The shot is off the paper. The cap says 0, but this is not the zero."
      : session.detail;
  }
  if (id === "loose-mount" && session.step === 1 && n >= 3) {
    session.detail = currentGroupLine();
  }
  if (id === "fouling" && n >= 1 && n < 3) {
    session.message = lang() === "tr" ? "Bu atış temizlik atışı olabilir. Kuleye dokunma." : "This may be a fouling shot. Do not touch the turrets.";
  }
  if (id === "bipod" && n >= 3) {
    session.detail = currentGroupLine();
    if (session.step < 2) {
      session.step += 1;
      session.shots = [];
      session.message = coachLine(id, session.step, lang());
    } else completeLesson(id);
  }
  if (id === "suppressor" && session.step === 1 && n >= 3) {
    session.step = 2;
    session.measuring = true;
    session.message = coachLine(id, 2, lang());
    session.detail = currentGroupLine();
  }
}

let accountOffered = false;
function completeLesson(id: string): void {
  if (!state.lessonsDone.includes(id)) {
    state.lessonsDone.push(id);
    playDone();
  }
  note("lesson_done", id);
  persist();
  // Offered after something worth keeping, never before, and once in a run of the game.
  if (online() && !account() && !accountOffered) {
    accountOffered = true;
    notices.add({ words: word("Hesap açarsan kaydın başka bilgisayarda da durur.", "With an account your save is on your other computers too."), link: { words: word("Hesap", "Account"), go: () => go("/account") } });
  }
  if (session) {
    session.message = t("lessonComplete");
    session.review = true;
  }
}

function dialBlocked(): boolean {
  if (!session || session.kind !== "lesson") return false;
  if (session.lessonId === "groups" && session.shots.length > 0 && session.shots.length < 5) return true;
  if (session.lessonId === "fifty-hundred" && session.step === 1 && session.shots.length > 0 && session.shots.length < 3) {
    return true;
  }
  if (session.lessonId === "turret-turns" && session.step !== 5) return true;
  if (session.lessonId === "fouling") return true;
  if (session.lessonId === "cold-confirm" && session.shots.length < 3) return true;
  return false;
}

function applyTypedOrDelta(dElev: number, dWind: number): void {
  if (drill.kind === "hold" && session?.kind === "sandbox" && (dElev || dWind)) {
    const { up, right } = solveAt(session.distanceM);
    const hold = (c: number) => `${num(Math.abs(c) * rifle.profile.clickValue, 1, lang())} ${rifle.profile.unit}`;
    session.message = word(`Kule kilitli. ${hold(up - rifle.elevClicks)} ${up >= rifle.elevClicks ? "yukarı" : "aşağı"}, ${hold(right - rifle.windClicks)} ${right >= rifle.windClicks ? "sağa" : "sola"} tut.`, `The turret is locked. Hold ${hold(up - rifle.elevClicks)} ${up >= rifle.elevClicks ? "up" : "down"}, ${hold(right - rifle.windClicks)} ${right >= rifle.windClicks ? "right" : "left"}.`);
    paintCoach();
    return;
  }
  if (dialBlocked()) {
    if (session) session.message = t("finishGroup");
    paintCoach();
    return;
  }
  if (session && !session.stage && session.shots.length > 0 && session.shots.length < 3) {
    hasty = true;
    session.message =
      lang() === "tr"
        ? "Tek atıştan sonra kuleyi çevirme. Düzeltmek için 3 atış, doğrulamak için 5 atış."
        : "Do not adjust after one shot. Use 3 shots to correct, and 5 shots to confirm.";
  }
  const before = rifle.elevClicks;
  const side = rifle.windClicks;
  applyDial(rifle, dElev, dWind);
  playClick(Math.abs(rifle.elevClicks - before) + Math.abs(rifle.windClicks - side));
  if (dElev || dWind) showFace(dElev ? "elev" : "wind");
  if (session && (rifle.elevClicks !== before + dElev || rifle.windClicks !== side + dWind)) {
    playThud(0);
    session.message = word("Kule sonuna dayandı. Bu yönde daha fazla dönmez.", "The turret is against its stop. It turns no farther this way.");
    paintCoach();
  }
  if (session?.stage?.spec.scoring === "repair") {
    lost.counted += rifle.elevClicks - before;
    render();
    return;
  }
  if (session?.lessonId === "clicks" && session.step === 0) {
    session.step = 1;
    session.shots = [];
    session.message = coachLine("clicks", 1, lang());
    render();
    return;
  }
  if (session?.lessonId === "fifty-hundred" && session.step === 2) {
    session.step = 3;
    session.prevShots = session.shots.slice();
    session.shots = [];
    session.measuring = false;
    session.message = coachLine("fifty-hundred", 3, lang());
    render();
    return;
  }
  refreshTurretReadouts();
}

/** "+12 tık yukarı · 0 tur". The lost-turn lesson shows only what the ring itself shows. */
function dialReadout(clicks: number, plus: string, minus: string): string {
  const per = clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12);
  if ((session?.lessonId === "turret-turns" && session.step < 4) || session?.stage?.spec.scoring === "repair") return `${repeatingMark(clicks, per)}`;
  return `${signed(clicks)} ${word("tık", clicks === 1 || clicks === -1 ? "click" : "clicks")}${clicks ? ` ${clicks > 0 ? plus : minus}` : ""} · ${Math.floor(Math.abs(clicks) / per)} ${word("tur", "turn")}`;
}

function refreshTurretReadouts(): void {
  if (bench && bench.of === session) bench.view.show(rifle.elevClicks - bench.from);
  const reads = document.querySelectorAll<HTMLButtonElement>(".drum .readout");
  if (reads[0]) reads[0].textContent = dialReadout(rifle.elevClicks, word("yukarı", "up"), word("aşağı", "down"));
  if (reads[1]) reads[1].textContent = dialReadout(rifle.windClicks, word("sağ", "right"), word("sol", "left"));
  const cap = document.querySelector(".turret .note");
  if (cap) cap.textContent = capLine();
  const log = document.querySelector(".click-log");
  if (log) log.textContent = clickLogLine(rifle.elevClicks, rifle.windClicks, lang());
  cutaway?.setView({
    clicks: rifle.elevClicks,
    perRev: clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12),
    backlash: Math.abs(rifle.elevBacklashMoa) > 0,
  });
}

function setDistance(m: number): void {
  if (!session || match.on) return;
  session.distanceM = m;
  shotUi.reset();
  if (session.shots.length) session.prevShots = session.shots.slice();
  session.shots = [];
  session.marker = null;
  rifle.parallaxM = rifle.profile.parallaxFixedM ?? m;
  ranged = null;
  usedRangeM = null;
  resetAim();
  rememberRange();
  syncRange();
  render();
}

/** The turret was turned after one or two shots since the last saved zero. */
let hasty = false;
function saveZero(): void {
  if (!session) return;
  if (!hasty && session.shots.length >= 3) state.growth.patient = true;
  hasty = false;
  if (session.shots.length >= 3) state.zeroUnsure = false;
  saveMechanicalZero(rifle, session.distanceM);
  state.zeroAir = lessonBoxAir() ? null : currentAir();
  const entry: DopeEntry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    rifleName: rifle.profile.name,
    ammo: `${rifle.profile.caliber} ${rifle.profile.bulletWeightGr} gr`,
    zeroDistanceM: session.distanceM,
    sightHeightIn: rifle.profile.sightHeightIn,
    velocityMps: rifle.profile.muzzleVelocityMps,
    bc: rifle.profile.bc,
    dragModel: rifle.profile.dragModel,
    scopeUnit: rifle.profile.unit,
    clickValue: rifle.profile.clickValue,
    notes: session.notes || currentGroupLine() || t("savedZero"),
    confirmed: session.shots.length >= 3,
  };
  state.dope.unshift(entry);
  persist();
  session.message = t("savedZero");
  paintCoach();
}

const supportDesk = later(() => import("./supportDesk"));
const bookDesk = later(() => import("./groupBook"));
const packDesk = later(() => import("./packDesk"));
const workDesk = later(() => import("./workDesk"));
const accountDesk = later(() => import("./accountDesk"));
const proDesk = later(() => import("./proDesk"));
const pistolDesk = later(() => import("./pistolDesk"));
const paperDesk = later(() => import("./paperDesk"));
const mountDesk = later(() => import("./mountDesk"));
const safeDesk = later(() => import("./safeDesk"));

/** The page, or an empty one for the moment its code needs to arrive. */
function soon<T>(part: ReturnType<typeof later<T>>, draw: (module: T) => HTMLElement): HTMLElement {
  const module = part.now();
  if (module) return draw(module);
  const wait = el("div", "");
  const where = location.hash;
  part.ask(
    () => {
      if (wait.isConnected && location.hash === where) wait.replaceWith(draw(part.now()!));
    },
    () => wait.replaceChildren(text("p", "", word("Bu sayfa indirilemedi. Bağlantına bak.", "This page could not be fetched. Check your connection.")), btn(word("Yeniden dene", "Try again"), render)),
  );
  return wait;
}

function render(): void {
  const had = nameOf(document.activeElement);
  const inSheet = Boolean(document.activeElement?.closest("[role=dialog]"));
  try {
    drawPage();
    // A redraw must not take the keyboard away from the control just used.
    if (had && document.activeElement === document.body && !focusNamed(had, (inSheet && document.querySelector("[role=dialog]")) || app) && inSheet) focusFirst(document.querySelector("[role=dialog]"));
  } catch (err) {
    // One broken page must not take the save or the rest of the game with it.
    console.error(err);
    saveState(state);
    session = null;
    const page = el("main", "page");
    page.append(
      text("h1", "", word("Bu sayfa açılamadı", "This page did not open")),
      text("p", "", word("Kaydın duruyor. Yeniden yükle ya da ana menüye dön.", "Your save is safe. Reload, or go back to the main menu.")),
      btn(word("Yeniden yükle", "Reload"), () => location.reload()),
      btn(word("Ana menü", "Main menu"), () => {
        location.hash = "#/";
        location.reload();
      }, "quiet"),
    );
    app.replaceChildren(page);
  }
}

/** A stage by its name in the address: this week's, today's, the skill check, a duel, or one from the lists. */
function findStage(id: string) {
  const rival = state.growth.rivals?.find((r) => `vs-${r.id}` === id);
  return [weeklyEvent(new Date()).spec, dailyChallenge(new Date()), monthlyCourse(new Date()), SKILL_CHECK, duelSpec(id), rival && rivalSpec(rival)].find((s) => s?.id === id) ?? stageById(state, id);
}

/** An old link or a deleted stage. Says what is missing and where to go instead. */
function missingPage(what: "page" | "lesson" | "stage" | "demo"): void {
  const page = el("main", "page");
  const [title, path, name] = {
    page: [word("Böyle bir sayfa yok", "There is no such page"), "/", word("Ana menü", "Main menu")],
    lesson: [word("Bu ders bulunamadı", "This lesson was not found"), "/academy", word("Derslere git", "Go to the lessons")],
    stage: [word("Bu etap bulunamadı", "This stage was not found"), "/stages", word("Etaplara git", "Go to the stages")],
    demo: [word("Bu bölüm tam sürümde", "This part is in the full game"), "/", word("Ana menü", "Main menu")],
  }[what];
  page.append(text("h1", "", title), text("p", "", what === "demo" ? word("Bu deneme sürümü. Kaydın tam sürümde kaldığı yerden açılır.", "This is the trial version. Your save opens in the full game where you left it.") : word("Bağlantı eski olabilir ya da silinmiş bir şeyi gösteriyordur. Kaydın duruyor.", "The link may be old, or point to something deleted. Your save is safe.")), btn(name, () => go(path)));
  app.replaceChildren(topbar(), page);
}

function drawPage(): void {
  applyDisplay();
  const route = parseHash();
  // The settings are a pause, not the end of the visit.
  if (visitGroups && route.name !== "sandbox" && route.name !== "settings") closeVisit();
  if (route.name !== "sandbox") {
    countWeek();
    tellAchievements();
  }
  if (DEMO && CLOSED_IN_DEMO.includes(route.name)) return missingPage("demo");
  if (route.name === "lesson" && !LESSONS.some((l) => l.id === route.id)) return missingPage(DEMO ? "demo" : "lesson");
  if (route.name === "missing") return missingPage("page");
  if (route.name === "lesson" && (!session || session.lessonId !== route.id)) {
    startLesson(route.id);
    return;
  }
  if (route.name === "sandbox" && (!session || session.kind !== "sandbox")) {
    startSandbox();
    return;
  }

  if (route.name === "stage" && session?.stage?.spec.id !== route.id) {
    const spec = findStage(route.id);
    if (spec) startStageSession(spec);
    else missingPage(DEMO ? "demo" : "stage");
    return;
  }

  // Keep the WebGL canvas alive across HUD redraws. Recreating it drops the range
  // and, after enough rebuilds, the browser refuses a new context.
  const liveCanvas = world?.ok ? world.canvas : null;
  if (liveCanvas) {
    liveCanvas.remove();
    heldRangeCanvas = liveCanvas;
  } else {
    world?.dispose();
    world = null;
    heldRangeCanvas = null;
  }
  safeDesk.now()?.closeSafe();
  if (route.name !== "rifle") {
    stage3d?.stop();
    stage3d = null;
  }
  app.innerHTML = "";
  if (route.name !== "home") app.append(topbar());
  if (route.name === "home") app.append(homePage());
  else if (route.name === "academy") app.append(academyPage());
  else if (route.name === "dope") app.append(dopePage());
  else if (route.name === "pistol") app.append(soon(pistolDesk, (m) => m.pistolPage({ state, lang, persist, render })));
  else if (route.name === "paper") app.append(soon(paperDesk, (m) => m.paperPage({ state, lang, persist })));
  else if (route.name === "rifle") {
    app.append(riflePage());
    paintReticleCards();
  } else if (route.name === "safe") app.append(soon(safeDesk, (m) => m.safePage(kitHost(), go)));
  else if (route.name === "stages") app.append(stagesPage(stageHost()));
  else if (route.name === "stage-edit") app.append(editorPage(stageHost(), route.id));
  else if (route.name === "together") {
    const page = together.page();
    page.querySelector(".stage-grid")?.append(pairCard(pairHost));
    app.append(page);
  }
  else if (route.name === "online") app.append(match.page());
  else if (route.name === "progress") app.append(growthPage(growthHost()));
  else if (route.name === "maps") {
    // A range that was taken out again leaves the club behind.
    state.mapId = mapById(state.mapId).id;
    const host = {
      lang, render, units: () => state.units, now: () => state.mapId,
      pick: (id: typeof state.mapId) => {
        state.mapId = id;
        persist();
        go("/sandbox");
      },
    };
    const page = mapsPage(host);
    page.append(soon(packDesk, (m) => m.packCard(host)));
    app.append(page);
  }
  else if (route.name === "workbook") app.append(soon(workDesk, (m) => m.workPage(workHost(), route.id)));
  else if (route.name === "wind") app.append(windPage(growthHost()));
  else if (route.name === "account") app.append(soon(accountDesk, (m) => m.accountPage(accountHost())));
  else if (route.name === "pro") app.append(soon(proDesk, (m) => m.proPage(accountHost())));
  else if (route.name === "settings") app.append(settingsPage());
  else if (route.name === "help") app.append(soon(supportDesk, (m) => m.supportPage({
    state, lang, word, persist, render, go, diagnosis: () => diagnosis(machine()), device: () => gpuName(), build: `${BUILD.version} ${BUILD.commit}`, last: lastPlayed,
    send: online() ? async (said) => void (await api("POST", "feedback", { words: said })) : null,
  })));
  else {
    app.append(rangePage());
    const bar = route.name === "sandbox" && together.role === "off" && !match.on ? pairBar(pairHost) : null;
    if (bar) app.append(bar);
  }
  const main = app.querySelector<HTMLElement>("main.page");
  if (main && location.hash !== paintedHash) main.classList.add("arrives");
  paintedHash = location.hash;
  if (main && (route.name === "together" || route.name === "account" || route.name === "pro")) {
    const notice = lineNotice(word);
    if (notice) main.querySelector("h1")?.after(notice);
  }
  if (main) markTerms(main, lang());
  titleOn = route.name === "home";
  if (!titleOn && world?.scouting?.title) world.stopScout();
  if (!onLine(route) && !titleOn) {
    world?.dispose();
    world = null;
  }
  mountWorld();
  paintDiagram();
  const cut = document.querySelector<HTMLCanvasElement>("#turret-cut");
  if (cut) {
    cutaway?.dispose();
    cutaway = new TurretCutaway(cut);
    cutaway.setView({
      clicks: rifle.elevClicks,
      perRev: clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12),
      backlash: Math.abs(rifle.elevBacklashMoa) > 0,
    });
  }
}

function topbar(): HTMLElement {
  const bar = el("header", `topbar${menuOpen ? " open" : ""}`);
  const brand = document.createElement("button");
  brand.className = "brand";
  brand.type = "button";
  brand.innerHTML = `${t("appName")}<span>${t("tagline")}</span>`;
  brand.addEventListener("click", () => go("/"));
  const nav = document.createElement("nav");
  const route = parseHash();
  const tab = (label: string, path: string, on: boolean) => {
    const b = navBtn(label, () => go(path));
    if (on) b.classList.add("on");
    return b;
  };
  const at = route.name;
  // Six doors, and behind each the rooms that belong to it.
  const doors: { label: string; path: string; here: Route["name"][]; rooms?: [string, string, Route["name"][]][] }[] = [
    { label: t("train"), path: "/academy", here: ["academy", "wind", "lesson", "workbook"] },
    { label: t("range"), path: "/sandbox", here: ["sandbox", "pistol", "maps"], rooms: [[word("Tüfek", "Rifle"), "/sandbox", ["sandbox"]], [word("Tabanca", "Pistol"), "/pistol", ["pistol"]], [word("Poligonlar", "Ranges"), "/maps", ["maps"]]] },
    { label: word("Görevler", "Stages"), path: "/stages", here: ["stages", "stage", "stage-edit"] },
    { label: word("Birlikte", "Together"), path: "/together", here: ["together", "online"], rooms: online() ? [[word("Arkadaşınla", "With a friend"), "/together", ["together"]], [word("Çevrimiçi", "Online"), "/online", ["online"]]] : undefined },
    { label: t("gear"), path: "/rifle", here: ["rifle", "safe"], rooms: [[word("Takım", "Kit"), "/rifle", ["rifle"]], [word("Dolap", "Safe"), "/safe", ["safe"]]] },
    { label: t("logbook"), path: "/dope", here: ["dope", "paper", "progress"], rooms: [[t("logbook"), "/dope", ["dope"]], [word("Gelişim", "Progress"), "/progress", ["progress"]], [word("Gerçek kâğıt", "Real paper"), "/paper", ["paper"]]] },
    ...(online() ? [{ label: word("Hesap", "Account"), path: "/account", here: ["account", "pro"] as Route["name"][] }] : []),
    { label: t("settings"), path: "/settings", here: ["settings", "help"] },
  ];
  if (DEMO) for (const d of doors) d.rooms = d.rooms?.filter(([, path]) => !CLOSED_IN_DEMO.includes(path.slice(1)));
  nav.append(...doors.filter((d) => !DEMO || !CLOSED_IN_DEMO.includes(d.path.slice(1))).map((d) => tab(d.label, d.path, d.here.includes(at))));
  nav.setAttribute("aria-label", word("Ana menü", "Main menu"));
  const rooms = doors.find((d) => d.here.includes(at))?.rooms;
  const menu = document.createElement("button");
  menu.type = "button";
  menu.className = "menu-btn";
  menu.innerHTML = `${ICONS.menu}<em>${word("Menü", "Menu")}</em>`;
  menu.setAttribute("aria-expanded", String(menuOpen));
  menu.addEventListener("click", () => {
    menuOpen = !menuOpen;
    bar.classList.toggle("open", menuOpen);
    menu.setAttribute("aria-expanded", String(menuOpen));
  });
  bar.append(menu, brand, nav);
  if (rooms) {
    const sub = el("nav", "rooms");
    sub.setAttribute("aria-label", word("Bu bölümde", "In this section"));
    sub.append(...rooms.map(([label, path, here]) => tab(label, path, here.includes(at))));
    bar.append(sub);
  }
  return bar;
}

let titleOn = false;
let titleMouse = { x: 0, y: 0 };
document.addEventListener("pointermove", (e) => {
  titleMouse = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
});

function homePage(): HTMLElement {
  const page = titleScreen({
    state, lang, go, render, persist,
    setLanguage: (l) => {
      setLanguage((state.language = l));
      persist();
      render();
    },
    online: online(),
    version: BUILD.version,
    distance: rangeLabel,
    stageName: (id) => findStage(id)?.name[lang()],
    setVolume: (v) => {
      state.volume = v;
      persist();
      armRangeAudio();
    },
  });
  const canvas = heldRangeCanvas ?? document.createElement("canvas");
  heldRangeCanvas = null;
  canvas.id = "world";
  canvas.className = "title-world";
  canvas.setAttribute("aria-hidden", "true");
  page.prepend(canvas);
  return page;
}

/** The bench in the last sun behind the menu. */
function titleView(): void {
  if (!world) return;
  world.setView({
    mapId: state.mapId === "texas" ? "texas" : "club", distanceM: 100, mag: 4, shots: [], marker: null, cantDeg: 0, flash: 0,
    paperW: targetById("mishen4").widthM, paperH: targetById("mishen4").heightM, paperKind: "mishen4",
    eyeOffsetM: 0, laneView: false, scoped: false, timeOfDay: "evening", quality: state.quality, curve: state.filmCurve,
  });
  world.setAim(0, 0, 0);
}

/** A duel is that day's course under its own name. */
function duelSpec(id: string): StageSpec | undefined {
  const day = /^duel-[A-Z0-9]{8}-day-(\d{1,6})$/.exec(id);
  return day ? { ...dailyChallenge(new Date(Number(day[1]) * 86400000)), id, name: { tr: "Düello", en: "Duel" } } : undefined;
}

function accountHost(): AccountHost {
  return {
    state, lang, go, render,
    adopt: (text) => {
      saveState(JSON.parse(text) as typeof state);
      adopting = true;
      location.reload();
    },
  };
}

function growthHost(): GrowthHost {
  return { state, lang, go, persist, shot: solverShot, visit: lastVisit };
}

function windSchoolCard(): HTMLElement {
  const box = el("section", "card");
  const best = state.growth.windBest;
  box.append(text("h2", "", word("Rüzgâr okulu", "Wind school")), text("p", "", `${word("On kısa ders ve kendi mermin için on soru.", "Ten short lessons and ten questions about your own load.")}${best !== null ? ` ${word("En iyin", "Your best")}: ${best}/10.` : ""}`), btn(word("Aç", "Open"), () => go("/wind")));
  return box;
}

function academyPage(): HTMLElement {
  const page = el("main", "page");
  page.innerHTML = `<h1>${t("academy")}</h1><p class="muted">${t("academyLead")}</p>`;
  const list = el("div", "lesson-list");
  for (const lesson of LESSONS) {
    const done = state.lessonsDone.includes(lesson.id);
    const item = document.createElement("button");
    item.className = `lesson-item${done ? " done" : ""}`;
    const title = lesson.title[lang()];
    const summary = lesson.summary[lang()];
    const optional = lesson.id === "safety" ? (lang() === "tr" ? " · isteğe bağlı" : " · optional") : "";
    item.innerHTML = `<span class="lesson-num">${lesson.number}</span><span><strong>${title}</strong><br><span class="muted">${summary}${optional}</span></span><span>${done ? t("done") : t("open")}</span>`;
    item.addEventListener("click", () => go(`/lesson/${lesson.id}`));
    list.append(item);
  }
  page.append(flightLessons(), windSchoolCard(), glossaryCard(lang()), list, soon(workDesk, (m) => m.workCard(workHost())), videoCard(lang()), certificateCard(state, lang()), clubCard(lang()), troubleWizard(), realCases());
  return page;
}

/** The rifle in hand, or the owner's own when a slow rimfire or a pistol load would make the questions meaningless. */
function workHost(): WorkHost {
  return {
    state, lang, persist, go, done: playDone,
    kit: () => {
      const { profile: p } = state.profile.muzzleVelocityMps > 600 ? state : stsShot();
      const ammo = AMMO_CATALOG.find((a) => a.id === p.ammoId);
      return {
        name: p.name,
        load: ammo?.name ?? `${p.caliber} ${p.bulletWeightGr} gr`,
        shot: { load: loadFromProfile(p), sightHeightM: p.sightHeightIn * 0.0254, zeroRangeM: 100 },
        spin: { weightGr: p.bulletWeightGr, diameterIn: p.diameterIn, twistIn: p.twistIn, muzzleMps: p.muzzleVelocityMps },
        unit: p.unit, click: p.clickValue, units: state.units,
      };
    },
  };
}

/** The owner's own load in the air of the maker's box: 100 m zero, centre hold, 2 m/s from the right. */
const LESSON_WIND_MPS = 2;

function stsShot() {
  const p = profileFromLoadout({ ...state.loadout, rifleId: "saint-223", ammoId: "sts-223-55", suppressorId: null, mountId: "mount-ar", chronoVelocityMps: null });
  return { load: loadFromProfile(p), sightHeightM: p.sightHeightIn * 0.0254, zeroRangeM: 100, atmosphere: STS_BOX_ATM, profile: p };
}

function lessonFlight(): Flight {
  const { profile, ...shot } = stsShot();
  const blown = { ...shot, windMps: { x: 0, y: 0, z: -LESSON_WIND_MPS } };
  const end = impactFromZero(blown, 300);
  return buildFlight(blown, 300, profile.bulletWeightGr, { xM: 0, yM: 0 }, { xM: end.zM, yM: end.yM });
}

function flightLessons(): HTMLElement {
  const tr = lang() === "tr";
  const box = el("section", "flight-lessons");
  const { profile, ...shot } = stsShot();
  const rows = flightTable(shot, -LESSON_WIND_MPS, [50, 100, 200, 300, 400], profile.unit, profile.clickValue);
  const f = lessonFlight();
  const cm = (m: number, plus: string, minus: string) => (Math.abs(m) < 0.0005 ? "0" : `${length(m, state.units, lang())} ${m > 0 ? plus : minus}`);
  const card = (title: string, lead: string, view: "side" | "top") => {
    const item = el("article", "card flight-lesson");
    const down = view === "side";
    const body = rows
      .map((r) => {
        const moa = down ? r.dropMoa : r.driftMoa;
        const clicks = down ? r.upClicks : r.windClicks;
        const turn = !clicks ? "0" : `${Math.abs(clicks)} ${down ? (clicks > 0 ? (tr ? "YUKARI" : "UP") : tr ? "AŞAĞI" : "DOWN") : clicks > 0 ? (tr ? "SAĞ" : "RIGHT") : tr ? "SOL" : "LEFT"}`;
        return `<tr><th scope="row">${r.rangeM} m</th><td>${cm(r.dropM, tr ? "üst" : "high", tr ? "alt" : "low")}</td><td>${cm(r.driftM, tr ? "sağ" : "right", tr ? "sol" : "left")}</td><td>${num(moa, 1, lang())}</td><td>${turn}</td></tr>`;
      })
      .join("");
    item.innerHTML = `<h2>${title}</h2><p>${lead}</p><canvas class="flight-wide" data-flight="${view}" role="img" aria-label="${title}"></canvas>
      <div class="table-wrap"><table><thead><tr><th>${tr ? "Mesafe" : "Distance"}</th><th>${tr ? "Düşüş" : "Drop"}</th><th>${tr ? "Kayma" : "Drift"}</th><th>${down ? (tr ? "Düşüş MOA" : "Drop MOA") : tr ? "Kayma MOA" : "Drift MOA"}</th><th>${tr ? "Çevrilecek tık" : "Clicks to turn"}</th></tr></thead><tbody>${body}</tbody></table></div>`;
    return item;
  };
  const at = (view: "drop" | "drift") => length(view === "drop" ? f.dropM : f.driftM, state.units, lang());
  box.append(
    card(
      tr ? "Mermi nasıl uçar" : "How a bullet flies",
      tr
        ? `Namlu dürbünün altındadır ve hafif yukarı bakar. Mermi nişan hattını alttan keser, üstüne çıkar, sonra düşer. STS 55 gr, 100 m sıfırla 300 m'de ${at("drop")} aşağı vurur. Hızı ${bulletText(f.muzzleMps)}, hedefte ${bulletText(f.impactMps)}.`
        : `The barrel sits under the scope and points slightly up. The bullet crosses the line of sight, rises above it, then falls. With a 100 m zero the STS 55 gr hits ${at("drop")} low at 300 m. It slows from ${bulletText(f.muzzleMps)} to ${bulletText(f.impactMps)}.`,
      "side",
    ),
    card(
      tr ? "Rüzgâr nasıl iter" : "How wind pushes",
      tr
        ? `Sağdan ${windText(LESSON_WIND_MPS, "tr")} rüzgâr mermiyi sola iter. Kayma mesafeyle birlikte değil, ondan hızlı büyür: 300 m'de ${at("drift")}. Kuleyi rüzgârın geldiği yöne çevir.`
        : `A ${windText(LESSON_WIND_MPS, "en")} wind from the right pushes the bullet left. Drift grows faster than distance: ${at("drift")} at 300 m. Turn the turret toward the wind.`,
      "top",
    ),
  );
  return box;
}

function troubleWizard(): HTMLElement {
  const box = el("section", "card");
  const title = document.createElement("h2");
  title.textContent = lang() === "tr" ? "Ne bozuldu?" : "What went wrong?";
  const tree: Record<string, { tr: string; en: string; whyTr: string; whyEn: string; lessons: { id: string; tr: string; en: string }[] }> = {
    big: {
      tr: "Gruplar büyük",
      en: "Groups are big",
      whyTr: "Önce halka vidalarına, bipod yüküne ve doğal nişan noktasına bak.",
      whyEn: "Check the ring screws, the bipod load, and natural point of aim first.",
      lessons: [
        { id: "loose-mount", tr: "Gevşek halka", en: "Loose rings" },
        { id: "bipod", tr: "Bipod", en: "Bipod" },
        { id: "npa", tr: "Doğal nişan", en: "Natural point of aim" },
      ],
    },
    paper: {
      tr: "Kâğıda değmiyor",
      en: "Not hitting the paper",
      whyTr: "Önce 25 m’de kâğıda gir. Sonra kule turunu ve yönünü kontrol et.",
      whyEn: "Get on paper at 25 m first. Then check the turret turn and the arrow direction.",
      lessons: [
        { id: "bore", tr: "25 m namlu hattı", en: "25 m bore sight" },
        { id: "turret-turns", tr: "Hocamın sıfırı", en: "The instructor’s zero" },
        { id: "turret-dir", tr: "UP ve R", en: "UP and R" },
      ],
    },
    shift: {
      tr: "Sıfır kaydı",
      en: "Zero shifts",
      whyTr: "Susturucu, temizlik, yeni kutu, soğuk namlu ve kaymış dürbünü ayır.",
      whyEn: "Separate the can, a cleaning, a new box, a cold bore, and a slipped scope.",
      lessons: [
        { id: "cold-confirm", tr: "Ertesi gün soğuk namlu", en: "Next-day cold bore" },
        { id: "fouling", tr: "Temizlik", en: "Cleaning" },
        { id: "ammo-lot", tr: "Yeni kutu", en: "New lot" },
        { id: "witness", tr: "Tanık çizgisi", en: "Witness marks" },
        { id: "suppressor", tr: "Susturucu", en: "Suppressor" },
      ],
    },
  };
  box.append(title);
  for (const [id, choice] of Object.entries(tree)) {
    box.append(
      btn(lang() === "tr" ? choice.tr : choice.en, () => {
        troublePick = id;
        render();
      }, troublePick === id ? "" : "quiet"),
    );
  }
  const picked = troublePick ? tree[troublePick] : null;
  if (picked) {
    const why = document.createElement("p");
    why.className = "note";
    why.textContent = lang() === "tr" ? picked.whyTr : picked.whyEn;
    box.append(why);
    for (const lesson of picked.lessons) {
      box.append(btn(lang() === "tr" ? lesson.tr : lesson.en, () => go(`/lesson/${lesson.id}`), "quiet"));
    }
  }
  return box;
}

function realCases(): HTMLElement {
  const box = el("section", "card");
  const title = document.createElement("h2");
  title.textContent = lang() === "tr" ? "Gerçek vakalar" : "Real cases";
  box.append(title);
  for (const item of REAL_CASES) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "lesson-item";
    row.innerHTML = `<span><strong>${item.title[lang()]}</strong><br><span class="muted">${item.problem[lang()]}</span></span>`;
    row.addEventListener("click", () => go(`/lesson/${item.lessonId}`));
    box.append(row);
  }
  return box;
}

/** The coach's place holds the stage: what is asked, the clock and the score. */
function stageShell(shell: HTMLElement, coach: HTMLElement, run: StageRun): HTMLElement {
  coach.replaceChildren(coach.firstElementChild!);
  coach.firstElementChild!.textContent = word("Paneli kapat", "Close the panel");
  coach.classList.add("stage-panel");
  const note = session?.message ? [Object.assign(el("p", "stage-call"), { textContent: session.message })] : [];
  const [title, ...rest] = stagePanel({ ...stageHost(), ...stagePanelView(run) }, run);
  coach.append(title, ...note, ...rest);
  return assembleRange(shell, coach);
}

function stagePanelView(run: StageRun) {
  const { profile } = rifle;
  return {
    rifleName: `${profile.name} · ${profile.caliber} · ${profile.scopeName}`,
    lent: run.spec.scoring === "repair" || run.spec.oneRifle ? null : lentRifle,
    setLent: (lent: boolean) => startStageSession(run.spec, lent),
    start: beginStage,
    solution: (distanceM: number) => {
      const s = solveAt(distanceM);
      return dialWords(s.up, s.right, lang()) ?? word("sıfırda kalsın", "leave it at zero");
    },
    repair: run.spec.scoring === "repair" ? repairView() : null,
  };
}

function stageHost(): StageHost {
  return { state, go, persist, render };
}

/** Rifles handed out for a stage the player's own rifle cannot shoot. */
const LENT = {
  rimfire: { rifleId: "cz-457-mtr", scopeId: "vortex-venom-5-25" },
  centre: { rifleId: "ruger-precision-65", scopeId: "vortex-venom-5-25" },
};
let lentRifle = false;
/** The lost-turn mission: which way the turn went, and what the player has counted and said. */
let lost = { counted: 0, verdict: "none" as RepairView["verdict"], solved: false };

function startStageSession(spec: StageSpec, lent?: boolean): void {
  const own = !spec.calibers?.length || spec.calibers.includes(state.profile.caliber);
  lentRifle = spec.oneRifle || (lent ?? !own);
  const kit = spec.calibers?.includes(".22 LR") ? LENT.rimfire : LENT.centre;
  const profile = lentRifle ? profileFromLoadout({ ...defaultLoadout(), ...kit, suppressorId: null, ammoId: "", reticle: "" }) : state.profile;
  const zeroM = spec.scoring === "repair" || profile.caliber === ".22 LR" ? 50 : (lentRifle ? null : state.zeroDistanceM) ?? 100;
  rifle = freshRifle(profile, zeroM);
  barrel = freshBarrel();
  eyeOffsetM = 0;
  baseCantDeg = 0;
  magazine = freshMagazine();
  wind = { speedMps: spec.windMps, clock: spec.windClock };
  ranged = null;
  usedRangeM = null;
  sheet = null;
  coachCollapsed = false;
  shotUi.reset();
  const [first] = spec.parts;
  shooter = freshShooter(first.position);
  session = {
    kind: "stage",
    stage: openStage(state.access.untimed && spec.parS ? { ...spec, parS: 0 } : spec),
    step: 0,
    distanceM: first.distanceM,
    shots: [],
    marker: null,
    measuring: false,
    message: "",
    detail: "",
    flash: 0,
    notes: "",
    review: false,
    prevShots: [],
    lastHit: "",
  };
  rifle.parallaxM = rifle.profile.parallaxFixedM ?? first.distanceM;
  if (spec.scoring === "repair") hideTurn();
  resetAim();
  armRangeAudio();
  playMagInsert();
  render();
}

function hideTurn(): void {
  lost = { counted: 0, verdict: "none", solved: false };
  rifle.elevClicks = lostTurn(perRevNow(), Math.random() * 100);
  settleTurret(rifle);
}

function perRevNow(): number {
  return clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12);
}

function repairView(): RepairView {
  const stop = elevStop();
  return {
    mark: repeatingMark(rifle.elevClicks, perRevNow()),
    perRev: perRevNow(),
    counted: lost.counted,
    book: turnsAndClicksFromStop(0, stop, perRevNow()),
    verdict: lost.verdict,
    solved: lost.solved,
    atStop: rifle.elevClicks === stop,
    turn: (clicks) => applyTypedOrDelta(clicks, 0),
    toStop: () => applyTypedOrDelta(stop - rifle.elevClicks, 0),
    zeroCount: () => {
      lost.counted = 0;
      render();
    },
    judge: (right) => {
      lost.verdict = right ? "right" : "wrong";
      render();
    },
  };
}

/** The signal. A second start begins the stage again from the first target. */
function beginStage(): void {
  const run = session?.stage;
  if (!session || !run) return;
  startStage(run, performance.now());
  if (run.spec.scoring === "repair") hideTurn();
  session.message = run.spec.scoring === "repair" ? word("Kapak 0 gösteriyor. Bir atış yap ve nereye gittiğine bak.", "The cap reads 0. Fire a shot and see where it goes.") : "";
  playSignal();
  showPart(run);
}

/** Puts the target of the current part in place and the shooter in its position. */
function showPart(run: StageRun): void {
  const part = run.spec.parts[run.part];
  if (shooter.position !== part.position) shooter = freshShooter(part.position);
  setDistance(part.distanceM);
}

function stageLanded(run: StageRun, shot: Shot, firedAt: number): void {
  if (!session) return;
  const { spec } = run;
  const part = spec.parts[run.part];
  const face = targetById(part.target);
  const on = onFace(face, shot.xM, shot.yM);
  const moved = bookShot(run, shot.xM, shot.yM, (rifle.profile.diameterIn * 0.0254) / 2, firedAt, performance.now());
  const last = run.shots.at(-1);
  if (spec.scoring === "repair") {
    session.message = on
      ? word("Kâğıtta delik var.", "There is a hole in the paper.")
      : word(`Kâğıtta delik yok. Toz hedefin ${shot.yM > 0 ? "üstünden" : "altından"} kalktı.`, `No hole in the paper. Dust came up ${shot.yM > 0 ? "above" : "below"} the target.`);
    const fix = repaired(session.shots, `${rifle.elevClicks}/${rifle.windClicks}`, session.distanceM);
    if (lost.verdict === "right" && fix.ok) {
      lost.solved = true;
      finishStage(run, firedAt);
      session.message = word(
        `Sıfır geri geldi. Bir tam tur 50 m'de ${num(Math.tan((perRevNow() * rifle.profile.clickValue * Math.PI) / 10800) * 5000, 1, "tr")} cm eder. Bu yüzden atışlar kâğıdı bulmadı. Dayanaktan sayıp deftere yazan bu hatayı bir dakikada bulur.`,
        `The zero is back. One full turn is ${num(Math.tan((perRevNow() * rifle.profile.clickValue * Math.PI) / 10800) * 5000, 1, "en")} cm at 50 m. That is why the shots missed the paper. If you count from the stop and write it down, you find this fault in a minute.`,
      );
    }
  } else if (last) {
    session.message =
      spec.scoring === "rings"
        ? `${last.points}${last.x ? "X" : ""}`
        : spec.scoring === "group"
          ? ""
          : last.hit ? word("Vuruş.", "Hit.") : word("Iska.", "Miss.");
  }
  if (run.state === "done") return stageOver(run);
  const next = spec.parts[run.part];
  if (moved && (next.distanceM !== part.distanceM || next.target !== part.target || next.position !== part.position || spec.scoring === "group")) showPart(run);
  else if (moved && spec.moveS) resetAim();
}

/** The first try at a day's course is the one that goes into a challenge. A later one is practice. */
function bookAttempt(run: StageRun): void {
  const rival = state.growth.rivals?.find((r) => `vs-${r.id}` === run.spec.id);
  const day = rival?.day ?? (run.spec.id.startsWith("day-") ? Number(run.spec.id.slice(4)) : null);
  if (day === null || run.shots.length < 5) return;
  const cm = (v: number) => Math.round(v * 10000) / 100;
  const first = state.growth.first ?? [];
  const own = first.find((a) => a.day === day) ?? { day, name: first[0]?.name ?? "", kit: rifle.profile.name, holeIn: rifle.profile.diameterIn, holes: run.shots.slice(0, 5).map((s): [number, number] => [cm(s.xM), cm(s.yM)]) };
  state.growth.first = [own, ...first.filter((a) => a !== own)].sort((a, b) => b.day - a.day).slice(0, 20);
  for (const r of state.growth.rivals ?? []) if (r.day === day) r.mine ??= own;
}

/** Books the result once the last bullet is down. */
function stageOver(run: StageRun): void {
  if (run.inAir) return;
  const given = helpUsed(state.access).filter((h) => h !== "clock" || (!run.spec.parS && Boolean(findStage(run.spec.id)?.parS)));
  const result = { ...resultOf(run), ...(given.length ? { help: given } : {}) };
  const old = state.stageBest[run.spec.id];
  // A result without help stands above one with it.
  if (Boolean(old?.help) === Boolean(result.help) ? better(run.spec, result, old) : !old || !result.help) state.stageBest[run.spec.id] = result;
  // Shots fired with help stand in a table of their own.
  if (/^(day|duel)-/.test(run.spec.id)) sendScore(run.spec.id, run.shots, rifle.profile.diameterIn, state.shotCard === "clicks" || given.length > 0).then(() => note("daily_done"), () => {});
  note("stage_done", run.spec.id);
  playDone();
  if (run.spec.id.startsWith("day-")) state.growth.daily[run.spec.id] = Math.max(result.score, state.growth.daily[run.spec.id] ?? 0);
  bookAttempt(run);
  if (run.spec.id === SKILL_CHECK.id && run.shots.length) state.growth.skill = skillOf(run.shots, 100);
  persist();
  if (run.spec.scoring !== "repair" && session) session.message = "";
  playSignal();
  if (aimLocked()) freeMouse();
}

function rangePage(): HTMLElement {
  const shell = el("div", `range-shell${state.leftHanded ? " lefty" : ""}${hudHidden ? " hud-hidden" : ""}`);
  const coach = el("aside", `coach${coachCollapsed ? " collapsed" : ""}`);
  const lesson = session?.lessonId ? lessonById(session.lessonId) : null;
  const map = rangeMap();
  const fold = btn(coachCollapsed ? (lang() === "tr" ? "Dersi aç" : "Show lesson") : (lang() === "tr" ? "Dersi kapat" : "Hide lesson"), () => {
    coachCollapsed = !coachCollapsed;
    render();
  }, "quiet");
  fold.classList.add("coach-fold");
  coach.append(fold);
  coach.insertAdjacentHTML("beforeend", `<p class="muted">${t("instructor")} · ${map.name[lang()]}</p><h2>${lesson ? lesson.title[lang()] : t("sandbox")}</h2><p class="coach-msg">${session?.message ?? ""}</p><p class="note click-log">${clickLogLine(rifle.elevClicks, rifle.windClicks, lang())}</p><details class="coach-more"><summary>${t("whyDetail")}</summary><p class="note coach-detail">${session?.detail ?? ""}</p></details>`);
  if (session?.stage) return stageShell(shell, coach, session.stage);
  if (session?.lessonId) coach.append(lessonVideo(session.lessonId, lang()));
  markTerms(coach, lang());
  const sketch = session?.lessonId ? SKETCHES[session.lessonId] : undefined;
  if (sketch) coach.append(Object.assign(document.createElement("canvas"), { className: "sketch" }));
  if (session?.kind === "sandbox") {
    const ammo = el("p", "muted");
    ammo.textContent = t("unlimited");
    coach.append(ammo);
  }
  if (session?.lastHit) {
    const hit = el("p", "note");
    hit.id = "hit-line";
    hit.textContent = session.lastHit;
    coach.append(hit);
  }
  if (session && (session.shots.length || session.review)) coach.append(groupCard());
  if (session?.review) coach.append(reviewCard());
  if (session?.lessonId === "fifty-hundred" || session?.lessonId === "wind") {
    coach.append(ammoBox());
  }
  if (session?.lessonId === "clicks") {
    const view = clickBench({ lang: lang(), units: state.units, unit: rifle.profile.unit, clickValue: rifle.profile.clickValue, dial: (n) => applyTypedOrDelta(n, 0) });
    bench = { view, of: session, from: bench?.of === session ? bench.from : rifle.elevClicks };
    view.show(rifle.elevClicks - bench.from);
    coach.append(view.box);
  }
  if (session?.lessonId === "turret-turns") coach.append(turretStoryPanel());
  if (session?.lessonId === "fifty-hundred" && session.step === 0) {
    const canvas = document.createElement("canvas");
    canvas.className = "diagram";
    canvas.dataset.flight = "side";
    coach.append(canvas);
  }
  if (session?.lessonId === "wind") {
    const canvas = document.createElement("canvas");
    canvas.className = "diagram";
    canvas.dataset.flight = "top";
    coach.append(canvas);
  }
  const picture = lessonPicture(session?.lessonId, session?.step ?? 0);
  if (picture) {
    const canvas = document.createElement("canvas");
    canvas.className = "diagram";
    canvas.id = "lesson-pic";
    coach.append(canvas);
  }
  const lastShot = session?.shots.at(-1);
  const paperNow = activeTarget();
  const missedNow =
    !!lastShot &&
    (paperNow.kind === "steel"
      ? Math.hypot(lastShot.xM, lastShot.yM) > paperNow.widthM / 2
      : Math.abs(lastShot.xM) > paperNow.widthM / 2 || Math.abs(lastShot.yM) > paperNow.heightM / 2);
  if (missedNow && lastShot && session && shotUi.last) {
    const side = document.createElement("canvas");
    side.className = "diagram";
    side.id = "miss-side";
    const top = document.createElement("canvas");
    top.className = "diagram";
    top.id = "miss-top";
    const why = el("p", "note");
    why.textContent =
      lang() === "tr"
        ? `Iska. Yan görünüş yükseklik sapmasını, üst görünüş rüzgâr ve yan sapmayı gösterir. Son delik ${formatLengthM(lastShot.yM, state.units)} / ${formatLengthM(lastShot.xM, state.units)}.`
        : `Miss. The side view shows the height error. The top view shows wind and lateral error. Last hole ${formatLengthM(lastShot.yM, state.units)} / ${formatLengthM(lastShot.xM, state.units)}.`;
    coach.append(why, side, top);
  }
  if (showTrace && replay.samples.length) {
    const trace = document.createElement("canvas");
    trace.className = "diagram";
    trace.id = "trace";
    coach.append(trace);
  }
  if (session?.lessonId === "npa") {
    coach.append(
      btn(eyesShut ? (lang() === "tr" ? "Gözünü aç" : "Open your eyes") : lang() === "tr" ? "Gözünü kapat" : "Close your eyes", () => {
        eyesShut = !eyesShut;
        if (!eyesShut) eyeOffsetM = 0.008;
        render();
      }),
    );
    if (eyesShut) {
      const shut = el("p", "note");
      shut.textContent = lang() === "tr" ? "Gözler kapalı. Nefes ver, sonra aç." : "Eyes closed. Breathe out, then open them.";
      coach.append(shut);
    }
  }
  if (state.loadout.levelId) {
    const bubble = el("p", "note");
    const cant = residualCantDeg(state.loadout);
    bubble.textContent =
      lang() === "tr"
        ? `Su terazisi: ${Math.abs(cant) < 0.6 ? "kabarcık ortada" : `kabarcık ${cant > 0 ? "sola" : "sağa"} kaçmış, tüfek ${cant > 0 ? "sağa" : "sola"} yatık`}. Yatık tüfek uzakta vuruşu yana taşır.`
        : `Bubble level: ${Math.abs(cant) < 0.6 ? "bubble centred" : `bubble off to the ${cant > 0 ? "left" : "right"}, the rifle leans ${cant > 0 ? "right" : "left"}`}. A canted rifle walks the hit sideways at distance.`;
    coach.append(bubble);
  }
  if (session?.lessonId === "suppressor") {
    coach.append(
      btn(
        state.loadout.suppressorId || rifle.profile.suppressorPoiMoa
          ? lang() === "tr"
            ? "S44 takılı"
            : "S44 mounted"
          : lang() === "tr"
            ? "S44’ü tak"
            : "Mount the S44",
        () => mountLessonCan(),
        rifle.profile.suppressorPoiMoa ? "quiet" : "",
      ),
    );
  }
  if (session?.lessonId === "scope" && session.step === 5) {
    const quiz = el("div", "quiz");
    quiz.append(btn(word("YUKARI", "UP"), () => answerQuiz("up")), btn(word("AŞAĞI", "DOWN"), () => answerQuiz("down"), "quiet"));
    coach.append(quiz);
  }
  if (session?.lessonId === "turret-dir") coach.append(directionDrill());
  if (session?.lessonId === "focal-plane") coach.append(focalPlanePanel());
  if (state.reticleStyle === "factory" && rifle.profile.reticle === "BDC-1 Quadplex" && rifle.profile.focalPlane === "SFP") {
    const magTrue = rifle.profile.magTrue ?? rifle.profile.magMax;
    if (Math.abs(rifle.mag - magTrue) > 0.2) {
      const hold = el("p", "note");
      const shown = sfpHoldError(2.75, rifle.mag, magTrue);
      hold.textContent =
        lang() === "tr"
          ? `BDC çizgisi ${magTrue}× için. Şimdi ${rifle.mag.toFixed(1)}×. 200 m çizgisi hedefte yaklaşık ${shown.toFixed(1)} MOA tutar, 2,8 MOA değil.`
          : `The BDC mark is cut for ${magTrue}×. Now ${rifle.mag.toFixed(1)}×. The 200 m mark holds about ${shown.toFixed(1)} MOA on the target, not 2.8 MOA.`;
      coach.append(hold);
    }
  }
  if (session?.lessonId === "travel") coach.append(travelReadout());
  if (session?.lessonId === "cold-confirm" && session.shots.length === 1) {
    const warn = el("p", "note");
    warn.textContent =
      lang() === "tr"
        ? "Bu ilk soğuk atış. Kuleyi çevirme. Aynı nişanla iki atış daha."
        : "That was the cold first shot. Do not turn the turrets. Fire two more with the same aim.";
    coach.append(warn);
  }
  if (session?.lessonId === "bipod") {
    coach.append(
      btn(
        state.loadout.bipodLoaded
          ? lang() === "tr"
            ? "Tüfek yüklü"
            : "Rifle loaded"
          : lang() === "tr"
            ? "Tüfeği öne yasla"
            : "Lean the rifle forward",
        () => {
          state.loadout = { ...state.loadout, bipodLoaded: true };
          persist();
          render();
        },
        state.loadout.bipodLoaded ? "quiet" : "",
      ),
      btn(lang() === "tr" ? "Tüfeği düzelt" : "Level the rifle", () => {
        state.loadout = { ...state.loadout, bipodCantDeg: state.loadout.groundCantDeg };
        baseCantDeg = residualCantDeg(state.loadout);
        persist();
        render();
      }, "quiet"),
    );
  }
  if (session?.lessonId === "mount") {
    const lab = el("label", "field");
    lab.innerHTML = `${lang() === "tr" ? "Artının yatıklığı" : "Reticle cant"} <strong>${rifle.cantDeg.toFixed(0)}°</strong>`;
    const input = document.createElement("input");
    input.type = "range";
    input.min = "-12";
    input.max = "12";
    input.value = String(baseCantDeg);
    input.addEventListener("input", () => {
      baseCantDeg = Number(input.value);
      rifle.cantDeg = baseCantDeg + aim.cantDeg;
      lab.innerHTML = `${lang() === "tr" ? "Artının yatıklığı" : "Reticle cant"} <strong>${rifle.cantDeg.toFixed(0)}°</strong>`;
      syncRange();
    });
    coach.append(lab, input);
  }
  if (state.guided) coach.append(guidedHud());
  if (session?.measuring && session.shots.length) coach.append(measureReadout());

  const coachActions = el("div", "row");
  if (session?.kind === "lesson") {
    coachActions.append(btn(t("continue"), onLessonContinue));
    coachActions.append(
      btn(lang() === "tr" ? "Bunu biliyorum" : "I know this", () => {
        if (session?.lessonId) {
          completeLesson(session.lessonId);
          go("/academy");
        }
      }, "quiet"),
    );
  }
  if (session?.shots.length) {
    coachActions.append(
      btn(lang() === "tr" ? "Namlu izi" : "Muzzle trace", () => {
        showTrace = !showTrace;
        render();
      }, "quiet"),
    );
    coachActions.append(
      btn(t("measure"), () => {
        if (!session) return;
        session.measuring = true;
        if (!session.marker) session.marker = groupCentre(session.shots);
        render();
      }, "quiet"),
    );
  }
  if (session?.kind === "sandbox" || session?.lessonId === "confirm") coachActions.append(btn(t("saveZero"), saveZero));
  if (session?.kind === "sandbox") {
    coachActions.append(
      btn(t("newGroup"), newGroup, "quiet"),
    );
  }
  coach.append(coachActions);
  const drawer = document.createElement("details");
  drawer.className = "coach-drawer";
  const drawerTitle = document.createElement("summary");
  drawerTitle.textContent = lang() === "tr" ? "Ders ve ölçüm" : "Lesson and measure";
  // Turning the turret builds the panel anew. What the player opened stays open until another lesson.
  drawer.open = drawerOf !== null && drawerOf === session;
  drawer.addEventListener("toggle", () => {
    if (drawer.isConnected) drawerOf = drawer.open ? session : null;
  });
  drawer.append(drawerTitle);
  const movable = [...coach.children].filter((node) => {
    const elNode = node as HTMLElement;
    return !elNode.classList.contains("coach-msg") && !elNode.classList.contains("coach-fold") && elNode.tagName !== "H2" && !elNode.classList.contains("muted") && node !== coachActions;
  });
  for (const node of movable) drawer.append(node);
  if (drawer.children.length > 1) coach.append(drawer);
  return assembleRange(shell, coach);
}

/** The glass in the middle, the panels around it. */
function assembleRange(shell: HTMLElement, coach: HTMLElement): HTMLElement {
  const stage = el("section", "stage");
  const wrap = el("div", "scope-wrap");
  const gl = heldRangeCanvas ?? document.createElement("canvas");
  heldRangeCanvas = null;
  gl.id = "world";
  const overlay = document.createElement("canvas");
  overlay.id = "reticle";
  overlay.className = "reticle";
  wrap.append(gl, overlay);
  const bar = stageBar();
  stage.append(wrap, zoomSlider(), parallaxSlider(), bar);
  const replayBox = el("div", "replay");
  replayBox.id = "replay";
  stage.append(replayBox);

  const turret = el("aside", "turret-col");
  turret.append(hud.wind, turretPanel(), hud.ammo, fireRow());
  shell.append(coach, stage, hud.compass, camera.box, face.box, turret);
  const open = sheetPanel();
  if (open) shell.append(open);
  // The bar wraps to a different height at each width. The panels above it follow the real height.
  new ResizeObserver(() => document.body.style.setProperty("--stage-bar-h", `${bar.offsetHeight}px`)).observe(bar);
  if (gl.dataset.bound !== "1") {
    bindScope(gl);
    gl.dataset.bound = "1";
  }
  return shell;
}

/** Any distance the lane can hold, in the player's own unit. Enter sets it, Escape leaves it. */
function typeDistance(pick: HTMLElement, read: HTMLElement, distances: number[]): void {
  const us = state.units === "us";
  const most = Math.max(...distances);
  const input = document.createElement("input");
  Object.assign(input, { type: "text", inputMode: "numeric", className: "dist-type", autocomplete: "off" });
  input.setAttribute("aria-label", word(`Mesafe, ${us ? "yarda" : "metre"}`, `Distance in ${us ? "yards" : "metres"}`));
  input.placeholder = `10–${Math.round(us ? metersToYards(most) : most)}`;
  let over = false;
  const leave = () => {
    if (over) return;
    over = true;
    render();
  };
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") leave();
    if (e.key !== "Enter") return;
    const asked = Number(input.value.replace(",", "."));
    if (!Number.isFinite(asked) || asked <= 0) return input.setAttribute("aria-invalid", "true");
    over = true;
    setDistance(Math.round(Math.min(most, Math.max(10, us ? yardsToMeters(asked) : asked)) * 10) / 10);
  });
  input.addEventListener("blur", leave);
  read.replaceWith(input);
  pick.querySelector("select")?.remove();
  input.focus();
}

/** On a range that posts no distances the targets have only a number. Other ranges, and a distance typed by hand: null. */
function numberedTarget(m: number): string | null {
  const map = rangeMap();
  const i = map.unposted ? map.distancesM.findIndex((d) => Math.abs(d - m) < 0.6) : -1;
  return i < 0 ? null : word(`Hedef ${i + 1}`, `Target ${i + 1}`);
}

/** Distance, and one round button for everything else. */
function stageBar(): HTMLElement {
  const tr = lang() === "tr";
  const bar = el("div", "stage-bar");
  const distances = rangeMap().distancesM;
  const pick = el("label", "dist-pick");
  const read = document.createElement("strong");
  read.className = "dist-readout";
  read.textContent = numberedTarget(session?.distanceM ?? 100) ?? rangeLabel(session?.distanceM ?? 100);
  const measured = document.createElement("small");
  measured.className = "dist-measured";
  measured.textContent = ranged ? `${word("ölçüm", "ranged")} ${rangeLabel(ranged.shownM)} ± ${Math.round(ranged.bandM)}` : numberedTarget(session?.distanceM ?? 100) ? word("ölçülmedi (F)", "not ranged (F)") : word("mesafe", "distance");
  const select = document.createElement("select");
  select.setAttribute("aria-label", word("Mesafe", "Distance"));
  const open = openTarget();
  if (open) {
    select.id = "valley-target";
    for (const target of targetsOf(open.stand)) {
      const can = isOpen(target, rifle.profile);
      const option = new Option(`${rangeLabel(target.rangeM)} · ${targetById(target.kind).name[lang()].split(",")[0]}${can ? "" : ` · ${word("daha büyük kalibre", "bigger calibre")}`}`, target.id, false, target.id === open.id);
      option.disabled = !can;
      select.add(option);
    }
  } else if (session?.stage) select.add(new Option(numberedTarget(session.distanceM) ?? rangeLabel(session.distanceM), "", true, true));
  else for (const m of distances) select.add(new Option(numberedTarget(m) ?? rangeLabel(m), String(m), false, Boolean(session && Math.abs(session.distanceM - m) < 0.6)));
  select.disabled = Boolean(session?.stage);
  select.addEventListener("change", () => (open ? pickTarget(valleyTarget(select.value)) : select.value === "type" ? typeDistance(pick, read, distances) : setDistance(Number(select.value))));
  if (!open && session?.kind === "sandbox") {
    const own = session.distanceM;
    if (!distances.some((m) => Math.abs(own - m) < 0.6)) select.add(new Option(rangeLabel(own), String(own), true, true));
    select.add(new Option(word("Sayıyla yaz…", "Type a number…"), "type"));
  }
  pick.append(read, measured, select);
  bar.append(pick);
  const round = (icon: string, label: string, action: Action, on = false) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `round-btn${on ? " on" : ""}`;
    b.dataset.act = action;
    b.title = `${label} (${hint(action)})`;
    b.innerHTML = `<span>${icon}<kbd>${hint(action)}</kbd></span><em>${label}</em>`;
    b.addEventListener("click", () => run(action));
    bar.append(b);
  };
  const seeing = scopedIn && !laneView;
  round(seeing ? ICONS.eye : ICONS.scope, seeing ? word("Geniş", "Wide") : word("Dürbün", "Scope"), "scope");
  round(ICONS.range, word("Ölç", "Measure"), "range", Boolean(ranged));
  if (session?.kind !== "lesson" && session?.stage?.spec.scoring !== "repair") {
    round(ICONS.dope, word("Kart", "Card"), "dope", sheet === "dope");
    round(ICONS.computer, word("Hesap", "Computer"), "computer", sheet === "computer");
  }
  if (open) round(ICONS.map, word("Harita", "Map"), "map", sheet === "map");
  if (!match.on) round(ICONS.setup, word("Ayar", "Setup"), "setup", sheet === "setup");
  if (session?.kind === "sandbox" && !match.on) round(ICONS.group, word("Yeni grup", "New group"), "newGroup");
  if (shotUi.last) round(ICONS.last, word("Son atış", "Last shot"), "lastShot");
  round(ICONS.coach, session?.stage ? word("Etap", "Stage") : session?.kind === "lesson" ? word("Ders", "Lesson") : word("Koç", "Coach"), "coach", !coachCollapsed);
  round(ICONS.help, word("Tuşlar", "Keys"), "help", sheet === "help");
  bar.setAttribute("aria-label", tr ? "Poligon düğmeleri" : "Range buttons");
  return bar;
}

function sideSlider(className: string, name: string, value: string, input: HTMLInputElement): HTMLElement {
  const box = el("label", `side-slider ${className}`);
  const top = document.createElement("span");
  top.textContent = name;
  const read = document.createElement("output");
  read.textContent = value;
  box.append(top, input, read);
  return box;
}

function zoomSlider(): HTMLElement {
  const mag = document.createElement("input");
  Object.assign(mag, { type: "range", min: String(rifle.profile.magMin), max: String(rifle.profile.magMax), step: "0.5", value: String(rifle.mag), id: "mag-ring" });
  mag.setAttribute("aria-label", word("Büyütme", "Magnification"));
  mag.addEventListener("input", () => setMag(Number(mag.value)));
  return sideSlider("zoom", "Zoom", magLabel(), mag);
}

function parallaxSlider(): HTMLElement {
  const fixed = rifle.profile.parallaxFixedM;
  const input = document.createElement("input");
  Object.assign(input, { type: "range", min: "25", max: "600", step: "25", value: String(Math.round(fixed ?? rifle.parallaxM)), disabled: Boolean(fixed) });
  input.setAttribute("aria-label", word("Paralaks", "Parallax"));
  const box = sideSlider(`parallax${fixed ? " fixed" : ""}`, word("Paralaks", "Parallax"), rangeLabel(fixed ?? rifle.parallaxM), input);
  if (fixed) box.title = word(`Bu dürbünde paralaks düğmesi yok. ${Math.round(fixed)} m’ye sabit.`, `This scope has no parallax knob. It is fixed at ${Math.round(fixed)} m.`);
  input.addEventListener("input", () => {
    rifle.parallaxM = Number(input.value);
    box.querySelector("output")!.textContent = rangeLabel(rifle.parallaxM);
  });
  return box;
}

/** The one big button. */
function fireRow(): HTMLElement {
  const row = el("div", "fire-row");
  const fire = document.createElement("button");
  fire.type = "button";
  fire.className = "fire-btn fire";
  fire.innerHTML = `${ICONS.fire}<em>${t("fire")}</em>`;
  fire.title = `${state.access.easyTrigger ? t("fire") : t("holdFire")} (${hint("fire")})`;
  fire.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pressTrigger();
  });
  fire.addEventListener("pointerup", releaseTrigger);
  fire.addEventListener("pointerleave", releaseTrigger);
  row.append(hud.body, fire);
  return row;
}

function sheetPanel(): HTMLElement | null {
  if (!sheet) return null;
  const box = el("aside", `sheet sheet-${sheet}${arrives ? " arrives" : ""}`);
  arrives = false;
  box.setAttribute("role", "dialog");
  const titles = {
    training: word("Antrenman", "Training"),
    clean: word("Namlu temizliği", "Cleaning the bore"),
    map: word("Vadi haritası", "Valley map"),
    dope: word("Mesafe kartı", "Range card"),
    computer: word("Balistik hesap", "Ballistic computer"),
    dial: word("Kuleyi sayıyla ayarla", "Set the turrets by number"),
    setup: word("Dürbün ve hat", "Scope and lane"),
    air: word("Hava ve rüzgâr", "Air and wind"),
    help: word("Tuşlar", "Keys"),
    pause: word("Duraklatıldı", "Paused"),
    settings: t("settings"),
  };
  const head = document.createElement("header");
  const title = document.createElement("h2");
  title.textContent = titles[sheet];
  const close = document.createElement("button");
  close.type = "button";
  close.className = "sheet-close";
  close.textContent = "×";
  close.setAttribute("aria-label", word("Kapat", "Close"));
  close.addEventListener("click", () => openSheet(null));
  head.append(title, close);
  const body = el("div", "sheet-body");
  body.append(...{ training: trainingRows, clean: boreSheet, map: mapSheet, dope: dopeSheet, computer: computerSheet, dial: dialSheet, setup: setupSheet, air: airSheet, help: helpSheet, pause: pauseSheet, settings: settingsRows }[sheet]());
  box.append(head, body);
  box.setAttribute("aria-label", titles[sheet]);
  box.tabIndex = -1;
  if (!READ_WHILE_SHOOTING.has(sheet)) box.setAttribute("aria-modal", "true");
  return box;
}

/** Cards one reads and shoots beside. The other panels take the keyboard while they are open. */
const READ_WHILE_SHOOTING = new Set<Sheet>(["dope", "computer"]);
/** The control that opened the panel, to go back to. */
let openedBy: string | null = null;
let paintedHash = "";
/** Only a panel or page that has just been opened moves in. Painting it again does not. */
let arrives = false;
function openSheet(next: Sheet): void {
  if (!sheet) openedBy = nameOf(document.activeElement);
  sheet = sheet === next ? null : next;
  arrives = sheet !== null;
  if (aimLocked() && sheet) freeMouse();
  // The hit card lies over the same corner. It comes back with the last-shot key.
  if (sheet) shotUi.hide();
  render();
  const box = document.querySelector<HTMLElement>(".sheet");
  if (box && READ_WHILE_SHOOTING.has(sheet)) box.focus({ preventScroll: true });
  else if (box) {
    if (!box.contains(document.activeElement)) focusFirst(box);
  }
  else if (!focusNamed(openedBy)) (document.activeElement as HTMLElement | null)?.blur();
}

function slider(label: string, min: number, max: number, step: number, value: number, show: (v: number) => string, change: (v: number) => void): HTMLElement {
  const input = document.createElement("input");
  Object.assign(input, { type: "range", min: String(min), max: String(max), step: String(step), value: String(value) });
  const read = document.createElement("output");
  read.textContent = show(value);
  input.addEventListener("input", () => {
    change(Number(input.value));
    read.textContent = show(Number(input.value));
  });
  const row = el("label", "setting-row");
  row.append(document.createTextNode(label), input, read);
  return row;
}

function settingRow(label: string, control: HTMLElement): HTMLElement {
  const row = el("label", "setting-row");
  row.append(document.createTextNode(label), control);
  return row;
}

function boreSheet(): HTMLElement[] {
  return cleanSheet(lang(), barrel.dirty, () => {
    cleanBarrel(barrel);
    state.sinceClean = 0;
    persist();
    if (session) session.message = word("Namlu temiz. İlk bir iki atış başka yere gidebilir. Kuleye dokunma.", "The bore is clean. The first shot or two may print elsewhere. Do not touch the turrets.");
  });
}

/** How the player trains now. Back to free with every new visit to the range. */
const drill = new DrillRun();
/** Wind, turrets and heat at the first shot of the group on the paper, and of the one before. */
interface GroupStart { wind: WindState; elev: number; side: number; riseC: number; shots: number }
let groupStart: GroupStart | null = null;

function trainingRows(): HTMLElement[] {
  const start = groupStart;
  return trainingSheet({
    lang,
    drill: () => drill.kind,
    state: () => drill.says,
    worn: { on: drill.worn, set: (on) => (drill.worn = on) },
    setDrill: (d) => {
      drill.start(d);
      if (d === "cold") [barrel.riseC, barrel.shots] = [0, 0];
      if (session) session.message = drill.opening(lang());
      paintCoach();
    },
    repeat: start && session?.shots.length ? () => {
      wind = { ...start.wind };
      applyDial(rifle, start.elev - rifle.elevClicks, start.side - rifle.windClicks);
      settleTurret(rifle);
      [barrel.riseC, barrel.shots] = [start.riseC, start.shots];
      openSheet(null);
      newGroup();
    } : null,
    clear: () => {
      openSheet(null);
      newGroup();
    },
    toZero: () => {
      applyDial(rifle, -rifle.elevClicks, -rifle.windClicks);
      settleTurret(rifle);
      playClick();
      render();
    },
    cold: coldMean(state.coldShots, gearKey()),
    setups: () => state.setups,
    save: (name) => {
      state.setups = keepSetup(state.setups, setupOf(state, name, { distanceM: session!.distanceM, windMps: wind.speedMps, windClock: wind.clock }));
      persist();
    },
    load: (s) => {
      for (const k of SETUP_KEYS) Object.assign(state, { [k]: s[k] });
      state.lastRange = { mapId: s.mapId, gear: gearKey(), distanceM: s.distanceM, mag: rifle.mag, elevClicks: rifle.elevClicks, windClicks: rifle.windClicks, windMps: s.windMps, windClock: s.windClock };
      sheet = null;
      persist();
      session = null;
      render();
    },
    remove: (s) => {
      state.setups = state.setups.filter((o) => o !== s);
      persist();
    },
    placeName: (s) => `${mapById(s.mapId).name[lang()]}, ${formatRangeM(s.distanceM, state.units)}`,
  });
}

/** The trigger breaks on an empty chamber: nothing flies, the trace is all there is. */
function breakDry(quality: number): void {
  if (!session) return;
  playDryFire();
  const trace = tracer.fire(lastFrame / 1000, airState(), (performance.now() - pressedAt) / 1000);
  const moved = num(wanderMoa(trace), 1, lang());
  const call = faultWords(readTrace(trace)[0], lang());
  session.message = word(`Artı tetikten önceki saniyede ortalama ${moved} MOA gezdi. ${call}`, `In the second before the break the cross wandered ${moved} MOA on average. ${call}`);
  session.detail = quality > 0.8 ? word("Tetik temiz.", "A clean press.") : word("Tetiği daha yavaş ez, sonuna kadar bas, sonra bırak.", "Press slower, all the way, then release.");
  paintCoach();
}

function setupSheet(): HTMLElement[] {
  const out: HTMLElement[] = [];
  const view = btn(word("Tezgâhı göster", "Show the bench"), () => run("view"), "quiet");
  out.push(view, reticleToggle(), tracerToggle());
  if (!session?.stage && !match.on) out.push(switchRow(word("Hedef kamerası", "Target camera"), state.targetCamera, (on) => {
    state.targetCamera = on;
    persist();
    render();
  }));
  if (rifle.profile.reticle === "Hellfire Quadplex") out.push(slider(word("Artı ışığı", "Reticle light"), 0, 100, 1, Math.round(illum * 100), (v) => `%${v}`, (v) => (illum = v / 100)));
  out.push(
    slider(t("eye"), -8, 8, 1, Math.round(eyeOffsetM * 1000), (v) => `${v} mm`, (v) => (eyeOffsetM = v / 1000)),
    slider(word("Göz mesafesi", "Eye relief"), 0, 100, 1, Math.round(eyeRelief * 100), (v) => `%${v}`, (v) => (eyeRelief = v / 100)),
    slider(word("Diyopter", "Diopter"), -2, 2, 0.25, diopter, (v) => num(v, 2, lang()), (v) => (diopter = v)),
    earProSelect(),
    btn(word("Üç kulakla dinle", "Hear it three ways"), () => {
      armRangeAudio();
      compareEars();
    }, "quiet"),
  );
  if (session?.kind !== "sandbox") return out;
  const open = openTarget();
  if (open) out.push(...markerRows());
  out.push(
    ...(open ? [] : [settingRow(word("Bu hattaki hedef", "Target on this lane"), targetSelect())]),
    settingRow(t("groupSize"), groupSizeSelect()),
    ...(open ? [] : [settingRow(t("position"), positionSelect())]),
    supportToggles(),
    settingRow(word("Günün saati", "Time of day"), timeSelect()),
    ...(state.timeOfDay === "midday" && !indoors() ? [settingRow(word("Akşama doğru", "Toward dusk"), duskSelect())] : []),
    ...(state.timeOfDay === "night" ? nightRows() : []),
    slider(word("Barut sıcaklığı", "Powder temperature"), -15, 45, 1, state.powderTempC, tempText, (v) => {
      state.powderTempC = v;
      persist();
    }),
    slider(word("Barutun sıcaklık etkisi (yaklaşık)", "Powder temperature effect (approximate)"), 0, 2, 0.05, state.powderPerC, (v) => word(`1 °C için ${num(v, 2, "tr")} m/s`, `${num(v, 2, "en")} m/s per °C`), (v) => {
      state.powderPerC = v;
      persist();
    }),
    btn(word("Namlunun soğumasını bekle", "Let the barrel cool"), () => {
      barrel.riseC = 0;
      barrel.shots = 0;
      render();
    }, "quiet"),
    btn(word("Namluyu temizle", "Clean the bore"), () => openSheet("clean"), "quiet"),
  );
  return out;
}

const WEATHER: [Weather, string, string][] = [["clear", "Açık", "Clear"], ["overcast", "Kapalı", "Overcast"], ["fog", "Sis", "Fog"], ["rain", "Hafif yağmur", "Light rain"], ["snow", "Kar", "Snow"]];
function weatherRow(): HTMLElement {
  return choiceRow(word("Hava", "Weather"), WEATHER.map(([id, tr, en]): [string, string] => [id, word(tr, en)]), state.weather, (v) => {
    state.weather = v as Weather;
    tuneAudio();
    ranged = null;
    persist();
    syncRange();
    render();
  });
}

const MARKERS: [MarkerStyle, string, string][] = [["diamond", "Dolu", "Filled"], ["outline", "Çizgi", "Outline"], ["off", "Kapalı", "Off"]];
/** Off by default for a shooter who has turned the coach off. */
function markerStyle(): MarkerStyle {
  return state.markers.style ?? (state.guided ? "diamond" : "off");
}

function markerRows(): HTMLElement[] {
  return [
    choiceRow(word("Mesafe işareti", "Range markers"), MARKERS.map(([id, tr, en]): [string, string] => [id, word(tr, en)]), markerStyle(), (v) => {
      state.markers.style = v as MarkerStyle;
      persist();
    }),
    slider(word("İşaret parlaklığı", "Marker brightness"), 0, 100, 5, Math.round(state.markers.light * 100), (v) => word(`%${v}`, `${v}%`), (v) => {
      state.markers.light = v / 100;
      persist();
    }),
  ];
}

/** The valley, the rifle and the load as they are, with one animal somewhere ahead. */
function beginHunt(species: Species): void {
  const target = openTarget();
  if (!world || !target) return;
  sheet = null;
  render();
  const stand = standById(target.stand);
  const heading = headingOf(target) * (Math.PI / 180);
  const { crossMps, headMps } = windComponents(wind);
  startHunt(world, {
    lang: lang(),
    species,
    start: { x: stand.x, z: stand.z },
    wind: { x: Math.cos(heading) * crossMps - Math.sin(heading) * headMps, z: Math.sin(heading) * crossMps + Math.cos(heading) * headMps },
    mag: { min: rifle.profile.magMin, max: rifle.profile.magMax },
    night: hourNow() === "night",
    rounds: 5,
    impact: (rangeM, cross, head) => {
      const at = impactFromZero({ ...solverShot(), windMps: { x: -head, y: 0, z: cross } }, rangeM);
      return { upM: at.yM, rightM: at.zM, timeS: at.timeS };
    },
    shot: (rangeM, timeS, hit) =>
      hit
        ? playThud(rangeM)
        : playShot({
            suppressed: Boolean(rifle.profile.suppressorPoiMoa), blastDb: rifle.profile.blastDb, caliber: rifle.profile.caliber, manualAction: rifle.profile.manualAction,
            distanceM: rangeM, timeOfFlightS: timeS, speedOfSoundMps: speedOfSound(currentAir()), muzzleVelocityMps: rifle.profile.muzzleVelocityMps, impact: "none",
          }),
    empty: () => playMagInsert(),
    down: (clean) => {
      if (clean) state.growth.cleanKills++;
      persist();
    },
    again: () => beginHunt(species),
    done: () => render(),
  });
}

function mapSheet(): HTMLElement[] {
  const target = openTarget();
  if (!target) return [];
  const map = valleyMap({
    lang: lang(),
    stand: target.stand,
    target: target.id,
    label: rangeLabel,
    open: (t) => isOpen(t, rifle.profile),
    pickStand: goToStand,
    pickTarget: (t) => pickTarget(t),
  });
  const stands = el("div", "row");
  for (const stand of STANDS) stands.append(btn(stand.name[lang()], () => goToStand(stand.id), stand.id === target.stand ? "" : "quiet"));
  const note = el("p", "note");
  note.textContent = word("Bir atış yerine ya da hedefe dokun. Mesafeler seçili atış yerinden.", "Tap a firing position or a target. Distances are from the position in use.");
  const scout = btn(word("Araziyi gez", "Scout the land"), () => {
    sheet = null;
    render();
    if (world) bindScout(world, lang(), () => render());
  });
  const hunts = el("div", "row");
  for (const id of ["roe", "stag", "boar"] as const) hunts.append(btn(`${word("Av", "Hunt")}: ${BUILDS[id].name[lang()]}`, () => beginHunt(id), "quiet"));
  return [map, note, stands, scout, hunts];
}

/** Winter air without snow: the same place 22 °C colder. */
function seasonRow(): HTMLElement {
  const cold = (state.air.temperatureC ?? 99) <= 2;
  return choiceRow(word("Mevsim", "Season"), [["summer", word("yaz", "summer")], ["winter", word("kış havası", "winter air")]], cold ? "winter" : "summer", (v) => {
    const { temperatureC: _, ...rest } = state.air;
    state.air = rest;
    if (v === "winter") state.air = { ...rest, temperatureC: Math.min(2, Math.round(currentAir().temperatureC - 22)) };
    persist();
    render();
  });
}

function airSheet(): HTMLElement[] {
  const air = currentAir();
  const map = mapById(state.mapId);
  const facts = el("p", "note");
  const say = () => {
    const now = currentAir();
    facts.textContent = word(
      `Hava yoğunluğu ${num(airDensity(now), 3, "tr")} kg/m³. Yerindeki basınç ${pressureText(now.pressureHpa, "tr")}, hesap bunu kullanır. Deniz seviyesine indirilmiş hâli ${pressureText(seaLevelHpa(now), "tr")}: telefonlar bunu gösterir. İnce ve sıcak havada mermi daha az düşer.`,
      `Air density ${num(airDensity(now), 3, "en")} kg/m³. Station pressure ${pressureText(now.pressureHpa, "en")}, which the solver uses. Corrected to sea level it is ${pressureText(seaLevelHpa(now), "en")}, the figure a phone shows. In thin, warm air the bullet drops less.`,
    );
  };
  say();
  const free = session?.kind === "sandbox";
  const setAir = (change: AirChoice) => {
    state.air = { ...state.air, ...change };
    say();
    persist();
  };
  const clockSay = (v: number) => word(`saat ${v === 0 ? 12 : v}`, `${v === 0 ? 12 : v} o’clock`);
  const blow = [
    slider(t("wind"), 0, 10, 0.5, wind.speedMps, (v) => windText(v, lang()), (v) => (wind.speedMps = v)),
    slider(word("Geldiği yön", "Comes from"), 0, 11, 1, Math.round(wind.clock) % 12, clockSay, (v) => (wind.clock = v || 12)),
  ];
  const own = [
    slider(word("Sıcaklık", "Temperature"), -20, 45, 1, Math.round(air.temperatureC), tempText, (temperatureC) => setAir({ temperatureC })),
    slider(word("Rakım", "Altitude"), 0, 3000, 50, Math.round(air.altitudeM), (v) => `${v} m`, (altitudeM) => setAir({ altitudeM })),
    btn(word("Bu poligonun havasına dön", "Back to this range’s air"), () => {
      state.air = {};
      applyMapWind();
      persist();
      render();
    }, "quiet"),
  ];
  const heading = Math.round(map.headingDeg);
  const note = (tr: string, en: string) => Object.assign(el("p", "note"), { textContent: word(tr, en) });
  const toggle = (label: string, key: "spinDrift" | "coriolis" | "windJump") =>
    switchRow(label, state[key], (on) => {
      state[key] = on;
      persist();
      render();
    });
  return [
    ...(session?.kind === "sandbox" && !indoors() ? [weatherRow()] : []),
    ...(free ? [...(weatherNow() === "snow" || indoors() || map.id === "snow" ? [] : [seasonRow()]), ...(indoors() ? [] : blow), ...own] : []),
    facts,
    toggle(word("Dönme kayması", "Spin drift"), "spinDrift"),
    note("Dönen mermi uçarken yavaşça sağa kayar. 300 m’de birkaç santim, 800 m’de kat kat fazla.", "A spinning bullet slowly walks right. A few centimetres at 300 m, many times that at 800 m."),
    toggle(word("Coriolis (Dünya’nın dönüşü)", "Coriolis (Earth’s turn)"), "coriolis"),
    toggle(word("Yan rüzgârın dikey etkisi", "Crosswind lift"), "windJump"),
    note("Namlu ağzındaki yan rüzgâr vuruşu biraz da yukarı ya da aşağı iter. Sağdan esen kaldırır, soldan esen indirir. Hesap yaklaşıktır.", "Crosswind at the muzzle also moves the hit a little up or down. Wind from the right lifts it, from the left lowers it. The figure is approximate."),
    note(`Mermi havadayken Dünya döner, vuruş biraz kayar. Burada atış yönü ${heading}°. Yalnız uzak mesafede hissedilir.`, `The Earth turns while the bullet flies and the hit moves a little. Here you shoot toward ${heading}°. It only shows at long range.`),
  ];
}

/** Everything the solver needs for the rifle as it is, in the air as it is. */
function solverShot(): ZeroedShot {
  return {
    load: loadFromProfile(rifle.profile),
    sightHeightM: rifle.profile.sightHeightIn * 0.0254,
    zeroRangeM: rifle.zeroDistanceM ?? 100,
    atmosphere: currentAir(),
    zeroAtmosphere: rifle.zeroDistanceM ? state.zeroAir ?? undefined : undefined,
    earth: currentEarth(),
  };
}

/** Where the load in use slows to the speed of sound. */
function reachNote(): HTMLElement {
  const note = el("p", "note");
  const { transonicM, subsonicM } = soundLimits(loadFromProfile(rifle.profile), rifle.profile.sightHeightIn * 0.0254, currentAir());
  note.textContent = subsonicM
    ? word(`Bu mermi ${transonicM} m’den sonra ses hızına yaklaşır ve dağılmaya başlar, ${subsonicM} m’de ses hızının altına iner.`, `Past ${transonicM} m this bullet nears the speed of sound and starts to scatter. At ${subsonicM} m it drops below it.`)
    : word("Bu mermi 3 km boyunca ses üstü kalır.", "This bullet stays supersonic for 3 km.");
  return note;
}

function solveAt(rangeM: number): { up: number; right: number; dropM: number; driftM: number; timeS: number; speedMps: number; fromBoreM: number } {
  const { bulletWeightGr, diameterIn, twistIn, unit, clickValue } = rifle.profile;
  const shot = solverShot();
  const bullet = { weightGr: bulletWeightGr, diameterIn, twistIn, muzzleMps: shot.load.muzzleVelocityMps };
  const blow = windAlong(windNow(), rangeM);
  if (state.windJump) shot.dialElevationRad = windJumpRad(bullet, blow(0).z);
  const slopeRad = ((openTarget()?.slopeDeg ?? 0) * Math.PI) / 180;
  const hit = impactFromZero({ ...shot, slopeRad, windAt: blow }, rangeM);
  const driftM = hit.zM + (state.spinDrift ? spinDriftM(bullet, hit.timeS) : 0);
  const { up, right } = clicksToCentre({ xM: driftM, yM: hit.yM }, unit, clickValue, rangeM);
  const bore = solveZeroAngle(shot.load, shot.sightHeightM, shot.zeroRangeM, shot.zeroAtmosphere ?? shot.atmosphere) + (shot.dialElevationRad ?? 0);
  return { up, right, dropM: hit.yM, driftM, timeS: hit.timeS, speedMps: hit.speedMps, fromBoreM: fromBoreM(hit.yM, shot.sightHeightM, bore, rangeM) };
}

const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");

function dopeSheet(): HTMLElement[] {
  const map = rangeMap();
  const table = document.createElement("table");
  table.className = "sheet-table";
  // Where the distances are for the player to find, the card keeps to round ones.
  const secret = Boolean(map.unposted);
  const now = secret ? undefined : session?.distanceM;
  const place = openTarget();
  const list = secret ? Array.from({ length: 12 }, (_, i) => (i + 1) * 50) : place ? targetsOf(place.stand).filter((t) => isOpen(t, rifle.profile)).map((t) => t.rangeM) : session?.stage ? [...new Set(session.stage.spec.parts.map((p) => p.distanceM))].sort((a, b) => a - b) : map.distancesM.filter((m) => m <= 1000);
  // Every 25 m up to 300 m, where the curve is read closely, then every 100 m.
  const step = state.cardStep;
  const far = Math.max(300, Math.min(1000, Math.max(...list)));
  const steps = step ? Array.from({ length: Math.floor(far / step) }, (_, i) => (i + 1) * step).filter((m) => step !== 25 || m <= 300 || m % 100 === 0) : list;
  const kg = grainsToKg(rifle.profile.bulletWeightGr);
  const more = state.cardFull;
  const rows = steps.map((m) => {
    const s = solveAt(m);
    return `<tr class="${m === now ? "now" : ""}"><th>${rangeLabel(m)}</th><td>${length(s.dropM, state.units, lang())}</td><td>${signed(s.up)}</td><td>${signed(s.right)}</td><td>${num(s.timeS, 2, lang())}</td>${more ? `<td>${num(s.up * rifle.profile.clickValue, 2, lang())}</td><td>${length(s.driftM, state.units, lang())}</td><td>${Math.round(s.speedMps)}</td><td>${Math.round(0.5 * kg * s.speedMps ** 2)}</td>` : ""}</tr>`;
  });
  table.classList.toggle("wide", more);
  table.innerHTML = `<thead><tr><th>${word("Mesafe", "Distance")}</th><th>${word("Düşüş", "Drop")}</th><th>${word("Yükseklik", "Elevation")}</th><th>${word("Yan", "Windage")}</th><th>s</th>${more ? `<th>${rifle.profile.unit}</th><th>${word("Kayma", "Drift")}</th><th>m/s</th><th>J</th>` : ""}</tr></thead><tbody>${rows.join("")}</tbody>`;
  const note = el("p", "note");
  note.textContent = word(
    `Tıklar, ${rangeLabel(rifle.zeroDistanceM ?? 100)} sıfırından sayılır. Düşüş nişan hattına göredir. Artı yukarı ve sağ. Rüzgâr ve hava şu anki değerler.`,
    `Clicks count from the ${rangeLabel(rifle.zeroDistanceM ?? 100)} zero. Drop is from the line of sight. Plus is up and right. Wind and air are the current ones.`,
  );
  const redo = (set: () => void) => {
    set();
    persist();
    render();
  };
  const pickStep = choiceRow(word("Satırlar", "Rows"), [["0", secret ? word("600 m'ye kadar", "up to 600 m") : word("bu poligonun mesafeleri", "distances here")], ["25", word("25 m adım", "every 25 m")], ["50", word("50 m adım", "every 50 m")], ["100", word("100 m adım", "every 100 m")]], String(step), (v) => redo(() => (state.cardStep = Number(v) as typeof state.cardStep)));
  const pickMore = choiceRow(word("Sütunlar", "Columns"), [["", word("kısa", "short")], ["1", word("MOA/MRAD, kayma, hız ve enerji de", "MOA/MRAD, drift, speed and energy too")]], more ? "1" : "", (v) => redo(() => (state.cardFull = Boolean(v))));
  return [pickStep, pickMore, table, note, reachNote(), btn(word("PDF indir", "Download PDF"), downloadDope, "quiet")];
}

function computerSheet(): HTMLElement[] {
  const used = usedRangeM ?? ranged?.shownM ?? (numberedTarget(session?.distanceM ?? 100) ? 100 : Math.round(session?.distanceM ?? 100));
  const input = document.createElement("input");
  Object.assign(input, { type: "number", min: "25", max: "3200", step: "1", value: String(used) });
  const result = el("div", "solve");
  const paint = () => {
    const m = Math.min(3200, Math.max(25, Number(input.value) || 100));
    const s = solveAt(m);
    const trouble = shotProblem(solverShot(), m);
    if (trouble === "zero" || trouble === "reach") {
      result.textContent = trouble === "zero" ? word("Bu mermi seçili sıfır mesafesine ulaşamıyor. Daha yakın bir sıfır seç.", "This bullet cannot reach the chosen zero distance. Pick a nearer zero.") : word("Bu mermi o kadar uzağa gitmiyor.", "This bullet does not fly that far.");
      return;
    }
    const { unit, clickValue } = rifle.profile;
    const miss = { xM: s.driftM, yM: s.dropM };
    const hold = holdover(miss, unit, m);
    const held = `${num(hold.up, 1, lang())} ${unit} ${hold.up >= 0 ? word("yukarı", "up") : word("aşağı", "down")}, ${num(hold.right, 1, lang())} ${hold.right >= 0 ? word("sağa", "right") : word("sola", "left")}`;
    const over = leftover(miss, { up: s.up, right: s.right }, unit, clickValue, m);
    const rest = word(`${length(Math.hypot(over.xM, over.yM), state.units, "tr")}, bir tık ${length(clickSizeM(unit, clickValue, m), state.units, "tr")}`, `${length(Math.hypot(over.xM, over.yM), state.units, "en")}, one click is ${length(clickSizeM(unit, clickValue, m), state.units, "en")}`);
    const cell = (name: string, value: string) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
    const energy = 0.5 * grainsToKg(rifle.profile.bulletWeightGr) * s.speedMps ** 2;
    result.innerHTML = `<p class="solve-main">${dialWords(s.up, s.right, lang()) ?? word("Kuleye dokunma", "Leave the turrets")}</p><dl>
      ${cell(word("Düşüş, nişan hattına göre", "Drop from the line of sight"), length(s.dropM, state.units, lang()))}
      ${cell(word("Düşüş, namlu hattına göre", "Drop from the bore line"), length(s.fromBoreM, state.units, lang()))}
      ${cell(word("Çevirmeden tutuş", "Hold without dialling"), held)}
      ${cell(word("Tam tıktan artan", "Left over after whole clicks"), rest)}
      ${cell(word("Yana kayma", "Drift"), length(s.driftM, state.units, lang()))}
      ${cell(word("Uçuş", "Flight"), `${num(s.timeS, 2, lang())} s`)}
      ${cell(word("Hız", "Speed"), `${bulletText(s.speedMps)}`)}
      ${cell(word("Enerji", "Energy"), `${Math.round(energy)} J`)}</dl>`;
    if (s.speedMps < speedOfSound(currentAir()) * 1.2) result.append(reachNote());
  };
  input.addEventListener("input", () => {
    usedRangeM = Number(input.value) || null;
    paint();
  });
  paint();
  const dial = btn(word("Kuleye uygula", "Dial it"), () => {
    const s = solveAt(Math.max(25, Number(input.value) || 100));
    applyTypedOrDelta(s.up - rifle.elevClicks, s.right - rifle.windClicks);
  });
  const note = el("p", "note");
  note.textContent = word("Tıklar sıfırdan sayılır. Mesafeyi önce ölçersen buraya kendisi gelir.", "Clicks count from zero. Range the target first and the distance fills in by itself.");
  return [settingRow(word("Mesafe (m)", "Distance (m)"), input), result, dial, note, truing(() => Number(input.value) || 0),
    bcTruing({ lang: lang(), units: state.units, shot: solverShot, scope: rifle.profile, apply: (bc) => applyLoadout({ ...state.loadout, ownBc: bc }, false) }),
    comparison({ lang: lang(), units: state.units, shot: solverShot, loads: loadsForRifle(), current: rifle.profile.ammoId }),
    blankNote(), reachNote()];
}

/** The hits know the muzzle velocity better than the box does. */
function truing(rangeOf: () => number): HTMLElement {
  const box = el("details", "truing");
  box.innerHTML = `<summary>${word("Vuruş hesaptan şaşıyor mu?", "Do your hits disagree?")}</summary>`;
  const clicks = document.createElement("input");
  Object.assign(clicks, { type: "number", step: "1", name: "trueClicks", value: String(rifle.elevClicks) });
  const say = el("p", "note");
  say.textContent = word(
    "Uzakta tam ortaya vurduğun yükseklik tıkını yaz. Namlu hızı ona göre düzelir.",
    "Enter the elevation clicks that hit dead centre at this distance. The muzzle velocity is corrected to match.",
  );
  const go = btn(word("Namlu hızını düzelt", "Correct the velocity"), () => {
    const rangeM = rangeOf();
    const { unit, clickValue, muzzleVelocityMps } = rifle.profile;
    const dialElevationRad = dialRadians(unit, clickValue, Number(clicks.value) || 0);
    const found = fitVelocity({ ...solverShot(), dialElevationRad }, rangeM, 0);
    if (!found) {
      say.textContent = word(
        `Bu tıkla makul bir hız çıkmıyor. Sıfırın en az iki katı uzakta dene, mesafeyi ve tık değerini kontrol et. Hız en çok %${VELOCITY_ROOM * 100} oynatılır.`,
        `No believable velocity fits these clicks. Try at least twice the zero distance, and check the distance and click value. The velocity is moved by ${VELOCITY_ROOM * 100}% at most.`,
      );
      return;
    }
    const start = rifle.profile.chronoVelocityMps ?? rifle.profile.boxVelocityMps ?? muzzleVelocityMps;
    applyLoadout({ ...state.loadout, chronoVelocityMps: Math.round((start + found - muzzleVelocityMps) * 10) / 10 }, false);
  }, "quiet");
  box.append(settingRow(word("Ortaya vuran yükseklik tıkı", "Clicks that hit centre"), clicks), go, say);
  return box;
}

let dialFocus: "up" | "right" = "up";
function dialSheet(): HTMLElement[] {
  const shots = shotsOnThisDial();
  return dialDesk({
    lang: lang(),
    units: state.units,
    focus: dialFocus,
    now: () => ({
      up: rifle.elevClicks,
      right: rifle.windClicks,
      unit: rifle.profile.unit,
      clickValue: rifle.profile.clickValue,
      rangeM: session?.distanceM ?? 100,
      group: shots.length && shots.at(-1)?.dial === `${rifle.elevClicks}/${rifle.windClicks}` ? groupCentre(shots) : null,
    }),
    apply: (up, right) => {
      applyTypedOrDelta(up, right);
      openSheet(null);
    },
  });
}

/** Loads this rifle can fire, with the velocity on the box. */
function loadsForRifle(): NamedLoad[] {
  return AMMO_CATALOG.filter((a) => a.caliber === rifle.profile.caliber).map((a) => ({
    id: a.id,
    name: a.name,
    load: { muzzleVelocityMps: a.muzzleVelocityMps, bc: a.bc, dragModel: a.dragModel },
  }));
}

/** How far a centre hold stays on a 20 cm plate without touching the turret. */
function blankNote(): HTMLElement {
  const { zeroM, reachM } = pointBlank(solverShot(), 0.1);
  const note = el("p", "note");
  note.textContent = word(
    `20 cm’lik bir hedefte ${Math.round(zeroM)} m sıfırıyla ${Math.round(reachM)} m’ye kadar kuleye dokunmadan ortaya nişan alabilirsin.`,
    `On a 20 cm target, a ${Math.round(zeroM)} m zero lets you hold centre out to ${Math.round(reachM)} m without touching the turret.`,
  );
  return note;
}

/** What the player sees now, scope and all, without any panel. */
function takePhoto(): void {
  const scene = document.querySelector<HTMLCanvasElement>("#world");
  const glass = document.querySelector<HTMLCanvasElement>("#reticle");
  if (!scene) return;
  const photo = document.createElement("canvas");
  [photo.width, photo.height] = [Math.max(scene.width, glass?.width ?? 0), Math.max(scene.height, glass?.height ?? 0)];
  const ctx = photo.getContext("2d")!;
  for (const layer of [scene, glass]) if (layer?.width) ctx.drawImage(layer, 0, 0, photo.width, photo.height);
  photo.toBlob((png) => png && saveFile(png, `zero-book-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}.png`), "image/png");
}

/** The rifle waits while the player walks round it with a camera. */
function freePhoto(): void {
  if (!world) return;
  openSheet(null);
  document.exitPointerLock?.();
  bindScout(world, lang(), () => render(), takePhoto);
}

function pauseSheet(): HTMLElement[] {
  const leave = (path: string) => () => {
    sheet = null;
    go(path);
  };
  return [
    btn(word("Devam et", "Continue"), () => {
      openSheet(null);
      void lockAim();
    }),
    ...(match.on ? [] : [btn(`${word("Yeni grup", "New group")} (${hint("newGroup")})`, () => {
      openSheet(null);
      newGroup();
    }, "quiet")]),
    ...(session?.kind === "sandbox" && guestDistanceM === null && !match.on ? [btn(word("Antrenman", "Training"), () => openSheet("training"), "quiet")] : []),
    btn(`${word("Tuşlar", "Keys")} (${hint("help")})`, () => openSheet("help"), "quiet"),
    btn(`${word("Panelsiz fotoğraf", "Photo without panels")} (${hint("photo")})`, takePhoto, "quiet"),
    ...(session?.kind === "sandbox" && guestDistanceM === null && !match.on ? [btn(word("Poligon değiştir", "Change range"), () => go("/maps"), "quiet"), btn(word("Serbest kamera", "Free camera"), freePhoto, "quiet")] : []),
    btn(word("Ayarlar", "Settings"), () => openSheet("settings"), "quiet"),
    btn(word("Ana sayfa", "Home"), leave("/"), "quiet"),
  ];
}

function helpSheet(): HTMLElement[] {
  const list = el("dl", "key-list");
  const line = (key: string, what: string) => `<div><dt>${key}</dt><dd>${what}</dd></div>`;
  list.innerHTML =
    line(word("Fare", "Mouse"), word("Nişan. Önce cama tıkla", "Aim. Click the glass first")) +
    line(word("Tekerlek", "Wheel"), "Zoom") +
    line(word("Sağ tuş", "Right button"), word("Dürbüne gir, çık", "Scope in, out")) +
    CONTROLS.map((c) => line(hint(c.id), c[lang()])).join("") +
    (inHand ? PAD_EXTRA.map(([tr, en, xbox, ps]) => line(inHand === "xbox" ? xbox : ps, word(tr, en))).join("") : "") +
    line("Esc", word("Fareyi bırak, paneli kapat", "Free the mouse, close the panel"));
  const own = btn(word("Tuşları değiştir", "Change keys"), () => openSheet("settings"), "quiet");
  return [list, own];
}

function rangeTarget(): void {
  if (!session) return;
  const target = openTarget();
  if (target) {
    const back = laserReading(target.rangeM, state.instrumentTier, weatherNow(), activeTarget().kind === "steel", Math.random(), Math.random() * 2 - 1, rangefinder(state.loadout));
    session.message = !back
      ? word("Lazer cevap almadı. Hedef cihazın menzili dışında ya da hava kapalı.", "The laser got no answer. The target is out of its range, or the air is too thick.")
      : back.mist
        ? word("Bu okuma çok kısa olabilir: ışın sisten ya da damladan dönmüş olabilir. Bir daha ölç.", "This reading may be far too short: mist or rain can send the beam back. Range it again.")
        : session.message;
    if (!back) {
      ranged = null;
      paintCoach();
      return;
    }
    ranged = { shownM: back.shownM, bandM: back.bandM };
  } else ranged = rangeReading(session.distanceM, state.instrumentTier, rangefinder(state.loadout));
  usedRangeM = ranged.shownM;
  playMagRing();
  render();
}

function reload(): void {
  // Only a stage or a match counts the seconds. In practice the next magazine is simply there.
  const counted = Boolean(session?.stage) || match.on;
  if (!startReload(magazine, performance.now(), counted ? undefined : 0)) return;
  if (!counted) return playMagInsert();
  playMagRelease();
  window.setTimeout(playMagInsert, 700);
  world?.startReload();
}

/** One action, whether it came from a key, a round button or a gamepad. */
function run(action: Action): void {
  // Every other tool needs the eye back at the rifle.
  if (spotting.on && action !== "spotting" && action !== "photo") toggleSpotting();
  const step = (dElev: number, dWind: number) => applyTypedOrDelta(dElev, dWind);
  switch (action) {
    case "reload": return reload();
    case "scope": toggleScope(); return render();
    case "view": cycleView(); return render();
    case "elevUp": return step(1, 0);
    case "elevDown": return step(-1, 0);
    case "windRight": return step(0, 1);
    case "windLeft": return step(0, -1);
    case "toZero": return rifle.elevClicks || rifle.windClicks ? step(-rifle.elevClicks, -rifle.windClicks) : undefined;
    case "dialElev": case "dialWind": {
      const axis = action === "dialWind" ? "right" : "up";
      if (sheet === "dial" && dialFocus !== axis) sheet = null;
      dialFocus = axis;
      return dialBlocked() ? step(0, 0) : openSheet("dial");
    }
    case "range": return rangeTarget();
    case "spotting": return toggleSpotting();
    case "map": return openTarget() ? openSheet("map") : undefined;
    case "dope": case "computer": case "setup": case "help": return openSheet(action);
    case "newGroup": return newGroup();
    case "lastShot": return shotUi.reopen();
    case "enlarge": return shotUi.enlarge();
    case "watch": return shotUi.watching ? shotUi.close() : shotUi.watch();
    case "coach":
      coachCollapsed = !coachCollapsed;
      if (session?.kind === "sandbox") state.coachOpen = !coachCollapsed;
      persist();
      return render();
    case "photo": return takePhoto();
    case "hide": hudHidden = !hudHidden; return render();
    default: return;
  }
}

const pairHost = { lang, go, render, clear: () => (session?.kind === "sandbox" ? newGroup() : render()), groupSize: () => state.groupSize };

function newGroup(): void {
  if (session?.kind !== "sandbox" || match.on) return;
  if (!calmNow(state.access, lessMotion.matches)) world?.changeSheet();
  session.prevShots = session.shots.slice();
  session.shots = [];
  session.marker = null;
  session.measuring = false;
  session.message = lang() === "tr" ? "Yeni grup. Mesafe, hedef ve rüzgâr senin." : "New group. Distance, target and wind are yours.";
  session.detail = t("unlimited");
  shotUi.reset();
  render();
}

function guidedHud(): HTMLElement {
  const box = el("div", "hud");
  box.id = "hud";
  box.innerHTML = `<div>${t("breath")} <span id="breath-label"></span></div><div class="meter" id="breath-meter"><span></span></div><div>${t("pulse")}</div><div class="meter" id="pulse-meter"><span></span></div><div>${t("trigger")}</div><div class="meter" id="trigger-meter"><span></span></div>`;
  return box;
}

function directionDrill(): HTMLElement {
  const box = el("div", "quiz");
  const prompt = el("p", "note");
  if (dirAnswered === 0) {
    prompt.textContent = lang() === "tr" ? "Grup alçak. Hangi yöne çevirirsin?" : "The group is low. Which way do you turn?";
    box.append(prompt, btn(word("YUKARI", "UP"), () => answerDirection("up")), btn(word("AŞAĞI", "DOWN"), () => answerDirection("down"), "quiet"));
  } else if (dirAnswered === 1) {
    prompt.textContent = lang() === "tr" ? "Grup sağda. Hangi yöne çevirirsin?" : "The group is on the right. Which way do you turn?";
    box.append(prompt, btn("R", () => answerDirection("r"), "quiet"), btn(lang() === "tr" ? "Sola" : "Left", () => answerDirection("left")));
  } else {
    prompt.textContent = lang() === "tr" ? "İki yön de doğru. Ok, vuruşun gideceği yönü söyler." : "Both directions are right. The arrow says where the hit will move.";
    box.append(prompt);
  }
  return box;
}

function answerDirection(ans: string): void {
  if (!session) return;
  if (dirAnswered === 0 && ans === "up") {
    dirAnswered = 1;
    session.detail = lang() === "tr" ? "Doğru. Alçak vuruşta yukarı çevrilir." : "Right. A low hit needs UP.";
  } else if (dirAnswered === 1 && ans === "left") {
    dirAnswered = 2;
    session.detail = lang() === "tr" ? "Doğru. Sağdaki vuruş için R’nin tersine, sola." : "Right. A hit on the right needs left, the opposite of R.";
  } else {
    session.detail = lang() === "tr" ? "Ok, vuruşun gideceği yönü söyler. Alçaksa yukarı, sağdaysa sola." : "The arrow says where the hit will move. Low needs UP. Right needs left.";
  }
  render();
}

function focalPlanePanel(): HTMLElement {
  const box = el("div", "focal-pair");
  for (const side of ["sfp", "ffp"] as const) {
    const cell = el("div", "focal-cell");
    const label = document.createElement("p");
    label.textContent =
      side === "sfp"
        ? lang() === "tr"
          ? "Whiskey3 · ikinci düzlem"
          : "Whiskey3 · second focal plane"
        : lang() === "tr"
          ? "Birinci düzlem"
          : "First focal plane";
    const canvas = document.createElement("canvas");
    canvas.className = "diagram";
    canvas.dataset.focal = side;
    cell.append(label, canvas);
    box.append(cell);
  }
  return box;
}

function paintFocalLesson(): void {
  if (session?.lessonId !== "focal-plane") return;
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-focal]")) {
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    const w = canvas.clientWidth || 240;
    const h = canvas.clientHeight || 120;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#d7e0c8";
    ctx.fillRect(0, 0, w, h);
    const mag = rifle.mag;
    const paper = 28 * (mag / 4);
    ctx.fillStyle = "#f7f1e4";
    ctx.fillRect(w / 2 - paper / 2, h / 2 - paper / 2, paper, paper);
    const ffp = canvas.dataset.focal === "ffp";
    const pxPerM = paper / 0.26;
    paintReticle(ctx, w / 2, h / 2, Math.min(w, h) * 0.42, "BDC-1 Quadplex", 0, {
      focalPlane: ffp ? "FFP" : "SFP",
      mag,
      magMax: 7,
      magTrue: 7,
      pxPerM,
      distanceM: 100,
      illuminated: false,
      illum: 0,
    });
  }
}

function travelReadout(): HTMLElement {
  const box = el("div", "note");
  const max = halfTravelClicks(rifle.profile.clickValue, rifle.profile.travelMoa ?? 90);
  const extra = Math.round((rifle.profile.baseCantMoa ?? 0) / rifle.profile.clickValue);
  const upLeft = max + extra - rifle.elevClicks;
  const need = impactFromZero(
    { load: loadFromProfile(rifle.profile), sightHeightM: rifle.profile.sightHeightIn * 0.0254, zeroRangeM: 100 },
    300,
  );
  const needMoa = offsetToMoa(-need.yM, 300);
  box.textContent =
    lang() === "tr"
      ? `100 m sıfırdan 300 m için yaklaşık ${needMoa.toFixed(1)} MOA yukarı gerekir. Kalan yukarı yol: ${upLeft} tık. 20 MOA taban yukarı yolu uzatır.`
      : `From a 100 m zero, 300 m needs about ${needMoa.toFixed(1)} MOA up. Up travel left: ${upLeft} clicks. A 20 MOA base leaves more upward travel.`;
  const wrap = el("div", "travel-readout");
  wrap.append(box);
  wrap.append(
    btn(lang() === "tr" ? "20 MOA taban tak" : "Fit a 20 MOA base", () => {
      rifle.profile = profileFromLoadout({ ...state.loadout, mountId: "mount-20moa" });
      saveMechanicalZero(rifle, 100);
      if (session) {
        session.distanceM = 300;
        session.shots = [];
        session.message =
          lang() === "tr"
            ? "20 MOA taban takıldı. Sıfır silindi, 100 m’de yeniden sıfırlandı. Şimdi 300 m için yukarı yol kaldı."
            : "The 20 MOA base is on. The old zero was cleared and reset at 100 m. Up travel remains for 300 m.";
      }
      render();
    }, "quiet"),
  );
  return wrap;
}

function answerQuiz(ans: string): void {
  if (!session) return;
  if (ans === "up") {
    session.detail = t("dialUpYes");
    completeLesson("scope");
  } else session.detail = t("dialDownNo");
  render();
}

function turretStoryPanel(): HTMLElement {
  const box = el("div", "turret-story");
  const step = session?.step ?? 0;
  const cap = el("p", "note");
  cap.textContent = capLine();
  box.append(cap);
  if (step === 1) {
    box.append(btn(lang() === "tr" ? "Kuleyi sonuna kadar çevir" : "Turn the turret to the stop", () => {
      applyDial(rifle, elevStop() - rifle.elevClicks, 0);
      if (session) {
        session.step = 2;
        session.message = coachLine("turret-turns", 2, lang());
        session.detail = lessonDetail("turret-turns", 2);
      }
      render();
    }));
  }
  if (step === 2) {
    box.append(btn(lang() === "tr" ? "Gördüğün ilk 0’a dön" : "Turn back to the first 0", () => {
      applyDial(rifle, storyFirstZero() - rifle.elevClicks, 0);
      settleTurret(rifle);
      if (session) {
        session.step = 3;
        session.shots = [];
        session.message = coachLine("turret-turns", 3, lang());
        session.detail = lessonDetail("turret-turns", 3);
      }
      render();
    }));
  }
  if (step >= 4) {
    const canvas = document.createElement("canvas");
    canvas.className = "cutaway";
    canvas.id = "turret-cut";
    box.append(canvas);
  }
  if (step === 5) {
    box.append(btn(lang() === "tr" ? "Son durağa dön" : "Return to the end stop", () => {
      applyDial(rifle, elevStop() - rifle.elevClicks, 0);
      render();
    }, "quiet"));
  }
  if (step >= 7) box.append(turretNotebookCard());
  return box;
}

function turretNotebookCard(): HTMLElement {
  const card = el("article", "card");
  const per = clicksPerRev(rifle.profile.clickValue, rifle.profile.moaPerRev ?? 12);
  const known = turnsAndClicksFromStop(0, elevStop(), per);
  const title = document.createElement("h3");
  title.textContent = lang() === "tr" ? "Kule defteri" : "Turret notebook";
  const help = document.createElement("p");
  help.textContent =
    lang() === "tr"
      ? `Bu tezgahta 50 m sıfır, alt duraktan ${known.turns} tur + ${known.clicks} tık uzakta. Kendi tüfeğin için sayıyı sen yaz.`
      : `On this bench the 50 m zero is ${known.turns} turns + ${known.clicks} clicks from the down stop. Write the number for your own rifle.`;
  const turns = document.createElement("input");
  turns.type = "number";
  turns.min = "0";
  turns.value = String(state.turretNotebook?.turns ?? known.turns);
  const clicks = document.createElement("input");
  clicks.type = "number";
  clicks.min = "0";
  clicks.value = String(state.turretNotebook?.clicks ?? known.clicks);
  const note = document.createElement("input");
  note.value = state.turretNotebook?.note ?? "";
  note.placeholder = lang() === "tr" ? "Tüfek ve sıfır notu" : "Rifle and zero note";
  card.append(
    title,
    help,
    labeled(lang() === "tr" ? "Duraktan tur" : "Turns from the stop", turns),
    labeled(lang() === "tr" ? "Artı tık" : "Plus clicks", clicks),
    labeled(lang() === "tr" ? "Not" : "Note", note),
    btn(lang() === "tr" ? "Deftere yaz" : "Write it down", () => {
      state.turretNotebook = {
        turns: Number(turns.value) || 0,
        clicks: Number(clicks.value) || 0,
        stop: "down",
        zeroM: 50,
        note: note.value,
      };
      persist();
      render();
    }),
  );
  return card;
}

function onLessonContinue(): void {
  if (!session?.lessonId) return;
  if (session.review) {
    go(session.lessonId === "confirm" ? "/dope" : "/academy");
    return;
  }
  const id = session.lessonId;
  if (id === "turret-turns") {
    if (session.step === 0) {
      session.step = 1;
      session.message = coachLine(id, 1, lang());
      session.detail = lessonDetail(id, 1);
      render();
      return;
    }
    if (session.step === 3 && session.shots.length >= 1) {
      session.step = 4;
      session.message = coachLine(id, 4, lang());
      session.detail = lessonDetail(id, 4);
      render();
      return;
    }
    if (session.step === 4) {
      session.step = 5;
      session.shots = [];
      session.message = coachLine(id, 5, lang());
      session.detail = lessonDetail(id, 5);
      render();
      return;
    }
    if (session.step === 5 && rifle.elevClicks === 0) {
      session.step = 6;
      session.shots = [];
      session.message = coachLine(id, 6, lang());
      session.detail = lessonDetail(id, 6);
      render();
      return;
    }
    if (session.step === 5) {
      session.message = lang() === "tr" ? "Henüz gerçek sıfırda değilsin. Duraktan turları say." : "You are not on the true zero yet. Count the turns from the stop.";
      render();
      return;
    }
    if (session.step === 6 && session.shots.length >= 3) {
      session.step = 7;
      session.message = coachLine(id, 7, lang());
      session.detail = lessonDetail(id, 7);
      render();
      return;
    }
    if (session.step >= 7) {
      completeLesson(id);
      render();
      return;
    }
    session.message = lang() === "tr" ? "Önce bu adımdaki işi yap." : "Do this step first.";
    render();
    return;
  }
  if (id === "turret-dir") {
    if (dirAnswered < 2) {
      session.message = lang() === "tr" ? "Önce iki soruyu cevapla." : "Answer both questions first.";
      render();
      return;
    }
    completeLesson(id);
    render();
    return;
  }
  if (id === "cold-confirm") {
    if (session.shots.length < 3) {
      session.message = lang() === "tr" ? "Soğuk namludan sonra üç atışlık grup at. Tek atışı kovalama." : "After the cold bore, fire a three-shot group. Do not chase one shot.";
      render();
      return;
    }
    completeLesson(id);
    render();
    return;
  }
  if (id === "reindex" || id === "powder-temp" || id === "npa" || id === "mirage" || id === "fouling" || id === "ammo-lot" || id === "loose-mount" || id === "zero-stop" || id === "witness" || id === "travel" || id === "focal-plane") {
    const last = coachLine(id, 99, lang());
    const here = coachLine(id, session.step, lang());
    if (here !== last || session.step < 1) {
      session.step += 1;
      if (id === "loose-mount" && session.step === 2) looseMount = false;
      if (id === "npa" && session.step === 1) {
        eyesShut = false;
        baseCantDeg = 0;
        rifle.cantDeg = aim.cantDeg;
        eyeOffsetM = 0;
      }
      session.message = coachLine(id, session.step, lang());
      session.detail = lessonDetail(id, session.step);
      render();
      return;
    }
    completeLesson(id);
    render();
    return;
  }
  if (id === "safety" && session.step < 2) {
    session.step += 1;
    session.message = coachLine(id, session.step, lang());
    render();
    return;
  }
  if (id === "safety" && session.step === 2) {
    completeLesson(id);
    render();
    return;
  }
  if ((id === "scope" && session.step < 5) || (id === "wind" && session.step < 2) || (id === "mount" && session.step === 0) || (id === "bipod" && session.step < 2 && session.shots.length === 0)) {
    session.step += 1;
    if (id === "scope" && session.step === 3) {
      session.distanceM = 50;
      eyeOffsetM = 0.006;
    }
    if (id === "scope" && session.step === 4) {
      session.distanceM = 200;
      eyeOffsetM = 0.006;
    }
    session.message = coachLine(id, session.step, lang());
    session.detail = lessonDetail(id, session.step);
    render();
    return;
  }
  if (id === "bore" && session.shots.length >= 1) {
    completeLesson(id);
    render();
    return;
  }
  if (id === "groups" && session.shots.length >= 5) {
    completeLesson(id);
    render();
    return;
  }
  if (id === "measure" || (id === "clicks" && session.step === 0)) {
    if (session.shots.length < 3) {
      session.message = t("needGroup");
      render();
      return;
    }
    if (id === "clicks") {
      session.detail = lessonDetail(id, 0);
      render();
      return;
    }
    if (session.marker) {
      const truth = groupCentre(session.shots);
      const err = Math.hypot(session.marker.xM - truth.xM, session.marker.yM - truth.yM);
      if (err < 0.02) {
        completeLesson(id);
        session.detail = currentGroupLine();
      } else session.message = t("markerOff");
      render();
      return;
    }
  }
  if (id === "fifty-hundred" && session.step === 1 && session.shots.length < 3) {
    session.message = t("needGroup");
    render();
    return;
  }
  if (id === "fifty-hundred" && session.step === 0) {
    session.step = 1;
    session.distanceM = 100;
    session.shots = [];
    saveMechanicalZero(rifle, 50);
    rifle.parallaxM = rifle.profile.parallaxFixedM ?? 100;
    session.message = coachLine(id, 1, lang());
    session.detail = lessonDetail(id, 1);
    render();
    return;
  }
  if (id === "confirm" && session.step === 1) {
    saveMechanicalZero(rifle, 100);
    session.step = 2;
    session.message = coachLine(id, 2, lang());
    render();
    return;
  }
  if (id === "suppressor" && session.step === 0) {
    if (!rifle.profile.suppressorPoiMoa) {
      session.message = lang() === "tr" ? "Önce S44’ü tak." : "Mount the S44 first.";
      render();
      return;
    }
    session.step = 1;
    session.shots = [];
    session.message = coachLine(id, 1, lang());
    render();
    return;
  }
  if (id === "suppressor" && session.step === 2) {
    saveMechanicalZero(rifle, session.distanceM);
    completeLesson(id);
    render();
    return;
  }
  if (id === "confirm" && session.step === 2) {
    session.notes = session.notes || (lang() === "tr" ? "Sıfır doğrulandı, kapaklar sıfırlandı." : "Confirmed zero, caps reset.");
    saveZero();
    completeLesson(id);
    render();
    return;
  }
  if (state.lessonsDone.includes(id)) {
    session.review = true;
    render();
  }
}

function clockHour(xM: number, yM: number): number {
  const deg = (Math.atan2(xM, yM) * 180) / Math.PI;
  const hour = Math.round(((deg + 360) % 360) / 30);
  return hour === 0 ? 12 : hour;
}

/** The current face for the group card, drawn once. */
let cardFace: { kind: TargetId; canvas: HTMLCanvasElement } | null = null;

function drawGroup(canvas: HTMLCanvasElement, shots: Shot[], prev: Shot[]): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, w, h);
  const paper = paperSize();
  const span = Math.max(paper.w, paper.h);
  const kind = activeTarget().id;
  if (cardFace?.kind !== kind) cardFace = { kind, canvas: paperCanvas(kind) };
  ctx.globalAlpha = 0.75;
  ctx.drawImage(cardFace.canvas, w / 2 - (paper.w / span / 2) * w, h / 2 - (paper.h / span / 2) * h, (paper.w / span) * w, (paper.h / span) * h);
  ctx.globalAlpha = 1;
  const plot = (list: { xM: number; yM: number }[], color: string, fill: boolean) => {
    for (const shot of list) {
      const x = w / 2 + (shot.xM / span) * w;
      const y = h / 2 - (shot.yM / span) * h;
      ctx.beginPath();
      ctx.arc(x, y, fill ? 4 : 3, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      if (fill) ctx.fill();
      else ctx.stroke();
    }
  };
  const inks = groupInks(state.access.vision);
  const best = session && bestSame(state.growth.groups, kitLine(), session.distanceM);
  if (best) plot(best.holes!.map(([x, y]) => ({ xM: x / 100, yM: y / 100 })), inks.best, false);
  plot(prev, inks.before, false);
  plot(shots, inks.now, true);
  if (shots.length) {
    const c = groupCentre(shots);
    const x = w / 2 + (c.xM / span) * w;
    const y = h / 2 - (c.yM / span) * h;
    ctx.strokeStyle = "#1f4e79";
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.lineTo(x + 7, y);
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x, y + 7);
    ctx.stroke();
  }
}

const loadLine = (): string => `${rifle.profile.caliber} ${rifle.profile.bulletWeightGr} gr`;

function kitLine(): string {
  return `${rifle.profile.name} · ${loadLine()}`;
}

/** The group with its numbers as one picture. */
async function saveGroupPicture(): Promise<void> {
  if (!session?.shots.length) return;
  const { shots, distanceM } = session;
  const size = groupStats(shots);
  const off = shots.filter((s) => !onFace(activeTarget(), s.xM, s.yM)).length;
  const both = (m: number) => `${formatLengthM(m, state.units)} · ${num(offsetToMoa(m, distanceM), 2, lang())} MOA`;
  const rows: [string, string][] = [[word("Mesafe", "Distance"), rangeLabel(distanceM)], [word("Atış", "Shots"), `${shots.length}${off ? word(` · ${off} tanesi kâğıt dışı`, ` · ${off} off the paper`) : ""}`]];
  if (shots.length > 1) rows.push([word("Grup açıklığı", "Group size"), both(size.spreadM)], [word("Ortalama yarıçap", "Mean radius"), both(size.radiusM)]);
  if (size.sdXM !== null && size.sdYM !== null) rows.push([word("Sapma, yatay / dikey", "Deviation, across / up"), `${formatLengthM(size.sdXM, state.units)} / ${formatLengthM(size.sdYM, state.units)}`]);
  rows.push([word("Tüfek", "Rifle"), rifle.profile.name], [word("Mermi", "Load"), loadLine()]);
  await document.fonts.load('700 56px "Source Sans 3"', "ğışŞ");
  const sheet = paintGroupSheet({
    target: activeTarget(), holeRadiusM: (rifle.profile.diameterIn * 0.0254) / 2, shots, centre: groupCentre(shots), title: rangeMap().name[lang()], rows,
    foot: `Zero Book · ${new Date().toLocaleDateString(lang() === "tr" ? "tr-TR" : "en-GB")}`,
  });
  sheet.toBlob((blob) => blob && saveFile(blob, "zero-book-group.png"), "image/png");
}

function groupCard(): HTMLElement {
  const box = el("article", "group-card");
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 220;
  canvas.className = "group-plot";
  drawGroup(canvas, session?.shots ?? [], []);
  const last = session?.shots.at(-1);
  const size = session && session.shots.length ? extremeSpreadM(session.shots) : 0;
  const moa = session && session.shots.length ? offsetToMoa(size, session.distanceM) : 0;
  const centre = session && session.shots.length ? groupCentre(session.shots) : null;
  box.append(canvas);
  const text = document.createElement("p");
  text.textContent = last
    ? `${t("closeup")}: ${formatLengthM(last.yM, state.units)} / ${formatLengthM(last.xM, state.units)}`
    : t("groupCard");
  box.append(text);
  if (session && session.shots.length >= 2 && centre) {
    const line = document.createElement("p");
    line.textContent = `${formatLengthM(size, state.units)} · ${num(moa, 2, lang())} MOA${moa < 1 ? " · sub-MOA" : ""} · ${clockHour(centre.xM, centre.yM)}`;
    box.append(line);
    const more = groupStats(session.shots);
    const parts = [word(`Ortalama yarıçap ${formatLengthM(more.radiusM, state.units)}`, `Mean radius ${formatLengthM(more.radiusM, state.units)}`)];
    if (more.sdXM !== null && more.sdYM !== null) parts.push(word(`sapma yatay ${formatLengthM(more.sdXM, state.units)}, dikey ${formatLengthM(more.sdYM, state.units)}`, `deviation across ${formatLengthM(more.sdXM, state.units)}, up ${formatLengthM(more.sdYM, state.units)}`));
    box.append(Object.assign(el("p", "muted group-stats"), { textContent: parts.join(", ") }));
    const v = chrono(session.shots.flatMap((s) => s.speedMps ?? []));
    if (v) {
      const speed = document.createElement("p");
      speed.className = "muted";
      speed.textContent = word(`Kronograf: ort. ${Math.round(v.mean)} m/s, SD ${num(v.sd, 1, "tr")}, ES ${Math.round(v.es)}`, `Chronograph: mean ${Math.round(v.mean)} m/s, SD ${num(v.sd, 1, "en")}, ES ${Math.round(v.es)}`);
      box.append(speed);
    }
  }
  if (session && session.prevShots.length > 1 && session.shots.length > 1) {
    // Same face, same scale, side by side: the eye compares places, not two sets of holes on one sheet.
    const pair = el("div", "group-pair");
    for (const [name, shots] of [[word("Önceki grup", "Previous group"), session.prevShots], [word("Bu grup", "This group"), session.shots]] as const) {
      const figure = document.createElement("figure");
      const canvas = Object.assign(document.createElement("canvas"), { width: 220, height: 220, className: "group-plot" });
      drawGroup(canvas, shots, []);
      const size = shots.length > 1 ? extremeSpreadM(shots) : null;
      const cap = document.createElement("figcaption");
      cap.textContent = `${name} · ${size === null ? word(`${shots.length} atış`, `${shots.length} shot${shots.length === 1 ? "" : "s"}`) : `${formatLengthM(size, state.units)} · ${num(offsetToMoa(size, session.distanceM), 2, lang())} MOA`}`;
      figure.append(canvas, cap);
      pair.append(figure);
    }
    box.append(pair);
  }
  const best = session && bestSame(state.growth.groups, kitLine(), session.distanceM);
  if (best) {
    const ghost = document.createElement("p");
    ghost.className = "muted";
    ghost.textContent =
      lang() === "tr"
        ? `Bu takımla bu mesafede en iyi grubun: ${num(best.spreadMoa, 2, "tr")} MOA (boş halkalar)`
        : `Your best with this kit at this distance: ${num(best.spreadMoa, 2, "en")} MOA (open rings)`;
    box.append(ghost);
  }
  box.append(
    btn(lang() === "tr" ? "Grubu resim kaydet" : "Save group picture", () => void saveGroupPicture(), "quiet"),
  );
  return box;
}

function reviewCard(): HTMLElement {
  const box = el("article", "review-card");
  const title = document.createElement("h3");
  title.textContent = t("progress");
  box.append(title);
  for (const note of analyzeGroup(session?.shots.length ? session.shots : session?.prevShots ?? [])) {
    const p = document.createElement("p");
    p.textContent = note[lang()];
    box.append(p);
  }
  const air = breathDebrief(session?.shots.length ? session.shots : session?.prevShots ?? [], lang());
  if (air) box.append(Object.assign(document.createElement("p"), { textContent: air }));
  const done = document.createElement("p");
  done.className = "muted";
  done.textContent = `${state.lessonsDone.length} / ${LESSONS.length}`;
  box.append(done);
  return box;
}

function paintHitCard(): void {
  const line = document.querySelector("#hit-line");
  if (line && session) line.textContent = session.lastHit;
}

function measureReadout(): HTMLElement {
  const box = el("div", "note ok");
  if (!session?.marker || !session.shots.length) {
    box.textContent = lang() === "tr" ? "Mavi artıyı grup merkezine sürükle." : "Drag the blue cross to the group centre.";
    return box;
  }
  const rangeM = session.distanceM;
  const ang =
    rifle.profile.unit === "MOA"
      ? `${offsetToMoa(session.marker.yM, rangeM).toFixed(2)} MOA / ${offsetToMoa(session.marker.xM, rangeM).toFixed(2)} MOA`
      : `${offsetToMrad(session.marker.yM, rangeM).toFixed(2)} MRAD / ${offsetToMrad(session.marker.xM, rangeM).toFixed(2)} MRAD`;
  box.textContent = `${formatLengthM(session.marker.yM, state.units)} · ${formatLengthM(session.marker.xM, state.units)} · ${ang} · ${formatLengthM(extremeSpreadM(session.shots), state.units)}`;
  return box;
}

function turretPanel(): HTMLElement {
  const panel = el("div", "turret");
  const dial = (name: string, axis: "elev" | "wind") => {
    const cell = el("div", "turret-dial");
    const h3 = document.createElement("h3");
    h3.textContent = name;
    cell.append(h3, drum(axis));
    return cell;
  };
  panel.append(dial(lang() === "tr" ? "Yükseklik" : "Elevation", "elev"), dial(lang() === "tr" ? "Yan" : "Windage", "wind"));
  const box = el("div", `turret-rest${turretOpen ? " open" : ""}`);
  // Only shown on narrow screens, where the panel would otherwise cover the glass.
  const fold = btn("", () => {
    turretOpen = !turretOpen;
    face.pin(turretOpen);
    if (turretOpen) showFace();
    box.classList.toggle("open", turretOpen);
    nameFold();
  }, "quiet");
  const nameFold = () => {
    fold.textContent = lang() === "tr" ? (turretOpen ? "Kule notunu kapat" : "Kule notu") : turretOpen ? "Hide turret note" : "Turret note";
    fold.setAttribute("aria-expanded", String(turretOpen));
  };
  nameFold();
  fold.classList.add("turret-fold");
  panel.append(fold, box);
  const meta = el("p", "muted");
  const clickCm = clickTravelAtRange({ unit: rifle.profile.unit, clickValue: rifle.profile.clickValue }, 100, state.units);
  meta.textContent =
    lang() === "tr"
      ? `1 tık · 100 m · ${clickCm}`
      : `1 click · 100 m · ${clickCm}`;
  box.append(
    btn(t("undo"), () => {
      undoDial(rifle);
      refreshTurretReadouts();
    }, "quiet"),
  );
  const moreTurret = document.createElement("details");
  moreTurret.className = "coach-drawer";
  const moreTurretTitle = document.createElement("summary");
  moreTurretTitle.textContent = lang() === "tr" ? "Kule notu" : "Turret note";
  moreTurret.append(moreTurretTitle, meta);
  const cap = el("p", "note");
  cap.textContent = capLine();
  moreTurret.append(cap);
  box.append(...capRows());
  moreTurret.append(
    btn(lang() === "tr" ? "Tık nedir?" : "What is a click?", () => {
      cap.textContent =
        lang() === "tr"
          ? "Bir tık, düğmenin bir çıt sesidir. Bu dürbünde bir tık 100 m’de yaklaşık 1,5 cm, 50 m’de yaklaşık 0,7 cm yürür."
          : "A click is one notch of the knob. On this scope one click moves about 1.5 cm at 100 m and about 0.7 cm at 50 m.";
    }, "quiet"),
  );
  box.append(moreTurret);
  if (session?.lessonId === "wind") {
    box.append(slider(t("wind"), 0, 8, 0.5, wind.speedMps, (v) => windText(v, lang()), (v) => {
      wind.speedMps = v;
      syncRange();
    }));
  }
  return panel;
}

function drum(axis: "elev" | "wind"): HTMLElement {
  const wrap = el("div", "drum");
  const minus = document.createElement("button");
  minus.type = "button";
  minus.textContent = "−";
  const plus = document.createElement("button");
  plus.type = "button";
  plus.textContent = "+";
  const read = document.createElement("button");
  read.type = "button";
  read.className = "readout";
  const value = axis === "elev" ? rifle.elevClicks : rifle.windClicks;
  read.textContent = axis === "elev" ? dialReadout(value, word("yukarı", "up"), word("aşağı", "down")) : dialReadout(value, word("sağ", "right"), word("sol", "left"));
  const step = axis === "elev" ? (d: number) => applyTypedOrDelta(d, 0) : (d: number) => applyTypedOrDelta(0, d);
  bindHold(minus, () => step(-1));
  bindHold(plus, () => step(1));
  read.addEventListener("click", () => {
    run(axis === "elev" ? "dialElev" : "dialWind");
  });
  read.title = `${word("Sayıyla yaz", "Type a number")} (${keyName(keyFor(axis === "elev" ? "dialElev" : "dialWind", state.keys), lang())})`;
  wrap.append(minus, read, plus);
  return wrap;
}

function bindHold(button: HTMLButtonElement, fn: () => void): void {
  const start = () => {
    stop();
    fn();
    // One click a press. Held for longer it starts to run, and runs faster.
    let wait = 400;
    const again = () => {
      fn();
      wait = wait === 400 ? 140 : Math.max(35, wait * 0.93);
      holdTimer = window.setTimeout(again, wait);
    };
    holdTimer = window.setTimeout(again, wait);
  };
  const stop = () => {
    if (holdTimer) window.clearTimeout(holdTimer);
    holdTimer = null;
  };
  button.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    start();
  });
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointerleave", stop);
  button.addEventListener("pointercancel", stop);
}

function bindScope(canvas: HTMLCanvasElement): void {
  const move = (e: PointerEvent) => {
    if (!session?.measuring || !world) return;
    const hit = world.pointerToTarget(e.clientX, e.clientY);
    if (!hit) return;
    session.marker = hit;
    syncRange();
  };
  let mode: "none" | "marker" | "aim" = "none";
  let lastX = 0;
  let lastY = 0;
  canvas.addEventListener("pointerdown", (e) => {
    if (aimLocked() || !session) return;
    if (e.button === 2) {
      toggleScope();
      return;
    }
    if (e.button !== 0) return;
    // While measuring, a press on the paper drags the marker. Anywhere else takes the rifle.
    mode = session.measuring && world?.pointerToTarget(e.clientX, e.clientY) ? "marker" : "aim";
    lastX = e.clientX;
    lastY = e.clientY;
    if (mode === "marker" || e.pointerType !== "mouse" || dragAim) canvas.setPointerCapture(e.pointerId);
    if (mode === "marker") move(e);
    else if (e.pointerType === "mouse" && !laneView) void lockAim();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!e.buttons || aimLocked()) return;
    if (mode === "marker") move(e);
    else if (mode === "aim") {
      // Finger or a browser without pointer lock: the picture is dragged, so the aim goes the other way.
      aimByPixels(lastX - e.clientX, lastY - e.clientY);
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  const end = () => {
    mode = "none";
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("wheel", onAimWheel, { passive: false });
}

let wheelSum = 0;
function onAimWheel(e: WheelEvent): void {
  e.preventDefault();
  if (spotting.on && world) return spotting.zoom(world, -Math.sign(e.deltaY));
  if (!session || !scopedIn || laneView) return;
  // A pinch arrives as a wheel with Ctrl. Fingers send many small steps, a mouse wheel few large ones.
  wheelSum += e.deltaY * (e.ctrlKey ? 5 : 1);
  if (Math.abs(wheelSum) < 40) return;
  setMag(rifle.mag - Math.sign(wheelSum) * 0.5);
  wheelSum = 0;
}

/** Held keys: WASD aims, Q and E lean the rifle, Shift holds the breath. */
function applyHeldKeys(dt: number): void {
  if (!session) return;
  const axis = (minus: Action, plus: Action) => (held.has(plus) ? 1 : 0) - (held.has(minus) ? 1 : 0);
  const { fovDeg } = viewScale();
  const rate = ((fovDeg * Math.PI) / 180) * 0.35 * state.sensitivity * dt * (held.has("fine") ? 0.5 : 1);
  const lim = currentLimits();
  moveAim(aim, axis("aimLeft", "aimRight") * rate, axis("aimDown", "aimUp") * rate, lim);
  leanAim(aim, axis("cantLeft", "cantRight") * 14 * dt, lim);
}

function mountWorld(): void {
  const canvas = document.querySelector<HTMLCanvasElement>("#world");
  if (!canvas) return;
  if (world?.ok && world.canvas === canvas) {
    world.resize();
    syncRange();
    return;
  }
  world = new RangeWorld(canvas);
  if (!world.ok && titleOn) {
    // The menu works without the range: a still picture of it stands behind.
    const page = canvas.closest<HTMLElement>(".title-page");
    if (page) page.style.background = `center / cover url("${mapPicture(rangeMap().id)}")`;
    canvas.remove();
    world = null;
    return;
  }
  if (!world.ok) {
    const note = document.createElement("p");
    note.className = "note warn";
    note.textContent = lang() === "tr" ? "Bu tarayıcı 3B poligonu açamadı." : "This browser could not open the 3D range.";
    canvas.replaceWith(note);
    world = null;
    return;
  }
  world.resize();
  syncRange();
}

function activeTarget() {
  if (session?.lessonId === "turret-turns") return targetById("zero");
  if (session?.stage) return targetById(session.stage.spec.parts[session.stage.part].target);
  const open = openTarget();
  if (open) return targetById(open.kind);
  // The player's own pick for a lane applies in free practice. Lessons always use the club sheet.
  const own = session?.kind === "sandbox" ? state.laneTargets[session.distanceM] : undefined;
  return targetById(own ?? state.targetId);
}

function paperSize() {
  const paper = activeTarget();
  return { w: paper.widthM, h: paper.heightM };
}

function syncRange(): void {
  if (titleOn) return titleView();
  if (!world || !session) return;
  if (session.lessonId !== "mount") baseCantDeg = residualCantDeg(state.loadout);
  rifle.cantDeg = baseCantDeg + aim.cantDeg;
  const paper = paperSize();
  const kind = activeTarget().id as PaperKind;
  world.setView({
    mapId: rangeMap().id as SavedState["mapId"],
    distanceM: session.distanceM,
    mag: rifle.mag,
    shots: session.shots,
    marker: session.marker,
    cantDeg: rifle.cantDeg,
    flash: session.flash,
    paperW: paper.w,
    paperH: paper.h,
    paperKind: kind,
    eyeOffsetM,
    laneView,
    sideView,
    exposureEv: state.exposureEv,
    units: state.units,
    position: shooter.position,
    scoped: scopedIn,
    mirage: !state.access.mirage ? 0 : session.lessonId === "mirage" ? 0.22 : airMirage(),
    effects: { flash: state.access.flash, depth: state.access.depth, glow: state.access.glow, shake: calmNow(state.access, lessMotion.matches) ? 0 : state.access.shake, stop: state.access.hitStop && !calmNow(state.access, lessMotion.matches) && !match.on },
    curve: state.filmCurve,
    timeOfDay: hourNow(),
    dusk: hourNow() === "midday" ? duskNow() : undefined,
    night: hourNow() === "night" ? { moon: moonShare(state.night.moon), light: state.night.light, device: nightDevice(state.night.device), black: state.night.palette === "black" } : undefined,
    quality: state.quality,
    weather: weatherNow(),
    bare: shedsLeaves(state.mapId) && currentAir().temperatureC <= BARE_BELOW_C,
    valley: openTarget() ? state.valley! : undefined,
  });
}

function groupSizeSelect(): HTMLElement {
  const select = document.createElement("select");
  select.setAttribute("aria-label", t("groupSize"));
  for (const n of [2, 3, 5] as const) {
    const opt = document.createElement("option");
    opt.value = String(n);
    opt.textContent = `${t("groupSize")} ${n}`;
    if (state.groupSize === n) opt.selected = true;
    select.append(opt);
  }
  select.addEventListener("change", () => {
    state.groupSize = Number(select.value) as 2 | 3 | 5;
    persist();
  });
  return select;
}

function targetSelect(): HTMLElement {
  const select = document.createElement("select");
  select.setAttribute("aria-label", t("target"));
  for (const target of TARGETS) {
    const opt = document.createElement("option");
    opt.value = target.id;
    opt.textContent = target.name[lang()];
    if (target.id === activeTarget().id) opt.selected = true;
    select.append(opt);
  }
  select.addEventListener("change", () => {
    if (session) state.laneTargets[session.distanceM] = select.value as TargetId;
    persist();
    syncRange();
  });
  return select;
}

function supportToggles(): HTMLElement {
  const box = el("div", "row");
  for (const key of ["bipod", "rearBag", "sling"] as const) {
    const label = key === "bipod" ? t("bipod") : key === "rearBag" ? t("bag") : t("sling");
    box.append(
      switchRow(label, state[key], (on) => {
        state[key] = on;
        if (key === "bipod") state.loadout = { ...state.loadout, bipodId: on ? state.loadout.bipodId ?? "magpul-mag933" : null };
        persist();
        render();
      }),
    );
  }
  return box;
}

function paintCoach(): void {
  const msg = document.querySelector(".coach-msg");
  const detail = document.querySelector(".coach-detail");
  if (msg && session) msg.textContent = session.message;
  if (detail && session) detail.textContent = session.detail;
  const more = document.querySelector<HTMLDetailsElement>(".coach-more");
  if (more && session?.shots.length) more.open = session.shots.length >= state.groupSize;
}

/** The instructor's notepad beside a lesson. */
const SKETCHES: Record<string, SketchKind> = {
  mount: "cant", bore: "drop", groups: "moa", measure: "moa", clicks: "clicks", "fifty-hundred": "clicks", confirm: "drop", wind: "clock", mirage: "drift", "powder-temp": "drop", "ammo-lot": "drop", travel: "drop", "focal-plane": "moa",
};

function lessonPicture(id: string | undefined, step: number): LessonPicture | null {
  if (id === "scope" && step <= 1) return "click";
  if (id === "scope" && step === 2) return "zoom";
  if (id === "scope" && (step === 3 || step === 4)) return "eye";
  if (id === "clicks") return "click";
  if (id === "fifty-hundred" && step >= 2) return "click";
  if (id === "bipod") return "load";
  if (id === "turret-dir") return "direction";
  if (id === "zero-stop") return "oring";
  if (id === "witness") return "witness";
  return null;
}

function paintReticleCards(): void {
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-reticle]")) {
    paintReticleCard(canvas, canvas.dataset.reticle ?? "Quadplex");
  }
}

function paintDiagram(): void {
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-zero]")) {
    drawTrajectory(canvas, loadFromProfile(rifle.profile), rifle.profile.sightHeightIn, Number(canvas.dataset.zero), 220);
  }
  const draw = (canvas: HTMLCanvasElement, flight: Flight, view: "side" | "top") => {
    const size = paperSize();
    const paint = (probe: number | null) => drawFlight(canvas, flight, { view, lang: lang(), units: state.units, paper: size, probe });
    paint(null);
    if (canvas.dataset.probe) return;
    canvas.dataset.probe = "1";
    probeFlight(canvas, flight, paint);
  };
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>("canvas[data-flight]")) {
    draw(canvas, lessonFlight(), canvas.dataset.flight as "side" | "top");
  }
  const pic = document.querySelector<HTMLCanvasElement>("#lesson-pic");
  const kind = lessonPicture(session?.lessonId, session?.step ?? 0);
  if (pic && kind) paintLessonVisual(pic, kind, lang());
  const pad = document.querySelector<HTMLCanvasElement>("canvas.sketch");
  const drawn = session?.lessonId ? SKETCHES[session.lessonId] : undefined;
  // The handwriting has to be there before it can be drawn.
  if (pad && drawn) void document.fonts.load("600 20px Caveat", "ğışŞ").finally(() => pad.isConnected && paintSketch(pad, drawn, lang()));
  const side = document.querySelector<HTMLCanvasElement>("#miss-side");
  const top = document.querySelector<HTMLCanvasElement>("#miss-top");
  if (side && shotUi.last) draw(side, shotUi.last.flight, "side");
  if (top && shotUi.last) draw(top, shotUi.last.flight, "top");
  const trace = document.querySelector<HTMLCanvasElement>("#trace");
  if (trace) drawTrace(trace);
}

function paintReplay(): void {
  const box = document.querySelector("#replay");
  if (!box || !replay.samples.length) return;
  const n = replay.samples.length;
  const i = Math.min(n - 1, Math.floor((replayT / 2) * n));
  const s = replay.samples[i];
  const note = replay.cold ? (lang() === "tr" ? "soğuk namlu" : "cold bore") : "";
  box.textContent = `${t("replay")} ${s.trigger.toFixed(2)} · ${t("breath")} ${s.breath.toFixed(2)} · ${formatLengthM(replay.yM, state.units)} ${note}`;
}

function paintHud(): void {
  const breath = document.querySelector<HTMLElement>("#breath-meter span");
  const pulse = document.querySelector<HTMLElement>("#pulse-meter span");
  const trigger = document.querySelector<HTMLElement>("#trigger-meter span");
  const label = document.querySelector("#breath-label");
  if (breath) breath.style.width = `${shooter.breath * 100}%`;
  if (pulse) pulse.style.width = `${(0.5 + 0.5 * Math.sin(shooter.heart * Math.PI * 2)) * 100}%`;
  if (trigger) trigger.style.width = `${shooter.trigger * 100}%`;
  if (label) label.textContent = inRespiratoryPause(shooter) ? t("pause") : "";
  const meter = document.querySelector("#breath-meter");
  meter?.classList.toggle("pause", inRespiratoryPause(shooter));
}

function dopePage(): HTMLElement {
  const page = el("main", "page");
  const book = el("article", "dope-book");
  book.innerHTML = `<h1>${t("dope")}</h1>`;
  const actions = el("div", "row no-print");
  actions.append(
    btn(t("print"), () => window.print()),
    btn(t("dopeCard"), () => void downloadDope(), "quiet"),
    btn(word("Gerçek kâğıdını ölç", "Measure your real paper"), () => go("/paper"), "quiet"),
  );
  book.append(actions);
  book.append(turretNotebookCard());
  book.append(soon(bookDesk, (m) => m.groupBook({ lang: lang(), inks: groupInks(state.access.vision), log: () => state.growth.groups, range: rangeLabel, save: (log) => ((state.growth.groups = log), persist()) })));
  if (!state.dope.length) {
    book.append(Object.assign(el("p", "hand"), { textContent: t("noDope") }));
    page.append(book);
    return page;
  }
  for (const row of state.dope) {
    const entry = el("section", "dope-entry");
    entry.innerHTML = `<p class="hand">${row.createdAt.slice(0, 10)} · ${rangeLabel(row.zeroDistanceM)}</p><p><strong>${escapeHtml(row.rifleName)}</strong></p><p>${escapeHtml(row.ammo)}</p><p>${escapeHtml(row.notes)}</p>`;
    book.append(entry);
  }
  page.append(book);
  return page;
}

async function downloadDope(): Promise<void> {
  const zero = rifle.zeroDistanceM ?? 100;
  const air = currentAir();
  const { atmosphere, zeroAtmosphere } = solverShot();
  const reach = [25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800].map((d) => (state.units === "us" ? d * 0.9144 : d));
  const rows = buildDopeCard(rifle.profile, zero, reach, 4, { atmosphere, zeroAtmosphere });
  await document.fonts.load('400 28px "Source Sans 3"', "ğışŞ");
  const sheet = paintDopeSheet(rifle.profile, zero, `${tempText(air.temperatureC)} · ${pressureText(air.pressureHpa, lang())}`, rows, 4, lang(), state.units);
  saveFile(await canvasPdf(sheet), "zero-book-dope.pdf");
}

let stage3d: GearStage | null = null;
const kitHost = (): KitHost => ({ state, lang, persist, render, apply: (load) => applyLoadout(load, true) });

function riflePage(): HTMLElement {
  const page = el("main", "page");
  page.innerHTML = `<h1>${t("rifle")}</h1>`;
  const preview = stage3d?.canvas ?? document.createElement("canvas");
  preview.className = "gear-preview";
  preview.id = "gear-preview";
  preview.tabIndex = 0;
  preview.setAttribute("role", "img");
  preview.setAttribute("aria-label", word("Tüfeğin modeli. Ok tuşları çevirir, + ve − yaklaştırır, Home baştan alır.", "Model of the rifle. Arrow keys turn it, + and − zoom, Home resets."));
  preview.title = word("Sürükle: çevir. Shift ve tekerlek ya da iki parmak: yaklaş. Çift tık: baştan.", "Drag to turn. Shift and wheel, or pinch, to zoom. Double click to reset.");
  page.append(preview);
  const row = el("div", "row");
  const bench = el("div", "");
  const own = GEAR.scopes.find((s) => s.id === state.loadout.scopeId) ?? GEAR.scopes[0];
  const mounting = btn(word("Dürbünü tak", "Mount the scope"), () => {
    if (bench.childElementCount) {
      bench.replaceChildren();
      stage3d?.mount(null);
      mounting.setAttribute("aria-expanded", "false");
      return;
    }
    mounting.setAttribute("aria-expanded", "true");
    bench.append(soon(mountDesk, (m) => m.mountDesk({
      lang: lang(), scope: { name: `${own.brand} ${own.name}`, magMax: own.magMax }, reticle: state.loadout.reticle, pose: (p) => stage3d?.mount(p),
      done: () => {
        if (!state.zeroDistanceM) return;
        state.zeroUnsure = true;
        persist();
        doubt.hidden = false;
      },
    })));
  }, "quiet");
  mounting.setAttribute("aria-expanded", "false");
  stage3d?.mount(null);
  row.append(btn(word("Silah dolabı", "Gun safe"), () => go("/safe"), "quiet"), mounting);
  const doubt = text("p", "zero-doubt", word(`${rangeLabel(state.zeroDistanceM ?? 100)} sıfırı doğrulanmadı: dürbün söküldü. Üç atış yapıp sıfırı kaydedince doğrulanır.`, `The ${rangeLabel(state.zeroDistanceM ?? 100)} zero is not confirmed: the scope was off. Fire three shots and save the zero to confirm it.`));
  doubt.hidden = !state.zeroUnsure || !state.zeroDistanceM;
  page.append(row, doubt, bench);
  queueMicrotask(() => {
    if (!preview.isConnected) return;
    try {
      (stage3d ??= gearStage(preview)).show(state.loadout);
    } catch {
      preview.hidden = true;
    }
  });
  const note = el("p", "muted");
  note.textContent =
    lang() === "tr"
      ? "Gerçek marka ve yayımlanmış değerler. Yaklaşık yazan satır üretici sayfasında yok."
      : "Real brands and published figures. A line marked approximate was not on the manufacturer page.";
  const form = el("form", "card grid");
  const categories = ["all", ...new Set(GEAR.rifles.map((r) => r.category ?? "carbine"))];
  const shown = filterGear(gearFilter, state.loadout, state.gearMarks);
  const choices = filterChoices(lang());
  const filters = el("fieldset", "gear-filters");
  filters.append(el("legend", ""));
  filters.querySelector("legend")!.textContent = lang() === "tr" ? "Listeyi daralt" : "Narrow the lists";
  const only = document.createElement("input");
  only.type = "checkbox";
  only.name = "fitsOnly";
  only.checked = gearFilter.fitsOnly;
  filters.append(
    gearSelect(
      lang() === "tr" ? "Sınıf" : "Class",
      "category",
      categories.map((id) => [id, categoryLabel(id)]),
      gearFilter.category,
    ),
    gearSelect(lang() === "tr" ? "Kalibre" : "Calibre", "caliber", choices.calibers, gearFilter.caliber),
    gearSelect(lang() === "tr" ? "Marka" : "Brand", "brand", choices.brands, gearFilter.brand),
    gearSelect(lang() === "tr" ? "En çok fiyat" : "Highest price", "maxUsd", choices.prices, String(gearFilter.maxUsd)),
    gearSelect(word("Dürbün artısı", "Scope reticle"), "plane", [["all", word("Hepsi", "All")], ["SFP", "SFP"], ["FFP", "FFP"]], gearFilter.plane),
    gearSelect(word("Dürbün birimi", "Scope unit"), "unit", [["all", word("Hepsi", "All")], ["MOA", "MOA"], ["MRAD", "MRAD"]], gearFilter.unit),
    gearSelect(word("Sırala", "Sort by"), "sort", [["none", word("Katalog sırası", "Catalogue order")], ["name", word("Ad", "Name")], ["weight", word("Ağırlık", "Weight")], ["price", word("Fiyat", "Price")], ["size", word("Namlu, büyütme, boy", "Barrel, power, length")]], gearFilter.sort),
    gearSelect(word("İşaretlerim", "My marks"), "marked", [["all", word("Hepsi", "All")], ["fav", word("Sık kullandıklarım", "Favourites")], ["have", word("Bende olanlar", "Owned")]], gearFilter.marked),
    labeled(lang() === "tr" ? "Yalnız kalibreye uyan susturucular" : "Only suppressors for this calibre", only),
  );
  const search = document.createElement("input");
  Object.assign(search, { type: "search", value: gearFilter.query, autocomplete: "off", placeholder: word("Marka, model ya da kalibre", "Maker, model or calibre") });
  const found = el("p", "muted gear-found");
  found.setAttribute("role", "status");
  const count = (s: typeof shown) => {
    found.textContent = word(`${s.rifles.length} tüfek, ${s.scopes.length} dürbün, ${s.cans.length} susturucu`, `${s.rifles.length} rifles, ${s.scopes.length} scopes, ${s.cans.length} suppressors`);
  };
  count(shown);
  // The lists follow the typing. The page is not drawn again, so the cursor stays where it is.
  search.addEventListener("input", () => {
    gearFilter = { ...gearFilter, query: search.value };
    const now = filterGear(gearFilter, state.loadout, state.gearMarks);
    count(now);
    for (const [name, rows, id] of [["rifle", now.rifles, state.loadout.rifleId], ["scope", now.scopes, state.loadout.scopeId], ["can", now.cans, state.loadout.suppressorId ?? ""]] as const) {
      const select = form.querySelector<HTMLSelectElement>(`select[name="${name}"]`)!;
      const none = name === "can" ? [new Option(word("Yok", "None"), "", false, id === "")] : [];
      select.replaceChildren(...none, ...rows.map((r) => new Option(gearLabel(r), r.id, false, r.id === id)));
    }
  });
  const searchField = labeled(word("Ara", "Search"), search);
  searchField.classList.add("gear-search");
  filters.querySelector("legend")!.after(searchField);
  filters.append(found);
  form.append(
    filters,
    gearSelect(lang() === "tr" ? "Tüfek" : "Rifle", "rifle", shown.rifles.map((r) => [r.id, gearLabel(r)]), state.loadout.rifleId),
    gearSelect(lang() === "tr" ? "Dürbün" : "Scope", "scope", shown.scopes.map((s) => [s.id, gearLabel(s)]), state.loadout.scopeId),
    gearSelect(
      lang() === "tr" ? "Susturucu" : "Suppressor",
      "can",
      [["", lang() === "tr" ? "Yok" : "None"], ...shown.cans.map((s) => [s.id, gearLabel(s)] as [string, string])],
      state.loadout.suppressorId ?? "",
    ),
    btn(word("Dinle: çıplak, sonra susturuculu", "Listen: bare, then suppressed"), () => {
      unlockAudio();
      playSample();
    }, "quiet"),
    gearSelect(
      lang() === "tr" ? "Lazer" : "Laser",
      "laser",
      [["", lang() === "tr" ? "Yok" : "None"], ...GEAR.lasers.map((s) => [s.id, `${s.brand} ${s.name}`] as [string, string])],
      state.loadout.laserId ?? "",
    ),
    gearSelect(lang() === "tr" ? "Montaj" : "Mount", "mount", GEAR.mounts.map((m) => [m.id, `${m.brand} ${m.name}`]), state.loadout.mountId),
    gearSelect(
      lang() === "tr" ? "Su terazisi" : "Bubble level",
      "level",
      [["", lang() === "tr" ? "Yok" : "None"], ...LEVELS.map((level) => [level.id, `${level.brand} ${level.name}`] as [string, string])],
      state.loadout.levelId ?? "",
    ),
    gearSelect(
      t("ammo"),
      "ammo",
      AMMO_CATALOG.filter((a) => a.caliber === rifle.profile.caliber).map((a) => [a.id, a.name]),
      state.loadout.ammoId,
    ),
  );
  const scopeRow = GEAR.scopes.find((s) => s.id === state.loadout.scopeId);
  if (scopeRow?.clickChoices?.length) {
    form.append(
      gearSelect(
        lang() === "tr" ? "Bir tık" : "One click",
        "click",
        scopeRow.clickChoices.map((n) => [String(n), n === 0.5 ? (lang() === "tr" ? "Yarım, 100 m’de ≈ 1,5 cm" : "Half, ≈ 1.5 cm at 100 m") : (lang() === "tr" ? "Çeyrek, yedek ayar" : "Quarter, spare setting")]),
        String(state.loadout.clickMoa),
      ),
    );
  }
  if (scopeRow?.reticles?.length) form.append(reticlePicker(scopeRow.reticles));
  form.append(
    gearSelect(
      lang() === "tr" ? "Ön destek" : "Front support",
      "bipod",
      [["", lang() === "tr" ? "Yok" : "None"], ...GEAR.supports.filter((s) => s.kind !== "bag").map((s) => [s.id, `${s.brand} ${s.name}`] as [string, string])],
      state.loadout.bipodId ?? "",
    ),
    gearSelect(
      lang() === "tr" ? "Arka destek" : "Rear support",
      "rear",
      [["", lang() === "tr" ? "Yok" : "None"], ...GEAR.supports.filter((s) => s.kind === "bag").map((s) => [s.id, `${s.brand} ${s.name}`] as [string, string])],
      state.loadout.rearId ?? "",
    ),
    gearSelect(lang() === "tr" ? "Ayak" : "Feet", "feet", [["rubber", lang() === "tr" ? "Kauçuk" : "Rubber"], ["spike", lang() === "tr" ? "Sivri" : "Spike"]], state.loadout.feet),
    gearSelect(lang() === "tr" ? "Zemin" : "Ground", "surface", [["bench", lang() === "tr" ? "Tezgâh" : "Bench"], ["dirt", lang() === "tr" ? "Toprak" : "Dirt"], ["grass", lang() === "tr" ? "Ot" : "Grass"]], state.loadout.surface),
  );
  const legs = document.createElement("input");
  legs.type = "range";
  legs.min = "6";
  legs.max = "12";
  legs.step = "0.1";
  legs.value = String(state.loadout.legHeightIn);
  legs.addEventListener("change", () => applyLoadout({ ...state.loadout, legHeightIn: Number(legs.value) }, false));
  form.append(labeled(lang() === "tr" ? `Ayak boyu: ${state.loadout.legHeightIn.toFixed(1)} in` : `Leg height: ${state.loadout.legHeightIn.toFixed(1)} in`, legs));
  const ground = document.createElement("input");
  ground.type = "range";
  ground.min = "-8";
  ground.max = "8";
  ground.value = String(state.loadout.groundCantDeg);
  ground.addEventListener("change", () => applyLoadout({ ...state.loadout, groundCantDeg: Number(ground.value) }, false));
  form.append(labeled(lang() === "tr" ? `Zemin eğimi: ${state.loadout.groundCantDeg}°` : `Ground lean: ${state.loadout.groundCantDeg}°`, ground));
  const lean = document.createElement("input");
  lean.type = "range";
  lean.min = "-8";
  lean.max = "8";
  lean.value = String(state.loadout.bipodCantDeg);
  lean.addEventListener("change", () => applyLoadout({ ...state.loadout, bipodCantDeg: Number(lean.value) }, false));
  form.append(labeled(lang() === "tr" ? `Bipod düzeltmesi: ${state.loadout.bipodCantDeg}°` : `Bipod level: ${state.loadout.bipodCantDeg}°`, lean));
  form.append(
    btn(
      state.loadout.bipodLoaded ? (lang() === "tr" ? "Tüfek yüklü" : "Rifle loaded") : lang() === "tr" ? "Tüfek yüksüz" : "Rifle not loaded",
      () => applyLoadout({ ...state.loadout, bipodLoaded: !state.loadout.bipodLoaded }, false),
      state.loadout.bipodLoaded ? "" : "quiet",
    ),
  );
  const can = mountedSuppressor(state.loadout);
  if (can?.baffleAdjustable) {
    const baffles = document.createElement("input");
    baffles.type = "range";
    baffles.min = "1";
    baffles.max = "6";
    baffles.value = String(state.loadout.baffleCount);
    baffles.addEventListener("change", () => {
      applyLoadout({ ...state.loadout, baffleCount: Number(baffles.value) }, true);
    });
    form.append(labeled(lang() === "tr" ? `S44 seperatör: ${state.loadout.baffleCount}` : `S44 baffles: ${state.loadout.baffleCount}`, baffles));
  }
  const chrono = document.createElement("input");
  chrono.name = "chrono";
  chrono.value = state.loadout.chronoVelocityMps ? String(state.loadout.chronoVelocityMps) : "";
  chrono.placeholder = lang() === "tr" ? "Kronograf m/s" : "Chronograph m/s";
  form.append(labeled(lang() === "tr" ? "Kronograf" : "Chronograph", chrono));
  form.append(
    btn(lang() === "tr" ? "Kronografı uygula" : "True the solver", () => {
      const n = Number(chrono.value.replace(",", "."));
      // Slower than a pellet or faster than any rifle is a typing slip.
      const next = { ...state.loadout, chronoVelocityMps: n >= 100 && n <= 1500 ? n : null };
      const { temperatureC, pressureHpa } = currentAir();
      if (next.chronoVelocityMps) state.chronoDays[zeroKey(next)] = { date: new Date().toISOString().slice(0, 10), mps: next.chronoVelocityMps, temperatureC, pressureHpa, powderC: state.powderTempC };
      applyLoadout(next, true);
    }),
    btn(t("restore"), () => applyLoadout(defaultLoadout(), true), "quiet"),
  );
  const day = state.loadout.chronoVelocityMps ? state.chronoDays[zeroKey(state.loadout)] : undefined;
  if (day && day.mps === state.loadout.chronoVelocityMps) form.append(text("p", "muted", word(`Kronograf ${day.date}: hava ${tempText(day.temperatureC)}, ${pressureText(day.pressureHpa, "tr")}, barut ${tempText(day.powderC)}.`, `Chronograph ${day.date}: air ${tempText(day.temperatureC)}, ${pressureText(day.pressureHpa, "en")}, powder ${tempText(day.powderC)}.`)));
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("change", (e) => {
    const target = e.target as HTMLSelectElement;
    if (!target.name) return;
    if (target.name in gearFilter) {
      const value = target.name === "maxUsd" ? Number(target.value) : target.name === "fitsOnly" ? only.checked : target.value;
      gearFilter = { ...gearFilter, [target.name]: value };
      render();
      return;
    }
    if (target.name === "rifle") return pickRifle(target.value);
    const next = { ...state.loadout };
    if (target.name === "scope") {
      next.scopeId = target.value;
      const picked = GEAR.scopes.find((s) => s.id === target.value);
      next.clickMoa = picked?.clickValue ?? next.clickMoa;
      next.reticle = picked?.reticles?.[0] ?? next.reticle;
      // A maker's drawing is worth looking through. The owner's glass and any without a drawing keep the numbered cross.
      state.reticleStyle = publishedReticle(next.reticle) ? "factory" : "scale";
    }
    if (target.name === "click") next.clickMoa = Number(target.value);
    if (target.name === "bipod") next.bipodId = target.value || null;
    if (target.name === "rear") next.rearId = target.value || null;
    if (target.name === "feet") next.feet = target.value === "spike" ? "spike" : "rubber";
    if (target.name === "surface") next.surface = target.value === "dirt" || target.value === "grass" ? target.value : "bench";
    if (target.name === "can") next.suppressorId = target.value || null;
    if (target.name === "laser") next.laserId = target.value || null;
    if (target.name === "mount") next.mountId = target.value;
    if (target.name === "level") next.levelId = target.value || null;
    if (target.name === "ammo") {
      next.ammoId = target.value;
      next.chronoVelocityMps = null;
      next.ownBc = null;
    }
    const clears = target.name !== "bipod" && target.name !== "rear" && target.name !== "feet" && target.name !== "surface" && target.name !== "click" && target.name !== "level";
    applyLoadout(next, clears);
  });
  page.append(note, form);
  if (state.loadout.ammoId === "sts-223-55") page.append(ammoBox());
  const lot = el("article", "card");
  lot.append(
    btn(lang() === "tr" ? "Yeni kutu aç" : "Open a new lot", () => {
      state.lot = newLot();
      state.lotDeltaMps = lotVelocityMps(state.lot);
      persist();
      render();
    }, "quiet"),
  );
  const lotNote = document.createElement("p");
  lotNote.textContent =
    state.lotDeltaMps === 0 && !state.lot
      ? lang() === "tr"
        ? "Kutu hızı değişmedi. Yeni parti hızı biraz kaydırabilir; üç atışla bak."
        : "Box speed is unchanged. A new lot can move speed a little; check with three shots."
      : lang() === "tr"
        ? `Parti ${state.lot || "—"}, hız farkı yaklaşık ${signed(state.lotDeltaMps)} m/s. Üç atışla kontrol et.`
        : `Lot ${state.lot || "—"}, speed change about ${signed(state.lotDeltaMps)} m/s. Check with three shots.`;
  lot.append(lotNote);
  const kits = kitHost();
  page.append(catalogueCard(shown.rifles, state.loadout, lang(), (id) => pickRifle(id)), extrasCard(state.loadout, lang(), applyLoadout), kitCard(kits), ownCard(kits), marksCard(kits), fitCard(state.loadout, lang()), kitFacts(state.loadout, lang()), compareCard(state.loadout, lang()), lot, zeroChooser(), ballisticCard(), turretNotebookCard());
  return page;
}

const gearLabel = (r: { id: string; brand: string; name: string }): string => `${state.gearMarks[r.id]?.fav ? "★ " : ""}${r.brand} ${r.name}`.trim();

function categoryLabel(id: string): string {
  const tr: Record<string, string> = {
    all: "Hepsi",
    carbine: "AR-15 ve benzeri",
    spr: "Uzun karabina",
    battle: "AR-10 ve benzeri",
    hunting: "Av",
    precision: "Hassas / PRS",
    magnum: "Magnum",
    lapua338: ".338 Lapua",
    bmg50: ".50 BMG",
    rimfire: "Kenar ateşlemeli",
    own: "Benim girdiklerim",
  };
  const en: Record<string, string> = {
    all: "All",
    carbine: "AR-15 and similar",
    spr: "Long carbine",
    battle: "AR-10 and similar",
    hunting: "Hunting",
    precision: "Precision / PRS",
    magnum: "Magnum",
    lapua338: ".338 Lapua",
    bmg50: ".50 BMG",
    rimfire: "Rimfire",
    own: "My own",
  };
  return (lang() === "tr" ? tr : en)[id] ?? id;
}

function flagBadge(): HTMLElement {
  const badge = el("span", "ua-flag");
  badge.title = lang() === "tr" ? "Ukrayna" : "Ukraine";
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", lang() === "tr" ? "Ukrayna malı" : "Made in Ukraine");
  return badge;
}

function ammoBox(): HTMLElement {
  const box = el("article", "ammo-box");
  const head = el("div", "ammo-box-head");
  const mark = el("strong", "ammo-mark");
  mark.textContent = "STS";
  const name = el("div", "ammo-name");
  name.innerHTML = `<p class="ammo-cal">.223 Rem</p><p>FMJ-BT · 55 gr (3.56 g)</p><p class="muted">BC 0.243 G1 · 940 m/s</p>`;
  head.append(mark, name, flagBadge());
  const made = el("p", "ammo-made");
  made.textContent = lang() === "tr" ? "Ukrayna malı" : "Made in Ukraine";
  const note = el("p", "muted");
  note.textContent =
    lang() === "tr"
      ? "Kutu tablosu: 16 inç, 20 °C, 1013 hPa, %50 nem, 100 m sıfır, nişan 7,0 cm. Düşüş, nişan çizgisinin altındadır. Rüzgâr 2 m/s yan."
      : "Box table: 16 in, 20 °C, 1013 hPa, 50% RH, 100 m zero, 7.0 cm sight. Drop is below the line of sight. Wind is a 2 m/s crosswind.";
  const table = document.createElement("table");
  table.className = "ammo-table";
  const heads =
    lang() === "tr"
      ? ["m", "Düşüş cm", "Rüzgâr cm", "Enerji J", "Hız m/s"]
      : ["m", "Drop cm", "Wind cm", "Energy J", "Speed m/s"];
  table.innerHTML = `<thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead>`;
  const body = document.createElement("tbody");
  STS_BOX_TABLE.rangeM.forEach((range, i) => {
    const row = document.createElement("tr");
    row.innerHTML = `<td>${range}</td><td>${STS_BOX_TABLE.dropCm[i].toFixed(1)}</td><td>${STS_BOX_TABLE.windCm[i].toFixed(1)}</td><td>${STS_BOX_TABLE.energyJ[i]}</td><td>${STS_BOX_TABLE.velocityMps[i]}</td>`;
    body.append(row);
  });
  table.append(body);
  box.append(head, made, note, table);
  return box;
}

function reticlePicker(names: string[]): HTMLElement {
  const box = el("div", "reticle-pick");
  const title = el("p", "muted");
  title.textContent =
    lang() === "tr"
      ? names.includes("Quadplex")
        ? "Camındaki artıya bak. Hangisi seninkine benziyor? Düz artı, altında çizgiler olan, ya da ortası kırmızı yanan."
        : names[0] === SCALE_CROSS
          ? "Bu dürbünün artısı için yayımlanmış çizim bulunamadı. Oyunun numaralı artısı kullanılır."
          : "Artı, üreticinin yayımladığı ölçülerle çizildi."
      : names.includes("Quadplex")
        ? "Look at the cross in your glass. Which one matches: a plain cross, lines under the centre, or a centre that lights red."
        : names[0] === SCALE_CROSS
          ? "No published drawing was found for this reticle, so the game's own numbered cross is used."
          : "The reticle is drawn to the figures the maker publishes.";
  box.append(title);
  for (const name of names) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `reticle-card${state.loadout.reticle === name ? " on" : ""}`;
    const canvas = document.createElement("canvas");
    canvas.dataset.reticle = name;
    const label = document.createElement("span");
    label.textContent =
      name === "Quadplex"
        ? lang() === "tr"
          ? "Düz artı"
          : "Plain cross"
        : name === "BDC-1 Quadplex"
          ? lang() === "tr"
            ? "Altında tutuş çizgileri"
            : "Hold lines under the centre"
          : name === SCALE_CROSS
            ? lang() === "tr"
              ? "Numaralı artı"
              : "Numbered cross"
          : publishedReticle(name)
            ? name
          : lang() === "tr"
            ? "Ortası kırmızı yanar"
            : "Centre lights red";
    card.append(canvas, label);
    card.addEventListener("click", () => {
      // Picking a glass here means wanting to look through that glass.
      state.reticleStyle = "factory";
      applyLoadout({ ...state.loadout, reticle: name }, false);
    });
    box.append(card);
  }
  return box;
}

function gearSelect(label: string, name: string, options: [string, string][] | string[][], value: string): HTMLElement {
  const select = document.createElement("select");
  select.name = name;
  for (const [id, text] of options) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = text;
    if (id === value) opt.selected = true;
    select.append(opt);
  }
  return labeled(label, select);
}

/** Another rifle brings its own load, and forgets what was measured with the old one. */
function pickRifle(id: string): void {
  const row = GEAR.rifles.find((r) => r.id === id);
  if (row) applyLoadout({ ...state.loadout, rifleId: id, ammoId: row.ammoId, chronoVelocityMps: null, ownBc: null }, true);
}

function applyLoadout(next: GearLoadout, clearZero: boolean): void {
  const was = state.loadout;
  if (rifle.zeroDistanceM) state.zeros[zeroKey(was)] = { zeroM: rifle.zeroDistanceM, air: state.zeroAir, ...(state.zeroUnsure ? { unsure: true } : {}) };
  state.mags[was.scopeId] = rifle.mag;
  state.gearLog = [...state.gearLog, ...changes(was, next, new Date().toISOString().slice(0, 10))].slice(-100);
  state.loadout = next;
  rifle.profile = profileFromLoadout(next);
  rifle.mag = Math.min(rifle.profile.magMax, Math.max(rifle.profile.magMin, state.mags[next.scopeId] ?? rifle.mag));
  if (rifle.profile.parallaxFixedM) rifle.parallaxM = rifle.profile.parallaxFixedM;
  state.bipod = Boolean(next.bipodId);
  state.rearBag = Boolean(next.rearId);
  if (clearZero) {
    rifle.zeroDistanceM = null;
    rifle.zeroPoiMoa = 0;
    state.zeroDistanceM = null;
    state.zeroUnsure = false;
    const known = zeroKey(next) === zeroKey(was) ? undefined : state.zeros[zeroKey(next)];
    if (known) {
      saveMechanicalZero(rifle, known.zeroM);
      state.zeroDistanceM = known.zeroM;
      state.zeroAir = known.air;
      // Another scope sat there in between, so this one was taken off and put back.
      if (next.scopeId !== was.scopeId || next.mountId !== was.mountId) known.unsure = true;
      state.zeroUnsure = Boolean(known.unsure);
    }
  }
  persist();
  render();
}

function zeroChooser(): HTMLElement {
  const card = el("article", "card");
  const title = document.createElement("h2");
  title.textContent = lang() === "tr" ? "Sıfır mesafesi" : "Zero distance";
  const note = document.createElement("p");
  note.className = "muted";
  const iphy = (1.0472).toFixed(2);
  note.textContent =
    lang() === "tr"
      ? `Aynı tüfek ve mermi. MOA gerçek açıdır: 100 yardda 1 MOA yaklaşık ${iphy} inçtir. IPHY ise 100 yardda 1 inç kabul eder. İkisi aynı şey değildir. Önce 25 m’de kâğıda gir.`
      : `Same rifle and load. MOA is a true angle: 1 MOA is about ${iphy} inches at 100 yards. IPHY treats 1 inch at 100 yards as the unit. They are not the same. Get on paper at 25 m first.`;
  card.append(title, note);
  const rows: { label: string; zeroM: number }[] = [
    { label: "25 m", zeroM: 25 },
    { label: "50 m", zeroM: 50 },
    { label: "100 m", zeroM: 100 },
    { label: "200 m", zeroM: 200 },
    { label: "36 yd", zeroM: yardsToMeters(36) },
    { label: "50 yd", zeroM: yardsToMeters(50) },
    { label: "100 yd", zeroM: yardsToMeters(100) },
    { label: "200 yd", zeroM: yardsToMeters(200) },
  ];
  const grid = el("div", "zero-grid");
  for (const row of rows) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = `zero-cell${rifle.zeroDistanceM && Math.abs(rifle.zeroDistanceM - row.zeroM) < 0.2 ? " on" : ""}`;
    const canvas = document.createElement("canvas");
    canvas.className = "diagram";
    canvas.dataset.zero = String(row.zeroM);
    const cap = document.createElement("p");
    const at100 = impactFromZero(
      { load: loadFromProfile(rifle.profile), sightHeightM: rifle.profile.sightHeightIn * 0.0254, zeroRangeM: row.zeroM },
      100,
    );
    const at200 = impactFromZero(
      { load: loadFromProfile(rifle.profile), sightHeightM: rifle.profile.sightHeightIn * 0.0254, zeroRangeM: row.zeroM },
      200,
    );
    cap.textContent = `${row.label} · 100 m ${formatLengthM(at100.yM, state.units)} · 200 m ${formatLengthM(at200.yM, state.units)}`;
    cell.append(cap, canvas);
    cell.addEventListener("click", () => {
      saveMechanicalZero(rifle, row.zeroM);
      state.zeroDistanceM = row.zeroM;
      persist();
      render();
    });
    grid.append(cell);
  }
  card.append(grid);
  return card;
}

function ballisticCard(): HTMLElement {
  const zero = rifle.zeroDistanceM ?? 100;
  const rows = buildDopeCard(rifle.profile, zero);
  const card = el("article", "ballistic-card");
  card.innerHTML = `<p class="device-kicker">${t("computer")}</p><h2>${escapeHtml(rifle.profile.name)}</h2><p>${rifle.profile.bulletWeightGr} gr · ${t("zeroLabel")} ${rangeLabel(zero)}</p>`;
  const grid = el("div", "ballistic-grid");
  for (const row of rows) {
    const cell = el("div", "ballistic-cell");
    cell.innerHTML = `<strong>${rangeLabel(row.rangeM)}</strong><span>${formatLengthM(row.dropM, state.units)}</span><span>${row.elevClicks} ${word("tık", "clicks")}</span><span>${row.wind10Clicks} / ${windText(4.4704, lang())}</span>`;
    grid.append(cell);
  }
  card.append(grid);
  return card;
}

function settingsPage(): HTMLElement {
  const page = el("main", "page");
  page.append(text("h1", "", t("settings")), ...settingsRows());
  return page;
}

/** The whole settings, for their own page and for the pause on the range, where the group on the paper stays. */
function settingsRows(): HTMLElement[] {
  const card = settingsCard();
  // The same rows in the other language, only to be searched.
  const now = lang();
  setLanguage(now === "tr" ? "en" : "tr");
  const other = settingsCard();
  setLanguage(now);
  const rowsOf = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>(".settings-group > :not(h2)")];
  const plain = (s: string) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const twins = rowsOf(other);
  const rows = rowsOf(card).map((row, i) => ({ row, words: plain(`${row.textContent} ${twins[i]?.textContent ?? ""}`) }));
  const find = document.createElement("input");
  Object.assign(find, { type: "search", className: "settings-find", placeholder: word("Ayar ara", "Find a setting") });
  find.setAttribute("aria-label", find.placeholder);
  const none = text("p", "muted", word("Böyle bir ayar yok.", "No such setting."));
  none.hidden = true;
  find.addEventListener("input", () => {
    const want = plain(find.value.trim());
    for (const { row, words } of rows) row.classList.toggle("not-found", !words.includes(want));
    for (const box of card.querySelectorAll<HTMLElement>(".settings-group")) box.hidden = !box.querySelector(":scope > :not(h2, .not-found)");
    none.hidden = Boolean(card.querySelector(".settings-group:not([hidden])"));
  });
  const unitsNote = document.createElement("p");
  unitsNote.className = "note";
  unitsNote.textContent = word(
    "Yarda ve inç, ABD oyuncuları içindir. MOA gerçek açıdır: 100 yardda 1 MOA yaklaşık 1,05 inçtir. IPHY 100 yardda 1 inç sayar. Dürbün tıkı MOA ise IPHY ile aynı değildir.",
    "Yards and inches are for US players. MOA is a true angle: 1 MOA is about 1.05 inches at 100 yards. IPHY counts 1 inch at 100 yards. A MOA click is not the same as IPHY.",
  );
  return [find, none, card, unitsNote, text("p", "muted about-note", word("Bu bir eğitim tezgâhı. Gerçek atışta menzil kuralları geçerlidir.", "This is a training bench. Real shooting follows the range rules.")), ...[pastNotices(lang())].filter((n) => n !== null), btn(word("Yardım, geri bildirim ve lisanslar", "Help, feedback and licences"), () => go("/help"), "quiet"), text("p", "muted build-line", buildLine())];
}

function settingsCard(): HTMLElement {
  const tr = lang() === "tr";
  /** Puts back only what stands in this group. */
  const defaults = (...keys: (keyof SavedState)[]) =>
    btn(tr ? "Bu bölümü eski hâline getir" : "Reset this section", () => {
      const fresh = freshState();
      for (const key of keys) Object.assign(state, { [key]: fresh[key] });
      shooter.position = state.position;
      tuneAudio();
      set(() => {})();
    }, "quiet");
  const set = (change: () => void) => () => {
    change();
    applyDisplay();
    persist();
    render();
  };
  const readout = <K extends keyof Readouts>(label: string, key: K, options: [Readouts[K], string][]) =>
    choiceRow(label, options, state.readouts[key], (v) => set(() => (state.readouts = { ...state.readouts, [key]: v }))());
  const group = (title: string, ...rows: HTMLElement[]) => {
    const box = el("section", "card settings-group");
    const h = document.createElement("h2");
    h.textContent = title;
    box.append(h, ...rows);
    return box;
  };
  const flip = (label: string, key: "guided" | "leftHanded" | "dark" | "largeText" | "showFps" | "tracer" | "flightPath" | "missMark" | "reticleGrid" | "reticleOutline" | "rumble" | "captions" | "invertX" | "invertY") =>
    switchRow(label, Boolean(state[key]), (on) => set(() => (state[key] = on))());
  const slide = (label: string, min: number, max: number, step: number, value: number, show: (v: number) => string, change: (v: number) => void) => {
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: String(min), max: String(max), step: String(step), value: String(value) });
    const read = document.createElement("output");
    read.textContent = show(value);
    input.addEventListener("input", () => {
      change(Number(input.value));
      read.textContent = show(Number(input.value));
      persist();
    });
    const lab = el("label", "setting-row");
    lab.append(document.createTextNode(label), input, read);
    return lab;
  };
  const percent = (v: number) => (tr ? `%${Math.round(v * 100)}` : `${Math.round(v * 100)}%`);
  const price = document.createElement("input");
  Object.assign(price, { type: "number", min: "0", step: "0.1", value: String(state.pricePerRound || "") });
  const saved = document.createElement("output");
  const showSaved = () => (saved.textContent = state.pricePerRound ? `${tr ? "Tasarruf" : "Saved"} ${(state.roundsFired * state.pricePerRound).toFixed(0)}` : "");
  price.addEventListener("input", () => {
    state.pricePerRound = Math.max(0, Number(price.value) || 0);
    showSaved();
    persist();
  });
  showSaved();
  const priceRow = el("label", "setting-row");
  priceRow.append(document.createTextNode(tr ? "Bir merminin fiyatı" : "Price of one round"), price, saved);
  const card = el("div", "settings");
  card.append(
    group(
      tr ? "Dil ve birimler" : "Language and units",
      choiceRow(tr ? "Dil" : "Language", [["tr", "Türkçe"], ["en", "English"], ...offered((state.locale ?? null) as Locale | null).map(([id, l]): [string, string] => [id, `${l.name} (${tr ? "bir kısmı" : "in part"})`])], state.locale ?? state.language, (v) => set(() => {
        state.locale = v in LOCALES ? v : null;
        setLocale(state.locale);
        setLanguage((state.language = v === "tr" ? "tr" : "en"));
      })()),
      choiceRow(tr ? "Birim" : "Units", [["metric", t("unitsMetric")], ["us", t("unitsUs")]], state.units, (v) => set(() => {
        state.units = v as "metric" | "us";
        state.readouts = { ...PRESETS[state.units] };
      })()),
      readout(word("Sıcaklık", "Temperature"), "temp", [["C", "°C"], ["F", "°F"]]),
      readout(word("Rüzgâr", "Wind"), "wind", [["mps", "m/s"], ["kmh", "km/h"], ["mph", "mph"]]),
      readout(word("Basınç", "Pressure"), "pressure", [["hPa", "hPa"], ["mmHg", "mmHg"], ["inHg", "inHg"]]),
      readout(word("Mermi hızı", "Bullet speed"), "bullet", [["mps", "m/s"], ["fps", "fps"]]),
      defaults("units", "readouts"),
    ),
    group(
      tr ? "Atış" : "Shooting",
      choiceRow(t("position"), (["bench", "prone", "sitting", "kneeling", "standing", "barricade"] as const).map((id) => [id, t(id)]), state.position, (v) => set(() => (playMove(state.position, v), shooter.position = state.position = v as typeof state.position))()),
      choiceRow(tr ? "Artı" : "Reticle", RETICLES[tr ? "tr" : "en"], state.reticleStyle, (v) => set(() => (state.reticleStyle = v as "scale" | "factory"))()),
      flip(tr ? "Gelişmiş artı: nokta ızgarası ve 1 m çubukları" : "Advanced reticle: dot grid and 1 m bars", "reticleGrid"),
      choiceRow(tr ? "Numaralı artının rengi" : "Colour of the numbered cross", [["white", tr ? "Beyaz" : "White"], ["black", tr ? "Siyah" : "Black"], ["yellow", tr ? "Sarı" : "Yellow"]], state.reticleInk, (v) => set(() => (state.reticleInk = v as typeof state.reticleInk))()),
      slide(tr ? "Numaralı artının koyuluğu" : "Strength of the numbered cross", 0.3, 1, 0.05, state.reticleOpacity, percent, (v) => (state.reticleOpacity = v)),
      flip(tr ? "Numaralı artıya kenar çizgisi" : "Outline on the numbered cross", "reticleOutline"),
      flip(tr ? "Mermi izi" : "Tracer", "tracer"),
      choiceRow(tr ? "İzin rengi" : "Tracer colour", [["red", tr ? "Kırmızı" : "Red"], ["green", tr ? "Yeşil" : "Green"], ["yellow", tr ? "Sarı" : "Yellow"]], state.tracerInk, (v) => set(() => (state.tracerInk = v as typeof state.tracerInk))()),
      flip(tr ? "Vuruştan sonra mermi yolu" : "Path of the bullet after the hit", "flightPath"),
      flip(tr ? "Iskada işaret" : "Mark a miss", "missMark"),
      choiceRow(tr ? "Mermi uçuşu" : "Bullet flight", [["auto", tr ? "yakında yavaş" : "slow up close"], ["slowed", tr ? "hep yavaş" : "always slow"], ["real", tr ? "gerçek hız" : "real time"]], state.flightPace, (v) => set(() => (state.flightPace = v as typeof state.flightPace))()),
      choiceRow(tr ? "Atış kartı" : "Shot card", [["clicks", tr ? "sapma ve tık" : "miss and clicks"], ["offset", tr ? "yalnız sapma" : "miss only"], ["hit", tr ? "yalnız vuruş" : "hit only"]], state.shotCard, (v) => set(() => (state.shotCard = v as typeof state.shotCard))()),
      ...markerRows(),
      choiceRow(tr ? "Ölçüm aletleri" : "Instruments", [["good", tr ? "iyi" : "good"], ["cheap", tr ? "ucuz" : "cheap"]], state.instrumentTier, (v) => set(() => (state.instrumentTier = v as "good" | "cheap"))()),
      priceRow,
      defaults("position", "reticleStyle", "reticleGrid", "reticleInk", "reticleOpacity", "reticleOutline", "tracer", "tracerInk", "flightPath", "missMark", "flightPace", "shotCard", "markers", "instrumentTier"),
    ),
    group(
      tr ? "Kontroller" : "Controls",
      choiceRow(tr ? "Baskın göz" : "Dominant eye", [["right", t("eyeRight")], ["left", t("eyeLeft")]], state.dominantEye, (v) => set(() => (state.dominantEye = v as "right" | "left"))()),
      flip(tr ? "Solak düzen" : "Left-handed layout", "leftHanded"),
      choiceRow(tr ? "Nişan aracı" : "Aiming device", [["mouse", tr ? "fare" : "mouse"], ["trackpad", "trackpad"]], state.pointer, (v) => set(() => (state.pointer = v as "mouse" | "trackpad"))()),
      slide(tr ? "Hassasiyet, dürbünde" : "Sensitivity, scoped", 0.2, 3, 0.1, state.sensitivity, (v) => num(v, 1, lang()), (v) => (state.sensitivity = v)),
      slide(tr ? "Hassasiyet, çıplak gözle" : "Sensitivity, bare eye", 0.2, 3, 0.1, state.wideSensitivity, (v) => num(v, 1, lang()), (v) => (state.wideSensitivity = v)),
      flip(tr ? "Yukarı aşağı ters" : "Invert up and down", "invertY"),
      flip(tr ? "Sağ sol ters" : "Invert left and right", "invertX"),
      flip(tr ? "Titreşim: oyun kolu ve telefon" : "Vibration: gamepad and phone", "rumble"),
      defaults("dominantEye", "leftHanded", "pointer", "sensitivity", "wideSensitivity", "invertX", "invertY", "rumble"),
    ),
    group(
      tr ? "Görüntü" : "Picture",
      choiceRow(tr ? "Görüntü" : "Picture", (["low", "medium", "high", "ultra"] as const).map((q) => [q, PICTURE[q][tr ? 0 : 1]]), state.quality, (v) => set(() => (state.quality = v as typeof state.quality))()),
      slide(tr ? "3B çözünürlük" : "3D resolution", 0, 100, 5, Math.round(state.renderScale * 100), (v) => (v < 30 ? (tr ? "kendi ayarlar" : "automatic") : percent(v / 100)), (v) => (state.renderScale = v < 30 ? 0 : v / 100)),
      choiceRow(tr ? "En çok kare" : "Frame rate limit", [["30", "30"], ["60", "60"], ["120", "120"], ["0", tr ? "sınırsız" : "unlimited"]], String(state.fpsCap), (v) => set(() => (state.fpsCap = Number(v)))()),
      slide(tr ? "Parlaklık" : "Brightness", -1, 1, 0.1, state.exposureEv, (v) => `${v > 0 ? "+" : ""}${num(v, 1, lang())}`, (v) => (state.exposureEv = v)),
      choiceRow(tr ? "Renk eğrisi" : "Colour curve", [["agx", tr ? "AgX, yumuşak" : "AgX, soft"], ["aces", tr ? "ACES, sert" : "ACES, hard"]], state.filmCurve, (v) => set(() => (state.filmCurve = v as typeof state.filmCurve))()),
      choiceRow(tr ? "Göstergeler" : "Gauges", [["brief", tr ? "sade: değişince görünür" : "plain: shown when they change"], ["all", tr ? "hepsi hep açık" : "all, always"]], state.gauges, (v) => set(() => (state.gauges = v as typeof state.gauges))()),
      ...(desktop ? [] : [btn(tr ? "Görüntüyü bu cihaza göre seç" : "Choose the picture for this machine", () => {
        measureSoon = true;
        state.quality = "high";
        state.renderScale = 0;
        go("/sandbox");
      }, "quiet")]),
      flip(tr ? "Kare hızını göster (FPS)" : "Show frame rate (FPS)", "showFps"),
      flip(tr ? "Koyu mod" : "Dark mode", "dark"),
      flip(t("guided"), "guided"),
      choiceRow(tr ? "Nefes ve tetik çubukları" : "Breath and trigger bars", [["auto", tr ? "rehberli modda" : "in guided mode"], ["on", tr ? "hep açık" : "always"], ["off", tr ? "kapalı" : "off"]], state.bodyMeters, (v) => set(() => (state.bodyMeters = v as typeof state.bodyMeters))()),
      defaults("quality", "renderScale", "exposureEv", "filmCurve", "gauges", "fpsCap", "showFps", "dark", "guided", "bodyMeters"),
    ),
    group(
      tr ? "Ses" : "Sound",
      slide(tr ? "Ses" : "Volume", 0, 1, 0.05, state.volume, percent, (v) => { state.volume = v; tuneAudio(); }),
      ...([["own", "Kendi tüfeğin", "Your rifle"], ["others", "Yandaki atıcılar", "Other shooters"], ["impacts", "Vuruşlar", "Hits"], ["ambience", "Çevre", "Surroundings"], ["tools", "Kule ve şarjör", "Turrets and magazine"], ["ui", "Menü", "Menus"]] as const).map(([id, a, b]) =>
        slide(`– ${tr ? a : b}`, 0, 1, 0.05, state.levels[id], percent, (v) => { state.levels[id] = v; tuneAudio(); })),
      switchRow(tr ? "Gece dinleme: gürültü kısılır, hafif sesler açılır" : "Night listening: loud comes down, soft comes up", state.nightListening, (on) => { state.nightListening = on; persist(); tuneAudio(); }),
      hearRow(),
      earProSelect(),
      flip(tr ? "Sesleri yazıyla göster" : "Write out sounds", "captions"),
      defaults("volume", "levels", "nightListening", "earPro", "captions"),
    ),
    group(tr ? "Erişilebilirlik" : "Accessibility", flip(tr ? "Büyük yazı" : "Large text", "largeText"), ...accessRows(set, slide), btn(tr ? "Bu bölümü eski hâline getir" : "Reset this section", set(() => {
      state.access = { ...FRESH_ACCESS };
      state.largeText = freshState().largeText;
    }), "quiet")),
    group(tr ? "Tuşlar" : "Keys", ...keyRows()),
    ...(online() ? [group(tr ? "Hesap" : "Account", text("p", "", word("Kayıt, arkadaşlar ve skorlar hesabında durur. Hesapsız da her şey oynanır.", "Your save, friends and scores live in your account. Everything can be played without one.")), btn(word("Hesabı aç", "Open the account"), () => go("/account"), "quiet"))] : []),
    group(tr ? "Gizlilik" : "Privacy", ...privacyRows()),
  );
  if (desktop) card.append(group(tr ? "Uygulama" : "App", ...appRows(set)));
  return card;
}

/** What is kept, where, and the two things to do with it. */
function privacyRows(): HTMLElement[] {
  return [
    text("p", "", word("Kaydın bu bilgisayarda durur. Kâğıdının fotoğrafı hiçbir yere gönderilmez.", "Your save stays on this computer. A photo of your paper is never sent anywhere.")),
    text("p", "note", online() ? word("Hesap açarsan kaydın sunucuya da gider. Hesap sayfasında izin verdiysen hatalar ve ekran kartının adı da gönderilir.", "With an account the save goes to the server too. If you allow it on the account page, errors and the name of the graphics card are sent as well.") : word("Bu sürüm internete hiçbir şey göndermez.", "This version sends nothing to the internet.")),
    btn(word("Kaydı dosyaya yaz", "Write the save to a file"), () => saveFile(new Blob([JSON.stringify(state)], { type: "application/json" }), "zero-book-save.json"), "quiet"),
    btn(word("Her şeyi sil ve baştan başla", "Delete everything and start over"), () => {
      if (!window.confirm(word("Bu bilgisayardaki bütün ilerleme, takımlar ve defter silinsin mi? Geri alınamaz.", "Delete all progress, kits and the logbook on this computer? This cannot be undone."))) return;
      state = freshState();
      session = null;
      persist();
      location.hash = "#/";
      location.reload();
    }, "quiet"),
  ];
}

type Slide = (label: string, min: number, max: number, step: number, value: number, show: (v: number) => string, change: (v: number) => void) => HTMLElement;
function accessRows(set: (change: () => void) => () => void, slide: Slide): HTMLElement[] {
  const a = state.access;
  const percent = (v: number) => word(`%${Math.round(v * 100)}`, `${Math.round(v * 100)}%`);
  const flip = (label: string, key: { [K in keyof Access]: Access[K] extends boolean ? K : never }[keyof Access]) => switchRow(label, a[key], (on) => set(() => (a[key] = on))());
  return [
    choiceRow(word("Arayüz boyu", "Interface size"), ["0.9", "1", "1.1", "1.25", "1.5"].map((v) => [v, percent(Number(v))]), String(a.scale), (v) => set(() => (a.scale = Number(v)))()),
    flip(word("Yüksek karşıtlık", "High contrast"), "contrast"),
    choiceRow(word("Renk profili", "Colour profile"), [["off", word("normal", "standard")], ["deutan", word("yeşil zayıf (döteranopi)", "weak green (deuteranopia)")], ["protan", word("kırmızı zayıf (protanopi)", "weak red (protanopia)")], ["tritan", word("mavi zayıf (tritanopi)", "weak blue (tritanopia)")]], a.vision, (v) => set(() => (a.vision = v as Access["vision"]))()),
    choiceRow(word("Az hareket", "Less movement"), [["system", word("bilgisayarın ayarı", "as the computer says")], ["on", word("açık", "on")], ["off", word("kapalı", "off")]], a.calm, (v) => set(() => {
      a.calm = v as Access["calm"];
      // Who asks for a still picture is not asking for a shaking hand.
      if (a.calm === "on") state.rumble = false;
    })()),
    slide(word("Atışta görüntünün sıçraması", "Jump of the picture with the shot"), 0, 1, 0.05, a.kick, percent, (v) => (a.kick = v)),
    slide(word("Patlamada sarsıntı", "Shake from a blast"), 0, 1, 0.05, a.shake, percent, (v) => (a.shake = v)),
    flip(word("Vuruşta kısa duruş", "Short stop at a hit"), "hitStop"),
    slide(word("Namlu alevi", "Muzzle flash"), 0, 1, 0.05, a.flash, percent, (v) => (a.flash = v)),
    flip(word("Camda hava titremesi", "Heat shimmer in the glass"), "mirage"),
    flip(word("Çevre bulanıklığı", "Unsharp surroundings"), "depth"),
    flip(word("Parlak yerlerin ışıması", "Glow of bright places"), "glow"),
    flip(word("Sonuçları ekran okuyucuya söyle", "Tell results to a screen reader"), "speak"),
    choiceRow(word("Ses yazılarının boyu", "Size of the sound captions"), [["small", word("küçük", "small")], ["normal", word("normal", "normal")], ["large", word("büyük", "large")]], a.captionSize, (v) => set(() => (a.captionSize = v as Access["captionSize"]))()),
    flip(word("Nefes: bir bas tut, bir bas bırak", "Breath: press to hold, press to let go"), "breathToggle"),
    flip(word("Hassas nişan: bir bas aç, bir bas kapat", "Fine aim: press for on, press for off"), "fineToggle"),
    flip(word("Kolay tetik: tek basış yeter", "Easy trigger: one press is enough"), "easyTrigger"),
    flip(word("Etaplarda süre yok", "No clock on stages"), "untimed"),
    text("p", "note", word("Kolay tetik ya da süresiz etap sonucun yanına yazılır ve ortak sıralamaya gönderilmez.", "Easy trigger and stages without a clock are written beside the result and are not sent to shared tables.")),
  ];
}

/** Try the mix without going to the range. */
function hearRow(): HTMLElement {
  const row = el("div", "row");
  const hear = (label: string, play: () => void) => btn(label, () => { tuneAudio(); play(); }, "quiet");
  row.append(hear(word("Susturucusuz, susturuculu", "Bare, then suppressed"), playSample), hear(word("Sol", "Left"), () => playSide(-1)), hear(word("Orta", "Middle"), () => playSide(0)), hear(word("Sağ", "Right"), () => playSide(1)));
  return row;
}

/** One row for each action. A click on the key waits for the next key pressed. */
function keyRows(): HTMLElement[] {
  const rows = CONTROLS.map((c) => {
    const row = el("div", "setting-row key-row");
    const b = btn(keyName(keyFor(c.id, state.keys), lang()), () => {
      b.textContent = word("tuşa bas…", "press a key…");
      const take = (e: KeyboardEvent) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.removeEventListener("keydown", take, true);
        if (canBind(e.code)) state.keys = rebind(state.keys, c.id, e.code);
        persist();
        render();
      };
      window.addEventListener("keydown", take, true);
    }, "quiet");
    b.setAttribute("aria-label", `${c[lang()]}: ${b.textContent}`);
    row.append(document.createTextNode(c[lang()]), b);
    return row;
  });
  const reset = btn(word("Hepsini eski haline getir", "Back to the default keys"), () => {
    state.keys = {};
    persist();
    render();
  }, "quiet");
  return [...rows, reset];
}

/** Which build this is, for the settings page and for a report. */
/** The last few errors, for the support text. They stay on the page. */
const lastErrors: string[] = [];
const keepError = (said: unknown) => {
  lastErrors.push(String(said));
  if (lastErrors.length > 5) lastErrors.shift();
};
window.addEventListener("error", (e) => keepError(`${e.message} ${e.filename?.split("/").pop() ?? ""}:${e.lineno}`));
window.addEventListener("unhandledrejection", (e) => keepError((e.reason as Error | undefined)?.message ?? e.reason));

let gpuSeen = "";
const gpuName = (): string => (gpuSeen = world?.report()?.gpu || gpuSeen);

function lastPlayed(): string {
  const path = state.lastPlace ?? "";
  if (path.startsWith("/lesson/")) return lessonById(path.slice(8))?.title[lang()] ?? "";
  if (path.startsWith("/stage/")) return findStage(path.slice(7))?.name[lang()] ?? "";
  return state.lastRange ? `${word("serbest atış", "free shooting")}, ${formatRangeM(state.lastRange.distanceM, state.units)}` : word("henüz bir şey yok", "nothing yet");
}

function machine(): Machine {
  const a = state.access;
  return {
    build: `${BUILD.version} ${BUILD.commit} ${BUILD.date}${desktop ? " app" : ""}`, page: (state.lastPlace ?? "").replace(/^\//, ""), language: state.locale ?? state.language,
    browser: navigator.userAgent, screen: `${innerWidth}x${innerHeight} @${devicePixelRatio}`, gpu: gpuName(), preset: state.quality,
    online: navigator.onLine, worker: workerState(), saveKb: Math.round(JSON.stringify(state).length / 1024), rounds: state.roundsFired, lessons: state.lessonsDone.length,
    access: Object.keys(FRESH_ACCESS).filter((k) => a[k as keyof Access] !== FRESH_ACCESS[k as keyof Access]), errors: lastErrors,
  };
}

const BUILD = { version: desktop?.version ?? __BUILD__.version, commit: __BUILD__.commit, date: __BUILD__.date };
const buildLine = () => `${word("Sürüm", "Version")} ${BUILD.version} · ${BUILD.commit} · ${BUILD.date}`;

function appRows(set: (change: () => void) => () => void): HTMLElement[] {
  const { prefs } = desktop!;
  const vsync = switchRow(word("Dikey eşitleme (V-Sync)", "V-Sync"), prefs.vsync, (on) => {
    prefs.vsync = on;
    desktop!.setPrefs(prefs);
    render();
  });
  const note = el("p", "note");
  note.textContent = word("V-Sync değişikliği oyun yeniden açılınca geçerli olur.", "V-Sync changes when the game opens again.");
  return [
    choiceRow(word("Pencere", "Window"), [["fullscreen", word("tam ekran", "full screen")], ["borderless", word("kenarsız", "borderless")], ["window", word("pencere", "window")]], prefs.mode, (v) => {
      prefs.mode = v as typeof prefs.mode;
      desktop!.setPrefs(prefs);
    }),
    vsync,
    note,
    choiceRow(word("Pil tasarrufu", "Battery saver"), [["auto", word("fiş çekilince", "when unplugged")], ["on", word("hep açık", "always on")], ["off", word("kapalı", "off")]], state.batterySaver, (v) => set(() => (state.batterySaver = v as typeof state.batterySaver))()),
    choiceRow(word("Tasarrufta en çok kare", "Frame limit while saving"), [["30", "30"], ["60", "60"]], String(state.batteryFps), (v) => set(() => (state.batteryFps = Number(v)))()),
    btn(word("Bilgisayarı yeniden ölç", "Measure this computer again"), () => {
      state.quality = "high";
      state.measured = false;
      go("/sandbox");
    }, "quiet"),
    btn(word("Hız testi", "Speed test"), startSpeedTest, "quiet"),
    btn(word("Kayıt klasörünü aç", "Open the log folder"), () => desktop!.openLogs(), "quiet"),
    btn(word("Oyunu yeniden başlat", "Restart the game"), () => desktop!.relaunch(), "quiet"),
  ];
}

function earProSelect(): HTMLElement {
  const tr = lang() === "tr";
  const select = document.createElement("select");
  for (const [value, label] of [
    ["electronic", tr ? "Elektronik" : "Electronic"],
    ["passive", tr ? "Pasif" : "Passive"],
    ["off", tr ? "Yok" : "None"],
  ]) {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = label;
    opt.selected = value === state.earPro;
    select.append(opt);
  }
  select.setAttribute("aria-label", tr ? "Kulaklık" : "Ear protection");
  select.addEventListener("change", () => {
    state.earPro = select.value as typeof state.earPro;
    armRangeAudio();
    persist();
  });
  const row = el("label", "setting-row");
  row.append(document.createTextNode(tr ? "Kulaklık" : "Ear protection"), select);
  return row;
}

const RETICLES: Record<"tr" | "en", [string, string][]> = {
  tr: [["scale", "sayılı MOA"], ["factory", "dürbünün kendi artısı"]],
  en: [["scale", "numbered MOA"], ["factory", "as etched in the scope"]],
};

function word(tr: string, en: string): string {
  return lang() === "tr" ? tr : loc(en);
}

function switchRow(label: string, on: boolean, change: (on: boolean) => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "setting-row switch";
  b.setAttribute("role", "switch");
  b.setAttribute("aria-checked", String(on));
  b.innerHTML = `<span>${label}</span><i></i><em>${on ? (lang() === "tr" ? "açık" : "on") : lang() === "tr" ? "kapalı" : "off"}</em>`;
  b.addEventListener("click", () => change(!on));
  return b;
}

function reticleToggle(): HTMLElement {
  return choiceRow(lang() === "tr" ? "Artı" : "Reticle", RETICLES[lang()], state.reticleStyle, (v) => {
    state.reticleStyle = v as "scale" | "factory";
    persist();
  });
}

function tracerToggle(): HTMLElement {
  return switchRow(lang() === "tr" ? "Mermi izi" : "Tracer", state.tracer, (on) => {
    state.tracer = on;
    persist();
    render();
  });
}

function mountLessonCan(): void {
  if (!session || session.lessonId !== "suppressor") return;
  rifle.profile = profileFromLoadout({ ...state.loadout, suppressorId: "aftactical-s44" });
  session.step = 1;
  session.shots = [];
  session.message = coachLine("suppressor", 1, lang());
  session.detail =
    lang() === "tr"
      ? "Sıfır henüz eski. Kaymayı grupla gör, sonra yeniden sıfırla."
      : "The old zero is still on the rifle. See the shift with a group, then re-zero.";
  render();
}

/** The lamp, the moon and the device, with what the device can show at this distance. */
function nightRows(): HTMLElement[] {
  const n = state.night;
  const change = (set: () => void) => {
    set();
    persist();
    syncRange();
    render();
  };
  const device = nightDevice(n.device);
  const out = [
    choiceRow(word("Rayda", "On the rail"), [["", word("Gündüz dürbünü", "Day scope")], ...NIGHT_DEVICES.map((d): [string, string] => [d.id, `${d.name} · ${d.kind === "thermal" ? word("termal", "thermal") : word("dijital gece görüş", "digital night vision")}`])], n.device, (v) => change(() => (n.device = v))),
    ...(device?.kind === "thermal" ? [choiceRow(word("Görüntü", "Picture"), [["white", word("Sıcak beyaz", "White hot")], ["black", word("Sıcak siyah", "Black hot")]], n.palette, (v) => change(() => (n.palette = v === "black" ? "black" : "white")))] : []),
    choiceRow(word("Ay", "Moon"), [["today", `${word("Bugünkü", "Today's")} · %${Math.round(moonShare("today") * 100)}`], ["new", word("Yeni ay", "New moon")], ["quarter", word("Yarım ay", "Half moon")], ["full", word("Dolunay", "Full moon")]], n.moon, (v) => change(() => (n.moon = v as typeof n.moon))),
    choiceRow(word("Silah feneri", "Weapon light"), [["off", word("Kapalı", "Off")], ["on", `${WEAPON_LIGHT.name} · ${WEAPON_LIGHT.lumens} lm`]], n.light ? "on" : "off", (v) => change(() => (n.light = v === "on"))),
  ];
  const range = session?.distanceM ?? 100;
  const lines: string[] = [];
  if (device) {
    const guess = (key: "detectM" | "hz") => (device.unverified?.includes(key) ? word(" (doğrulanmadı)", " (unverified)") : "");
    lines.push(`${device.sensor[0]}×${device.sensor[1]} · ${device.hz ? `${device.hz} Hz${guess("hz")}` : word("yenileme hızı yayımlanmamış", "no published refresh rate")} · ${device.detectM ? `${word("insanı fark etme", "notices a person at")} ${device.detectM} m${guess("detectM")}` : ""}`);
    const px = pixelsOn(device, 1.8, range);
    if (px !== null) {
      const sees = { nothing: word("hiçbir şey seçilmez", "nothing stands out"), something: word("bir şey olduğu görülür, ne olduğu görülmez", "something is there, but not what"), kind: word("insan mı hayvan mı ayrılır", "person or animal can be told apart"), certain: word("ne olduğu kesin görülür", "there is no doubt what it is") }[johnson(px)];
      lines.push(word(`${range} m'de insan boyunda ${Math.round(px)} piksel: ${sees}.`, `${Math.round(px)} pixels on a standing person at ${range} m: ${sees}.`));
    }
    if (device.kind === "thermal") lines.push(word("Termal mürekkebi görmez. Kâğıdın ortasına ısı pedi takıldı, ona nişan al.", "Thermal cannot see ink. A heat pad is fixed to the middle of the paper: aim at that."));
    lines.push(word("Artı ve tıklar kendi dürbününün aynısı, sıfırın bozulmaz.", "Reticle and clicks stay those of your scope, so your zero holds."));
  }
  if (n.light) lines.push(word(`Fener ${range} m'de ${num(lampLux(WEAPON_LIGHT.candela, range), 1, lang())} lüks verir. Dolunay 0,25 lükstür.`, `At ${range} m the lamp gives ${num(lampLux(WEAPON_LIGHT.candela, range), 1, lang())} lux. A full moon gives 0.25.`));
  out.push(...lines.map((l) => text("p", "note", l)));
  return out;
}

/** Moves the sun while free practice runs. */
function passDaylight(dt: number): void {
  const was = duskNow();
  if (was === undefined || sheet === "pause" || menuOpen || was === 1) return;
  daylight.tick(dt);
  if (duskNow() === 1) {
    syncRange();
    tuneAudio();
  }
  else world!.setDusk(duskNow());
}

function timeSelect(): HTMLElement {
  const select = document.createElement("select");
  select.setAttribute("aria-label", lang() === "tr" ? "Günün saati" : "Time of day");
  for (const [id, tr, en] of [
    ["morning", "Sabah", "Morning"],
    ["midday", "Öğle", "Midday"],
    ["evening", "Akşam", "Evening"],
    ["night", "Gece", "Night"],
  ] as const) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = lang() === "tr" ? tr : en;
    if (state.timeOfDay === id) opt.selected = true;
    select.append(opt);
  }
  select.addEventListener("change", () => {
    state.timeOfDay = select.value as typeof state.timeOfDay;
    daylight.restart();
    persist();
    syncRange();
    tuneAudio();
    render();
  });
  return select;
}

/** The sun may also move: from noon to dusk while the player trains. */
function duskSelect(): HTMLElement {
  const select = document.createElement("select");
  select.setAttribute("aria-label", word("Öğleden akşama geçiş", "From noon to dusk"));
  for (const m of DUSK_MINUTES) select.add(new Option(m ? word(`${m} dakikada`, `in ${m} minutes`) : word("Saat dursun", "Hour stands still"), String(m), false, m === state.duskMinutes));
  select.addEventListener("change", () => {
    state.duskMinutes = Number(select.value) as typeof state.duskMinutes;
    daylight.restart();
    persist();
    syncRange();
  });
  return select;
}

function positionSelect(): HTMLElement {
  const select = document.createElement("select");
  select.setAttribute("aria-label", t("position"));
  for (const id of ["bench", "prone", "sitting", "kneeling", "standing", "barricade"] as const) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = t(id);
    if (state.position === id) opt.selected = true;
    select.append(opt);
  }
  select.addEventListener("change", () => {
    playMove(state.position, select.value);
    state.position = select.value as typeof state.position;
    shooter.position = state.position;
    persist();
  });
  return select;
}

function drawTrace(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.clientWidth || 280;
  const h = canvas.clientHeight || 140;
  canvas.width = w;
  canvas.height = h;
  ctx.fillStyle = "#f3ead7";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#1f4e79";
  ctx.beginPath();
  // The trace is the real path of the reticle, centred on the break.
  const last = replay.samples[replay.samples.length - 1] ?? { wobbleX: 0, wobbleY: 0 };
  const reach = Math.max(0.5, ...replay.samples.map((s) => Math.hypot(s.wobbleX - last.wobbleX, s.wobbleY - last.wobbleY)));
  const scale = (Math.min(w, h) * 0.4) / reach;
  replay.samples.forEach((s, i) => {
    const x = w / 2 + (s.wobbleX - last.wobbleX) * scale;
    const y = h / 2 - (s.wobbleY - last.wobbleY) * scale;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = "#5c564c";
  ctx.font = "12px Source Sans 3, sans-serif";
  ctx.fillText(lang() === "tr" ? "Tetik kırılırken namlu izi" : "Muzzle trace around the break", 8, 16);
}

let padHolding = false;

/** Recoil in the hands: a hard kick, then the buzz of the action closing. */
/** A phone in the hand answers too. Where there is no motor nothing happens. */
function buzz(pattern: number | number[]): void {
  if (state.rumble) navigator.vibrate?.(pattern);
}

function rumble(): void {
  buzz(70);
  const motor = navigator.getGamepads?.()[0]?.vibrationActuator;
  if (state.rumble) motor?.playEffect("dual-rumble", { duration: 160, strongMagnitude: 1, weakMagnitude: 0.6 }).catch(() => undefined);
}

/** Set while a gamepad was the last thing used; the names on the buttons follow it. */
let inHand: PadKind | null = null;
window.addEventListener("keydown", () => {
  if (!inHand) return;
  inHand = null;
  render();
});
const hint = (action: Action): string => (inHand && padName(action, inHand)) || keyName(keyFor(action, state.keys), lang());

function pollGamepad(dt: number): void {
  const pad = navigator.getGamepads?.()[0];
  const active = pad && (pad.buttons.some((b) => b.pressed) || pad.axes.some((v) => Math.abs(v) > 0.3));
  const kind = active ? padKind(pad.id) : null;
  if (kind && kind !== inHand) {
    inHand = kind;
    render();
  }
  // Menus and open panels: the cross walks, A picks, B goes back.
  if (pad && (!session || (sheet && !READ_WHILE_SHOOTING.has(sheet)))) {
    const now = pad.buttons.map((b) => b.pressed);
    const fresh = (i: number) => now[i] && !padPrev[i];
    for (const [i, dx, dy] of [[12, 0, -1], [13, 0, 1], [14, -1, 0], [15, 1, 0]] as const) if (fresh(i)) stepFocus(dx, dy);
    if (fresh(0)) (document.activeElement as HTMLElement | null)?.click?.();
    else if (fresh(1) || (fresh(9) && sheet)) {
      if (sheet) openSheet(null);
      else if (!titleOn) go("/");
    }
    padPrev = now;
    return;
  }
  if (!pad || !session) return;
  if (pad.buttons[9]?.pressed && !padPrev[9]) {
    padPrev = pad.buttons.map((b) => b.pressed);
    return openSheet("pause");
  }
  const pressed = pad.buttons.map((b) => b.pressed);
  const fresh = (i: number) => pressed[i] && !padPrev[i];
  const asked = askByPad(fresh);
  const edge = (i: number) => fresh(i) && !(asked && ASK_BUTTONS.includes(i));
  if (edge(12)) applyTypedOrDelta(1, 0);
  if (edge(13)) applyTypedOrDelta(-1, 0);
  if (edge(15)) applyTypedOrDelta(0, 1);
  if (edge(14)) applyTypedOrDelta(0, -1);
  if (edge(7)) pressTrigger();
  if (!pressed[7] && padPrev[7]) releaseTrigger();
  if (edge(6)) toggleScope();
  if (edge(3)) setMag(rifle.mag + 0.5);
  if (edge(0)) setMag(rifle.mag - 0.5);
  if (edge(1)) {
    if (sheet) openSheet(null);
    else if (!callouts.leave()) reload();
  }
  if (edge(8)) newGroup();
  // Either stick aims. A pressed stick or X / square holds the breath.
  const { fovDeg } = viewScale();
  const strongest = (a: number, b: number) => (Math.abs(a) > Math.abs(b) ? a : b);
  const lim = currentLimits();
  handAim(
    stickRate(strongest(pad.axes[0] ?? 0, pad.axes[2] ?? 0), fovDeg, state.sensitivity) * dt,
    -stickRate(strongest(pad.axes[1] ?? 0, pad.axes[3] ?? 0), fovDeg, state.sensitivity) * dt,
  );
  leanAim(aim, ((pressed[5] ? 1 : 0) - (pressed[4] ? 1 : 0)) * 14 * dt, lim);
  const holds = Boolean(pressed[2] || pressed[10] || pressed[11]);
  if (state.access.breathToggle) {
    if (holds && !padHolding) shooter.holding = !shooter.holding;
  } else if (holds !== padHolding) shooter.holding = holds;
  padHolding = holds;
  padPrev = pressed;
}

function navBtn(label: string, onClick: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

const PICTURE = { low: ["düşük", "low"], medium: ["orta", "medium"], high: ["yüksek", "high"], ultra: ["çok yüksek", "ultra"] } as const;
const fpsBadge = document.createElement("div");
fpsBadge.className = "fps-badge";
fpsBadge.setAttribute("aria-hidden", "true");
document.body.append(fpsBadge);

/** Speed in the corner, off unless the player asks for it. */
function showPace(): void {
  const on = Boolean(state.showFps && world && location.hash.includes("sandbox"));
  fpsBadge.hidden = !on;
  if (!on) return;
  const { fps, resolution } = world!.pace();
  const text = fps ? `${Math.round(fps)} FPS${resolution < 0.99 ? ` · ${lang() === "tr" ? "çözünürlük" : "resolution"} %${Math.round(resolution * 100)}` : ""}` : "";
  fpsBadge.hidden = !text;
  if (fpsBadge.textContent !== text) fpsBadge.textContent = text;
}

const loadingScreen = document.createElement("div");
loadingScreen.className = "loading-screen";
loadingScreen.hidden = true;
loadingScreen.setAttribute("role", "status");
loadingScreen.innerHTML = "<div><strong></strong><div class='loading-bar'><span></span></div><em></em></div>";
document.body.append(loadingScreen);

function rangeLoading(): boolean {
  return Boolean(world && session && !world.progress().ready);
}

let toldMissing = false;
/** The range opens without a file that never came. Say so once, and offer another try. */
function tellMissing(): void {
  const failed = world?.progress().failed ?? [];
  if (toldMissing || !failed.length) return;
  toldMissing = true;
  console.warn("Range files that did not load:", failed.join(", "));
  const box = el("div", "update-note missing-note");
  box.append(
    Object.assign(document.createElement("span"), { textContent: word(`${failed.length} dosya gelmedi. Poligon eksik görünebilir.`, `${failed.length} files did not arrive. Parts of the range may be missing.`) }),
    btn(word("Yeniden yükle", "Load again"), () => location.reload()),
    btn(word("Böyle devam et", "Go on without"), () => box.remove(), "quiet"),
  );
  document.body.append(box);
}

/** Covers the range until the rifle, the shooter and the bench are all there. */
function paintLoading(): void {
  const on = rangeLoading();
  if (loadingScreen.hidden === on) {
    loadingScreen.hidden = !on;
    if (on) loadingScreen.style.backgroundImage = `linear-gradient(rgba(12, 14, 16, 0.55), rgba(12, 14, 16, 0.55)), url("${mapPicture(rangeMap().id)}")`;
    if (!on) tellMissing();
    document.body.classList.toggle("loading", on);
  }
  if (!on) return;
  const progress = world!.progress();
  const share = Math.round(progress.share * 100);
  loadingScreen.querySelector("strong")!.textContent = lang() === "tr" ? "Poligon hazırlanıyor" : "Setting up the range";
  loadingScreen.querySelector("em")!.textContent = `${progress.step === "files" ? word("Modeller ve dokular geliyor", "Fetching models and textures") : word("Ekran kartı hazırlanıyor", "Preparing the graphics card")} · ${word(`%${share}`, `${share}%`)}`;
  loadingScreen.querySelector("span")!.style.width = `${share}%`;
}

let onBattery = Boolean(desktop?.onBattery);
let lastDrawn = 0;

function currentPace() {
  return paceFor(state, desktop?.displayHz ?? 60, onBattery);
}

/** Menus need no more than 30 pictures a second, so the fans stay off there. */
function loop(now: number): void {
  requestAnimationFrame(loop);
  const pace = currentPace();
  if (!frameDue(now, lastDrawn, session ? pace.cap : Math.min(pace.cap || 30, 30))) return;
  lastDrawn = now;
  world?.setBudget(pace.target, pace.scale, state.renderScale);
  frame(now);
  tickSpeedTest(now);
  if ((desktop && !state.measured || measureSoon) && !speedTest && session && world?.progress().ready) measureMachine();
}

/** Seconds each preset is watched, after one and a half to settle. */
const SPEED_TEST_S = 8;
let speedTest: { frames: number[]; from: number; last: number; rows: Speed[]; was: typeof state.quality; box: HTMLElement } | null = null;

/** Medium, then high, on the range that is open: real pictures at the display's own pace. Nothing is sent. */
function startSpeedTest(): void {
  const box = el("div", "update-note");
  box.setAttribute("role", "status");
  speedTest = { frames: [], from: 0, last: 0, rows: [], was: state.quality, box };
  state.quality = "medium";
  go("/sandbox");
}

function tickSpeedTest(now: number): void {
  const s = speedTest;
  if (!s) return;
  if (!session) return endSpeedTest(false);
  if (!world?.progress().ready) {
    s.from = 0;
    return;
  }
  if (!s.from) {
    s.from = now;
    s.frames.length = 0;
    s.box.replaceChildren(text("span", "", word(`Hız testi sürüyor: ${s.rows.length + 1} / 2`, `Speed test running: ${s.rows.length + 1} of 2`)));
    document.body.append(s.box);
  }
  // A hidden window stops drawing. That gap is not the machine's speed.
  if (now - s.from > 1500 && now - s.last < 1000) s.frames.push(now - s.last);
  s.last = now;
  if (now - s.from < 1500 + SPEED_TEST_S * 1000) return;
  const r = world.report()!;
  s.rows.push({ preset: s.rows.length ? "high" : "medium", ...speedOf(s.frames), resolution: world.pace().resolution, pictureMs: world.measure(), costs: world.costs(), width: r.width, height: r.height });
  s.from = 0;
  if (s.rows.length === 2) return endSpeedTest(true);
  state.quality = "high";
  syncRange();
}

function endSpeedTest(done: boolean): void {
  const s = speedTest!;
  speedTest = null;
  state.quality = s.was;
  persist();
  s.box.remove();
  if (!done) return;
  syncRange();
  const out = speedText(s.rows, { version: BUILD.version, gpu: world!.report()!.gpu, displayHz: desktop?.displayHz ?? 60, map: rangeMap().name[lang()] });
  desktop?.log(out.replaceAll("\n", " · "));
  const box = el("div", "update-note speed-note");
  box.append(
    Object.assign(document.createElement("pre"), { textContent: out }),
    btn(word("Kopyala", "Copy"), () => void navigator.clipboard.writeText(out).catch(() => {})),
    btn(word("Kapat", "Close"), () => box.remove(), "quiet"),
  );
  document.body.append(box);
}

/** Picks the preset this machine can hold. Runs once, and again from the settings page. */
let measureSoon = false;
function measureMachine(): void {
  measureSoon = false;
  state.measured = true;
  const ms = world!.measure();
  // The clock measured a full-resolution "high" picture; saving power is a separate choice on top of it.
  state.quality = presetFor(ms, Math.min(desktop?.displayHz ?? 60, 60));
  desktop?.log(`measured ${ms.toFixed(1)} ms a picture, chose ${state.quality} · ${JSON.stringify(world!.report())}`);
  persist();
  syncRange();
}

/** What holds the rifle now, and what that does to the sway. */
function supportLine(): string {
  const { bipod, rearBag, sling } = supportGear();
  const on = (yes: boolean) => (yes ? word("değiyor", "touching") : word("yok", "none"));
  const low = ["bench", "prone", "barricade", "sitting"].includes(shooter.position);
  return `${t(shooter.position)} · ${word("çatal ayak", "bipod")} ${on(bipod && low)} · ${word("arka torba", "rear bag")} ${on(rearBag && (shooter.position === "bench" || shooter.position === "prone"))}${sling ? word(" · kayış", " · sling") : ""} · ${word("salınım", "sway")} ×${currentSupport().toFixed(2)}`;
}

/** F3 goes round: off, numbers, numbers with the lines drawn over the range. */
function cycleDebug(): void {
  const next = debugPanel.hidden ? 1 : debugLines ? 0 : 2;
  debugPanel.hidden = next === 0;
  debugLines = next === 2;
  world?.setDebug(debugLines);
}
let debugLines = false;
const debugPanel = document.createElement("pre");
debugPanel.className = "debug-panel";
debugPanel.hidden = true;
document.body.append(debugPanel);
window.setInterval(() => {
  const r = debugPanel.hidden ? null : world?.report();
  if (!r) return;
  debugPanel.textContent = [
    `${r.fps} FPS · ${r.frameMs.toFixed(1)} ms`,
    `${r.backend} · ${r.gpu}`,
    `${r.width}×${r.height} px · ${state.quality}`,
    `${r.calls} draw calls · ${r.triangles.toLocaleString("en")} triangles`,
    `${r.textures} textures · ${r.geometries} geometries · ${r.heapMb} MB heap`,
    supportLine(),
    ...(debugLines ? [word("sarı atış hattı · kırmızı hedef yerleri · mavi katı cisimler · yeşil rüzgâr bölgeleri", "yellow firing corridor · red target stands · blue solid bounds · green wind zones")] : []),
  ].join("\n");
}, 500);

/** For pictures and checks: holds the bullet at a share of its flight. Null lets it go. */
let heldAt: number | null = null;
(window as unknown as { __zbFly: (share: number | null) => void }).__zbFly = (share) => (heldAt = share);

/** Bullets move only while the game does. A slow machine may take big steps: where a bullet lands was settled long ago. */
function tickFlights(dt: number): void {
  const last = flights.latest;
  if (last && last.what.into !== session?.shots) {
    flights.clear();
    world?.dropFlights();
  } else if (last && heldAt !== null) last.a.elapsed = last.a.delayS + last.a.shownS * heldAt;
  else if (!menuOpen && sheet !== "pause") flights.tick(dt);
  document.body.classList.toggle("flying", flights.count > 0);
  const fire = document.querySelector<HTMLElement>(".fire-btn");
  if (!fire) return;
  const waits = flights.locked;
  fire.style.setProperty("--flown", waits ? flights.share.toFixed(3) : "0");
  if (fire.classList.contains("waits") === waits) return;
  fire.classList.toggle("waits", waits);
  fire.querySelector("em")!.textContent = waits ? word("Uçuşta", "Flight") : t("fire");
}

function frame(now: number): void {
  showPace();
  paintLoading();
  const past = (now - lastFrame) / 1000;
  const dt = Math.min(0.05, past);
  lastFrame = now;
  tickShooter(shooter, dt, now);
  keptPress(now);
  if (squeezing && (!shooter.pressing || shooter.trigger >= 0.94)) {
    squeezing = false;
    releaseTrigger();
  }
  coolBarrel(barrel, dt);
  pollGamepad(dt);
  applyHeldKeys(dt);
  if (session) {
    followAim();
    // The hands stand still with the picture at a hit.
    if (guestDistanceM === null && !world?.stands) tickAim(aim, shooter, currentSupport(), dt);
    const led = match.guided() ?? together.guided(aim.yaw, aim.pitch);
    if (led) Object.assign(aim, led);
    rifle.cantDeg = baseCantDeg + aim.cantDeg;
  }
  if (session)
    tracer.push({
      t: now / 1000, xMoa: moaOf(aimYaw(aim)), yMoa: moaOf(aimPitch(aim)), handX: moaOf(aim.yaw), handY: moaOf(aim.pitch), trigger: shooter.trigger,
    });
  if (shooter.pressing) {
    replay.samples.push({
      t: now,
      breath: shooter.breath,
      trigger: shooter.trigger,
      wobbleX: (aimYaw(aim) * 10800) / Math.PI,
      wobbleY: (aimPitch(aim) * 10800) / Math.PI,
    });
  }
  if (replaying) {
    replayT += dt;
    paintReplay();
    if (replayT > 2.2) replaying = false;
  }
  together.tick(now);
  match.tick(now);
  if (session?.kind === "sandbox" && !state.tutorialDone && guestDistanceM === null && !world?.scouting && !sheet && !rangeLoading()) callouts.tick();
  else callouts.hide();
  if (world && titleOn) {
    world.resize();
    world.showTitle(titleCamera(now / 1000, titleMouse.x, titleMouse.y, calmNow(state.access, lessMotion.matches)));
    world.setWind(windNow());
    world.render();
    world.canvas.classList.toggle("up", world.progress().ready);
  }
  if (world && session) {
    world.resize();
    easeMag(dt);
    world.setAim(aimYaw(aim), aimPitch(aim), rifle.cantDeg);
    world.setBody({ breath: shooter.breath, holding: shooter.holding, trigger: shooter.trigger });
    world.setWind(windNow());
    passDaylight(dt);
    world.setBarrelHaze(barrelHaze(barrel, meanCross(windNow())));
    windHeard(windNow()[0].speedMps);
    world.render();
    shotUi.tick();
    const overlay = document.querySelector<HTMLCanvasElement>("#reticle");
    if (overlay && session) {
      drawReticle(
        overlay,
        rifle.profile.unit,
        session.distanceM,
        shownMag,
        rifle.cantDeg,
        session.marker,
        paperSize().h,
        aimPointM(aim, world.eyeToTargetM()),
        laneView || shotUi.watching || world.scouting ? "lane" : scopedIn ? "scope" : "eye",
        rifle.profile.reticle,
        rifle.profile.magTrue,
        {
          focalPlane: rifle.profile.focalPlane,
          magMax: rifle.profile.magMax,
          eyeOffsetM,
          eyeRelief,
          glass: glassTier(state.loadout.scopeId),
          illuminated: rifle.profile.reticle === "Hellfire Quadplex",
          illum,
          scale: state.reticleStyle === "scale",
          grid: state.reticleGrid,
          ink: state.reticleInk,
          opacity: state.reticleOpacity,
          outline: state.reticleOutline,
          lang: lang(),
        },
      );
    }
    if (overlay && spotting.on) spotting.paint(overlay, word(`Tekerlek büyütür, fare gezdirir. ${hint("spotting")} ya da Esc ile tüfeğe dön.`, `The wheel zooms, the mouse looks around. ${hint("spotting")} or Esc goes back to the rifle.`));
    if (overlay && !laneView && !shotUi.watching && !world.scouting) {
      const last = flights.latest;
      if (hitMark && hitMark.into !== session.shots) hitMark = null;
      const markedS = hitMark ? (now - hitMark.at) / 1000 : 0;
      const shown = !state.tracer ? null : last ? last.what.flight : hitMark && state.flightPath && markedS < SHOT_FEEL.pathLingerS ? hitMark.flight : null;
      paintFlightHud(overlay, {
        scoped: scopedIn,
        bullet: last && state.tracer ? { ...world.bulletInGlass(last.what.flight, last.a), slow: slowness(last.a), on: last.a.elapsed > last.a.delayS } : null,
        path: shown ? world.pathInGlass(shown, last ? trueTime(last.a) : hitMark!.endS) : [],
        pathFade: last ? 1 : 1 - markedS / SHOT_FEEL.pathLingerS,
        ink: state.tracerInk,
        hit: hitMark && (hitMark.on || state.missMark) ? { ...world.pointInGlass(hitMark.spot), on: hitMark.on, steel: hitMark.steel, sinceS: markedS, text: hitWords(hitMark) } : null,
        target: world.scouting || session.stage?.spec.scoring === "repair" ? null : world.targetInGlass(),
        targetM: session.distanceM,
        leanDeg: state.loadout.levelId ? rifle.cantDeg : null,
        sinceShotS: scopedIn ? (now - firedAt) / 1000 : 9,
        calm: calmNow(state.access, lessMotion.matches),
        lang: lang(),
      });
    }
    const open = openTarget();
    const ink = open && !shotUi.watching && !world.scouting ? overlay?.getContext("2d") : null;
    if (open && ink) {
      const fade = markerFade(scopedIn, rifle.mag, rifle.profile.magMax);
      const seen = fade > 0 ? world.targetsOnScreen() : [];
      paintMarkers(ink, seen.map((m) => ({ x: m.x, y: m.y, text: rangeLabel(m.rangeM), now: m.id === open.id, closed: !isOpen(valleyTarget(m.id), rifle.profile) })), markerStyle(), state.markers.light, fade);
    }
    const worldCanvas = document.querySelector<HTMLCanvasElement>("#world");
    if (worldCanvas) worldCanvas.style.filter = "none";
    if (overlay && session) overlay.style.filter = diopter ? `blur(${Math.min(2.4, Math.abs(diopter) * 0.8).toFixed(2)}px)` : "none";
    paintFocalLesson();
  }
  tickFlights(Math.min(0.25, past));
  if (session?.stage) {
    if (tickStage(session.stage, now)) {
      stageOver(session.stage);
      render();
    }
    paintStageClock(session.stage, now);
  }
  if (session) {
    tickMagazine(magazine, performance.now());
    hud.tick(now);
    camera.tick(now / 1000);
    // A minute in the background is not a minute on the line.
    visitS += Math.min(0.5, Math.max(0, (now - visitAt) / 1000));
    visitAt = now;
  }
  paintHud();
  tickGauges({
    turret: `${rifle.elevClicks}/${rifle.windClicks}`,
    zoom: `${rifle.mag}`,
    parallax: `${rifle.parallaxM}`,
    // The compass turns with the view. A hand that only trembles does not count.
    compass: `${Math.round(aim.yaw * 90)}`,
    meters: shooter.holding || shooter.pressing ? String(now) : "",
    bar: `${session?.distanceM}`,
  }, state.gauges === "all" || !session || Boolean(sheet) || state.access.contrast || (state.guided && session.kind === "lesson"));
}

window.addEventListener("pagehide", () => {
  state.growth.playS = Math.round((state.growth.playS ?? 0) + visitS);
  visitS = 0;
  leave(state.beta);
  persist();
  rememberRange();
});
window.addEventListener("pageshow", (e) => e.persisted && back(state.beta));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) rememberRange();
  pauseAudio(document.hidden);
});
document.addEventListener("click", (e) => {
  if (!session && e.target instanceof Element && e.target.closest("button, a, [role=switch]")) playPress();
});
window.addEventListener("hashchange", () => {
  if (session && !session.stage?.spec.id.startsWith("duel-")) {
    const path = session.stage ? `/stage/${session.stage.spec.id}` : session.kind === "sandbox" ? "/sandbox" : `/lesson/${session.lessonId}`;
    state.lastPlace = path;
    const now = path === "/sandbox" ? { path, mapId: state.mapId, distanceM: session.distanceM } : { path };
    state.recent = [now, ...state.recent.filter((r) => r.path !== path || r.mapId !== now.mapId)].slice(0, 4);
  }
  rememberRange();
  persist();
  shotUi.reset();
  if (aimLocked()) freeMouse();
  scopedIn = true;
  laneView = false;
  sheet = null;
  menuOpen = false;
  if (session?.stage) rifle = freshRifle(state.profile, state.zeroDistanceM);
  if (spotting.on) toggleSpotting();
  session = null;
  render();
  window.scrollTo(0, 0);
});
watchTips();
let escapedAt = -1e9;
/** One room up: from a part of a section to its first page, and from there to the title. */
function goBack(): void {
  const up: Partial<Record<Route["name"], string>> = { wind: "/academy", workbook: "/academy", "stage-edit": "/stages", safe: "/rifle", paper: "/dope", progress: "/dope", pro: "/account", online: "/together" };
  go(up[parseHash().name] ?? "/");
}
window.addEventListener("keydown", (e) => {
  if (!session) {
    // Outside the range Escape goes one step back, unless something else on the page wants it first.
    if (e.key === "Escape" && !e.defaultPrevented && parseHash().name !== "home" && !(e.target as HTMLElement | null)?.matches?.("select, textarea, input") && !document.querySelector("dialog[open], .term-box")) goBack();
    return;
  }
  const field = e.target as HTMLElement | null;
  if (e.key !== "Escape" && field?.matches?.("select, textarea, input:not([type='range'])")) return;
  if (e.key === "Escape") {
    if (spotting.on) return toggleSpotting();
    if (shotUi.enlarged) return shotUi.enlarge();
    // The same press may already have opened the pause panel.
    const does = escapeDoes({ sheet, watching: shotUi.watching, sinceUnlockMs: performance.now() - escapedAt });
    if (does === "nothing") return;
    shotUi.close();
    if (does === "close") openSheet(null);
    else if (does === "pause") openSheet("pause");
    else if (does === "back") openSheet("pause");
    return;
  }
  if (e.key === "F3" || (e.code === "KeyD" && e.shiftKey && (e.metaKey || e.ctrlKey))) {
    e.preventDefault();
    cycleDebug();
    return;
  }
  if (e.key === "F4") {
    e.preventDefault();
    return toggleFeelPanel(lang());
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  // Inside a panel the same key works the button under the finger.
  if (field?.closest?.("[role=dialog]") && field.matches("button, a, summary") && (e.code === "Space" || e.code === "Enter")) return;
  const action = actionFor(e.code, state.keys);
  if (!action) return;
  // A focused slider keeps its own arrow keys.
  if (field?.matches?.("input[type='range']") && e.code.startsWith("Arrow")) return;
  e.preventDefault();
  // A key that stays down by itself: one press on, the next off.
  const stays = (action === "breath" && state.access.breathToggle) || (action === "fine" && state.access.fineToggle);
  if (stays) {
    if (e.repeat) return;
    if (held.has(action)) held.delete(action);
    else held.add(action);
    if (action === "breath") shooter.holding = held.has(action);
    return;
  }
  held.add(action);
  if (action === "breath") takeBreath();
  if (action === "fire" && !e.repeat) pressTrigger();
  const turns = ["elevUp", "elevDown", "windRight", "windLeft"].includes(action);
  if (!e.repeat || turns) run(action);
});
window.addEventListener("keyup", (e) => {
  const action = actionFor(e.code, state.keys);
  if (!action) return;
  if ((action === "breath" && state.access.breathToggle) || (action === "fine" && state.access.fineToggle)) return;
  held.delete(action);
  if (action === "breath") dropBreath();
  if (action === "fire") {
    if (shooter.pressing) e.preventDefault();
    releaseTrigger();
  }
});
const byHand = leapFilter();
document.addEventListener("mousemove", (e) => {
  if (!aimLocked()) wakeGauges();
  if (aimLocked() && byHand(e.movementX, e.movementY, e.timeStamp)) aimByPixels(e.movementX, e.movementY);
});
document.addEventListener("mousedown", (e) => {
  if (!aimLocked()) return;
  e.preventDefault();
  if (e.button === 0) pressTrigger();
  if (e.button === 2) toggleScope();
});
document.addEventListener("mouseup", (e) => {
  if (aimLocked() && e.button === 0) releaseTrigger();
});
document.addEventListener("wheel", (e) => {
  if (aimLocked()) onAimWheel(e);
}, { passive: false });
document.addEventListener("contextmenu", (e) => {
  if (aimLocked()) e.preventDefault();
});
let heldBefore = false;
document.addEventListener("pointerlockchange", () => {
  // The news comes with the next picture. On a slow machine the mouse may have gone and come back by then, or two pieces of news tell of one change.
  const now = aimLocked();
  const same = now === heldBefore;
  heldBefore = now;
  if (now) freeing = false;
  if (same) return;
  document.body.classList.toggle("aiming", now);
  if (now) return shotUi.release();
  dropTrigger();
  const asked = freeing || shotUi.watching;
  freeing = false;
  if (!session || !unlockPauses({ asked, sheet, focused: document.hasFocus() })) return;
  escapedAt = performance.now();
  // Right after a shot Esc is for the card, which nobody can click while the game holds the mouse. The next one pauses.
  if (!shotUi.hold()) openSheet("pause");
});
window.addEventListener("blur", dropTrigger);
/** The computer goes to sleep: nothing is held, and the break page waits for the player. */
function rest(): void {
  dropTrigger();
  rememberRange();
  if (session && sheet !== "pause") openSheet("pause");
}

const caption = el("div", "caption");
caption.setAttribute("role", "status");
let captionOff = 0;
onSoundNote((note) => {
  if (!state.captions) return;
  const [sign, who, what] = {
    signal: ["▶", word("Atış hakemi", "Range officer"), word("Başlama sinyali", "Start signal")],
    steel: ["◎", word("Hedef", "Target"), word("Çelik çınladı", "Steel rings")],
    thud: ["●", word("Hedef", "Target"), word("Tok bir vuruş sesi", "A dull hit")],
    empty: ["○", word("Tüfek", "Rifle"), word("Boş tetik", "Click, empty")],
  }[note];
  caption.replaceChildren(text("b", "", `${sign} ${who}`), document.createTextNode(` ${what}`));
  document.body.append(caption);
  window.clearTimeout(captionOff);
  captionOff = window.setTimeout(() => caption.remove(), 1800);
});

/** The save is told about once, with a way out. */
function tellTrouble(): void {
  const kind = saveTrouble.kind;
  if (!kind || kind === toldTrouble) return;
  toldTrouble = kind;
  const box = el("div", "update-note");
  box.setAttribute("role", "alert");
  box.append(
    text("span", "", kind === "full" ? word("Kayıt yazılamadı, yer kalmamış. Bu oturum sürer ama saklanmaz.", "The save could not be written, there is no room. This session goes on but is not kept.") : word("Eski kayıt okunamadı. Bir kopyası duruyor, yeni kayıtla başladın.", "The old save could not be read. A copy is kept and you start with a new one.")),
    ...(kind === "full" ? [btn(word("Dosyaya kaydet", "Save to a file"), () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
      a.download = "zero-book-save.json";
      a.click();
      URL.revokeObjectURL(a.href);
    })] : []),
    btn(word("Tamam", "OK"), () => box.remove(), "quiet"),
  );
  document.body.append(box);
}
let toldTrouble: string | null = null;
window.setInterval(tellTrouble, 2000);

// The very first start goes straight to the bench: the first shot needs no menu.
if (!state.tutorialDone && !state.roundsFired && parseHash().name === "home") location.replace("#/sandbox");
applyDisplay();
render();
requestAnimationFrame(loop);
visit(state.beta, new Date().toISOString().slice(0, 10));
persist();
watchLine(word, !desktop, () => !session && !titleOn && render());
note("open");
if (online()) void import("./accountDesk").then((m) => m.comeBack()).then((back) => back && render());
if (document.readyState === "complete") window.setTimeout(fetchRest, 4000);
else window.addEventListener("load", () => window.setTimeout(fetchRest, 4000));
void loadRights();
if (online()) void api("GET", "month").then(setMonthPlan, () => {});
watchErrors(BUILD.version, () => world?.report()?.gpu ?? "");
if (desktop) {
  document.fonts.ready.then(() => requestAnimationFrame(() => desktop!.titleShown()));
  (window as unknown as { __zbSave: () => string }).__zbSave = () => JSON.stringify(state);
  desktop.onEvent((name, value) => {
    if (name === "battery") onBattery = Boolean(value);
    if (name === "prefs") {
      Object.assign(desktop!.prefs, value);
      if (location.hash === "#/settings") render();
    }
    if (name === "update") offerUpdate(String(value));
    if (name === "command") {
      if (value === "settings") go("/settings");
      if (value === "range") go("/sandbox");
      if (value === "lessons") go("/academy");
      if (value === "debug") cycleDebug();
      if (value === "pause" && session) openSheet("pause");
      if (value === "rest") rest();
    }
  });
}

function offerUpdate(version: string): void {
  const box = el("div", "update-note");
  box.append(
    Object.assign(document.createElement("span"), { textContent: word(`Yeni sürüm hazır: ${version}`, `New version ready: ${version}`) }),
    btn(word("Yeniden başlat ve kur", "Restart and install"), () => desktop?.installUpdate()),
    btn(word("Sonra", "Later"), () => box.remove(), "quiet"),
  );
  document.body.append(box);
}
// Inside another page, such as a claude.ai artifact, the host serves no worker file and the request only fails.
const ownPage = window.self === window.top && !desktop;
if (!ownPage) {
  // Nothing to register.
} else if ("serviceWorker" in navigator && location.hostname !== "127.0.0.1" && location.hostname !== "localhost") {
  keepOnComputer(word).catch(() => undefined);
} else if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((reg) => reg.unregister())).catch(() => undefined);
}
