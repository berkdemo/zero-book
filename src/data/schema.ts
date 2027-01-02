import type { GearLoadout } from "./gear";
import type { DuskMinutes } from "../game/daylight";
import type { Access } from "../game/access";
import type { Beta } from "../game/beta";
import type { ColdShot, Setup } from "../game/training";
import type { PaceChoice } from "../game/shotClock";
import type { TracerInk } from "./shotFeel";
import type { MapId } from "./maps";
import type { Readouts } from "../game/readouts";
import type { Weather } from "../game/valley";
import type { AudioLevels } from "../game/audio";
import type { GroupLog } from "../game/growth";
import type { GearChange, GearMark, Kit, OwnPart } from "../game/kits";
import type { PracticeSkill, RealSession } from "../game/practice";
import type { Attempt, Rival } from "../game/challenge";
import type { MoonChoice } from "../game/night";
import type { DrillResult } from "../game/pistol";
import type { Atmosphere } from "../ballistics/atmosphere";
import type { BatterySaver } from "../game/pace";
import type { KeyMap } from "../game/controls";
import type { AirChoice } from "../game/instruments";
import type { StageResult } from "../game/stageRun";
import type { StageSpec } from "./stages";
import type { TargetId } from "./targets";
/**
 * Equipment schema. MVP ships one editable profile; later catalogues
 * (rifles, scopes, ammo, suppressors) fill the same shapes.
 * Brand names can be swapped for generic labels by changing data only.
 */

export type DragModel = "G1" | "G7";
export type AngularUnit = "MOA" | "MRAD";
export type FocalPlane = "FFP" | "SFP";

export interface SourceNote {
  source: string;
  date: string;
}

export interface AmmoSpec {
  id: string;
  /** Described by the player. */
  own?: true;
  name: string;
  caliber: string;
  bulletWeightGr: number;
  diameterIn: number;
  muzzleVelocityMps: number;
  bc: number;
  dragModel: DragModel;
  /** The maker's figure for the other drag model, when both are printed. */
  bcAlt?: { bc: number; dragModel: DragModel };
  source?: SourceNote;
  /** Fields without a published figure. */
  unverified?: string[];
}

export interface ScopeSpec {
  id: string;
  name: string;
  magMin: number;
  magMax: number;
  unit: AngularUnit;
  clickValue: number;
  focalPlane: FocalPlane;
  parallaxMinYd: number;
  source?: SourceNote;
}

export interface RifleSpec {
  id: string;
  name: string;
  caliber: string;
  barrelIn: number;
  twistIn: number;
  sightHeightIn: number;
  ammoId: string;
  scopeId: string;
  source?: SourceNote;
}

/** Player-facing editable profile used by the solver and the range. */
export interface RifleProfile {
  id: string;
  name: string;
  caliber: string;
  ammoId: string;
  bulletWeightGr: number;
  diameterIn: number;
  muzzleVelocityMps: number;
  bc: number;
  dragModel: DragModel;
  sightHeightIn: number;
  twistIn: number;
  barrelIn: number;
  scopeName: string;
  magMin: number;
  magMax: number;
  unit: AngularUnit;
  clickValue: number;
  focalPlane: FocalPlane;
  suppressorPoiMoa?: number;
  laserHeightIn?: number;
  boxVelocityMps?: number;
  chronoVelocityMps?: number | null;
  parallaxFixedM?: number;
  reticle?: string;
  travelMoa?: number;
  moaPerRev?: number;
  magTrue?: number;
  /** Extra elevation built into a canted base, MOA. Zeroing absorbs it. */
  baseCantMoa?: number;
  /** Rifle, glass and can together, compared with the owner's kit at 1. */
  swayFactor?: number;
  kickFactor?: number;
  weightKg?: number;
  /** Peak level of the shot, dB. */
  blastDb?: number;
  /** The shooter works the bolt by hand. */
  manualAction?: boolean;
}

export interface DopeEntry {
  id: string;
  createdAt: string;
  rifleName: string;
  ammo: string;
  zeroDistanceM: number;
  sightHeightIn: number;
  velocityMps: number;
  bc: number;
  dragModel: DragModel;
  scopeUnit: AngularUnit;
  clickValue: number;
  notes: string;
  confirmed: boolean;
}

export type Language = "tr" | "en";
export type Position = "bench" | "prone" | "sitting" | "kneeling" | "standing" | "barricade";

