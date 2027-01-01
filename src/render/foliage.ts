/** Where grass, trees and rock stand on the outdoor ranges, and how they look. Listing them per camera is in plants.ts. */

import * as THREE from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Land } from "../data/lands";
import { inside, type Ground } from "../data/grounds";
import { Planting, thinCards, type PlantPart, type ShadeBox, type Sight } from "./plants";

export type FoliageQuality = "low" | "medium" | "high" | "ultra";

export interface FoliageOptions {
  land: Land;
  /** What is built here: nothing grows through a floor or before a mat. */
  built: Ground;
  quality: FoliageQuality;
  /** Dirt lanes to keep bare, metres from the centre line. */
  lanesX: number[];
  groundHeight: (x: number, z: number) => number;
  /** Backstop surface in its own frame, and its place behind the target. */
  bermHeight: (x: number, z: number) => number;
  bermOffsetM: number;
}

interface Spot {
  x: number;
  y: number;
  z: number;
  turn: number;
  scale: number;
  /** Extra vertical squash. Mown grass beside the lane is short. */
  tall: number;
  tint: THREE.Color;
}

const windUniforms = {
  uWindTime: { value: 0 },
  uWindPush: { value: new THREE.Vector2(0, 0) },
};

/**
 * The models carry sway weight, phase and flutter in _WIND. Push them all toward the same downwind side.
 * Leaf cards are thin sheets: lit by their real normals half of them go black, so they borrow the light of the ground.
 */
function growPlant(material: THREE.Material, grass: boolean, leaf: boolean): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.uniforms.uWindPush = windUniforms.uWindPush;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 _wind;\nuniform float uWindTime;\nuniform vec2 uWindPush;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
        {
          vec3 at = instanceMatrix[3].xyz;
          float phase = _wind.g * 6.2832 + at.x * 0.21 + at.z * 0.17;
          float gust = 0.65 + 0.35 * sin(uWindTime * 0.8 + at.x * 0.05 + at.z * 0.04);
          float wave = gust * (0.7 + 0.3 * sin(uWindTime * 2.1 + phase)) + _wind.b * 0.18 * sin(uWindTime * 7.0 + phase);
          vec3 push = vec3(uWindPush.x, 0.0, uWindPush.y) * wave * _wind.r;
          mat3 turn = mat3(instanceMatrix);
          transformed += (push * turn) / dot(turn[0], turn[0]);
        }
        #endif`,
      );
    if (!leaf) return;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, vec3(0.0, 1.0, 0.0), ${grass ? "0.92" : "0.45"}));`,
      )
      .replace(
        "#include <color_vertex>",
        `#include <color_vertex>
        #if defined(USE_COLOR) && defined(USE_INSTANCING_COLOR)
          vColor.rgb = mix(vec3(1.0), color.rgb, ${grass ? "0.5" : "0.75"}) * instanceColor.rgb;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"),
    );
  };
  material.customProgramCacheKey = () => `zb-plant-${grass}-${leaf}`;
}

/** Low growth, listed and shaded like grass. */
const GRASS = /grass|tuss|clover|flower|heather|moss|reed/;

const modelCache = new Map<string, Promise<PlantPart[]>>();

/** Colour of turned leaves over the leaf photo. The maple brings its own red ones, far too red for a whole wood. */
const AUTUMN: Record<string, [number, number, number]> = { "sugar-maple": [0.62, 1.75, 1.2], "european-beech": [2.3, 1.1, 0.4], "silver-birch": [2.6, 1.5, 0.3], "hazel-shrub": [1.8, 1.1, 0.4] };

