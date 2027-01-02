import { groundOf } from "../data/grounds";
import type { UnitSystem } from "../ballistics/units";
import { windComponents, type WindState } from "../game/wind";
import type { WindZones } from "../game/windField";
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { unpacker } from "./packed";
import { packedWith } from "./pictures";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { landOf } from "../data/lands";
import { mapById, type MapId } from "../data/maps";
import { buildRange, type EnvHandles } from "./rangeEnv";
import { buildTunnel, LAMP_LIGHT, TUNNEL } from "./tunnelEnv";
import { buildValley } from "./valleyEnv";
import { restDrop, STANDS, TARGET_M, targetsOf, VALLEY, valleyHeight, type Stand } from "../data/valley";
import { AIM_Y, isSteel } from "./targetStand";
import type { Position } from "../data/schema";
import { FreshSheet } from "./freshSheet";
import { AIR_FROM_M, CLEAR_M } from "./air";
import { Hills } from "./hills";
import { GRADE, GRADE_GLSL, Post } from "./post";
import { WEAPON_LIGHT, type NightDevice } from "../data/night";
import { lampLux, moonLux, rowsShown } from "../game/night";
import { LAYER, type Sight } from "./plants";
import { SunShadows } from "./shadows";
import { rifleFirst } from "./loadOrder";
import { RangeLife, RIFLE_ON_BENCH_Y } from "./rangeLife";
import { visibilityM, type Weather } from "../game/valley";
import { Brass } from "./brass";
import { Rain } from "./rain";
import { Clouds } from "./clouds";
import { SkyBlend, type SkySide } from "./skyBlend";
import { buildDebugView, dropDebugView } from "./debugView";
import { DUST, LAMP_DUST, POLLEN, Snow, setCover, setMist, setPools, takeWeather, type Flake } from "./snow";
import { STILL, type BodyState } from "./people";
import { onFace, targetById } from "../data/targets";
import { holeTexture, splashTexture, type PaperKind } from "./textures";
import { SHOT_FEEL, type TracerInk } from "../data/shotFeel";
import { flightAt, type Flight, type FlightPoint } from "../game/flight";
import { trueTime, type Airborne } from "../game/shotClock";
import { FlashGate } from "../game/access";
import { nextResolution } from "../game/speedTest";
import { easeLens, HitStop, Trauma, type Weight } from "../game/feel";
import { bulletMesh, FlightFx } from "./flightFx";
import { MIL_STEP, paintPublished, paintReticle, paintScaleReticle, reticleId, scaleSteps, type ReticleOptics, type ReticleInk } from "./reticleArt";
import { SCALE_CROSS, publishedReticle } from "../data/reticles";
import { moaToMeters } from "../game/focal";
import { paintScopeGlass, type GlassTier } from "./scopeOptics";
import { BIPOD_HEAD, loadRifleModel } from "./rifleModel";
import { glassSide, SCOPE_AHEAD_M, SCOPE_RADIUS, scopeFovDeg, scopePixelsPerMetre, useTrueField } from "./fov";

export interface RangeShot {
  xM: number;
  yM: number;
  /** Turret setting at the break. Holes of an earlier setting are drawn faint. */
  dial?: string;
}

export type QualityPreset = "low" | "medium" | "high" | "ultra";

/** msaa 0 means the plain path: no glow, contact shade, focus or grade. */
const QUALITY: Record<QualityPreset, { pixels: number; cascades: number; shadowMap: number; ao: number; msaa: number; smaa?: boolean }> = {
  low: { pixels: 0.75, cascades: 0, shadowMap: 0, ao: 0, msaa: 0 },
  medium: { pixels: 1.25, cascades: 2, shadowMap: 1024, ao: 6, msaa: 2 },
  high: { pixels: 1.5, cascades: 3, shadowMap: 2048, ao: 12, msaa: 4, smaa: true },
  ultra: { pixels: 2, cascades: 4, shadowMap: 3072, ao: 20, msaa: 8, smaa: true },
};

type TimeOfDay = "morning" | "midday" | "evening" | "night";
/** x from, x to, z front, z back of what keeps the sky off the ground. */
type Roof = [number, number, number, number];
const lineRoof = (id: string): Roof => [groundOf(id).pad[0] + 0.25, groundOf(id).pad[1] - 0.25, -0.7, 3.7];
const HUT_ROOF: Roof = [STANDS[0].x - 2.7, STANDS[0].x + 2.7, STANDS[0].z - 1.45, STANDS[0].z + 3.55];
const NO_ROOF: Roof = [1e6, -1e6, 1e6, -1e6];

/** Ranges whose ground gives dust where others give pollen. */
const DRY = new Set(["texas", "arizona", "anatolia"]);

/** The shooting bench: boards that catch the brass. */
const BENCH_TOP = { x0: -0.85, x1: 0.85, z0: -0.36, z1: 1.04, topM: 0.82 };
/** Middle of the ejection port, from the muzzle: right side, behind the barrel. */
const PORT = new THREE.Vector3(0.032, 0.004, 0.47);

const SKIES: Record<TimeOfDay, string> = { morning: "morning_1k", midday: "texas_2k", evening: "evening_1k", night: "evening_1k" };
const DAY: Record<TimeOfDay, { sun: string; power: number; fill: number; sky: number; exposure: number }> = {
  morning: { sun: "#ffcf96", power: 2.9, fill: 0.7, sky: 1, exposure: 1 },
  midday: { sun: "#fff1d6", power: 2.2, fill: 0.6, sky: 1.02, exposure: 1 },
  evening: { sun: "#ffa155", power: 5.2, fill: 0.64, sky: 0.58, exposure: 1.1 },
  night: { sun: "#b9c9ee", power: 0.16, fill: 0.03, sky: 0, exposure: 0.95 },
};

const LANE_HALF_M = 1.6;
/** How long one hour takes to turn into another when the player picks it. */
const HOUR_CHANGE_MS = 1600;

/** Everything an hour of the day sets. */
interface HourLight {
  tod: TimeOfDay;
  exposure: number;
  /** Where the sun stands: round the horizon and above it, radians. */
  side: number;
  height: number;
  color: THREE.Color;
  power: number;
  lamps: number;
  fx: number;
  mist: number;
  /** Light on the sheet, which is drawn without lamps. */
  paper: number;
  air: THREE.Color;
  sky: SkySide;
}

function mixLight(a: HourLight, b: HourLight, k: number): HourLight {
  const mix = (x: number, y: number) => x + (y - x) * k;
  const way = Math.atan2(Math.sin(b.side - a.side), Math.cos(b.side - a.side));
  return {
    tod: k < 0.5 ? a.tod : b.tod,
    exposure: mix(a.exposure, b.exposure), side: a.side + way * k, height: mix(a.height, b.height),
    color: a.color.clone().lerp(b.color, k), power: mix(a.power, b.power),
    // The lamps come on when it is already getting dark.
    lamps: mix(a.lamps, b.lamps) > 0.6 ? (mix(a.lamps, b.lamps) - 0.6) / 0.4 : 0,
    fx: mix(a.fx, b.fx), mist: mix(a.mist, b.mist), paper: mix(a.paper, b.paper), air: a.air.clone().lerp(b.air, k), sky: k < 0.5 ? a.sky : b.sky,
  };
}

/** Files asked for and files here, over every loader. */
/** Where the ground is wet and the night cold: the river valley and the mountain meadow. */
const MORNING_MIST: Record<string, number> = { valley: 1, carpathia: 0.62 };
const traffic = { done: 0, total: 0, failed: new Set<string>() };
THREE.DefaultLoadingManager.onError = (url) => void traffic.failed.add(url);
THREE.DefaultLoadingManager.onStart = THREE.DefaultLoadingManager.onProgress = (_url, done, total) => {
  traffic.done = done;
  traffic.total = total;
};

/**
 * Takes everything under this node off the graphics card. The data stays in memory, so a cached model that is drawn again
 * is simply sent again. Pictures the card drew itself have no copy: their owner frees them.
 */
function unload(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (node instanceof THREE.InstancedMesh || node instanceof THREE.BatchedMesh) node.dispose();
    if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
    const { geometry, material } = node as THREE.Mesh;
    if (!geometry) return;
    geometry.dispose();
    for (const m of [material].flat())
      for (const value of [...Object.values(m ?? {}), ...(m?.userData.textures ?? [])]) if (value instanceof THREE.Texture && !value.isRenderTargetTexture) value.dispose();
  });
}

interface SkyInfo {
  /** Where the sun stands in the photo, radians: around, and above the horizon. */
  azimuth: number;
  elevation: number;
  /** Mean colour just above the horizon: the colour distance fades into. */
  horizon: THREE.Color;
}

function readSky(hdr: THREE.DataTexture): SkyInfo {
  const { width, height, data } = hdr.image as unknown as { width: number; height: number; data: Uint16Array };
  const at = (i: number) => THREE.DataUtils.fromHalfFloat(data[i]);
  let best = -1;
  let spot = 0;
  for (let i = 0; i < (width * height) / 2; i++) {
    const light = data[i * 4 + 1];
    if (light > best) {
      best = light;
      spot = i;
    }
  }
  const row = Math.floor((86 / 180) * height) * width;
  const sum = [0, 0, 0];
  for (let x = 0; x < width; x++) for (let c = 0; c < 3; c++) sum[c] += Math.min(2, at((row + x) * 4 + c)) / width;
  return {
    azimuth: ((spot % width) / width - 0.5) * Math.PI * 2,
    elevation: (0.5 - Math.floor(spot / width) / height) * Math.PI,
    horizon: new THREE.Color(...(sum as [number, number, number])),
  };
}

/** What one lux is worth in the picture. A full moon, a quarter lux, then looks like a full moon. */
const LUX = 0.4;

function starField(): THREE.Points {
  const at: number[] = [];
  const shade: number[] = [];
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const y = 0.04 + next() * 0.96;
    const turn = next() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    at.push(Math.cos(turn) * r * 5000, y * 5000, Math.sin(turn) * r * 5000);
    const c = 0.12 + next() ** 6 * 0.9;
    shade.push(c, c, c * 1.08);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  stars.frustumCulled = false;
  stars.visible = false;
  return stars;
}

const CALM: WindState = { speedMps: 0, clock: 3 };

/** A flight over the land at this speed has the lens fully open. */
const FREE_TOP_MPS = 40;
/** Height of the scope over the firing point. */
const SCOPE_Y = 1.34;
const UP = new THREE.Vector3(0, 1, 0);
/** Length of the slow replay, whatever the distance. */

export interface RangeView {
  mapId: MapId;
  distanceM: number;
  mag: number;
  shots: RangeShot[];
  marker: { xM: number; yM: number } | null;
  cantDeg: number;
  flash: number;
  paperW: number;
  paperH: number;
  paperKind: PaperKind;
  eyeOffsetM: number;
  laneView: boolean;
  position?: Position;
  /** Second bench camera: level with the shooter, from his left. */
  sideView?: boolean;
  /** The player's own brightness, stops. */
  exposureEv?: number;
  /** The boards at the target lines are written in these. */
  units?: UnitSystem;
  /** False when the player looks over the scope with the bare eye. */
  scoped?: boolean;
  /** What the player turned down: flash at a muzzle, unsharp surroundings, spilling light. */
  effects?: { flash: number; depth: boolean; glow: boolean; shake: number; stop: boolean };
  /** How bright light is bent into what a screen can show. */
  curve?: "aces" | "agx";
  /** Heat shimmer in the glass, MOA. */
  mirage?: number;
  timeOfDay?: TimeOfDay;
  /** From noon to dusk in free practice, 0 to 1. */
  dusk?: number;
  /** Only at night: lit share of the moon, the lamp on the rifle, and what sits on the rail. */
  night?: { moon: number; light: boolean; device: NightDevice | null; black: boolean };
  quality?: QualityPreset;
  /** The firing position and the target in use on the open valley. */
  valley?: { stand: Stand["id"]; target: string };
  /** The leaves are down. */
  bare?: boolean;
  weather?: Weather;
}