export interface LastRange {
  mapId: string;
  /** Turret clicks only mean something on the gear they were set on. */
  gear: string;
  distanceM: number;
  mag: number;
  elevClicks: number;
  windClicks: number;
  windMps: number;
  windClock: number;
  /** The group that was being shot, while it still lacks shots, and the sheet it is on. */
  group?: { paper: string; shots: { xM: number; yM: number; [more: string]: unknown }[] };
}

/** A range built in the editor or received as a link. */
export interface OwnRange {
  spec: StageSpec;
  /** How many voted, and the sum of their marks from 1 to 5. */
  votes: [count: number, sum: number];
  mine: boolean;
  /** This player's own mark. */
  rated?: number;
}

export interface SavedState {
  version: 2;
  language: Language;
  units: "us" | "metric";
  /** Air and speed, each in its own unit. */
  readouts: Readouts;
  leftHanded: boolean;
  guided: boolean;
  /** Bars for air and trigger beside the fire button. Auto: only in the guided mode. */
  bodyMeters: "auto" | "on" | "off";
  /** A camera by the target sends its picture to the line. */
  targetCamera: boolean;
  dark: boolean;
  largeText: boolean;
  dominantEye: "right" | "left";
  sensitivity: number;
  invertX: boolean;
  /** Rows of the range card: the lanes of the map, or a fixed step in metres. */
  cardStep: 0 | 25 | 50 | 100;
  cardFull: boolean;
  invertY: boolean;
  position: Position;
  /** Where free practice was left: the lane, the glass and the turrets. */
  lastRange: LastRange | null;
  bipod: boolean;
  rearBag: boolean;
  sling: boolean;
  /** Face on every lane that has no choice of its own. */
  targetId: TargetId;
  /** The player's own face for a lane, keyed by its distance in metres. */
  laneTargets: Record<string, TargetId>;
  mapId: MapId;
  /** Firing position and target last used in the open valley. */
  valley: { stand: "hut" | "ridge" | "rock" | "grass"; target: string } | null;
  weather: Weather;
  /** Rounds through the player's barrel since it was cleaned. */
  sinceClean: number;
  pistol: { pistolId: string; ammoId: string; sightId: string; coWitness: boolean; hand: "right" | "left"; grip: number; distanceM: number; lessons: string[]; best: Record<string, DrillResult> };
  /** Real papers read from photos. Offsets in metres, + is right and up. */
  realGroups: { date: string; rangeM: number; shots: number; spreadM: number; xM: number; yM: number; targetId: string }[];
  /** Best attempt at each stage. */
  stageBest: Record<string, StageResult>;
  ranges: OwnRange[];
  /** Range markers over the targets of the valley. Until a style is chosen they show with the coach and stay off without. */
  markers: { style: "diamond" | "outline" | "off" | null; light: number };
  groupSize: 2 | 3 | 5;
  loadout: GearLoadout;
  timeOfDay: "morning" | "midday" | "evening" | "night";
  /** Free practice at noon: minutes until dusk. 0 keeps the sun where it is. */
  duskMinutes: DuskMinutes;
  /** What is on the rifle at night. An empty device means the day scope. */
  night: { device: string; palette: "white" | "black"; light: boolean; moon: MoonChoice };
  instrumentTier: "cheap" | "good";
  earPro: "off" | "passive" | "electronic";
  /** Master volume, 0 to 1. */
  volume: number;
  levels: AudioLevels;
  nightListening: boolean;
  /** Brighter or darker picture, stops. */
  exposureEv: number;
  /** How bright light is bent into what a screen can show. */
  filmCurve: "aces" | "agx";
  /** Only the wind and the rounds stay on screen, the rest shows when it changes. Or everything, always. */
  gauges: "brief" | "all";
  reticleOpacity: number;
  reticleOutline: boolean;
  /** Dot grid and 1 m bars on the numbered cross. Off unless asked for. */
  reticleGrid: boolean;
  reticleInk: "white" | "black" | "yellow";
  /** The zero of every rifle, scope, load and suppressor shot so far, by `zeroKey`. */
  zeros: Record<string, { zeroM: number; air: { temperatureC: number; pressureHpa: number; humidity: number; altitudeM: number } | null; unsure?: boolean }>;
  /** The scope was taken off or moved since this zero was shot. It is kept, and shown as not confirmed. */
  zeroUnsure: boolean;
  /** Last power used on each scope. */
  mags: Record<string, number>;
  /** Keys the player changed. Everything else keeps its default. */
  keys: KeyMap;
  /** Air set by hand on the range. Empty means the range's own air. */
  air: AirChoice;
  /** Air on the day the zero was saved. */
  zeroAir: Atmosphere | null;
  spinDrift: boolean;
  coriolis: boolean;
  /** Up or down kick of a crosswind at the muzzle. */
  windJump: boolean;
  /** Size, contrast, colour, motion and help with the hands. */
  access: Access;
  /** Notes and counts for the makers. They leave only in a file the player saves. */
  beta: Beta;
  /** "scale" is the numbered MOA cross. "factory" is the cross etched in the chosen scope. */
  reticleStyle: "scale" | "factory";
  /** The glowing dot that shows the bullet in flight. */
  tracer: boolean;
  tracerInk: TracerInk;
  /** Dashed path that stays for a moment after the hit. */
  flightPath: boolean;
  /** A cross in the glass where a bullet that missed crossed the plane of the target. */
  missMark: boolean;
  flightPace: PaceChoice;
  /** How much the card after a shot gives away. */
  shotCard: "clicks" | "offset" | "hit";
  quality: "low" | "medium" | "high" | "ultra";
  /** Frames per second in the corner. */
  showFps?: boolean;
  /** Pixels of the 3D picture as a share of the display's own. 0 leaves it to the preset. */
  renderScale: number;
  fpsCap: number;
  batterySaver: BatterySaver;
  batteryFps: number;
  /** Aiming outside the glass, on top of `sensitivity`. */
  wideSensitivity: number;
  pointer: "mouse" | "trackpad";
  rumble: boolean;
  /** The first start has measured this machine and chosen a preset. */
  measured: boolean;
  /** The pointers of the first visit were followed or skipped. */
  tutorialDone: boolean;
  /** Where the player last had the rifle in hand, for Continue. */
  lastPlace: string | null;
  /** Panels as they were left. */
  coachOpen: boolean;
  windFolded: boolean;
  /** The last places played, newest first. */
  recent: { path: string; mapId?: string; distanceM?: number }[];
  newsSeen: number;
  /** A partly translated language shown over the English one. */
  locale: string | null;
  /** Sounds that carry a message are also written on the screen. */
  captions: boolean;
  /** What the progress page is drawn from. */
  /** Kits saved by name, parts the player described, marks on parts, and what was swapped when. */
  kits: Kit[];
  ownParts: OwnPart[];
  gearMarks: Record<string, GearMark>;
  gearLog: GearChange[];
  growth: { groups: GroupLog[]; daily: Record<string, number>; windBest: number | null; skill: "beginner" | "mid" | "senior" | null; cleanKills: number; roundsToZero: number | null; real?: RealSession[]; skipped?: { day: number; skills: PracticeSkill[] }; weeks?: Record<string, number>; seen?: number; playS?: number; showcase?: string[]; first?: Attempt[]; rivals?: Rival[]; finish?: string; patient?: boolean };
  powderTempC: number;
  lotDeltaMps: number;
  /** Number of the box in use. 0: the first one, at the speed on its label. */
  lot: number;
  /** What a degree of powder temperature does to the speed, m/s. */
  powderPerC: number;
  /** Air of the day the chronograph was read, by load and rifle (`zeroKey`). */
  chronoDays: Record<string, { date: string; mps: number; temperatureC: number; pressureHpa: number; powderC: number }>;
  pricePerRound: number;
  roundsFired: number;
  bestGroup: { distanceM: number; spreadM: number; shots: { xM: number; yM: number }[] } | null;
  /** How the caps sit: their own zero, and a paint line across cap and body. */
  caps: Record<"elev" | "wind", { zero: number; line: number | null }>;
  turretNotebook: { turns: number; clicks: number; stop: "down" | "up"; zeroM: number; note: string } | null;
  profile: RifleProfile;
  /** Mechanical zero currently on the rifle, metres. */
  zeroDistanceM: number | null;
  lessonsDone: string[];
  /** Question lessons: how much help, what is finished, where a begun one stands, which questions went wrong. */
  workbook: { level: "guided" | "standard" | "pro"; done: string[]; at: Record<string, { step: number; seed: number }>; missed: string[] };
  dope: DopeEntry[];
  /** Lanes saved for training, and the first shot of each day's cold barrel. */
  setups: Setup[];
  coldShots: ColdShot[];
}
