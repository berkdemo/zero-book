/** Grass, trees and rock for the outdoor ranges. Instanced in ground cells so each camera only draws what it sees. */

import * as THREE from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export type FoliageQuality = "low" | "medium" | "high" | "ultra";

export interface FoliageOptions {
  dry: boolean;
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

interface Part {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrix: THREE.Matrix4;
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

const modelCache = new Map<string, Promise<Part[]>>();

function loadModel(loader: GLTFLoader, name: string): Promise<Part[]> {
  const url = `./__cursor/assets/range/models/${name}.glb`;
  let hit = modelCache.get(url);
  if (!hit) {
    hit = loader.loadAsync(url).then((gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const parts: Part[] = [];
      gltf.scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh) || /autumn/.test(node.name)) return;
        const material = node.material as THREE.MeshStandardMaterial;
        if (material.alphaTest > 0) {
          material.side = THREE.DoubleSide;
          // Coverage blending keeps thin leaves from sparkling through the glass.
          material.alphaTest = 0.22;
          material.alphaToCoverage = true;
        }
        material.envMapIntensity = 0.55;
        if (node.geometry.getAttribute("_wind")) growPlant(material, /grass|tuss/.test(name), material.side === THREE.DoubleSide);
        // The files are quantised, so the node transform stays a matrix instead of being baked into the vertices.
        parts.push({ geometry: node.geometry, material, matrix: node.matrixWorld.clone() });
      });
      return parts;
    });
    hit.catch(() => modelCache.delete(url));
    modelCache.set(url, hit);
  }
  return hit;
}

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth 0–1 patchiness, so grass and trees gather in groups. */
function patchiness(x: number, z: number, size: number): number {
  const a = Math.sin(x / size + 1.7 * Math.sin(z / (size * 1.9)));
  const b = Math.sin(z / size + 1.3 * Math.sin(x / (size * 1.4) + 2));
  return 0.5 + 0.25 * (a + b);
}

const CELL_M = 28;