/** `name@autumn_1` takes the turned leaves out of the same file, or colours the green ones. `name@bare_1` leaves them away: trunk, branches and twigs. */
function loadModel(loader: GLTFLoader, name: string): Promise<PlantPart[]> {
  const autumn = name.includes("@autumn");
  const bare = name.includes("@bare");
  const url = `./__cursor/assets/range/models/${name.replace(/@[a-z]+/, "")}.glb`;
  let hit = modelCache.get(name);
  if (!hit) {
    hit = loader.loadAsync(url).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const parts: PlantPart[] = [];
      let turned = false;
      gltf.scene.traverse((node) => (turned ||= autumn && /autumn/.test(node.name)));
      gltf.scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh) || (bare && /leaves/.test(node.name)) || (turned ? /leaves/.test(node.name) && !/autumn/.test(node.name) : /autumn/.test(node.name))) return;
        const material = node.material as THREE.MeshStandardMaterial;
        if (material.alphaTest > 0) {
          material.side = THREE.DoubleSide;
          // Coverage blending keeps thin leaves from sparkling through the glass.
          material.alphaTest = 0.22;
          material.alphaToCoverage = true;
        }
        if (autumn && material.side === THREE.DoubleSide) material.color.multiply(new THREE.Color(...(AUTUMN[name.split("@")[0]] ?? [1, 1, 1])));
        material.envMapIntensity = 0.55;
        if (node.geometry.getAttribute("_wind")) growPlant(material, GRASS.test(name), material.side === THREE.DoubleSide);
        // The files are quantised, so the node transform stays a matrix instead of being baked into the vertices.
        parts.push({ geometry: node.geometry, material, matrix: node.matrixWorld.clone() });
      });
      return parts;
    });
    hit.catch(() => modelCache.delete(name));
    modelCache.set(name, hit);
  }
  return hit;
}

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 0–1 patchiness, so grass and trees gather in groups. */
export function patchiness(x: number, z: number, size: number): number {
  const a = Math.sin(x / size + 1.7 * Math.sin(z / (size * 1.9)));
  const b = Math.sin(z / size + 1.3 * Math.sin(x / (size * 1.4) + 2));
  return 0.5 + 0.25 * (a + b);
}

/** Smallest radius in pixels for the near, middle and far model. Below the last one the plant is left out; for a tree that is two pixels across, on every setting. */
export const STEPS = { grass: [90, 28, 8], tree: [330, 48, 1], rock: [90, 5] };
export const DETAIL: Record<FoliageQuality, number> = { low: 0.4, medium: 0.7, high: 1, ultra: 1.6 };

/** Three looks of one plant: the near model, the far model, and the far model with fewer, larger leaves. */
export async function loadLevels(loader: GLTFLoader, name: string, far: boolean): Promise<PlantPart[][]> {
  const [near, middle] = await Promise.all([loadModel(loader, `${name}_1`), far ? loadModel(loader, `${name}_2`) : []]);
  if (!far) return [near];
  // A column of cactus stands as tall as a tree and is seen from as far, but has no leaves to thin out.
  if (/saguaro/.test(name)) return [near, middle, middle];
  if (/boulder|cactus|agave|log|stump|bank/.test(name)) return [near, middle];
  return [near, middle, thinned(name, middle)];
}

const thinCache = new Map<string, PlantPart[]>();
function thinned(name: string, parts: PlantPart[]): PlantPart[] {
  let thin = thinCache.get(name);
  if (thin) return thin;
  thin = parts.flatMap((part) => {
    const triangles = part.geometry.index!.count / 3;
    if (triangles < 60) return [part];
    if (part.material.side === THREE.DoubleSide) return [{ ...part, geometry: thinCards(part.geometry, 5, 2) }];
    // Of the wood, the trunk is enough. The small limbs are inside the crown.
    return triangles < 400 ? [part] : [{ ...part, geometry: thinCards(part.geometry, 4, 1) }];
  });
  thinCache.set(name, thin);
  return thin;
}

/** Sets the wind for every plant. Clock 12 blows toward +z; 3 blows toward −x. */
export function swayPlants(time: number, windMps: number, windClock: number, gust: number): void {
  windUniforms.uWindTime.value = time * (0.7 + Math.min(1.2, windMps * 0.12));
  const from = ((windClock % 12) / 12) * Math.PI * 2;
  const push = Math.min(0.42, 0.02 + windMps * 0.035 * (1 + gust * 0.4));
  windUniforms.uWindPush.value.set(-Math.sin(from) * push, Math.cos(from) * push);
}

export class Foliage {
  private readonly fixed = new THREE.Group();
  private readonly byTarget = new THREE.Group();
  private plantings = new Map<THREE.Group, Planting[]>([[this.fixed, []], [this.byTarget, []]]);
  /** Grows with every plant that arrives or leaves, so old lists and shadows are redone. */
  version = 0;
  private disposed = false;
  private distanceM = 0;
  private targetBuild = 0;

  constructor(
    root: THREE.Group,
    private readonly loader: GLTFLoader,
    private readonly opt: FoliageOptions,
  ) {
    this.fixed.name = "foliage";
    this.byTarget.name = "foliage-target";
    root.add(this.fixed, this.byTarget);
    this.plantRange();
  }