export class RangeWorld {
  readonly canvas: HTMLCanvasElement;
  readonly ok: boolean;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private wide = new THREE.PerspectiveCamera(50, 1, 0.2, 6000);
  /** Stands right before the eye where the glass will be laid over. Whatever lies behind it is not coloured in for nothing. */
  private cover = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ colorWrite: false, fog: false }));
  private scope = new THREE.PerspectiveCamera(8, 1, 0.35, 6000);
  private spotter = new THREE.PerspectiveCamera(8, 1, 0.5, 4000);
  /** The firing point: cameras, rifle, shooter and the target in use. It stands still on the lanes and turns in the valley. */
  private stage = new THREE.Group();
  /** Distance over the ground, metres. On a slope it is a little less than the line of sight. */
  private flatM = 100;
  private holes = new THREE.Group();
  private sheet = new FreshSheet();
  private lastRing: THREE.Mesh | null = null;
  private env: EnvHandles | null = null;
  private models: GLTFLoader | null = null;
  private mapId: MapId | null = null;
  private started = performance.now();
  private rifle: THREE.Object3D | null = null;
  private aimYaw = 0;
  private aimPitch = 0;
  private aimCantDeg = 0;
  private life: RangeLife | null = null;
  private fx = new FlightFx();
  private ownFlashes = new FlashGate();
  private bullet = bulletMesh();
  /** Shots on their way. Their holes are not there yet. */
  /** When the last hole was made, for its ring and the shiver of the sheet. */
  private holedAt = -1e9;
  private ring: THREE.Mesh | null = null;
  private watching: { flight: Flight; path: THREE.Vector3[]; t: number; at: number; slow: number; playing: boolean; landed: boolean } | null = null;
  private lifeKey = "";
  private wind: WindZones = [CALM, CALM, CALM];
  private body: BodyState = { ...STILL };
  private reloadAt = -9;
  private lastTick = 0;
  private marks: (Record<"old" | "torn" | "splash" | "last", THREE.MeshBasicMaterial> & { holes: THREE.MeshBasicMaterial[] }) | null = null;
  private skyFor = "";
  private rain = new Rain();
  private snow = new Snow();
  private motes: { kind: Flake; field: Snow } | null = null;
  private brass = new Brass();
  private taught = -1;
  /** Sky and weather of the closed cloud now overhead. */
  private clouds = new Clouds();
  private air = new THREE.Color("#a8bccd");
  private plainSun: THREE.DirectionalLight | null = null;
  private hills: Hills | null = null;
  private shadows: SunShadows | null = null;
  private post: Post | null = null;
  private resolution = 1;
  private frames: number[] = [];
  private lastFrame = 0;
  private fps = 0;
  private counted = 0;
  private countFrom = performance.now();
  private scopeTarget: THREE.WebGLRenderTarget | null = null;
  private scopeBlit = new THREE.Scene();
  private scopeBlitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private scopeDisc: THREE.Mesh | null = null;
  private shimmer = { uShimmer: { value: 0 }, uShimmerTime: { value: 0 }, uShimmerDrift: { value: 0 }, uShimmerLean: { value: 0 } };
  private view: RangeView = {
    mapId: "club",
    distanceM: 100,
    mag: 6,
    shots: [],
    marker: null,
    cantDeg: 0,
    flash: 0,
    paperW: 0.42,
    paperH: 0.594,
    paperKind: "mishen4",
    eyeOffsetM: 0,
    laneView: false,
    quality: "high",
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        logarithmicDepthBuffer: false,
      });
    } catch {
      this.ok = false;
      return;
    }
    this.ok = true;
    (window as unknown as { __zb?: RangeWorld }).__zb = this;
    // One picture takes many passes. The counts cover all of them.
    this.renderer.info.autoReset = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.wide.layers.enable(LAYER.wide);
    this.scope.layers.enable(LAYER.glass);
    this.spotter.layers.enable(LAYER.spotter);
    this.stage.add(this.wide, this.scope, this.spotter);
    this.cover.renderOrder = -1000;
    this.cover.visible = false;
    this.cover.frustumCulled = false;
    this.cover.position.z = -this.wide.near * 1.1;
    this.wide.add(this.cover);
    this.applyQuality("high");
    const ktx = unpacker(this.renderer);
    packedWith(ktx);
    this.models = rifleFirst(new GLTFLoader().setKTX2Loader(ktx as KTX2Loader).setMeshoptDecoder(MeshoptDecoder));
    this.loadRifle();
  }

  /** Zoom alone, every frame while the ring turns. */
  setMag(mag: number): void {
    this.view.mag = mag;
  }

  setView(view: RangeView): void {
    // The eased zoom belongs to setMag. A redraw must not jump over it.
    if (this.view.scoped && view.scoped) view.mag = this.view.mag;
    const paperChanged =
      view.paperKind !== this.view.paperKind || view.paperW !== this.view.paperW || view.paperH !== this.view.paperH;
    const distChanged = view.distanceM !== this.view.distanceM || view.paperKind !== this.view.paperKind;
    const was = this.view.weather ?? "clear";
    const spotChanged = view.valley?.target !== this.view.valley?.target;
    const nightOf = (v: RangeView) => (v.night ? `${v.night.moon}${v.night.light}` : "");
    const timeChanged = view.timeOfDay !== this.view.timeOfDay || (view.dusk === undefined) !== (this.view.dusk === undefined) || nightOf(view) !== nightOf(this.view);
    // The lamp is one more light in every shader.
    if (Boolean(view.night?.light) !== Boolean(this.view.night?.light)) this.built = false;
    const qualityChanged = (view.quality ?? "high") !== (this.view.quality ?? "high");
    const bareChanged = Boolean(view.bare) !== Boolean(this.view.bare);
    this.view = view;
    if (this.renderer) this.renderer.toneMapping = view.curve === "agx" ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping;
    GRADE.uSoftCurve.value = view.curve === "agx" ? 1 : 0;
    if (qualityChanged) this.applyQuality(view.quality ?? "high");
    // Planting density belongs to the preset, so a new preset replants the map.
    if (view.mapId !== this.mapId || qualityChanged || bareChanged) this.loadMap(view.mapId);
    else if (timeChanged || (view.weather ?? "clear") !== was) {
      this.lightSun();
      this.loadSky();
    }
    if (!this.env) return;
    this.env.setUnits?.(view.units ?? "metric");
    if (paperChanged) this.env.setPaper(view.paperKind, view.paperW, view.paperH);
    if (distChanged || paperChanged || spotChanged) this.toTarget();
    this.syncFog();
    this.rebuildHoles();
  }

  /** Puts the target in its place and, in the valley, the shooter in front of it. */
  private toTarget(): void {
    this.sheet.end();
    const { env, view } = this;
    if (!env) return;
    this.flatM = view.distanceM;
    if (env.aimAt && view.valley) {
      const { x, y, z, heading } = env.aimAt(view.valley.target);
      this.stage.position.set(x, y, z);
      // The brass lies in the frame of the bench, and that has just turned.
      if (this.stage.rotation.y !== -heading) this.brass.clear();
      this.stage.rotation.y = -heading;
      this.flatM = -env.active.position.z;
    } else {
      this.stage.position.set(0, 0, 0);
      this.stage.rotation.y = 0;
      env.setDistance(view.distanceM, isSteel(view.paperKind));
    }
    this.stage.updateMatrixWorld(true);
  }

  /** The body works out its joints in the frame of the bench. So the stage stands at the origin while it moves. */
  private atBench<T>(work: () => T): T {
    const { position, quaternion } = this.stage;
    const [p, q] = [position.clone(), quaternion.clone()];
    position.set(0, 0, 0);
    quaternion.identity();
    this.stage.updateMatrixWorld(true);
    const out = work();
    position.copy(p);
    quaternion.copy(q);
    this.stage.updateMatrixWorld(true);
    return out;
  }

  /** Height of the glass over the ground of the firing point. */
  private scopeY(): number {
    return SCOPE_Y - (this.view.valley ? restDrop(this.view.position) : 0);
  }

  private look(camera: THREE.Object3D, x: number, y: number, z: number): void {
    camera.lookAt(this.stage.localToWorld(new THREE.Vector3(x, y, z)));
  }

  /** Where the rifle points, radians from the line to the target centre. Called every frame. */
  setAim(yaw: number, pitch: number, cantDeg: number): void {
    this.aimYaw = yaw;
    this.aimPitch = pitch;
    this.aimCantDeg = cantDeg;
  }

  private haze = 0;
  /** Heat over the player's own barrel, 0 to 1. It wavers in the glass at every power. */
  setBarrelHaze(haze: number): void {
    this.haze = haze;
  }

  /** Breath, breath hold and trigger of the player's body. Called every frame. */
  setBody(state: Pick<BodyState, "breath" | "holding" | "trigger">): void {
    Object.assign(this.body, state);
  }

  /** The spotter's close look at the last hit, drawn into a box on the page. */
  private spotting: { hit: { xM: number; yM: number }; box: DOMRect } | null = null;
  spot(look: { hit: { xM: number; yM: number }; box: DOMRect } | null): void {
    this.spotting = look;
  }

  private drawSpotter(): void {
    const { spotting, view } = this;
    if (!spotting || !this.renderer || !this.env || this.watching || this.scouting) return;
    const { hit, box } = spotting;
    if (box.width < 8) return;
    // Wide enough for the whole sheet, and for the hole when it missed the sheet.
    const half = Math.min(3, Math.max(view.paperH * 0.58, view.paperW * 0.58, Math.abs(hit.yM) * 1.12, Math.abs(hit.xM) * 1.12));
    const back = 6;
    const y = this.env.active.position.y + AIM_Y;
    this.spotter.fov = (Math.atan(half / back) * 360) / Math.PI;
    this.spotter.aspect = box.width / box.height;
    this.spotter.position.set(0, y, -this.flatM + back);
    this.look(this.spotter, 0, y, -this.flatM);
    this.spotter.updateProjectionMatrix();
    const at = this.canvas.getBoundingClientRect();
    const left = box.left - at.left;
    const bottom = at.bottom - box.bottom;
    // It looks at the target too, so the shadows of the glass fit it as they are.
    this.shadows?.fit("glass", this.placeScope(), view.distanceM, this.glassPace());
    this.listPlants(LAYER.spotter, this.spotter, box.height);
    this.renderer.setViewport(left, bottom, box.width, box.height);
    this.renderer.setScissor(left, bottom, box.width, box.height);
    this.renderer.setScissorTest(true);
    this.renderer.render(this.scene, this.spotter);
    this.renderer.setScissorTest(false);
  }

  /** Recoil goes through the body, which rocks back and returns. The bullet leaves in the same instant. */
  shotFired(flight: Flight, air: Airborne, tracer: { ink: TracerInk; path: boolean } | null, suppressed = false, brass?: { caliber: string; manual: boolean }): void {
    if (this.sheet.end()) this.rebuildHoles();
    this.body.recoil = 1;
    const out = new THREE.Vector3(Math.sin(this.aimYaw), Math.sin(this.aimPitch), -1).normalize();
    const at = this.rifle && !this.view.scoped
      ? this.stage.worldToLocal(this.rifle.localToWorld(this.muzzleAt.clone()))
      : new THREE.Vector3(0, this.scopeY() - 0.07, 0).addScaledVector(out, suppressed ? 1.35 : 1.2);
    const flash = (this.life?.flashes ?? this.ownFlashes).open(performance.now() / 1000) ? this.view.effects?.flash ?? 1 : 0;
    const floor = this.env && (this.view.position ?? "bench") !== "bench" ? this.env.ground(at.x, at.z) : BENCH_TOP.topM;
    this.fx.muzzle(at, out, this.windAt(0, 1).multiplyScalar(0.5), suppressed, this.seconds(), flash, floor + 0.02);
    // The can keeps nearly all of the light and most of the blow.
    if (flash) this.lightUp(at, suppressed ? 0.6 * flash : 26 * flash);
    this.trauma.add(suppressed ? SHOT_FEEL.knockTrauma : SHOT_FEEL.blastTrauma);
    if (this.rifle && brass) {
      this.brass.cap = (this.view.quality ?? "high") === "low" ? 20 : 100;
      this.brass.eject(brass.caliber, this.stage.worldToLocal(this.rifle.localToWorld(PORT.clone().sub(BIPOD_HEAD))), brass.manual, this.seconds());
    }
    if (tracer) this.fx.fire(flight, this.placer(flight.rangeM), air, tracer.ink, tracer.path);
  }

  /** The bullet arrives: hole, dust, paper or sparks at the exact spot. */
  landed(flight: Flight, on: "steel" | "paper" | "miss"): THREE.Vector3 | null {
    if (on !== "miss") this.holedAt = this.seconds();
    return this.showImpact(flight, on);
  }

  /** Nothing in the air any more: the lane was changed or cleared. */
  dropFlights(): void {
    this.fx.drop();
  }

  /** On open ground a low bullet may meet a rise long before it is level with the target. */
  groundStrike(flight: Flight): { timeS: number; rangeM: number; at: THREE.Vector3 } | null {
    if (!this.env) return null;
    const place = this.placer(flight.rangeM);
    for (const p of flight.points) {
      const at = place(p);
      if (p.x > 2 && at.y < this.env.ground(at.x, at.z)) return { timeS: p.t, rangeM: p.x, at };
    }
    return null;
  }

  /** The bullet as the glass sees it, -1 to 1 across the picture. */
  bulletInGlass(flight: Flight, air: Airborne): { x: number; y: number; rangeM: number; timeS: number } {
    const point = flightAt(flight, trueTime(air));
    return { ...this.pointInGlass(this.placer(flight.rangeM)(point)), rangeM: point.x, timeS: point.t };
  }

  /** A place on the range as the eye has it now, through the glass or past it. 1 is the edge of the glass, or the top of the window. */
  pointInGlass(place: THREE.Vector3): { x: number; y: number } {
    const camera = this.view.scoped === false ? this.wide : this.scope;
    camera.updateMatrixWorld();
    const at = this.stage.localToWorld(place.clone()).applyMatrix4(camera.matrixWorldInverse);
    // Beside the glass and behind it the projection turns over, so only the direction is kept there.
    const k = camera.projectionMatrix.elements[5] / Math.max(0.3, -at.z);
    return { x: at.x * k, y: at.y * k };
  }

  /** The middle of the lit target, to lead a shooter whose glass looks elsewhere. */
  targetInGlass(): { x: number; y: number } {
    const rangeM = this.view.distanceM;
    return this.pointInGlass(this.placer(rangeM)({ x: rangeM, y: 0, z: 0, t: 0, speed: 0 }));
  }

  /** The way of a bullet up to this moment of its true flight. */
  pathInGlass(flight: Flight, untilS: number): { x: number; y: number }[] {
    const place = this.placer(flight.rangeM);
    const from = flight.timeS * (1.5 / flight.rangeM);
    if (untilS <= from) return [];
    // Points stand close together near the rifle, where the way bends most in the picture.
    return Array.from({ length: 49 }, (_, i) => this.pointInGlass(place(flightAt(flight, from * (untilS / from) ** (i / 48)))));
  }

  /** Wind at a distance, in the axes of the lane. */
  private windAt(atM: number, rangeM: number): THREE.Vector3 {
    const { crossMps, headMps } = windComponents(this.wind[Math.min(2, Math.floor((atM / rangeM) * 3))]);
    return new THREE.Vector3(crossMps, 0, headMps);
  }

  /** Pollen or dust in dry air by day, near the shooter and never in the glass. */
  private floatMotes(heightPx: number): void {
    const { mapId, weather = "clear", quality, timeOfDay } = this.view;
    const inside = mapId === "tunnel";
    const on = (quality === "high" || quality === "ultra") && (inside || (!landOf(mapId).snow && (weather === "clear" || weather === "overcast") && timeOfDay !== "night"));
    const kind = inside ? LAMP_DUST : DRY.has(mapId) ? DUST : POLLEN;
    if (on && this.motes?.kind !== kind) {
      if (this.motes) {
        this.motes.field.mesh.removeFromParent();
        this.motes.field.drop();
      }
      this.motes = { kind, field: new Snow(kind) };
    }
    if (!this.motes) return;
    if (!this.motes.field.mesh.parent) this.stage.add(this.motes.field.mesh);
    this.motes.field.tick(this.seconds(), on, this.wide, this.stage, this.wind[0], heightPx);
  }

  private showImpact(flight: Flight, on: "steel" | "paper" | "miss"): THREE.Vector3 | null {
    if (!this.env) return null;
    const place = this.placer(flight.rangeM);
    const end = flight.points.length - 1;
    const at = place(flight.points[end]);
    const course = at.clone().sub(place(flight.points[end - 1])).normalize();
    const back = course.clone().negate();
    const now = this.seconds();
    const spot = at.clone();
    if (on === "steel") {
      this.fx.burst("steel", at.addScaledVector(back, 0.05), back, now, flight.rangeM, this.windAt(flight.rangeM, flight.rangeM));
      if (this.view.effects?.flash !== 0) this.lightUp(at, 6 * (this.view.effects?.flash ?? 1));
      if (this.watching || flight.rangeM <= 25) this.trauma.add(SHOT_FEEL.knockTrauma);
      this.env.swing(flight.hit.xM, flight.hit.yM);
      return spot;
    }
    if (on === "paper") this.fx.burst("paper", at.clone().addScaledVector(back, 0.05), back, now, flight.rangeM);
    const early = on === "miss" ? this.groundStrike(flight) : null;
    if (early) {
      this.fx.burst("dirt", early.at, back, now, -early.at.z, this.windAt(-early.at.z, flight.rangeM));
      return early.at;
    }
    // Paper does not stop a bullet. The dirt behind it does.
    const dirt = this.env.groundBehind(at, course.multiplyScalar(flight.impactMps));
    this.fx.burst("dirt", dirt, back, now, -dirt.z, this.windAt(-dirt.z, flight.rangeM));
    // A miss is marked where it passes the target, the place its words tell. The dust rises far behind.
    return spot;
  }

  /** Flight coordinates to the world: the line from the glass to the target centre, plus the offsets. */
  private placer(rangeM: number): (p: FlightPoint) => THREE.Vector3 {
    const paperY = (this.env?.active.position.y ?? 0) + AIM_Y;
    const eyeY = this.scopeY();
    const flat = this.flatM / this.view.distanceM;
    return (p) => new THREE.Vector3(p.z, eyeY + ((paperY - eyeY) * (p.x - SCOPE_AHEAD_M)) / (rangeM - SCOPE_AHEAD_M) + p.y, -p.x * flat);
  }

  private seconds(): number {
    return performance.now() / 1000;
  }

  /** Follow one bullet downrange in slow motion. Null goes back to the player. */
  watch(flight: Flight | null): void {
    this.watching = flight
      ? { flight, path: flight.points.map(this.placer(flight.rangeM)), t: 0, at: this.seconds(), slow: SHOT_FEEL.replayS / flight.timeS, playing: true, landed: false }
      : null;
    this.bullet.visible = Boolean(flight);
    if (!flight) this.fx.setReplay(null);
  }

  /** Where the slow bullet is now, and how much slower than life it runs. */
  watched(): { point: FlightPoint; slow: number; done: boolean } | null {
    if (!this.watching) return null;
    const { flight, at, slow, playing } = this.watching;
    const t = this.watching.t + (playing ? (this.seconds() - at) / slow : 0);
    return { point: flightAt(flight, Math.min(t, flight.timeS)), slow, done: t >= flight.timeS };
  }

  /** Scrub, stop or change the speed of the slow bullet. `slow` is how many times slower than life. Null fits any distance. */
  watchControl(o: { t?: number; slow?: number | null; playing?: boolean }): void {
    const w = this.watching;
    if (!w) return;
    const now = this.watched()!;
    w.t = o.t ?? (now.done ? w.flight.timeS : now.point.t);
    w.at = this.seconds();
    if (o.slow !== undefined) w.slow = o.slow ?? SHOT_FEEL.replayS / w.flight.timeS;
    if (o.playing !== undefined) w.playing = o.playing;
    if (w.t < w.flight.timeS) w.landed = false;
  }

  private followBullet(): void {
    const { flight, path } = this.watching!;
    const { point, done } = this.watched()!;
    const place = this.placer(flight.rangeM);
    const at = place(point);
    const course = place(flightAt(flight, point.t + 0.002)).sub(place(flightAt(flight, point.t - 0.002)));
    if (course.lengthSq() < 1e-9) course.set(0, 0, -1);
    course.normalize();
    this.bullet.visible = !done;
    // Drawn far larger than life. A real .223 bullet would be a speck from here.
    this.bullet.scale.setScalar(0.24);
    this.bullet.position.copy(at);
    this.look(this.bullet, ...at.clone().sub(course).toArray());
    this.bullet.rotateZ(this.seconds() * 9);
    this.fx.setReplay({
      path,
      sight: [
        new THREE.Vector3(0, this.scopeY(), -SCOPE_AHEAD_M),
        place({ ...point, x: flight.rangeM, y: flight.aim.yM, z: flight.aim.xM }),
      ],
      upTo: point.x / flight.rangeM,
    });
    if (done && !this.watching!.landed) {
      this.watching!.landed = true;
      this.showImpact(flight, this.watchLands(flight));
    }
    // Behind and above the bullet, stopping short of the target so the hole can be seen.
    // At full speed the camera falls back a little and comes down to the bullet.
    const fast = Math.max(0, (this.lens.deg - SHOT_FEEL.lensStillDeg) / Math.max(1, SHOT_FEEL.lensFastDeg - SHOT_FEEL.lensStillDeg));
    const camera = Math.min(point.x - 1.25 - 0.5 * fast, flight.rangeM - 2.2);
    const line = place({ ...point, x: Math.max(point.x, 0.01), y: 0, z: 0 });
    this.wide.position.set(at.x + 0.42, Math.max(at.y, line.y) + 0.26 - 0.12 * fast, -camera);
    this.look(this.wide, at.x, at.y - 0.02, -Math.max(point.x + 3, camera + 2.2));
  }

  private watchLands(flight: Flight): "steel" | "paper" | "miss" {
    if (!onFace(targetById(this.view.paperKind), flight.hit.xM, flight.hit.yM)) return "miss";
    return isSteel(this.view.paperKind) ? "steel" : "paper";
  }

  setWind(zones: WindZones): void {
    this.wind = zones;
  }

  startReload(): void {
    this.reloadAt = performance.now() / 1000;
  }

  /** People and props need the rifle and the map, whichever arrives last. */
  private syncLife(): void {
    if (!this.models || !this.rifle || !this.env || !this.mapId) return;
    const crowd = (this.view.quality ?? "high") !== "low";
    const prone = this.view.position === "prone";
    const alone = Boolean(this.env.aimAt);
    const key = `${this.mapId}/${crowd}/${alone || this.view.position === "barricade" ? this.view.position : prone}`;
    if (key === this.lifeKey) return;
    this.lifeKey = key;
    this.life?.dispose();
    if (this.life) unload(this.life.group);
    this.life?.group.removeFromParent();
    // Lying down, the bench goes away and the rifle stands on the mat.
    this.rifle.position.y = RIFLE_ON_BENCH_Y - (alone ? restDrop(this.view.position) : prone ? 0.77 : 0);
    const rest = this.env.ownBarricade;
    const standing = Boolean(rest) && this.view.position === "barricade";
    this.env.ownBench.visible = !prone && !standing;
    if (rest) rest.visible = standing;
    const { x, y, z } = this.rifle.rotation;
    this.rifle.rotation.set(0, 0, 0);
    this.life = new RangeLife(this.models, this.rifle, this.env.ground, crowd, this.view.position ?? "bench", alone, (sums) => this.atBench(sums), this.mapId === "tunnel" ? TUNNEL.halfM : undefined, this.mapId === "tunnel" ? undefined : groundOf(this.mapId).benches);
    this.rifle.rotation.set(x, y, z);
    this.stage.add(this.life.group);
    this.taught = -1;
  }

  /** Eye to target plane. The reticle, the hole and the aim point all use this length. */
  eyeToTargetM(): number {
    return this.view.valley ? this.view.distanceM : this.view.distanceM - SCOPE_AHEAD_M;
  }

  resize(): void {
    if (!this.renderer) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 2 || h < 2) return;
    this.renderer.setSize(w, h, false);
    this.wide.aspect = w / h;
    this.wide.updateProjectionMatrix();
    this.scope.aspect = 1;
    this.scope.updateProjectionMatrix();
  }

  fovDeg(): number {
    if (this.view.laneView) return 48;
    if (this.view.scoped === false) return 52;
    return scopeFovDeg(this.view.distanceM, this.view.paperH, this.view.mag);
  }

  render(): void {
    if (!this.renderer || !this.env) return;
    const map = mapById(this.view.mapId);
    // At a hit the picture of shooter and target stands still for a moment. Dust and sound go on, and so does the match clock.
    const clock = (performance.now() - this.started) / 1000;
    if (this.stop.holds(this.seconds())) this.stoodS = clock - this.shownS;
    const t = (this.shownS = clock - this.stoodS);
    this.tremble();
    this.keepPace(performance.now());
    this.passHours();
    this.drawDebug();
    this.env.tick(t, this.wind, map.gust);
    if (this.sheet.tick(this.seconds())) this.rebuildHoles();
    const holed = this.seconds() - this.holedAt;
    if (this.ring) this.ring.visible = holed < SHOT_FEEL.highlightS;
    // The sheet shivers on its board for a moment. Holes hang on it and move along.
    const shiver = SHOT_FEEL.paperRippleS;
    if (holed < shiver * 3) this.env.paper.rotation.x = 0.05 * Math.exp((-3 * holed) / shiver) * Math.sin((holed / shiver) * Math.PI * 4);
    else this.env.paper.rotation.x = 0;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 2 || h < 2) return;

    if (this.rifle) {
      this.rifle.visible = true;
      this.rifle.rotation.set(this.aimPitch, -this.aimYaw, (-this.aimCantDeg * Math.PI) / 180, "YXZ");
      this.rifle.position.z = -0.14 + this.body.recoil * 0.022;
    }
    const scoped = this.scouting ? Boolean(this.scouting.scoped) : !this.watching && !this.view.laneView && this.view.scoped !== false;
    this.syncLife();
    if (this.life) {
      const dt = Math.min(0.1, Math.max(0, t - this.lastTick));
      this.body.recoil *= Math.exp(-dt * 7);
      const reload = performance.now() / 1000 - this.reloadAt;
      this.body.reload = reload < 1.8 ? reload / 1.8 : 0;
      this.life.flash = this.view.effects?.flash ?? 1;
      this.life.showPlayer(scoped || this.scouting?.title ? "none" : this.view.laneView || this.watching || this.scouting ? "body" : "hands");
      this.atBench(() => this.life!.tick(dt, t, this.body));
    }
    this.lastTick = t;
    // Drawing behind the loading screen only slows the downloads down.
    if (!this.progress().ready) return;
    this.paint(w, h, scoped);
  }

  private stoodS = 0;
  private shownS = 0;
  private trembledM = 0;
  /** True while the stop at a hit lasts: the hands stand still too. */
  get stands(): boolean {
    return this.stop.holds(this.seconds());
  }

  /** The struck sheet or plate moves a few pixels to and fro, holes and all. */
  private tremble(): void {
    if (!this.env) return;
    const side = this.view.scoped === false ? this.canvas.clientHeight : glassSide(this.canvas.clientWidth, this.canvas.clientHeight) * SCOPE_RADIUS * 2;
    const metre = (2 * this.view.distanceM * Math.tan((this.fovDeg() * Math.PI) / 360)) / Math.max(1, side);
    const to = this.stop.tremble(this.seconds(), SHOT_FEEL.tremblePx) * metre;
    for (const part of [this.env.active, this.env.plate]) part.position.x += to - this.trembledM;
    this.trembledM = to;
  }

  /** The weight of a hit, felt by whoever sees it. */
  struck(weight: Weight): void {
    if (this.view.effects?.stop === false) return;
    this.stop.hit(Math.round({ light: SHOT_FEEL.stopLight, normal: SHOT_FEEL.stopNormal, heavy: SHOT_FEEL.stopHeavy }[weight]), this.seconds());
  }

  /** Lists what one camera can see, again only when it has turned, moved or zoomed past the spare room of the last list. */
  private listed = new Map<number, Sight & { version: number }>();
  private listPlants(layer: number, camera: THREE.PerspectiveCamera, lines: number): void {
    if (!this.env) return;
    camera.updateMatrixWorld();
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const half = Math.atan(tan * Math.hypot(1, camera.aspect));
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const forward = camera.getWorldDirection(new THREE.Vector3());
    const pixels = lines / 2 / tan;
    const { version } = this.env.plants;
    const had = this.listed.get(layer);
    if (
      had && had.version === version && had.eye.distanceTo(eye) < 0.8 && forward.angleTo(had.forward) + half <= had.half &&
      pixels < had.pixels * 1.25 && pixels > had.pixels * 0.6
    ) return;
    const sight = { eye, forward, half: half * 1.3 + 0.02, pixels };
    this.env.plants.look(layer, sight);
    this.listed.set(layer, { ...sight, version });
  }

  /** After how many pictures each shadow slice is redrawn. People and the rifle move beside the bench, a struck plate at the target. */
  private widePace(): number[] {
    const n = this.shadows!.cascades;
    return n >= 4 ? [1, 3, 9, 0] : n === 3 ? [1, 6, 0] : [1, 0];
  }

  private glassPace(): number[] {
    if (!this.env?.swinging()) return [];
    return this.shadows?.cascades === 2 ? [1, 0] : [0, 1, 0, 0];
  }

  /** The surround of the glass is out of focus. A fast or a struggling machine draws it less often. */
  private surround = { due: 0, key: "" };
  private surroundDue(key: string): boolean {
    const every = this.resolution < 0.9 ? 3 : this.budget.target > 70 ? 2 : 1;
    if (key === this.surround.key && --this.surround.due > 0) return false;
    this.surround = { due: every, key };
    return true;
  }

  private shadeKey = "";
  /** Pictures drawn since the start, for the start-up check of the app. */
  pictures = 0;
  private paint(w: number, h: number, scoped: boolean): void {
    if (!this.renderer || !this.env) return;
    this.renderer.info.reset();
    this.pictures++;
    // A model that came late, a new lane or new plants: all shadows once more.
    const { version } = this.env.plants;
    const shadeKey = [traffic.done, version, this.view.distanceM, this.view.valley?.target, this.view.weather, this.view.paperKind, this.lifeKey, this.life?.settled].join();
    if (shadeKey !== this.shadeKey) this.shadows?.refresh();
    this.shadeKey = shadeKey;
    const spotting = Boolean(this.spotting);
    if (!scoped) this.surround.key = "";
    if (!scoped || this.surroundDue([w, h, this.renderer.getPixelRatio(), version, spotting, this.view.valley?.stand].join())) this.drawWide(w, h, scoped);
    if (scoped) this.paintScopeCircle(w, h);
    this.drawSpotter();
  }

  private trauma = new Trauma();
  private stop = new HitStop();
  private lens = { deg: 50, at: 0, from: new THREE.Vector3() };
  /** The lens opens with the speed of the camera: a walk or flight over the land, or the ride behind a bullet. */
  private openLens(free: boolean): void {
    const now = this.seconds();
    const dt = Math.min(0.1, Math.max(0, now - this.lens.at));
    const { lensStillDeg: still, lensFastDeg: fast, lensS } = SHOT_FEEL;
    // After a pause or in another view it starts with the still field.
    if (now - this.lens.at > 0.5 || (!free && !this.watching)) this.lens.deg = still;
    let speed = 0;
    if (free) {
      const at = this.scouting!.at;
      if (dt > 0) speed = Math.min(1, at.distanceTo(this.lens.from) / dt / FREE_TOP_MPS);
      this.lens.from.copy(at);
    } else if (this.watching?.playing && !this.watched()!.done) speed = 1;
    this.lens.at = now;
    // Who asked for less movement keeps one field.
    this.lens.deg = this.view.effects?.shake === 0 ? still : easeLens(this.lens.deg, still + (fast - still) * speed, dt, lensS);
  }

  /** Turns the finished camera a little. Aim, holes and what the glass shows are not touched. */
  private shakeCamera(): void {
    const now = this.seconds();
    this.trauma.tick(Math.min(0.1, Math.max(0, now - this.shookAt)), SHOT_FEEL.traumaPerS);
    this.shookAt = now;
    const size = ((this.view.effects?.shake ?? 1) * SHOT_FEEL.shakeDeg * Math.PI) / 180;
    const [turn, tilt, roll] = this.trauma.shake(now);
    if (!size || !this.trauma.value || this.scouting) return;
    this.wide.rotateY(turn * size);
    this.wide.rotateX(tilt * size);
    this.wide.rotateZ(roll * size * 0.6);
  }
  private shookAt = 0;

  /** Every surface takes weather and an uneven shine. Models keep arriving while the map opens. */
  private teach(): void {
    if (!this.env || this.taught === traffic.done) return;
    this.taught = traffic.done;
    takeWeather(this.env.root);
    if (this.life) takeWeather(this.life.group, true);
    if (this.rifle) takeWeather(this.rifle, true);
  }

  private drawWide(w: number, h: number, scoped: boolean): void {
    if (!this.renderer || !this.env) return;

    const free = Boolean(this.scouting && !this.scouting.title && !this.scouting.fov);
    this.openLens(free);
    this.wide.fov = this.scouting?.fov ?? (this.scouting?.title ? 42 : this.watching || free ? this.lens.deg : this.view.laneView ? 40 : 52);
    this.wide.aspect = w / h;
    this.wide.updateProjectionMatrix();
    if (this.scouting) {
      this.wide.position.copy(this.stage.worldToLocal(this.scouting.at.clone()));
      this.wide.quaternion.copy(this.stage.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.scouting.pitch, this.scouting.yaw, 0, "YXZ")));
    } else if (this.watching) this.followBullet();
    else if (this.view.laneView) {
      if (this.view.sideView) {
        // Level with the shooter. Recoil, breath and trigger finger read best from here.
        const drop = this.view.position === "prone" ? 0.7 : 0;
        this.wide.position.set(-2.15, 1.25 - drop, 0.2);
        this.look(this.wide, 0, 0.95 - drop, 0.3 + drop * 0.6);
      } else {
        // From ahead of the line, looking back: the shooter, the neighbours and the car park.
        this.wide.position.set(-1.75, 1.75, -2.35);
        this.look(this.wide, 0.55, 0.85, 1.1);
      }
    } else {
      // Bare eye: head up over the stock, own hands and rifle in front. In the glass this view only shows around the tube.
      const { position, valley } = this.view;
      const drop = position === "prone" ? (scoped ? 0.63 : 0.77) : valley ? restDrop(position) : 0;
      const z = scoped ? 2.55 : 0.74;
      const y = scoped ? 1.58 : 1.43;
      this.wide.position.set(scoped ? 0.12 : 0.03, y - drop, z);
      // On open ground the shooter goes round with the rifle, so passing from target to target shows no jump.
      if (valley) this.wide.position.applyAxisAngle(UP, -this.aimYaw);
      // The head turns with the rifle, so the view around the tube follows the aim.
      const reach = this.flatM + z;
      this.look(
        this.wide,
        Math.tan(this.aimYaw) * reach,
        // The bare eye looks a little lower, so the rifle stays in the picture.
        this.env.active.position.y + AIM_Y + Math.tan(this.aimPitch - (scoped ? 0 : 0.14)) * reach,
        -this.flatM,
      );
    }

    this.shakeCamera();
    const flash = this.seconds() - this.flashed.at;
    this.flashLight.intensity = flash < 0.05 ? this.flashed.power : this.flashed.power * Math.max(0, 1 - (flash - 0.05) / 0.12) * 0.4;
    this.teach();
    this.rain.tick(this.seconds(), this.view.weather === "rain", this.wide, this.stage, this.wind[0]);
    this.snow.tick(this.seconds(), this.view.weather === "snow", this.wide, this.stage, this.wind[0], h * this.renderer.getPixelRatio());
    this.floatMotes(h * this.renderer.getPixelRatio());
    if (this.clouds.mesh.visible) this.clouds.tick(this.seconds(), this.overLand());
    this.fx.tick(this.seconds());
    this.brass.tick(this.seconds(), !this.view.valley || (this.view.position ?? "bench") === "bench" ? BENCH_TOP : null, 0.02);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    const pr = this.renderer.getPixelRatio();
    this.listPlants(LAYER.wide, this.wide, h * pr * (scoped ? 0.5 : 1));
    if (this.shadows) this.shadows.fit("wide", this.wide, null, this.widePace());
    // A little smaller than the glass, so its soft surroundings never show the edge.
    this.cover.visible = scoped && !this.view.laneView && !this.watching;
    this.cover.scale.setScalar(((glassSide(w, h) * SCOPE_RADIUS * 0.9) / (h / 2)) * Math.tan((this.wide.fov * Math.PI) / 360) * -this.cover.position.z);
    if (this.post) {
      this.post.render(this.scene, this.wide, w * pr, h * pr, {
        scoped,
        ...this.view.effects,
        water: this.pools() > 0,
        focusM: this.view.laneView && !this.watching ? 2.7 : 40,
        // The far side goes soft only in pictures of the place. Whoever aims, spots or walks sees the targets sharp.
        far: Boolean(this.scouting?.title || (this.view.laneView && !this.watching)),
      });
    } else this.renderer.render(this.scene, this.wide);
    this.cover.visible = false;
  }

  /** Point the glass camera where the rifle points. */
  private placeScope(): THREE.PerspectiveCamera {
    this.scope.fov = this.scouting?.mag ? scopeFovDeg(100, this.view.paperH, this.scouting.mag) : this.fovDeg();
    this.scope.aspect = 1;
    this.scope.near = 0.6;
    this.scope.far = 6000;
    this.scope.updateProjectionMatrix();
    if (this.scouting) {
      const { at, yaw, pitch } = this.scouting;
      this.scope.position.copy(this.stage.worldToLocal(at.clone()));
      this.scope.quaternion.copy(this.stage.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ")));
      this.lamp.position.copy(this.scope.position);
      this.lamp.target.position.copy(this.scope.position).add(new THREE.Vector3(0, 0, -50).applyQuaternion(this.scope.quaternion));
      return this.scope;
    }
    // Ahead of the rifle so the glass looks down the lane, not through the receiver.
    this.scope.position.set(this.view.eyeOffsetM, this.scopeY(), -SCOPE_AHEAD_M);
    this.lamp.position.set(this.view.eyeOffsetM, this.scopeY() - 0.12, -SCOPE_AHEAD_M);
    this.lamp.target.position.set(this.view.eyeOffsetM + Math.tan(this.aimYaw) * 50, this.scopeY() + ((this.env?.active.position.y ?? 0) + AIM_Y - this.scopeY()) * (50 / this.flatM), -SCOPE_AHEAD_M - 50);
    // Zero aim is the paper centre. Everything else is where the player points the rifle.
    const paperY = (this.env?.active.position.y ?? 0) + AIM_Y;
    const { valley } = this.view;
    if (valley) this.scope.position.applyAxisAngle(UP, -this.aimYaw);
    const reach = valley ? this.flatM : this.flatM - SCOPE_AHEAD_M;
    this.look(
      this.scope,
      Math.tan(this.aimYaw) * reach,
      paperY + Math.tan(this.aimPitch) * reach,
      -this.flatM,
    );
    return this.scope;
  }

  /** The free camera over the valley: place and direction. */
  scouting: { at: THREE.Vector3; yaw: number; pitch: number; scoped?: boolean; mag?: number; focusM?: number; title?: boolean; fov?: number } | null = null;

  private onHeat: ((hot: boolean) => void) | null = null;
  /** Something that lives in the valley for a while, and how it shows in a thermal picture. */
  enterLive(group: THREE.Object3D, heat: (hot: boolean) => void): void {
    this.scene.add(group);
    this.onHeat = heat;
  }

  leaveLive(group: THREE.Object3D): void {
    group.removeFromParent();
    this.onHeat = null;
  }

  /** The title screen's slow camera beside the bench. */
  showTitle(cam: { at: [number, number, number]; to: [number, number, number]; yaw: number; pitch: number }): void {
    const at = new THREE.Vector3(...cam.at);
    const way = new THREE.Vector3(...cam.to).sub(at);
    this.scouting = { at: this.stage.localToWorld(at), yaw: Math.atan2(-way.x, -way.z) + this.stage.rotation.y + cam.yaw, pitch: Math.atan2(way.y, Math.hypot(way.x, way.z)) + cam.pitch, title: true };
  }

  startScout(): void {
    const { x, y, z } = this.stage.position;
    this.scouting = { at: new THREE.Vector3(x, y + 28, z + 30), yaw: this.stage.rotation.y, pitch: -0.2 };
  }

  /** The same camera for photos: it starts where the eye is, and may come close to things. */
  startPhoto(): void {
    const at = this.wide.getWorldPosition(new THREE.Vector3());
    const way = this.wide.getWorldDirection(new THREE.Vector3());
    this.scouting = { at, yaw: Math.atan2(-way.x, -way.z), pitch: Math.asin(way.y), fov: 45 };
  }

  /** Through the spotting scope on its tripod beside the shooter. It stays where it is; only the head turns a little. */
  private spotHome = { yaw: 0, pitch: 0 };
  startSpotting(mag: number): void {
    // Ahead of the line like the glass of the rifle, so nobody at the next bench stands in the picture.
    const at = this.stage.localToWorld(new THREE.Vector3(1.1, 1.35, -SCOPE_AHEAD_M));
    const way = this.stage.localToWorld(new THREE.Vector3(0, (this.env?.active.position.y ?? 0) + AIM_Y, -this.flatM)).sub(at).normalize();
    this.spotHome = { yaw: Math.atan2(-way.x, -way.z), pitch: Math.asin(way.y) };
    this.scouting = { at, ...this.spotHome, scoped: true, mag, focusM: this.view.distanceM };
  }

  /** Right and up in radians. */
  turnSpotting(right: number, up: number): void {
    const s = this.scouting;
    if (!s?.mag) return;
    s.yaw = this.spotHome.yaw - Math.min(0.12, Math.max(-0.12, this.spotHome.yaw - s.yaw + right));
    s.pitch = this.spotHome.pitch + Math.min(0.06, Math.max(-0.06, s.pitch - this.spotHome.pitch + up));
  }

  zoomSpotting(mag: number): void {
    if (this.scouting?.mag) this.scouting.mag = mag;
  }

  zoomPhoto(by: number): void {
    if (this.scouting?.fov) this.scouting.fov = Math.min(75, Math.max(8, this.scouting.fov * by));
  }

  stopScout(): void {
    this.scouting = null;
  }

  turnScout(dx: number, dy: number): void {
    if (!this.scouting) return;
    // A long lens turns slower, as the picture moves faster.
    const fine = (this.scouting.fov ?? 45) / 45;
    this.scouting.yaw += dx * 0.0032 * fine;
    this.scouting.pitch = Math.min(1.2, Math.max(-1.4, this.scouting.pitch + dy * 0.0032 * fine));
  }

  moveScout(right: number, up: number, ahead: number, metres: number): void {
    const s = this.scouting;
    if (!s) return;
    const step = new THREE.Vector3(right, up, -ahead).multiplyScalar(metres).applyEuler(new THREE.Euler(s.pitch, s.yaw, 0, "YXZ"));
    s.at.add(step);
    if (!this.view.valley) {
      // Walls and a ceiling in the tunnel, the land itself outside.
      const inside = this.mapId === "tunnel";
      const side = inside ? TUNNEL.halfM - 0.4 : 60;
      s.at.x = Math.min(side, Math.max(-side, s.at.x));
      s.at.z = inside ? Math.min(TUNNEL.backM - 0.4, Math.max(1 - TUNNEL.endM, s.at.z)) : Math.min(20, Math.max(-this.view.distanceM - 60, s.at.z));
      s.at.y = Math.min(inside ? TUNNEL.heightM - 0.25 : 40, Math.max((this.env?.ground(s.at.x, s.at.z) ?? 0) + 0.15, s.at.y));
      return;
    }
    s.at.x = Math.min(VALLEY.east - 60, Math.max(VALLEY.west + 60, s.at.x));
    s.at.z = Math.min(VALLEY.south - 60, Math.max(VALLEY.north + 60, s.at.z));
    s.at.y = Math.min(420, Math.max(valleyHeight(s.at.x, s.at.z) + (s.fov ? 0.15 : 1.7), s.at.y));
  }

  /** Where each target of this firing position stands on the page, in pixels from the canvas corner. */
  targetsOnScreen(): { id: string; rangeM: number; x: number; y: number }[] {
    const { valley } = this.view;
    if (!valley || !this.env || this.scouting || this.view.laneView || this.watching) return [];
    const scoped = this.view.scoped !== false;
    const camera = scoped ? this.scope : this.wide;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const side = scoped ? glassSide(w, h) * SCOPE_RADIUS * 2 : 0;
    const at = new THREE.Vector3();
    camera.updateMatrixWorld();
    return targetsOf(valley.stand).flatMap((t) => {
      const top = TARGET_M + targetById(t.kind).heightM / 2 + 0.35;
      at.set(t.x, valleyHeight(t.x, t.z) + top, t.z).project(camera);
      if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 1 || (scoped && Math.hypot(at.x, at.y) > 0.96)) return [];
      return [{ id: t.id, rangeM: t.rangeM, x: w / 2 + (at.x * (side || w)) / 2, y: h / 2 - (at.y * (side || h)) / 2 }];
    });
  }

  pointerToTarget(clientX: number, clientY: number): { xM: number; yM: number } | null {
    if (!this.env || this.view.laneView || this.view.scoped === false || isSteel(this.view.paperKind)) return null;
    const rect = this.canvas.getBoundingClientRect();
    const radius = glassSide(rect.width, rect.height) * SCOPE_RADIUS;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const ndc = new THREE.Vector2((clientX - cx) / radius, -((clientY - cy) / radius));
    if (ndc.length() > 1.05) return null;
    const ray = new THREE.Raycaster();
    // The aim may have moved since the last drawn frame.
    this.scope.updateMatrixWorld();
    ray.setFromCamera(ndc, this.scope);
    const hit = ray.intersectObject(this.env.paper, false)[0];
    if (!hit) return null;
    const local = this.env.paper.worldToLocal(hit.point.clone());
    return { xM: local.x * this.view.paperW, yM: local.y * this.view.paperH };
  }

  dispose(): void {
    this.post?.dispose();
    this.shadows?.dispose();
    this.life?.dispose();
    this.fx.dispose();
    this.env?.dispose();
    this.scopeTarget?.dispose();
    this.renderer?.dispose();
  }

  /** Draw the magnified lane as a circle so the range stays visible around the glass. */
  private paintScopeCircle(w: number, h: number): void {
    if (!this.renderer) return;
    const size = glassSide(w, h) * SCOPE_RADIUS * 2;
    const x = (w - size) / 2;
    const y = (h - size) / 2;
    this.placeScope();
    const pixelRatio = this.renderer.getPixelRatio();
    const rtSize = Math.max(2, Math.round(size * pixelRatio));
    if (!this.scopeTarget || this.scopeTarget.width !== rtSize) {
      this.scopeTarget?.dispose();
      this.scopeTarget = new THREE.WebGLRenderTarget(rtSize, rtSize, {
        depthBuffer: true,
        stencilBuffer: false,
        // Tone mapping happens at the blit, so the picture needs its highlights until then.
        type: THREE.HalfFloatType,
        samples: this.view.quality === "low" ? 0 : 4,
      });
      this.scopeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
      this.scopeTarget.texture.minFilter = THREE.LinearFilter;
      this.scopeTarget.texture.magFilter = THREE.LinearFilter;
    }
    if (this.rifle) this.rifle.visible = false;
    // The glass looks downrange from ahead of the line, so nobody on it can be in the picture.
    if (this.life) this.life.group.visible = false;
    this.rain.mesh.visible = this.snow.mesh.visible = false;
    const motes = this.motes?.field.mesh;
    const floating = motes?.visible ?? false;
    if (motes) motes.visible = false;
    // The magnified lane sees hundreds of metres of pasture. Wide-view haze would bleach that band.
    const fog = this.scene.fog;
    const fogNear = fog instanceof THREE.Fog ? fog.near : 0;
    const fogFar = fog instanceof THREE.Fog ? fog.far : 0;
    const thick = !["clear", "overcast"].includes(this.view.weather ?? "clear");
    if (fog instanceof THREE.Fog && !thick) {
      fog.near = this.view.distanceM + 260;
      fog.far = this.view.distanceM + 7000;
    }
    this.scope.updateMatrixWorld();
    this.listPlants(LAYER.glass, this.scope, rtSize);
    this.shadows?.fit("glass", this.scope, this.scouting?.focusM ?? this.view.distanceM, this.glassPace());
    const device = this.view.timeOfDay === "night" ? this.view.night?.device ?? null : null;
    const tick = performance.now();
    // The sensor has its own frame rate. Between two of its pictures the old one stays.
    if (!device?.hz || tick - this.sensorAt >= 1000 / device.hz - 1 || !this.sensorAt) {
      this.sensorAt = tick;
      const restore = device ? this.throughSensor(device, fog instanceof THREE.Fog ? fog : null) : null;
      this.renderer.setRenderTarget(this.scopeTarget);
      this.renderer.setScissorTest(false);
      this.renderer.render(this.scene, this.scope);
      this.renderer.setRenderTarget(null);
      restore?.();
    }
    const s = this.sensor;
    s.uSensor.value = device ? (device.kind === "digital" ? 1 : this.view.night?.black ? 3 : 2) : 0;
    s.uFringe.value = !device && (this.view.quality === "high" || this.view.quality === "ultra") ? 0.004 : 0;
    s.uRows.value = device ? rowsShown(device, this.scouting?.mag ?? this.view.mag) : 1;
    s.uFrame.value = Math.floor((tick / 1000) * (device?.hz ?? 30)) % 997;
    if (fog instanceof THREE.Fog) {
      fog.near = fogNear;
      fog.far = fogFar;
    }
    if (this.rifle) this.rifle.visible = true;
    if (this.life) this.life.group.visible = true;
    this.rain.mesh.visible = this.view.weather === "rain";
    this.snow.mesh.visible = this.view.weather === "snow";
    if (motes) motes.visible = floating;

    if (!this.scopeDisc) {
      const material = new THREE.MeshBasicMaterial({
        map: this.scopeTarget.texture,
        depthTest: false,
        depthWrite: false,
        toneMapped: true,
      });
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, this.shimmer, this.sensor, GRADE);
        // Boiling air bends the picture. Its waves run with the crosswind, which is how a shooter reads them.
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uShimmer;\nuniform float uShimmerTime;\nuniform float uShimmerDrift;\nuniform float uShimmerLean;\nuniform float uSensor;\nuniform float uFringe;\nuniform float uRows;\nuniform float uFrame;\nfloat grain(vec2 p) { return fract(sin(dot(p + uFrame * 0.37, vec2(12.9898, 78.233))) * 43758.5453); }")
          .replace(
            "#include <map_fragment>",
            `vec2 air = vMapUv * vec2(34.0, 58.0);
            // Calm air boils straight up. Wind lays the waves over.
            air.x += air.y * uShimmerLean - uShimmerDrift;
            float rise = uShimmerTime * 4.0;
            vec2 bend = vec2(
              sin(air.y - rise + sin(air.x * 0.6)) + 0.5 * sin(air.x * 1.7 + air.y * 0.5),
              0.7 * sin(air.x + sin(air.y * 0.7 - rise))
            );
            vec2 spot = vMapUv + bend * uShimmer;
            // Cheap to see, costly to aim through: the colours part only near the rim, and the middle stays as it is.
            vec2 out_ = vMapUv - 0.5;
            vec2 part = out_ * uFringe * smoothstep(0.3, 0.5, length(out_));
            if (uSensor > 0.5) spot = (floor(spot * uRows) + 0.5) / uRows;
            vec4 seen = texture2D(map, spot);
            if (uFringe > 0.0) seen.rb = vec2(texture2D(map, spot + part).r, texture2D(map, spot - part).b);
            // The sky on the front lens: a faint crescent at the upper rim, never over the target.
            if (uFringe > 0.0) seen.rgb += vec3(0.018, 0.02, 0.022) * smoothstep(0.42, 0.5, length(out_)) * max(0.0, dot(normalize(out_ + 1e-5), vec2(-0.6, 0.8)));
            diffuseColor *= seen;`,
          )
          .replace("void main() {", `${GRADE_GLSL}\nvoid main() {`)
          .replace("#include <tonemapping_fragment>", "#include <tonemapping_fragment>\nif (uSensor < 0.5) gl_FragColor.rgb = zbGrade(gl_FragColor.rgb);")
          .replace("#include <dithering_fragment>", `#include <dithering_fragment>
            if (uSensor > 0.5) {
              float light = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
              float speck = grain(floor(vMapUv * uRows)) - 0.5;
              float v;
              if (uSensor < 1.5) v = pow(clamp(light * 1.5, 0.0, 1.0), 0.6) + speck * 0.09;
              else {
                // Ground and plants differ by a degree or two. Whatever is warm stands far above them.
                v = light < 1.0 ? 0.1 + 0.36 * smoothstep(0.0, 0.7, light) : mix(0.5, 1.0, clamp((light - 1.0) / 4.0, 0.0, 1.0));
                v += speck * 0.035;
                if (uSensor > 2.5) v = 0.92 - v * 0.9;
              }
              gl_FragColor.rgb = clamp(uSensor < 1.5 ? vec3(v * 0.62, v, v * 0.66) : vec3(v), 0.0, 1.0);
            }`);
      };
      this.scopeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 80), material);
      this.scopeBlit.add(this.scopeDisc);
      this.scopeBlitCam.position.z = 1;
    }
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - this.shimmer.uShimmerTime.value);
    // Mirage is read near the target, and only high power shows it.
    const cross = -windComponents(this.wind[2]).crossMps;
    const power = Math.min(1.4, this.view.mag / 7);
    this.shimmer.uShimmer.value = Math.min(0.0022, Math.min(0.0011, (this.view.mirage ?? 0) * 0.0036 * power) + this.haze * 0.0013);
    this.shimmer.uShimmerLean.value = Math.max(-1.6, Math.min(1.6, cross * 0.4));
    this.shimmer.uShimmerTime.value = now;
    this.shimmer.uShimmerDrift.value -= cross * 1.6 * dt;
    const discMat = this.scopeDisc.material as THREE.MeshBasicMaterial;
    discMat.map = this.scopeTarget.texture;
    this.scopeDisc.scale.set(size / 2, size / 2, 1);
    this.scopeDisc.position.set(x + size / 2 - w / 2, h / 2 - (y + size / 2), 0);
    this.scopeBlitCam.left = -w / 2;
    this.scopeBlitCam.right = w / 2;
    this.scopeBlitCam.top = h / 2;
    this.scopeBlitCam.bottom = -h / 2;
    this.scopeBlitCam.updateProjectionMatrix();
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.scopeBlit, this.scopeBlitCam);
    this.renderer.autoClear = true;
  }

  private sensorAt = 0;
  private sensor = { uSensor: { value: 0 }, uFringe: { value: 0 }, uRows: { value: 1 }, uFrame: { value: 0 } };

  /** Light the scene the way the sensor sees it, and hand back the way out. */
  private throughSensor(device: NightDevice, fog: THREE.Fog | null): () => void {
    const { scene } = this;
    const was = { fill: scene.environmentIntensity, back: scene.background, fog: fog?.color.clone(), near: fog?.near ?? 0, far: fog?.far ?? 0 };
    const thermal = device.kind === "thermal";
    // A clear sky is the coldest thing in a thermal picture.
    scene.background = new THREE.Color(thermal ? 0 : 0.004);
    scene.environmentIntensity = thermal ? 0.7 : 0.55;
    this.stars.visible = false;
    if (fog) {
      fog.color.setScalar(thermal ? 0.14 : 0.004);
      fog.near = thermal ? this.view.distanceM : 0;
      // The illuminator runs out where the maker says a man is no longer noticed.
      fog.far = thermal ? 6000 : ((device.detectM ?? 500) * 1.15) / 2.5;
    }
    if (thermal) this.onHeat?.(true);
    if (thermal) this.env?.setHeat(true);
    else this.env?.setLight(Math.max(0.05, 0.8 * (1 - this.view.distanceM / ((device.detectM ?? 500) * 1.15))));
    return () => {
      scene.background = was.back;
      scene.environmentIntensity = was.fill;
      this.stars.visible = (this.view.weather ?? "clear") === "clear";
      if (fog) {
        fog.color.copy(was.fog!);
        fog.near = was.near;
        fog.far = was.far;
      }
      if (thermal) this.onHeat?.(false);
      if (thermal) this.env?.setHeat(false);
      this.lightPaper();
    };
  }

  private applyQuality(quality: QualityPreset): void {
    if (!this.renderer) return;
    const q = QUALITY[quality];
    this.resolution = 1;
    this.setResolution();
    this.renderer.shadowMap.enabled = q.cascades > 0;
    this.post?.dispose();
    this.post = q.msaa ? new Post(this.renderer, { ao: q.ao, msaa: q.msaa, smaa: q.smaa }) : null;
    this.scopeTarget?.dispose();
    this.scopeTarget = null;
    this.buildShadows();
    // Another preset means other shaders. They are built behind the loading screen too.
    this.built = false;
  }

  private setResolution(): void {
    const cap = QUALITY[this.view.quality ?? "high"].pixels;
    const dpr = window.devicePixelRatio || 1;
    const own = this.budget.renderScale ? dpr * this.budget.renderScale : Math.min(dpr, cap);
    this.renderer?.setPixelRatio(own * this.budget.scale * this.resolution);
  }

  private budget = { target: 60, scale: 1, renderScale: 0 };
  /** Frame rate to hold, and the pixels to hold it with. */
  setBudget(target: number, scale: number, renderScale: number): void {
    const now = this.budget;
    if (now.target === target && now.scale === scale && now.renderScale === renderScale) return;
    this.budget = { target, scale, renderScale };
    this.resolution = 1;
    this.frames.length = 0;
    this.setResolution();
  }

  /** Milliseconds for one finished picture. Reading a pixel back makes the graphics card finish it. */
  measure(pictures = 20): number {
    const gl = this.renderer?.getContext();
    if (!gl || !this.progress().ready) return 0;
    const times: number[] = [];
    const pixel = new Uint8Array(4);
    // A slow machine has shown enough after a second.
    const until = performance.now() + 1000;
    for (let i = 0; i < pictures && (i < 2 || performance.now() < until); i++) {
      const from = performance.now();
      this.render();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      times.push(performance.now() - from);
    }
    this.frames.length = 0;
    return times.sort((a, b) => a - b)[Math.floor((times.length - 1) / 2)];
  }

  /**
   * What the dearest parts of a picture cost, ms, the dearest first: the picture with each part left out, held against the whole.
   * Parts share work, so the numbers do not add up to the picture.
   */
  costs(): { part: string; ms: number }[] {
    const { env, post, life, hills } = this;
    if (!env || !this.renderer) return [];
    const plants = env.root.children.filter((c) => c.name.startsWith("foliage"));
    const hide = (things: (THREE.Object3D | undefined)[]) => {
      const was = things.map((t) => t?.layers.mask ?? 0);
      for (const t of things) t?.traverse((n) => n.layers.disableAll());
      return () => things.forEach((t, i) => t?.traverse((n) => (n.layers.mask = was[i])));
    };
    const parts: [string, (() => () => void) | null][] = [
      ["plants", plants.length ? () => hide(plants) : null],
      ["people and props", life ? () => hide([life.group]) : null],
      ["hills", hills?.group.visible ? () => hide([hills.group]) : null],
      ["contact shadows", post?.hasShade ? () => post.skip("shade") : null],
      ["bloom", post ? () => post.skip("glow") : null],
      ["ground", env.root.getObjectByName("ground") ? () => hide([env.root.getObjectByName("ground")]) : null],
    ];
    const whole = this.measure(7);
    return parts.flatMap(([part, off]) => {
      const on = off?.();
      if (!on) return [];
      const ms = Math.max(0, whole - this.measure(7));
      on();
      return [{ part, ms }];
    }).sort((a, b) => b.ms - a.ms);
  }

  /** What is drawing, and how hard it works. */
  report() {
    const gl = this.renderer?.getContext();
    const info = this.renderer?.info;
    if (!gl || !info) return null;
    const named = gl.getExtension("WEBGL_debug_renderer_info");
    const heap = (performance as { memory?: { usedJSHeapSize: number } }).memory;
    return {
      backend: "WebGL2",
      gpu: String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
      fps: Math.round(this.fps),
      frameMs: this.fps ? 1000 / this.fps : 0,
      calls: info.render.calls,
      triangles: info.render.triangles,
      textures: info.memory.textures,
      geometries: info.memory.geometries,
      heapMb: heap ? Math.round(heap.usedJSHeapSize / 1e6) : 0,
      width: this.renderer!.domElement.width,
      height: this.renderer!.domElement.height,
    };
  }

  /** Drop pixels before frames. A slow machine gets a softer picture, not a stuttering one. */
  private keepPace(now: number): void {
    const dt = now - this.lastFrame;
    this.lastFrame = now;
    if (now - this.countFrom > 500) {
      // A hidden tab stops drawing. That gap is not the machine's speed.
      if (dt < 2000) this.fps = (this.counted * 1000) / (now - this.countFrom);
      this.countFrom = now;
      this.counted = 0;
    }
    this.counted += 1;
    if (dt > 250) return;
    this.frames.push(dt);
    if (this.frames.length < 60) return;
    const next = nextResolution(this.resolution, this.frames, this.budget.target);
    this.frames.length = 0;
    if (next === this.resolution) return;
    this.resolution = next;
    this.setResolution();
  }

  /** Frames per second over the last half second, and the share of the preset's resolution in use. */
  pace(): { fps: number; resolution: number } {
    return { fps: this.fps, resolution: this.resolution };
  }

  private buildShadows(): void {
    this.shadows?.dispose();
    const q = QUALITY[this.view.quality ?? "high"];
    this.shadows = q.cascades ? new SunShadows(this.scene, q.cascades, q.shadowMap, (layer, box, sharp) => this.env?.plants.cast(layer, box, sharp)) : null;
    this.lightSun();
  }

  private loadMap(id: MapId): void {
    if (!this.models) return;
    const map = mapById(id);
    this.mapId = map.id;
    this.shown = this.change = null;
    this.duskShown = -1;
    const keepRifle = this.rifle;
    for (const old of [this.env?.root, this.hills?.group, this.life?.group, ...(this.env?.staged ?? [])]) if (old) unload(old);
    while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
    for (const part of [...this.stage.children]) if (!(part instanceof THREE.Camera)) part.removeFromParent();
    this.scene.background = new THREE.Color(map.sky);
    this.scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);
    // Outside there is the sky photo and one sun, nothing else. Lamps hang only where the place has lamps.
    const inside = map.id === "tunnel";
    const hemi = new THREE.HemisphereLight(map.hemiSky, map.hemiGround, 1.7);
    const overBench = new THREE.PointLight("#ffe2b4", map.coveredLine ? 4 : 0, 16, 1.05);
    overBench.position.set(0.35, 2.15, 1.35);
    this.plainSun = new THREE.DirectionalLight(map.sun, map.sunIntensity);
    const valley = map.id === "valley";
    useTrueField(valley);
    this.hills = new Hills(landOf(map.id, this.view.bare).hills, landOf(map.id).ridge, valley, map.distancesM.at(-1), landOf(map.id).seaFromM !== undefined);
    // The ridges stand around the middle of the valley.
    if (valley) this.hills.group.position.set(0, 20, -1400);
    if (inside || map.coveredLine) this.stage.add(overBench);
    if (inside) this.scene.add(hemi);
    this.flashLight.intensity = 0;
    this.stage.add(this.flashLight);
    this.scene.add(this.plainSun, this.plainSun.target, this.hills.group, this.stage, this.stars, this.clouds.mesh);
    // Indoors every light is one of the lamps on the ceiling, so it has their colour.
    if (inside) for (const light of [hemi, overBench, this.plainSun]) light.color.copy(LAMP_LIGHT);
    this.lamps = { inside: inside ? hemi : null, overBench };
    this.buildShadows();
    this.env?.dispose();
    this.trembledM = 0;
    const quality = this.view.quality ?? "high";
    this.env = valley ? buildValley(this.models, this.renderer!, quality) : map.id === "tunnel" ? buildTunnel(map) : buildRange(map, this.models, quality, this.view.bare);
    this.listed.clear();
    this.taught = -1;
    this.ready = false;
    this.share = 0;
    this.openedAt = performance.now();
    this.built = false;
    this.scene.add(this.env.root);
    this.brass.clear();
    this.stage.add(this.brass.mesh, this.rain.mesh, this.snow.mesh, this.fx.mesh, this.bullet, ...(this.env.staged ?? []));
    this.env.paper.add(this.holes);
    this.env.setPaper(this.view.paperKind, this.view.paperW, this.view.paperH);
    this.toTarget();
    this.syncFog();
    this.lifeKey = "";
    if (keepRifle) {
      this.rifle = keepRifle;
      this.stage.add(keepRifle);
    }
    this.lightSun();
    this.loadSky();
  }

  /** Sky photos by file, each read once for its sun. At most two are kept: the one in use and the one on its way. */
  private skies = new Map<string, { hdr: THREE.DataTexture; info: SkyInfo } | "asked">();
  private skyBlend = new SkyBlend();
  /** The light on the land now, and where it is going. */
  private shown: HourLight | null = null;
  private change: { from: HourLight; to: HourLight; at: number } | null = null;
  private bakedAt = -1;

  private skyFile(tod: TimeOfDay): string {
    return SKIES[tod];
  }

  /** Each time of day has its own sky photo. The light is then aimed from the sun found in that photo. */
  private loadSky(): void {
    const tod = this.view.timeOfDay ?? "midday";
    const wanted = [this.skyFile(tod), ...(this.view.dusk !== undefined ? [SKIES.evening] : [])];
    for (const file of wanted) {
      if (!this.renderer || this.skies.has(file)) continue;
      this.skies.set(file, "asked");
      new HDRLoader().load(`./__cursor/assets/range/hdri/${file}.hdr`, (hdr) => {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        this.skies.set(file, { hdr, info: readSky(hdr) });
        this.useSky();
      }, undefined, () => this.skies.delete(file));
    }
    this.useSky();
  }

  /** Goes over to the photo of this hour once it is here. */
  private useSky(): void {
    const file = this.skyFile(this.view.timeOfDay ?? "midday");
    const ready = this.skies.get(file);
    if (!this.renderer || !ready || ready === "asked") return;
    if (this.skyFor !== file || !this.scene.environment) {
      this.skyFor = file;
      const old = this.skyLight;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.skyLight = pmrem.fromEquirectangular(ready.hdr);
      pmrem.dispose();
      // While the hours pass into each other the land keeps the light it has; the new one is set at the end.
      if (!this.shown || !this.scene.environment) this.scene.environment = this.skyLight.texture;
      // Freeing the picture alone leaves the target on the card: a few megabytes at every change of range.
      if (old && old.texture !== this.scene.environment) old.dispose();
      else this.oldLight = old ?? null;
    }
    const fallback = this.scene.getObjectByName("fallback-sky");
    if (fallback) fallback.visible = false;
    this.lightSun();
  }
  private oldLight: THREE.WebGLRenderTarget | null = null;

  /** Photos nobody needs any more. */
  private dropSkies(): void {
    const used = new Set([this.skyFor, ...(this.view.dusk !== undefined ? [SKIES.evening] : [])]);
    for (const [file, sky] of this.skies) if (!used.has(file) && sky !== "asked") {
      sky.hdr.dispose();
      this.skies.delete(file);
    }
  }

  /** One sun for the photo, the lamp, the shadows and the hills, for an hour of the day. */
  private lightFor(tod: TimeOfDay): HourLight {
    const map = mapById(this.view.mapId);
    const day = DAY[tod];
    const ready = this.skies.get(SKIES[tod]);
    const sky = ready && ready !== "asked" ? ready : null;
    const weather = this.view.weather ?? "clear";
    // Cloud and mist take the sun away and spread its light over the whole sky.
    const veil = { clear: 1, overcast: 0.34, fog: 0.22, rain: 0.3, snow: 0.32 }[weather];
    const night = tod === "night";
    const moon = night ? moonLux(this.view.night?.moon ?? 1) / moonLux(1) : 1;
    // Distance scatters blue, so the air is a little bluer than the pale band at the horizon.
    const air = sky ? sky.info.horizon.clone().multiplyScalar(day.sky).multiply(new THREE.Color(0.92, 1.02, 1.16)) : this.air.clone();
    if (sky && veil < 1) {
      // Without a blue sky the distance fades into plain grey.
      const grey = ((air.r + air.g + air.b) / 3) * { clear: 1, overcast: 0.8, fog: 0.86, rain: 0.62, snow: 0.9 }[weather];
      air.setRGB(grey * 0.97, grey, grey * 1.04);
    }
    if (night) air.setRGB(0.006, 0.009, 0.017).multiplyScalar(0.5 + 2 * moon);
    return {
      tod,
      exposure: map.exposure * day.exposure,
      // The map says from which side the sun comes. The photo says how high it stands.
      side: tod === "morning" ? Math.atan2(18, -70) : tod === "evening" ? Math.atan2(10, 64) : Math.atan2(map.sunPosition[2], map.sunPosition[0]),
      height: sky?.info.elevation ?? 0.8,
      color: new THREE.Color(day.sun),
      power: map.sunIntensity * day.power * veil * moon,
      // Somebody switches the lamps on at dusk. At night the line stays dark, or the eye could not get used to it.
      lamps: tod === "evening" ? 1 : 0,
      fx: tod === "evening" ? 0.45 : tod === "morning" ? 0.75 : 1,
      mist: tod === "morning" && veil === 1 ? (MORNING_MIST[map.id] ?? 0) : 0,
      paper: this.paperLight(tod),
      air,
      // The cloud is painted in the colours it should have. The photo is dimmed with the hour.
      sky: {
        photo: sky && !night && veil === 1 ? sky.hdr : null,
        flat: air,
        shown: day.sky,
        fill: day.fill * (veil < 1 ? 1.35 : 1) * (0.35 + 0.65 * moon),
        azimuth: sky?.info.azimuth ?? 0,
        elevation: sky?.info.elevation ?? 0.8,
      },
    };
  }

  private lightSun(): void {
    if (!this.renderer) return;
    const map = mapById(this.view.mapId);
    // Under the lamps it is always the same hour.
    const inside = map.id === "tunnel";
    const tod = inside ? "midday" : this.view.timeOfDay ?? "midday";
    const weather = this.view.weather ?? "clear";
    const clear = weather === "clear";
    setCover(landOf(map.id).snow ? "snow" : weather, map.id === "valley" ? HUT_ROOF : map.coveredLine ? lineRoof(map.id) : NO_ROOF);
    this.stars.visible = tod === "night" && clear;
    this.lamp.removeFromParent();
    this.lamp.target.removeFromParent();
    if (tod === "night" && this.view.night?.light) this.stage.add(this.lamp, this.lamp.target);
    // The far ridges are painted, so mist cannot thicken over them. In closed air they are out of sight.
    if (this.hills) this.hills.group.visible = clear && !inside;
    const goal = this.lightFor(tod);
    const here = this.skyFor === SKIES[tod];
    // Until its photo is here the old hour stays.
    if (!here && this.shown) return;
    const from = this.shown;
    // Only an hour that turns into another one is drawn out. A device on the rail has its own picture.
    if (!inside && from && from.tod !== goal.tod && this.built === "done" && !this.view.night?.device) {
      this.change = { from: this.change ? this.settled(this.change) : from, to: goal, at: performance.now() };
      this.bakedAt = 0;
      return;
    }
    if (this.change) {
      this.change.to = goal;
      return;
    }
    this.settle(goal);
    if (!inside) return;
    // No window: the lamps on the ceiling are all the light there is.
    this.shadows?.setSun(new THREE.Vector3(0.25, 1, 0.5), new THREE.Color("#ffe9c8"), 0.5);
    if (this.plainSun) this.plainSun.intensity = 0.4;
    this.scene.environmentIntensity = 0.42;
    if (this.lamps) this.lamps.overBench.intensity = 1.6;
    this.air.setRGB(0.09, 0.087, 0.078);
    this.scene.background = this.air.clone();
    this.clouds.show(false, this.air);
    if (this.scene.fog) this.scene.fog.color.copy(this.air);
  }

  /** The numbers of one hour on every lamp, without the sky behind them. */
  private cast(l: HourLight): void {
    const map = mapById(this.view.mapId);
    this.renderer!.toneMappingExposure = l.exposure * (this.view.curve === "agx" ? 1.3 : 1) * 2 ** (this.view.exposureEv ?? 0);
    const from = new THREE.Vector3(Math.cos(l.side) * Math.cos(l.height), Math.sin(l.height), Math.sin(l.side) * Math.cos(l.height));
    this.env?.setLamps?.(l.lamps);
    if (this.lamps) this.lamps.overBench.intensity = map.coveredLine ? 4 * l.lamps : 0;
    this.fx.light = l.fx;
    this.env?.setLight(l.paper);
    this.shadows?.setSun(from, l.color, l.power);
    if (this.plainSun) {
      this.plainSun.visible = !this.shadows;
      this.plainSun.color.copy(l.color);
      this.plainSun.intensity = l.power;
      this.plainSun.position.copy(from).multiplyScalar(60);
    }
    this.air.copy(l.air);
    const weather = this.view.weather ?? "clear";
    this.clouds.show(l.tod !== "night" && weather !== "clear" && weather !== "fog", this.air);
    setMist(l.mist, this.air, this.view.mapId === "valley");
    setPools(this.pools());
    this.taught = -1;
    if (this.scene.fog) this.scene.fog.color.copy(this.air);
    this.hills?.setLight(from, l.color, l.power, this.air);
  }

  /** Rain fills the hollows. Without it they stay empty: a lone puddle on a dry day reads as snow. */
  private pools(): number {
    const { mapId, weather } = this.view;
    if (mapId === "tunnel" || landOf(mapId).snow || weather === "snow") return 0;
    return weather === "rain" ? 1 : 0;
  }

  /** One hour as it is, with its own photo. */
  private settle(l: HourLight): void {
    this.cast(l);
    this.shown = l;
    this.duskShown = -1;
    this.skyBlend.mesh.visible = false;
    const sky = this.skies.get(this.skyFor);
    if (!sky || sky === "asked") return;
    if (this.skyLight) this.scene.environment = this.skyLight.texture;
    this.oldLight?.dispose();
    this.oldLight = null;
    const turn = l.sky.azimuth - l.side;
    this.scene.backgroundRotation.set(0, turn, 0);
    this.scene.environmentRotation.set(0, turn, 0);
    this.scene.environmentIntensity = l.sky.fill;
    this.scene.backgroundIntensity = l.sky.photo ? l.sky.shown : 1;
    this.scene.background = l.sky.photo ?? l.air.clone();
    this.dropSkies();
  }

  /** Somewhere between two hours. */
  private between(a: HourLight, b: HourLight, k: number): void {
    const l = mixLight(a, b, k);
    this.cast(l);
    this.shown = l;
    if (!this.skyBlend.mesh.parent) this.scene.add(this.skyBlend.mesh);
    // The land is lit by the blended sky itself, baked again each time it has moved a little.
    if (Math.abs(k - this.bakedAt) >= (this.view.dusk === undefined ? 0.34 : 0.03)) {
      this.bakedAt = k;
      const lit = (side: SkySide, tod: TimeOfDay): SkySide => {
        const photo = this.skies.get(SKIES[tod]);
        return photo && photo !== "asked" ? { ...side, photo: photo.hdr } : side;
      };
      this.skyBlend.set(lit(a.sky, a.tod), lit(b.sky, b.tod), k, l.side, l.height, true);
      const pmrem = new THREE.PMREMGenerator(this.renderer!);
      const fresh = this.skyBlend.bake(pmrem, this.skyFor === SKIES.midday ? 512 : 256);
      pmrem.dispose();
      this.scene.environment = fresh.texture;
      this.scene.environmentIntensity = 1;
      this.scene.environmentRotation.set(0, 0, 0);
      if (this.oldLight && this.oldLight !== this.skyLight) this.oldLight.dispose();
      this.oldLight = fresh;
    }
    this.skyBlend.set(a.sky, b.sky, k, l.side, l.height);
    this.skyBlend.mesh.visible = true;
    this.scene.background = null;
  }

  /** Where a change stands right now. Cut short, the next one starts from here. */
  private settled(c: { from: HourLight; to: HourLight; at: number }): HourLight {
    const k = Math.min(1, (performance.now() - c.at) / HOUR_CHANGE_MS);
    return { ...mixLight(c.from, c.to, k), tod: k < 0.5 ? c.from.tod : c.to.tod, sky: k < 0.5 ? c.from.sky : c.to.sky };
  }

  private debug: THREE.Group | null = null;
  private debugKey = "";

  /** Lines over the range: corridor, stands, solids, wind zones. */
  setDebug(on: boolean): void {
    if (this.debug) dropDebugView(this.debug);
    this.debug = null;
    this.debugKey = on ? "stale" : "";
  }

  private drawDebug(): void {
    if (!this.debugKey || !this.env) return;
    const key = [this.view.mapId, this.view.distanceM, this.view.valley?.target, this.view.paperKind, this.view.position, traffic.done].join();
    if (key === this.debugKey) return;
    this.debugKey = key;
    if (this.debug) dropDebugView(this.debug);
    this.stage.updateWorldMatrix(true, false);
    const toStage = this.stage.matrixWorld.clone().invert();
    const target = this.env.paper.getWorldPosition(new THREE.Vector3()).applyMatrix4(toStage);
    const map = mapById(this.view.mapId);
    this.debug = buildDebugView({
      distanceM: this.view.distanceM,
      distancesM: this.view.valley ? [this.view.distanceM] : map.distancesM,
      halfM: LANE_HALF_M,
      muzzleY: this.scopeY() - 0.066,
      target,
      ground: this.env.ground,
      solids: (this.env.solids?.() ?? []).map((box) => box.applyMatrix4(toStage)),
    });
    this.stage.add(this.debug);
  }

  /** Called for every picture: moves the light on while an hour passes into the next. */
  private passHours(): void {
    if (this.change) {
      const k = (performance.now() - this.change.at) / HOUR_CHANGE_MS;
      if (k < 1) return this.between(this.change.from, this.change.to, k * k * (3 - 2 * k));
      const to = this.change.to;
      this.change = null;
      this.settle(to);
      this.duskShown = -1;
    }
    const share = this.view.dusk;
    if (share === undefined || this.view.timeOfDay !== "midday" || !this.shown) return;
    const evening = this.skies.get(SKIES.evening);
    if (!evening || evening === "asked" || this.skyFor !== SKIES.midday || Math.abs(share - this.duskShown) < 0.002) return;
    this.duskShown = share;
    this.between(this.lightFor("midday"), this.lightFor("evening"), share);
  }
  private duskShown = -1;

  /** Free practice from noon to dusk: how far the day has gone, 0 to 1. Undefined: the hour stands still. */
  setDusk(share: number | undefined): void {
    const was = this.view.dusk;
    this.view.dusk = share;
    if ((was === undefined) === (share === undefined)) return;
    this.duskShown = this.bakedAt = -1;
    if (share === undefined) this.lightSun();
    else this.loadSky();
  }

  /** The wind at the shooter as a push over the land, m/s. */
  private overLand(): THREE.Vector3 {
    const { crossMps, headMps } = windComponents(this.wind[0]);
    return new THREE.Vector3(crossMps, 0, headMps).applyQuaternion(this.stage.quaternion);
  }

  /** The ceiling of the tunnel, and the lamp over the bench of a covered line, which is lit at dusk. */
  private lamps: { inside: THREE.HemisphereLight | null; overBench: THREE.PointLight } | null = null;
  /** A flash at the muzzle or on a plate lights what stands around it. */
  private flashLight = new THREE.PointLight("#ffb56b", 0, 16, 1.8);
  private flashed = { at: -9, power: 0 };
  private lightUp(at: THREE.Vector3, power: number): void {
    this.flashLight.position.copy(at);
    this.flashed = { at: this.seconds(), power };
  }
  /** Beam of the lamp under the barrel. A lux of it weighs as much as a lux of moon. */
  private lamp = new THREE.SpotLight("#f2f5ff", WEAPON_LIGHT.candela * LUX, 0, 0.13, 1, 2);
  private stars = starField();

  /** Paper is drawn without lights. At night it gets the moon and, in the beam, the lamp. */
  private paperLight(tod: TimeOfDay): number {
    const { night, distanceM } = this.view;
    if (tod !== "night") return 1;
    const lux = moonLux(night?.moon ?? 1) + (night?.light ? lampLux(WEAPON_LIGHT.candela, distanceM) : 0);
    return Math.min(1, 0.004 + lux * LUX);
  }

  private lightPaper(): void {
    this.env?.setLight(this.paperLight(this.view.timeOfDay ?? "midday"));
  }

  private skyLight?: THREE.WebGLRenderTarget;
  private rifleFailed = false;
  private openedAt = performance.now();
  private ready = false;
  private share = 0;
  /** Share of the range that has arrived, and whether it can be shown without parts popping in. */
  progress(): { share: number; ready: boolean; step: "files" | "graphics"; failed: string[] } {
    const { done, total } = traffic;
    if (!this.ready) {
      const people = this.rifleFailed || Boolean(this.life?.settled);
      // A dead connection must not lock the player out for ever.
      this.ready = (people && done >= total && this.scene.environment !== null && (this.env?.ready?.() ?? true)) || performance.now() - this.openedAt > 60000;
    }
    // More files join the queue as the first ones arrive. The bar never runs backwards.
    this.share = Math.max(this.share, Math.min(0.99, done / Math.max(total, 90)));
    if (this.ready && !this.built) this.buildShaders();
    const ready = this.ready && this.built === "done";
    return { share: ready ? 1 : this.share, ready, step: this.ready ? "graphics" : "files", failed: [...traffic.failed] };
  }

  private built: false | "busy" | "done" = false;
  private buildRun = 0;
  /** Builds every shader behind the loading screen, so the first look around does not stutter. */
  private buildShaders(): void {
    this.built = "busy";
    const renderer = this.renderer!;
    const run = ++this.buildRun;
    const w = Math.max(2, this.canvas.clientWidth);
    const h = Math.max(2, this.canvas.clientHeight);
    const done = () => {
      if (run !== this.buildRun || this.built === "done") return;
      // One picture of each kind, still unseen: it fills the shadow maps and sends the textures to the card.
      this.paint(w, h, false);
      this.paint(w, h, true);
      this.built = "done";
    };
    this.teach();
    this.placeScope();
    this.listPlants(LAYER.wide, this.wide, h);
    this.listPlants(LAYER.glass, this.scope, h);
    this.shadows?.fit("wide", this.wide, null, []);
    // A shader depends on where it draws. Everything goes to an HDR target except the wide view of the plain path.
    const hdr = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    renderer.setRenderTarget(hdr);
    const jobs = [renderer.compileAsync(this.scene, this.wide)];
    renderer.setRenderTarget(null);
    if (!this.post) jobs.push(renderer.compileAsync(this.scene, this.wide));
    Promise.all(jobs).then(done, done).finally(() => hdr.dispose());
    // A driver that never answers must not hold the range back.
    window.setTimeout(done, 15000);
  }

  private muzzleAt = new THREE.Vector3();

  private loadRifle(again = true): void {
    if (!this.models) return;
    loadRifleModel(this.models)
      .then((model) => {
        // The rifle swings about the bipod head. Bench boards top out at 0.82 m.
        const pivot = new THREE.Group();
        model.position.copy(BIPOD_HEAD).negate();
        pivot.position.set(0, RIFLE_ON_BENCH_Y, -0.14);
        pivot.add(model);
        // The muzzle is the middle of whatever sticks out furthest to the front.
        pivot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const front = new THREE.Box3();
        const p = new THREE.Vector3();
        model.traverse((o) => {
          const pos = o instanceof THREE.Mesh ? (o.geometry as THREE.BufferGeometry).getAttribute("position") : null;
          for (let i = 0; pos && i < pos.count; i++) if (p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).z < box.min.z + 0.02) front.expandByPoint(p);
        });
        pivot.worldToLocal(front.getCenter(this.muzzleAt));
        this.rifle = pivot;
        this.stage.add(pivot);
      })
      .catch((err) => {
        // One dropped download must not leave the bench without a rifle.
        if (again) return this.loadRifle(false);
        this.rifleFailed = true;
        console.warn("The rifle model did not load. Run npm run assets.", err);
      });
  }

  /** How thick the air is. The glass thins it out for its own picture, see paintScopeCircle. */
  private syncFog(): void {
    const fog = this.scene.fog;
    if (!(fog instanceof THREE.Fog)) return;
    const weather = this.view.weather ?? "clear";
    const open = weather === "clear" || weather === "overcast";
    // Zero as the start means closed air, as thick above as below. See air.ts.
    fog.near = open ? AIR_FROM_M : 0;
    fog.far = !open ? visibilityM(weather) / 2.5 : this.mapId === "tunnel" ? 1e5 : weather === "overcast" ? CLEAR_M * 0.7 : CLEAR_M;
  }

  /** The range puts up a new sheet. Call it before the shots are cleared. */
  changeSheet(): void {
    if (this.env && !isSteel(this.view.paperKind) && this.view.shots.length) this.sheet.start(this.env.paper, this.env.active, this.mapId === "tunnel", this.seconds());
  }

  /** All marks of one look are one draw, however many there are. */
  private batches = new Map<THREE.Material, THREE.InstancedMesh>();
  private stamp(look: THREE.Material, at: THREE.Matrix4): void {
    let batch = this.batches.get(look);
    if (!batch) {
      batch = new THREE.InstancedMesh(MARK, look, MARKS);
      batch.frustumCulled = false;
      batch.renderOrder = 2;
      batch.count = 0;
      this.batches.set(look, batch);
    }
    batch.setMatrixAt(batch.count++, at);
    batch.instanceMatrix.needsUpdate = true;
    this.holes.add(batch);
  }

  private rebuildHoles(): void {
    if (this.sheet.old) return;
    // The marks are kept and used again. Only the last hundred are on the target.
    for (const batch of this.batches.values()) batch.count = 0;
    if (this.lastRing) this.lastRing.visible = false;
    this.ring = null;
    if (!this.env) return;
    const { view } = this;
    const steel = isSteel(view.paperKind);
    (steel ? this.env.plate : this.env.paper).add(this.holes);
    // The paper mesh is stretched to its size. Undo that here so marks are placed in metres and stay round.
    this.holes.scale.set(steel ? 1 : 1 / view.paperW, steel ? 1 : 1 / view.paperH, 1);
    this.marks ??= {
      holes: [17, 29, 53, 71].map((seed) => mark(holeTexture(false, seed))),
      old: mark(holeTexture(false), 0.4),
      torn: mark(holeTexture(true)),
      splash: mark(splashTexture()),
      last: new THREE.MeshBasicMaterial({ color: "#ff5a1f", side: THREE.DoubleSide, fog: false }),
    };
    // True 5.7 mm holes up close. Far lanes get a larger mark, or the glass could not show them at all.
    const r = Math.min(0.016, Math.max(0.005, view.distanceM * 0.00012));
    const target = targetById(view.paperKind);
    const from = Math.max(0, view.shots.length - MARKS);
    view.shots.forEach((shot, i) => {
      if (i < from || !onFace(target, shot.xM, shot.yM)) return;
      const old = shot.dial !== undefined && shot.dial !== view.shots.at(-1)!.dial;
      const overlap = view.shots.slice(0, i).some((other) => Math.hypot(other.xM - shot.xM, other.yM - shot.yM) < r * 1.3);
      const size = steel ? 0.035 : r * (overlap ? 1.5 : 1);
      const look = steel ? this.marks!.splash : old ? this.marks!.old : overlap ? this.marks!.torn : this.marks!.holes[i % 4];
      const z = 0.012 + (i - from) * 0.0004;
      this.stamp(look, AT.compose(SPOT.set(shot.xM, shot.yM, z), TURN.setFromAxisAngle(AHEAD, i * 2.4), SIZE.setScalar(size * 2)));
      if (i < view.shots.length - 1) return;
      const ring = (this.lastRing ??= new THREE.Mesh(new THREE.RingGeometry(1.3, 1.75, 28), this.marks!.last));
      ring.visible = true;
      ring.scale.setScalar(size);
      ring.position.set(shot.xM, shot.yM, z + 0.0002);
      ring.renderOrder = 3;
      this.holes.add(ring);
      this.ring = ring;
    });
  }
}