export class Foliage {
  private readonly fixed = new THREE.Group();
  private readonly byTarget = new THREE.Group();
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
    windUniforms.uWindTime.value = time * (0.7 + Math.min(1.2, windMps * 0.12));
    // Clock 12 blows from the target to the shooter; 3 blows from right to left.
    const from = ((windClock % 12) / 12) * Math.PI * 2;
    const push = Math.min(0.42, 0.02 + windMps * 0.035 * (1 + gust * 0.4));
    windUniforms.uWindPush.value.set(-Math.sin(from) * push, Math.cos(from) * push);
  }

  /** Grass, backstop cover and a treeline that belong to the lane in use. */
  setDistance(distanceM: number): void {
    if (distanceM === this.distanceM) return;
    this.distanceM = distanceM;
    this.clear(this.byTarget);
    const build = ++this.targetBuild;
    const rnd = seeded(77 + distanceM);
    const live = () => !this.disposed && build === this.targetBuild;
    const { groundHeight, bermHeight, bermOffsetM } = this.opt;

    if (distanceM > 130) {
      const near: Spot[] = [];
      const far: Spot[] = [];
      this.grid(rnd, -18, 18, -distanceM - 60, -distanceM + 26, 2.2, (x, z) => {
        const spot = this.grass(rnd, x, z, 1.05);
        if (spot) (Math.abs(x) < 6 && Math.abs(z + distanceM) < 9 ? near : far).push(spot);
      });
      this.plant(this.byTarget, "meadow-grass-patch_1", near, live);
      this.plant(this.byTarget, "meadow-grass-patch_2", far, live);
    }

    const bank: Spot[] = [];
    const bankZ = -distanceM - bermOffsetM;
    const bankY = groundHeight(0, bankZ);
    this.grid(rnd, -20, 20, -4, 4.2, 1.5, (x, z) => {
      const y = bankY + bermHeight(x, z);
      if (y < groundHeight(x, bankZ + z)) return;
      bank.push({ ...this.spot(rnd, x, bankZ + z, 0.8 + rnd() * 0.3), y: y - 0.05, tall: 0.6 });
    });
    this.plant(this.byTarget, "meadow-grass-patch_2", bank, live);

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
    const names = this.treeNames();
    this.plant(this.byTarget, `${names[0]}_2`, crowns[0], live);
    this.plant(this.byTarget, `${names[1]}_2`, crowns[1], live);
    this.plant(this.byTarget, "hazel-shrub_2", crowns[2], live);
  }

  private treeNames(): [string, string, string] {
    return this.opt.dry ? ["olive-tree", "juniper-shrub", "plane-tree"] : ["sugar-maple", "silver-birch", "plane-tree"];
  }

  private plantRange(): void {
    const { dry, quality } = this.opt;
    const live = () => !this.disposed;
    const rnd = seeded(dry ? 11 : 29);
    const thin = quality === "low" ? 0.14 : quality === "medium" ? 0.65 : 1;

    const close: Spot[] = [];
    const field: Spot[] = [];
    this.grid(rnd, -24, 24, -32, 9, 1.75, (x, z) => {
      if (rnd() > thin) return;
      const spot = this.grass(rnd, x, z, 1);
      if (spot) (Math.hypot(x, z) < 15 ? close : field).push(spot);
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
    this.plant(this.fixed, "meadow-grass-patch_1", close, live);
    this.plant(this.fixed, "meadow-grass-patch_2", field, live);

    // Loose tufts break up the even height of the patches.
    const tufts: Spot[] = [];
    const farTufts: Spot[] = [];
    for (let i = 0; i < 900 * thin; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      const x = side * (1.5 + rnd() ** 1.4 * 30);
      const z = 7 - rnd() * 150;
      const spot = this.grass(rnd, x, z, 0.9 + rnd() * 0.5);
      if (!spot) continue;
      spot.tall = Math.abs(x) < 3.4 ? 0.55 : 1;
      (Math.hypot(x, z) < 16 ? tufts : farTufts).push(spot);
    }
    const tuft = dry ? "grazed-grass-tussock" : "grass-clump";
    this.plant(this.fixed, `${tuft}_1`, tufts, live);
    // The green clump's far model is a dark card. The meadow patches already cover that ground.
    if (dry) this.plant(this.fixed, `${tuft}_2`, farTufts, live);

    // Trees gather in groups on the flanks. Nothing stands in the lane at any distance.
    const names = this.treeNames();
    const nearTrees: Spot[][] = [[], [], [], []];
    const farTrees: Spot[][] = [[], [], [], []];
    const tree = (x: number, z: number, big = 1) => {
      const pick = rnd();
      const kind = pick < 0.38 ? 0 : pick < 0.68 ? 1 : pick < 0.78 ? 2 : 3;
      const scale = (kind === 2 ? 0.45 : kind === 1 && dry ? 1.25 : dry ? 0.95 : 0.6) * (0.8 + rnd() * 0.5) * big;
      (Math.hypot(x, z) < 85 ? nearTrees : farTrees)[kind].push(this.spot(rnd, x, z, scale));
    };
    this.grid(rnd, -210, 210, -430, 30, 15, (x, z) => {
      const ax = Math.abs(x);
      if (ax < 23 || rnd() > thin + 0.2) return;
      if (patchiness(x, z, 31) > 0.62 - Math.min(0.2, ax / 900)) tree(x, z);
    });
    this.grid(rnd, -330, 330, dry ? -2400 : -1000, -430, 54, (x, z) => {
      if (Math.abs(x) < 34 || patchiness(x, z, 70) < 0.5) return;
      tree(x, z, 1.35);
      if (rnd() < 0.5) tree(x + 9, z - 6, 1.2);
    });
    if (!dry) for (let x = -90; x <= 90; x += 7) tree(x + rnd() * 5, -470 - rnd() * 50, 1.4);
    [...names, "hazel-shrub"].forEach((name, i) => {
      this.plant(this.fixed, `${name}_1`, nearTrees[i], live);
      this.plant(this.fixed, `${name}_2`, farTrees[i], live);
    });

    const rocks: Spot[][] = [[], [], []];
    for (let i = 0; i < 70; i++) {
      const side = rnd() < 0.5 ? -1 : 1;
      const x = side * (5 + rnd() * 34);
      const z = -9 - rnd() ** 1.5 * 330;
      const spot = this.spot(rnd, x, z, 0.5 + rnd() * 0.8);
      spot.y -= 0.18 * spot.scale;
      spot.tint.setScalar(0.85 + rnd() * 0.2);
      rocks[i % 3].push(spot);
    }
    ["limestone-boulder-large", "limestone-boulder-medium", "limestone-boulder-small"].forEach((name, i) => {
      this.plant(this.fixed, `${name}_1`, rocks[i].filter((s) => s.z > -60), live);
      this.plant(this.fixed, `${name}_2`, rocks[i].filter((s) => s.z <= -60), live);
    });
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
    const { dry, groundHeight } = this.opt;
    const straw = patchiness(x, z, 13) * 0.7 + rnd() * 0.3;
    const tint = dry
      ? new THREE.Color(0.58 + straw * 0.3, 0.62 + straw * 0.14, 0.56 - straw * 0.06)
      : new THREE.Color(0.54 + straw * 0.17, 0.6 + straw * 0.1, 0.56);
    return { x, y: groundHeight(x, z) - 0.04, z, turn: rnd() * Math.PI * 2, scale, tall: 1, tint };
  }

  /** Grass keeps off the firing pad and the dirt lanes, and is mown short beside the bullet path. */
  private grass(rnd: () => number, x: number, z: number, size: number): Spot | null {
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

  private plant(parent: THREE.Group, model: string, spots: Spot[], live: () => boolean): void {
    if (!spots.length) return;
    loadModel(this.loader, model)
      .then((parts) => {
        if (!live()) return;
        const cells = new Map<string, Spot[]>();
        for (const spot of spots) {
          // Far cells are bigger. There are few plants out there and draw calls cost more than culling saves.
          const size = spot.z < -430 ? CELL_M * 6 : /grass|tuss/.test(model) ? CELL_M : CELL_M * 2;
          const key = `${Math.floor(spot.x / size)}:${Math.floor(spot.z / size)}:${size}`;
          const cell = cells.get(key);
          if (cell) cell.push(spot);
          else cells.set(key, [spot]);
        }
        const place = new THREE.Matrix4();
        const turn = new THREE.Quaternion();
        const up = new THREE.Vector3(0, 1, 0);
        const at = new THREE.Vector3();
        const size = new THREE.Vector3();
        for (const cell of cells.values()) {
          for (const part of parts) {
            const mesh = new THREE.InstancedMesh(part.geometry, part.material, cell.length);
            cell.forEach((s, i) => {
              place.compose(at.set(s.x, s.y, s.z), turn.setFromAxisAngle(up, s.turn), size.set(s.scale, s.scale * s.tall, s.scale));
              mesh.setMatrixAt(i, place.multiply(part.matrix));
              mesh.setColorAt(i, s.tint);
            });
            mesh.receiveShadow = true;
            // Grass shades itself in its own colours. Only the best preset spends shadow maps on it.
            mesh.castShadow = !/grass|tuss/.test(model) || (this.opt.quality === "ultra" && model.endsWith("_1"));
            mesh.computeBoundingSphere();
            parent.add(mesh);
          }
        }
      })
      .catch((err) => console.warn(`Range plant ${model} did not load. Run npm run assets.`, err));
  }

  private clear(group: THREE.Group): void {
    for (const child of [...group.children]) {
      group.remove(child);
      // Geometry and material belong to the model cache. Only the instance buffers are ours.
      if (child instanceof THREE.InstancedMesh) child.dispose();
    }
  }
}