  dispose(): void {
    this.disposed = true;
    this.clear(this.fixed);
    this.clear(this.byTarget);
  }

  tick(time: number, windMps: number, windClock: number, gust: number): void {
    swayPlants(time, windMps, windClock, gust);
  }

  private each(visit: (planting: Planting) => void): void {
    for (const list of this.plantings.values()) list.forEach(visit);
  }

  look(layer: number, sight: Sight): void {
    this.each((planting) => planting.look(layer, sight, DETAIL[this.opt.quality]));
  }

  cast(layer: number, box: ShadeBox, sharp: boolean): void {
    this.each((planting) => planting.cast(layer, box, sharp));
  }

  /** Grass, backstop cover and a treeline that belong to the lane in use. */
  setDistance(distanceM: number): void {
    if (distanceM === this.distanceM) return;
    this.distanceM = distanceM;
    this.clear(this.byTarget);
    const build = ++this.targetBuild;
    const rnd = seeded(77 + distanceM);
    const live = () => !this.disposed && build === this.targetBuild;
    const { groundHeight, bermHeight, bermOffsetM, land } = this.opt;

    if (distanceM > 130 && land.patch) {
      const field: Spot[] = [];
      this.grid(rnd, -18, 18, -distanceM - 60, -distanceM + 26, 2.2, (x, z) => {
        const spot = this.grass(rnd, x, z, 1.05);
        if (spot) field.push(spot);
      });
      this.plant(this.byTarget, land.patch, field, live);
    }

    const bank: Spot[] = [];
    const bankZ = -distanceM - bermOffsetM;
    const bankY = groundHeight(0, bankZ);
    this.grid(rnd, -20, 20, -4, 4.2, 1.5, (x, z) => {
      const y = bankY + bermHeight(x, z);
      if (y < groundHeight(x, bankZ + z)) return;
      bank.push({ ...this.spot(rnd, x, bankZ + z, 0.8 + rnd() * 0.3), y: y - 0.05, tall: 0.6 });
    });
    if (land.patch) this.plant(this.byTarget, land.patch, bank, live);

    // The skyline behind the paper. Trees stand well past the backstop so the target stays in open light.
    const crowns: Spot[][] = [[], [], []];
    for (let i = 0; i < 26; i++) {
      const x = -78 + i * 6.2 + (rnd() - 0.5) * 7;
      const z = -distanceM - 95 - rnd() * 95 - Math.abs(x) * 0.4;
      crowns[Math.floor(rnd() * 2.6)].push(this.spot(rnd, x, z, 0.62 + rnd() * 0.42));
    }
    // A closer row inside the narrow 7x picture, so the glass always has a treeline and not one lone bush.
    for (let i = 0; i < 12; i++) {
      const x = -21 + i * 3.7 + (rnd() - 0.5) * 2.4;
      crowns[Math.floor(rnd() * 2.4)].push(this.spot(rnd, x, -distanceM - 150 - rnd() * 70, 0.55 + rnd() * 0.4));
    }
    const names = land.trees;
    this.plant(this.byTarget, names[0], crowns[0], live);
    this.plant(this.byTarget, names[1], crowns[1], live);
    this.plant(this.byTarget, names[3], crowns[2], live);
  }