const [AT, SPOT, TURN, SIZE, AHEAD] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(0, 0, 1)];

/** Marks on one target at a time, and the square they are all drawn on. */
const MARKS = 100;
const MARK = new THREE.PlaneGeometry();

function mark(map: THREE.Texture, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map, opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -24, fog: false });
}

export function drawReticle(
  canvas: HTMLCanvasElement,
  unit: "MOA" | "MRAD",
  distanceM: number,
  mag: number,
  cantDeg: number,
  marker: { xM: number; yM: number } | null,
  paperSizeM: number,
  aimM: { xM: number; yM: number },
  view: "scope" | "eye" | "lane" = "scope",
  reticle = "Quadplex",
  magTrue?: number,
  optics?: {
    focalPlane: "SFP" | "FFP";
    magMax: number;
    eyeOffsetM: number;
    eyeRelief: number;
    glass: GlassTier;
    illuminated: boolean;
    illum: number;
    /** The numbered MOA cross instead of the one etched in the owner's glass. */
    scale: boolean;
    grid: boolean;
    ink: ReticleInk;
    opacity: number;
    outline: boolean;
    lang: "tr" | "en";
  },
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (view === "lane") return;

  // The middle of the real pixel grid, so the cross cannot land between two rows.
  const cx = canvas.width / 2 / dpr;
  const cy = canvas.height / 2 / dpr;
  if (view === "eye") {
    // Bare eye over the tube: a faint mark for where the rifle points.
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(6, 7, 8, 0.55)";
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy + 9);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + 9, cy + 9);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(243, 234, 215, 0.9)";
    }
    return;
  }
  const radius = glassSide(w, h) * SCOPE_RADIUS;
  if (radius < 8) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(6, 7, 8, 0.08)";
  ctx.fill();
  ctx.restore();

  const housing = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius + Math.max(18, radius * 0.16));
  housing.addColorStop(0, "rgba(8, 8, 8, 0)");
  housing.addColorStop(0.55, "#141414");
  housing.addColorStop(1, "#050505");
  ctx.beginPath();
  ctx.arc(cx, cy, radius + Math.max(16, radius * 0.12), 0, Math.PI * 2);
  ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2, true);
  ctx.fillStyle = housing;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = Math.max(10, radius * 0.038);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - ctx.lineWidth * 0.35, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(210, 210, 210, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Both turrets stand on the outside of the tube, clear of the picture.
  const tube = radius + Math.max(16, radius * 0.12);
  drawTurret(ctx, cx, cy - tube, radius * 0.4, Math.max(12, radius * 0.07), 0);
  drawTurret(ctx, cx + tube, cy, radius * 0.4, Math.max(12, radius * 0.07), Math.PI / 2);

  const pxPerM = scopePixelsPerMetre(glassSide(w, h), distanceM, paperSizeM, mag);

  if (marker) {
    const mx = cx + (marker.xM - aimM.xM) * pxPerM;
    const my = cy - (marker.yM - aimM.yM) * pxPerM;
    ctx.strokeStyle = "#7ec8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 10, my);
    ctx.lineTo(mx + 10, my);
    ctx.moveTo(mx, my - 10);
    ctx.lineTo(mx, my + 10);
    ctx.stroke();
  }

  const optic: ReticleOptics | undefined = optics
    ? {
        focalPlane: optics.focalPlane,
        mag,
        magMax: optics.magMax,
        magTrue: magTrue ?? optics.magMax,
        pxPerM,
        distanceM,
        illuminated: optics.illuminated,
        illum: optics.illum,
      }
    : undefined;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
  ctx.clip();
  const art = optics?.scale ? null : publishedReticle(reticle);
  // A second-plane cross never changes size on the glass, so its marks are cut for one power.
  const cutFor = optics?.focalPlane === "SFP" ? (magTrue ?? optics.magMax) : mag;
  const pxPerMAtCut = scopePixelsPerMetre(glassSide(w, h), distanceM, paperSizeM, cutFor);
  const mrad = unit === "MRAD";
  if (art) {
    const metres = art.unit === "MOA" ? moaToMeters(1, distanceM) : distanceM * Math.tan(0.001);
    paintPublished(ctx, cx, cy, radius, art, metres * pxPerMAtCut, cantDeg);
  } else if (optics && (optics.scale || reticle === SCALE_CROSS)) {
    const step = mrad ? distanceM * Math.tan(MIL_STEP / 1000) : moaToMeters(1, distanceM);
    const pxPerMoa = step * pxPerMAtCut;
    const off = pxPerMoa / (step * pxPerM);
    const { tick } = scaleSteps(pxPerMoa);
    const tr = optics.lang === "tr";
    const num = (v: number) => (tr ? v.toFixed(1).replace(".", ",") : v.toFixed(1)).replace(/[.,]0$/, "");
    const note: string[] = [];
    if (tick > 1) note.push(tr ? `çizgi arası ${num(mrad ? tick * MIL_STEP : tick)}` : `${num(mrad ? tick * MIL_STEP : tick)} per mark`);
    if (off > 1.02) note.push(tr ? `Ölçüler ${num(cutFor)}x'te doğru` : `Marks are true at ${num(cutFor)}x`, tr ? `şimdi 1 = ${num(off)} ${mrad ? "MIL" : "MOA"}` : `now 1 = ${num(off)} ${mrad ? "MIL" : "MOA"}`);
    paintScaleReticle(ctx, cx, cy, radius, { pxPerMoa, dpr, canvasW: canvas.width, canvasH: canvas.height, cantDeg, note, mrad, ink: optics.ink, opacity: optics.opacity, outline: optics.outline, grid: optics.grid ? { label: tr ? "1 m hedef boyu" : "1 m target height" } : undefined });
  }
  else paintReticle(ctx, cx, cy, radius, reticleId(reticle), cantDeg, optic);
  if (optics) {
    paintScopeGlass(ctx, w, h, {
      eyeOffsetM: optics.eyeOffsetM,
      eyeRelief: optics.eyeRelief,
      glass: optics.glass,
    });
  }
  ctx.restore();
}

/** A capped turret seen from behind the scope, standing on the tube at (x, y). */
function drawTurret(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  const shade = ctx.createLinearGradient(-width / 2, 0, width / 2, 0);
  for (const [at, color] of [[0, "#060606"], [0.25, "#2c2d2e"], [0.5, "#3b3c3d"], [0.8, "#1b1b1c"], [1, "#050505"]] as const) shade.addColorStop(at, color);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.roundRect(-width / 2, -height, width, height + 3, [4, 4, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 1; i < 18; i++) {
    // The knurls crowd together toward the sides, as they do on a round cap.
    const at = -Math.cos((i / 18) * Math.PI) * width * 0.48;
    ctx.moveTo(at, -height * 0.82);
    ctx.lineTo(at, -height * 0.2);
  }
  ctx.stroke();
  ctx.restore();
}