  private plantRange(): void {
    const { land, quality } = this.opt;
    const live = () => !this.disposed;
    const rnd = seeded(land.seed);
    const share = quality === "low" ? 0.14 : quality === "medium" ? 0.65 : 1;
    const thin = share * land.cover;

    const field: Spot[] = [];
    this.grid(rnd, -24, 24, -32, 9, 1.75, (x, z) => {
      if (rnd() > thin) return;
      const spot = this.grass(rnd, x, z, 1);
      if (spot) field.push(spot);
    });
    this.grid(rnd, -32, 32, -150, -32, 2.15, (x, z) => {
      if (rnd() > thin * (0.55 + patchiness(x, z, 9) * 0.6)) return;
      const spot = this.grass(rnd, x, z, 1.1);
      if (spot) field.push(spot);
    });
    this.grid(rnd, -44, 44, -380, -150, 5.6, (x, z) => {
      if (rnd() > thin) return;
      const spot = this.grass(rnd, x, z, 2);
      if (spot) field.push(spot);
    });
    this.grid(rnd, -120, 120, -230, 20, 6.6, (x, z) => {
      if (Math.abs(x) < 30 || rnd() > thin * (0.3 + patchiness(x, z, 17) * 0.8)) return;
      const spot = this.grass(rnd, x, z, 2.3);
      if (spot) field.push(spot);
    });
    if (land.patch) this.plant(this.fixed, land.patch, field, live);

    // Loose tufts break up the even height of the patches.
    const tufts: Spot[] = [];
    for (let i = 0; i < 900 * thin; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      const x = side * (1.5 + rnd() ** 1.4 * 30);
      const z = 7 - rnd() * 150;
      const spot = this.grass(rnd, x, z, 0.9 + rnd() * 0.5);
      if (!spot) continue;
      spot.tall = Math.abs(x) < 3.4 ? 0.55 : 1;
      // The green clump's far model is a dark card. The meadow patches already cover that ground.
      if (land.tuft !== "grass-clump" || Math.hypot(x, z) < 16) tufts.push(spot);
    }
    if (land.tuft) this.plant(this.fixed, land.tuft, tufts, live, land.tuft !== "grass-clump");

    // The mower leaves a strip under the rails, so the grass stands taller and in knots along both fences.
    const rails: Spot[] = [];
    for (const side of [-1, 1]) for (let z = 3; z > -330; z -= 0.7) {
      if (rnd() > thin * (0.25 + patchiness(side * 16, z, 6))) continue;
      const spot = this.grass(rnd, side * (16.4 + (rnd() - 0.5) * 0.7), z, 0.95 + rnd() * 0.5);
      if (spot) rails.push({ ...spot, tall: 1.1 + rnd() * 0.35 });
    }
    const weed = land.tuft && land.tuft !== "grass-clump" ? land.tuft : land.more.find((m) => GRASS.test(m.model))?.model;
    if (weed) this.plant(this.fixed, weed, rails, live);

    // Trees gather in groups on the flanks. Nothing stands in the lane at any distance.
    const names = land.trees;
    const trees: Spot[][] = [[], [], [], []];
    const tree = (x: number, z: number, big = 1) => {
      const pick = rnd();
      const kind = pick < 0.38 ? 0 : pick < 0.68 ? 1 : pick < 0.78 ? 2 : 3;
      const scale = land.sizes[kind] * (0.8 + rnd() * 0.5) * big;
      trees[kind].push(this.spot(rnd, x, z, scale));
    };
    this.grid(rnd, -210, 210, -430, 30, 15, (x, z) => {
      const ax = Math.abs(x);
      if (ax < land.clearM || rnd() > share + 0.2) return;
      if (patchiness(x, z, 31) > 1 - land.woods - Math.min(0.2, ax / 900)) tree(x, z);
    });
    this.grid(rnd, -330, 330, -land.woodsToM, -430, 54, (x, z) => {
      if (Math.abs(x) < 34 || patchiness(x, z, 70) < 0.88 - land.woods) return;
      tree(x, z, 1.35);
      if (rnd() < 0.5) tree(x + 9, z - 6, 1.2);
    });
    if (land.backRow) for (let x = -90; x <= 90; x += 7) tree(x + rnd() * 5, -470 - rnd() * 50, 1.4);
    names.forEach((name, i) => this.plant(this.fixed, name, trees[i], live));

    const rocks: Spot[][] = [[], [], []];
    for (let i = 0; i < land.boulderCount; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      const x = side * (5 + rnd() * 34);
      const z = -9 - rnd() ** 1.5 * 330;
      const spot = this.spot(rnd, x, z, 0.5 + rnd() * 0.8);
      spot.y -= 0.18 * spot.scale;
      spot.tint.setScalar(0.85 + rnd() * 0.2);
      rocks[i % 3].push(spot);
    }
    land.boulders.forEach((name, i) => this.plant(this.fixed, name, rocks[i], live));

    for (const { model, count, from, to, size } of land.more) {
      const spots: Spot[] = [];
      for (let i = 0; i < count * Math.min(1, share + 0.25); i++) {
        const x = (rnd() < 0.5 ? -1 : 1) * (from + rnd() ** 1.3 * (to - from));
        const z = 4 - rnd() ** 1.35 * 330;
        // Off the slab and the car park.
        if (Math.abs(x) < 18 && z > -3) continue;
        // Low growth keeps together: where one stands there are more.
        if (GRASS.test(model) && patchiness(x, z, 8) < 0.3 + rnd() * 0.3) continue;
        spots.push(this.spot(rnd, x, z, size * (0.7 + rnd() * 0.6)));
      }
      this.plant(this.fixed, model, spots, live);
    }
  }

  private grid(
    rnd: () => number,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    step: number,
    visit: (x: number, z: number) => void,
  ): void {
    for (let z = z0; z < z1; z += step) {
      for (let x = x0; x < x1; x += step) visit(x + rnd() * step, z + rnd() * step);
    }
  }

  private spot(rnd: () => number, x: number, z: number, scale: number): Spot {
    const { land, groundHeight } = this.opt;
    const straw = patchiness(x, z, 13) * 0.7 + rnd() * 0.3;
    const [green, more] = land.tint;
    const tint = new THREE.Color(green[0] + straw * more[0], green[1] + straw * more[1], green[2] + straw * more[2]);
    return { x, y: groundHeight(x, z) - 0.04, z, turn: rnd() * Math.PI * 2, scale, tall: 1, tint };
  }

  /** Grass keeps off the firing pad and the dirt lanes, and is mown short beside the bullet path. */
  private grass(rnd: () => number, x: number, z: number, size: number): Spot | null {
    if (inside(this.opt.built.bare, x, z)) return null;
    // The gravel car park stays clear too.
    if (z > 6.2 && z < 16.5 && x > -16 && x < 18) return null;
    const { lanesX } = this.opt;
    if (Math.abs(x) < 10.6 && z > -2.4 && z < 5.4) return null;
    const reach = size * 0.75;
    let clear = 99;
    if (z < 6) for (const lane of lanesX) clear = Math.min(clear, Math.abs(x - lane));
    // Short grass creeps over the edges, and past the bench it breaks up the bare earth here and there.
    const creeps = z < -24 && patchiness(x, z, 5) > 0.58 && rnd() < 0.5;
    if (clear < 0.35 + reach * 0.45 && !creeps) return null;
    const spot = this.spot(rnd, x, z, size * (0.85 + rnd() * 0.35));
    const ax = Math.abs(x);
    if (creeps && clear < 0.8) spot.scale *= 0.6;
    spot.tall = ax < 2.6 ? 0.34 : ax < 5 ? 0.34 + (ax - 2.6) * 0.24 : 0.92;
    return spot;
  }

  private plant(parent: THREE.Group, model: string, spots: Spot[], live: () => boolean, far = true): void {
    if (!spots.length) return;
    // Nothing grows in the sea.
    if (this.opt.land.seaFromM !== undefined) spots = spots.filter((s) => s.y > -0.3);
    const { bare, open } = this.opt.built;
    const keep = GRASS.test(model) ? bare : [...bare, ...open];
    if (keep.length) spots = spots.filter((s) => !inside(keep, s.x, s.z, GRASS.test(model) ? 0 : 0.8));
    const tone = this.opt.land.tones?.[model];
    if (tone) for (const s of spots) s.tint = s.tint.clone().multiply(new THREE.Color(...tone));
    loadLevels(this.loader, model, far)
      .then((levels) => {
        if (!live()) return;
        const kind = GRASS.test(model) ? "grass" : /boulder|cactus-large|barrel|agave|log|stump|bank|fern/.test(model) ? "rock" : "tree";
        const turn = new THREE.Quaternion();
        const up = new THREE.Vector3(0, 1, 0);
        const matrices = spots.map((s) =>
          new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y, s.z), turn.setFromAxisAngle(up, s.turn), new THREE.Vector3(s.scale, s.scale * s.tall, s.scale)),
        );
        // Grass shades itself in its own colours. Only the best preset spends shadow maps on it.
        const caster = kind !== "grass" ? { sharp: 1, coarse: levels.length - 1 } : this.opt.quality === "ultra" ? { sharp: Math.min(1, levels.length - 1), coarse: levels.length - 1 } : null;
        const steps = STEPS[kind].slice(0, levels.length);
        if (levels.length === 1) steps[0] = STEPS[kind][1];
        this.plantings.get(parent)!.push(new Planting(parent, levels, matrices, spots.map((s) => s.tint), steps, caster));
        this.version++;
      })
      .catch((err) => console.warn(`Range plant ${model} did not load. Run npm run assets.`, err));
  }

  private clear(group: THREE.Group): void {
    const list = this.plantings.get(group)!;
    list.forEach((planting) => planting.dispose());
    list.length = 0;
    this.version++;
  }
}
