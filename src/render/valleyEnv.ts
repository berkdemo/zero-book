/** The open valley: ground in pieces, wood, river, farm, ruins and every target in its place. The ground never moves; the shooter does. */

import * as THREE from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  headingTo, inTheWay, riverX, standById, STANDS, TARGET_M, VALLEY, VALLEY_TARGETS, valleyHeight, waterY, woodAt, type ValleyTarget,
} from "../data/valley";
import { IPSC_OUTLINE, targetById } from "../data/targets";
import { DETAIL, loadLevels, patchiness, seeded, STEPS, swayPlants, type FoliageQuality } from "./foliage";
import { landOf } from "../data/lands";
import { meadowMaterial } from "./ground";
import { bakeImpostor } from "./impostor";
import { Planting, type PlantLists, type PlantPart } from "./plants";
import { joinStill } from "./batch";
import { pbr, photo, pillowGeometry, type EnvHandles } from "./rangeEnv";
import { box, buildTarget, standParts } from "./targetStand";
import { cardboardTexture, paperTexture, roofTexture } from "./textures";
import { Wildlife } from "./wildlife";
import { sockTexture, WindMark } from "./windFlags";

const PIECE = 400;

interface Piece {
  x: number;
  z: number;
  /** Size of one cell, metres. */
  cell: number;
}

/** Fine ground where the shooter stands, a little coarser around the targets, coarse on the far slopes. */
export function groundPieces(coarse = 1): Piece[] {
  const out: (Piece & { near: number })[] = [];
  const gap = (x: number, z: number, px: number, pz: number) => Math.hypot(Math.max(x - px, 0, px - x - PIECE), Math.max(z - pz, 0, pz - z - PIECE));
  for (let x = VALLEY.west; x < VALLEY.east; x += PIECE) {
    for (let z = VALLEY.north; z < VALLEY.south; z += PIECE) {
      const stand = Math.min(...STANDS.map((s) => gap(x, z, s.x, s.z)));
      const target = Math.min(...VALLEY_TARGETS.map((t) => gap(x, z, t.x, t.z)));
      const cell = stand < 70 ? 2.5 : target < 30 || stand < 350 ? 5 : stand < 1300 ? 10 : 20;
      out.push({ x, z, cell: cell * (cell > 2.5 ? coarse : 1), near: stand });
    }
  }
  return out.sort((a, b) => a.near - b.near);
}

function smooth(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function pieceGeometry({ x: x0, z: z0, cell }: Piece): THREE.BufferGeometry {
  const n = PIECE / cell;
  // One ring of extra points hangs down as a skirt, so a finer neighbour leaves no crack.
  const side = n + 3;
  const position = new Float32Array(side * side * 3);
  const normal = new Float32Array(side * side * 3);
  const color = new Float32Array(side * side * 3);
  const heights = new Float32Array((side + 2) * (side + 2));
  const h = (i: number, j: number) => heights[(j + 2) * (side + 2) + i + 2];
  for (let j = -2; j <= n + 2; j++) for (let i = -2; i <= n + 2; i++) heights[(j + 2) * (side + 2) + i + 2] = valleyHeight(x0 + i * cell, z0 + j * cell);
  const up = new THREE.Vector3();
  let at = 0;
  for (let j = -1; j <= n + 1; j++) {
    for (let i = -1; i <= n + 1; i++) {
      const ci = Math.min(n, Math.max(0, i));
      const cj = Math.min(n, Math.max(0, j));
      const skirt = ci !== i || cj !== j;
      const x = x0 + ci * cell;
      const z = z0 + cj * cell;
      position.set([x, h(ci, cj) - (skirt ? cell * 0.5 : 0), z], at * 3);
      up.set(h(ci - 1, cj) - h(ci + 1, cj), cell * 2, h(ci, cj - 1) - h(ci, cj + 1)).normalize();
      normal.set([up.x, up.y, up.z], at * 3);
      // Leaf litter under the trees, pale stone on steep slopes, wet dark earth at the water.
      const wood = woodAt(x, z);
      const steep = smooth(0.9, 0.78, up.y);
      const wet = 1 - smooth(9, 17, Math.abs(x - riverX(z)));
      const tone = 0.84 + 0.22 * patchiness(x, z, 61);
      const mix = (open: number, litter: number, stone: number, mud: number) => {
        let c = open + (litter - open) * wood * 0.85;
        c += (stone - c) * steep * 0.6;
        return (c + (mud - c) * wet * 0.8) * tone;
      };
      color.set([mix(0.94, 0.6, 1.05, 0.5), mix(0.98, 0.52, 0.98, 0.46), mix(0.68, 0.36, 0.84, 0.36)], at * 3);
      at++;
    }
  }
  const index: number[] = [];
  for (let j = 0; j < side - 1; j++) {
    for (let i = 0; i < side - 1; i++) {
      const a = j * side + i;
      index.push(a, a + side, a + 1, a + 1, a + side, a + side + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geometry.setIndex(index);
  return geometry;
}

interface Spot { x: number; z: number; scale: number; tall?: number; sink?: number }

/** The wood and the grass. Same lists as on the other ranges, over a much larger ground. */
class Plants implements PlantLists {
  version = 0;
  private group = new THREE.Group();
  private plantings: Planting[] = [];
  private gone = false;
  private waiting = 0;

  constructor(root: THREE.Group, private loader: GLTFLoader, private renderer: THREE.WebGLRenderer, private quality: FoliageQuality) {
    root.add(this.group);
    this.wood();
    this.meadow();
    this.rocks();
  }

  private cards: PlantPart[] = [];
  get ready(): boolean {
    return this.waiting === 0;
  }

  look: PlantLists["look"] = (layer, sight) => this.plantings.forEach((p) => p.look(layer, sight, DETAIL[this.quality]));
  cast: PlantLists["cast"] = (layer, box, sharp) => this.plantings.forEach((p) => p.cast(layer, box, sharp));

  dispose(): void {
    this.gone = true;
    this.plantings.forEach((p) => p.dispose());
    // The far trees were drawn for this visit only.
    for (const { geometry, material } of this.cards) {
      geometry.dispose();
      [material].flat().forEach((m) => m.dispose());
    }
  }

  private wood(): void {
    const rnd = seeded(4021);
    const step = { low: 21, medium: 15.5, high: 13, ultra: 11 }[this.quality];
    const trees: Spot[][] = [[], [], [], []];
    for (let z = VALLEY.north; z < VALLEY.south; z += step) {
      for (let x = VALLEY.west; x < VALLEY.east; x += step) {
        const px = x + rnd() * step;
        const pz = z + rnd() * step;
        const wood = woodAt(px, pz);
        const pick = rnd();
        const size = 0.78 + rnd() * 0.5;
        // Single trees and bushes stand out in the open too, most of them at the edge of the wood.
        if (wood < 0.04 ? pick > 0.012 : pick > wood * 0.94) continue;
        const near = Math.min(...STANDS.map((s) => Math.hypot(px - s.x, pz - s.z)));
        if (near < 24 || Math.abs(px - riverX(pz)) < 19) continue;
        const kind = wood > 0.04 && wood < 0.7 && rnd() < 0.45 ? 3 : pick < 0.4 * wood ? 0 : rnd() < 0.7 ? 1 : 2;
        const scale = [0.95, 0.95, 0.72, 1][kind] * size;
        // Width and height of each model, so a crown never grows into a line of fire.
        const [reach, tall] = [[7.6, 17.7], [7.6, 17.7], [8.6, 22.6], [3.2, 4.4]][kind].map((m) => m * scale);
        if (inTheWay(px, pz, reach, tall)) continue;
        trees[kind].push({ x: px, z: pz, scale });
      }
    }
    ["sugar-maple", "silver-birch", "plane-tree", "hazel-shrub"].forEach((name, i) => this.plant(name, trees[i], rnd));
  }

  private meadow(): void {
    const rnd = seeded(977);
    const thin = { low: 0.15, medium: 0.6, high: 1, ultra: 1 }[this.quality];
    const patches: Spot[] = [];
    const tufts: Spot[] = [];
    const field = (cx: number, cz: number, radius: number, step: number, tall: number, bare: number) => {
      for (let z = cz - radius; z < cz + radius; z += step) {
        for (let x = cx - radius; x < cx + radius; x += step) {
          const px = x + rnd() * step;
          const pz = z + rnd() * step;
          const d = Math.hypot(px - cx, pz - cz);
          if (d > radius || d < bare || rnd() > thin * (0.6 + patchiness(px, pz, 9) * 0.6)) continue;
          if (Math.abs(px - riverX(pz)) < 13) continue;
          const spot: Spot = { x: px, z: pz, scale: 1 + rnd() * 0.4, tall };
          // Tall grass opens up in front of the glass and is trodden down there.
          if (inTheWay(px, pz, 1, 0.5 * tall)) spot.tall = 0.3;
          (rnd() < 0.8 ? patches : tufts).push(spot);
        }
      }
    };
    for (const stand of STANDS) {
      field(stand.x, stand.z, 34, 1.9, stand.id === "grass" ? 1.5 : 0.75, stand.id === "hut" ? 5.5 : 1.9);
      field(stand.x, stand.z, 120, 4.6, 0.95, 32);
    }
    for (const t of VALLEY_TARGETS) field(t.x, t.z, 15, 2.6, 0.7, 0);
    this.plant("meadow-grass-patch", patches, rnd);
    this.plant("grass-clump", tufts, rnd);
  }

  private rocks(): void {
    const rnd = seeded(55);
    const rocks: Spot[][] = [[], [], []];
    for (let i = 0; i < 2600; i++) {
      const x = VALLEY.west + rnd() * (VALLEY.east - VALLEY.west);
      const z = VALLEY.north + rnd() * (VALLEY.south - VALLEY.north);
      const slope = Math.hypot(valleyHeight(x + 4, z) - valleyHeight(x, z), valleyHeight(x, z + 4) - valleyHeight(x, z)) / 4;
      if (rnd() > slope * 3 || inTheWay(x, z, 2.5, 2.5) || STANDS.some((s) => Math.hypot(x - s.x, z - s.z) < 9)) continue;
      rocks[i % 3].push({ x, z, scale: 0.7 + rnd() ** 2 * 2, sink: 0.3 });
    }
    // The boulders the third position is named after.
    const rock = STANDS.find((s) => s.id === "rock")!;
    for (const [dx, dz, scale, i] of [[6.4, 2.2, 1.5, 0], [3, 1.6, 1.2, 1], [1.5, 7.4, 1.4, 0], [-4.2, 5.4, 1.3, 1], [1.7, -0.7, 0.6, 2]]) {
      rocks[i].push({ x: rock.x + dx, z: rock.z + dz, scale, sink: 0.2 });
    }
    ["limestone-boulder-large", "limestone-boulder-medium", "limestone-boulder-small"].forEach((name, i) => this.plant(name, rocks[i], rnd));
  }

  private plant(name: string, spots: Spot[], rnd: () => number): void {
    if (!spots.length) return;
    this.waiting++;
    const kind = /grass/.test(name) ? "grass" : /boulder/.test(name) ? "rock" : "tree";
    const turn = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const matrices = spots.map((s) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(s.x, valleyHeight(s.x, s.z) - 0.05 - (s.sink ?? 0) * s.scale, s.z),
        turn.setFromAxisAngle(up, rnd() * Math.PI * 2),
        new THREE.Vector3(s.scale, s.scale * (s.tall ?? 1), s.scale),
      ),
    );
    const tints = spots.map((s) => {
      const straw = patchiness(s.x, s.z, 13) * 0.7 + rnd() * 0.3;
      return kind === "rock" ? new THREE.Color().setScalar(0.82 + rnd() * 0.2) : new THREE.Color(0.52 + straw * 0.2, 0.59 + straw * 0.11, 0.5 + straw * 0.05);
    });
    loadLevels(this.loader, name, true)
      .then((levels) => {
        if (this.gone) return;
        const steps = kind === "tree" ? [330, 62, 24, 1.1] : STEPS[kind].slice(0, levels.length);
        const real = levels.length - 1;
        if (kind === "tree") {
          const far = bakeImpostor(this.renderer, levels[1]);
          this.cards.push(far);
          levels = [...levels, [far]];
        }
        const caster = kind === "grass" ? null : { sharp: 1, coarse: real };
        this.plantings.push(new Planting(this.group, levels, matrices, tints, steps, caster));
        this.version++;
      })
      .catch((err) => console.warn(`Valley plant ${name} did not load. Run npm run assets.`, err))
      .finally(() => this.waiting--);
  }
}

function river(): THREE.Mesh {
  const position: number[] = [];
  const index: number[] = [];
  let row = 0;
  for (let z = VALLEY.south; z >= VALLEY.north; z -= 10, row++) {
    for (const side of [-15, 15]) position.push(riverX(z) + side, waterY(z), z);
    if (row) index.push(row * 2 - 2, row * 2 - 1, row * 2, row * 2, row * 2 - 1, row * 2 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ color: "#27322c", roughness: 0.09, metalness: 0, envMapIntensity: 1.1 });
  const flow = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFlow = flow;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vWater;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWater = position.xz;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vWater;\nuniform float uFlow;").replace(
      "#include <normal_fragment_maps>",
      /* glsl */ `
      {
        // Small waves that run downstream. Far away they melt into a smooth sheet.
        float calm = 1.0 / (1.0 + length(fwidth(vWater)) * 1.4);
        vec2 p = vWater;
        vec2 wave = vec2(
          sin(p.x * 1.9 + sin(p.y * 0.7 - uFlow * 1.1) * 1.6) + 0.6 * sin(p.x * 4.7 - p.y * 2.3 + uFlow * 2.6),
          cos(p.y * 1.3 - uFlow * 1.7 + sin(p.x * 1.1)) + 0.6 * sin(p.y * 5.1 - uFlow * 3.4 + p.x * 1.7)
        ) * 0.045 * calm;
        normal = normalize(normal + (viewMatrix * vec4(wave.x, 0.0, wave.y, 0.0)).xyz);
      }`,
    );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.onBeforeRender = () => (flow.value = performance.now() / 1000);
  return mesh;
}

type Wood = { planks: THREE.Material; beam: THREE.Material; roof: THREE.Material; stone: THREE.Material; plaster: THREE.Material; straw: THREE.Material; steel: THREE.Material };

function gable(w: number, d: number, rise: number, material: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const slope = Math.hypot(w / 2, rise);
  for (const side of [-1, 1]) {
    const sheet = box(slope + 0.35, 0.09, d + 0.8, material, (side * w) / 4 + side * 0.12, rise / 2 - 0.05, 0);
    sheet.rotation.z = -side * Math.atan2(rise, w / 2);
    g.add(sheet);
  }
  return g;
}

function gableWall(w: number, rise: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape().moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(0, rise);
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false }), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Barn, house, silo, bales and a rail fence on the flat ground by the river. */
function farm(m: Wood): THREE.Group {
  const g = new THREE.Group();
  const house = (w: number, h: number, d: number, rise: number, wall: THREE.Material, x: number, z: number, turn: number) => {
    const b = new THREE.Group();
    b.add(box(w, h + 0.5, d, wall, 0, h / 2 - 0.25, 0));
    const top = gable(w, d, rise, m.roof);
    top.position.y = h;
    b.add(top);
    for (const side of [-1, 1]) {
      const end = gableWall(w, rise, wall);
      end.position.set(0, h, side > 0 ? d / 2 - 0.14 : -d / 2);
      b.add(end);
    }
    b.position.set(x, 0, z);
    b.rotation.y = turn;
    g.add(b);
    return b;
  };
  const barn = house(11, 4.6, 17, 3.2, m.planks, 0, -6, 0.5);
  barn.add(box(4, 3.8, 0.12, m.beam, 0, 1.9, 8.55), box(0.14, 3.9, 0.16, m.plaster, 0, 1.95, 8.6), box(4.3, 0.14, 0.16, m.plaster, 0, 3.86, 8.6));
  const home = house(8, 3, 10, 2.4, m.plaster, -21, 6, -0.35);
  home.add(box(1, 2.1, 0.1, m.beam, 0, 1.05, 5.04), box(0.6, 1.8, 0.6, m.stone, 2.1, 5, -2));
  for (const x of [-2.6, 2.6]) home.add(box(1.1, 1.2, 0.08, m.steel, x, 1.7, 5.03));
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 9, 28), m.steel);
  silo.position.set(12, 4.4, -9);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.3, 28), m.steel);
  cap.position.set(12, 9.5, -9);
  g.add(silo, cap);
  for (const [x, z, turn] of [[9, 9, 0.2], [11.2, 9.6, 0.4], [10.3, 12, 1.2], [15, 4, 2.1], [-6, 16, 0.9]]) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.25, 22), m.straw);
    bale.rotation.set(0, turn, Math.PI / 2, "YXZ");
    bale.position.set(x, 0.72, z);
    g.add(bale);
  }
  const ring: [number, number][] = [[-30, 20], [0, 24], [22, 18], [24, -14], [6, -24], [-24, -16], [-30, 20]];
  for (let i = 1; i < ring.length; i++) {
    const [ax, az] = ring[i - 1];
    const [bx, bz] = ring[i];
    const long = Math.hypot(bx - ax, bz - az);
    const n = Math.round(long / 3);
    for (let k = 0; k < n; k++) g.add(box(0.12, 1.4, 0.12, m.beam, ax + ((bx - ax) * k) / n, 0.6, az + ((bz - az) * k) / n));
    for (const y of [0.55, 1.05]) {
      const rail = box(long, 0.1, 0.05, m.beam, (ax + bx) / 2, y, (az + bz) / 2);
      rail.rotation.y = -Math.atan2(bz - az, bx - ax);
      g.add(rail);
    }
  }
  g.traverse((n) => {
    if (n instanceof THREE.Mesh) n.castShadow = n.receiveShadow = true;
  });
  return g;
}

/** What is left of a stone house: broken walls, a doorway, one gable. */
function ruins(m: Wood): THREE.Group {
  const g = new THREE.Group();
  const rnd = seeded(8);
  const wall = (x: number, z: number, long: number, turn: number, top: (t: number) => number) => {
    const shape = new THREE.Shape().moveTo(0, -0.8);
    shape.lineTo(long, -0.8);
    const n = Math.round(long / 0.55);
    for (let i = n; i >= 0; i--) {
      const h = Math.max(0.15, top(i / n) + (rnd() - 0.5) * 0.4);
      shape.lineTo((i / n) * long, h);
      if (i) shape.lineTo(((i - 0.5) / n) * long, h);
    }
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.6, bevelEnabled: false }), m.stone);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = turn;
    g.add(mesh);
  };
  wall(-5, -4, 10, 0, (t) => 3.1 - t * 2.2);
  wall(-5, 4, 3.6, 0, (t) => 2.6 - t * 1.2);
  wall(0.4, 4, 4.6, 0, (t) => 0.8 + t * 1.6);
  wall(-5, 4.4, 8.6, Math.PI / 2, (t) => 2.4 + 2.4 * Math.max(0, 1 - Math.abs(t - 0.5) * 2.2));
  wall(4.6, 4.4, 5, Math.PI / 2, (t) => 2.2 - t * 1.9);
  for (let i = 0; i < 34; i++) {
    const s = 0.2 + rnd() * 0.45;
    const stone = box(s * 1.5, s, s * 1.1, m.stone, (rnd() - 0.5) * 13, s * 0.3, (rnd() - 0.5) * 12);
    stone.rotation.set(rnd(), rnd() * 3, rnd());
    g.add(stone);
  }
  g.traverse((n) => {
    if (n instanceof THREE.Mesh) n.castShadow = n.receiveShadow = true;
  });
  return g;
}

/** Shooting bench under a small roof. Same bench as on the club line. */
function hut(m: Wood): THREE.Group {
  const g = new THREE.Group();
  g.add(box(1.7, 0.08, 0.84, m.planks, 0, 0.78, 0.06), box(0.5, 0.08, 0.56, m.planks, 0.6, 0.78, 0.76));
  for (const [x, z] of [[-0.72, -0.26], [0.72, -0.26], [-0.72, 0.4], [0.41, 0.98], [0.78, 0.98]]) g.add(box(0.08, 0.74, 0.08, m.beam, x, 0.37, z));
  for (const [x, z] of [[-2.2, -0.9], [2.2, -0.9], [-2.2, 3], [2.2, 3]]) g.add(box(0.14, 2.9, 0.14, m.beam, x, 1.3, z));
  g.add(box(5, 0.09, 4.6, m.planks, 0, -0.03, 1.05), box(4.5, 2.5, 0.06, m.planks, 0, 1.25, 3.02), box(0.06, 1.1, 3.8, m.planks, -2.2, 0.55, 1.05), box(0.06, 1.1, 3.8, m.planks, 2.2, 0.55, 1.05));
  const roof = box(5.4, 0.07, 5, m.roof, 0, 2.82, 1.05);
  roof.rotation.x = 0.09;
  g.add(roof);
  g.traverse((n) => {
    if (n instanceof THREE.Mesh) n.castShadow = n.receiveShadow = true;
  });
  return g;
}

function plateShape(kind: ValleyTarget["kind"]): THREE.BufferGeometry {
  const half = targetById(kind).widthM / 2;
  const shape = new THREE.Shape();
  if (kind === "ipscSteel") IPSC_OUTLINE.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  else if (kind === "gong60") shape.absarc(0, 0, half, 0, Math.PI * 2);
  else shape.moveTo(-half, -half).lineTo(half, -half).lineTo(half, half).lineTo(-half, half);
  return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 24 });
}

/** Every target but the one in use, joined into a few meshes. */
function idleTargets(skip: string, look: { wood: THREE.Material; back: THREE.Material; paper: THREE.Material; plate: THREE.Material; steel: THREE.Material }): THREE.Group {
  const lots = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const place = new THREE.Matrix4();
  const put = (material: THREE.Material, geometry: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    plain.translate(x, y, z).applyMatrix4(place);
    lots.set(material, [...(lots.get(material) ?? []), plain]);
  };
  for (const t of VALLEY_TARGETS) {
    if (t.id === skip) continue;
    const face = targetById(t.kind);
    place.makeRotationY(-headingTo(standById(t.stand), t)).setPosition(t.x, valleyHeight(t.x, t.z), t.z);
    if (face.kind === "steel") {
      const bar = Math.max(1.78, TARGET_M + face.heightM / 2 + 0.2);
      const half = Math.max(0.42, face.widthM / 2 + 0.14);
      const thick = face.widthM > 0.8 ? 0.08 : 0.05;
      put(look.steel, new THREE.BoxGeometry(half * 2, thick, thick), 0, bar, 0);
      for (const side of [-1, 1]) {
        put(look.steel, new THREE.BoxGeometry(thick, bar + 0.5, thick), side * half, bar / 2 - 0.25, 0);
        put(look.steel, new THREE.BoxGeometry(0.014, bar - TARGET_M, 0.014), side * face.widthM * 0.28, (bar + TARGET_M) / 2, 0.015);
      }
      put(look.plate, plateShape(t.kind), 0, TARGET_M, 0.02);
    } else {
      for (const [w, h, x, y] of standParts(face.widthM, face.heightM)) put(look.wood, new THREE.BoxGeometry(w, h, 0.045), x, y, 0);
      put(look.back, new THREE.PlaneGeometry(face.widthM + 0.1, face.heightM + 0.1), 0, TARGET_M, 0.026);
      put(look.paper, new THREE.PlaneGeometry(face.widthM, face.heightM), 0, TARGET_M, 0.05);
    }
  }
  const g = new THREE.Group();
  for (const [material, parts] of lots) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    parts.forEach((p) => p.dispose());
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

/** Where the old house stands. */
export const RUINS = { x: -280, z: -580 };
export const FARM = { x: 430, z: -900 };

export function buildValley(loader: GLTFLoader, renderer: THREE.WebGLRenderer, quality: FoliageQuality): EnvHandles {
  const root = new THREE.Group();
  const groundMat = meadowMaterial(
    {
      lawn: photo("grass_lawn_diff.jpg", 1, true),
      worn: photo("worn_grass_diff.jpg", 1, true),
      wornNormal: photo("worn_grass_nor_gl.jpg", 1, false),
      earth: photo("dry_ground_rocks_diff.jpg", 1, true),
    },
    landOf("club"),
  );
  if (quality === "high" || quality === "ultra") groundMat.defines = { ...groundMat.defines, GROUND_NORMALS: 1 };
  // The near ground first. The far slopes follow a few milliseconds at a time.
  const pieces = groundPieces(quality === "low" ? 2 : 1);
  const land = new THREE.Group();
  root.add(land, river());
  const layPiece = () => {
    const mesh = new THREE.Mesh(pieceGeometry(pieces.shift()!), groundMat);
    mesh.receiveShadow = true;
    land.add(mesh);
  };

  const planks = pbr("wood_planks", 1, "#b79a78");
  const beam = pbr("wood_planks", 1, "#6b5540");
  const steel = new THREE.MeshStandardMaterial({ color: "#7d8184", roughness: 0.5, metalness: 0.75 });
  const look: Wood = {
    planks,
    beam,
    steel,
    roof: new THREE.MeshStandardMaterial({ map: roofTexture(), color: "#8a5a48", roughness: 0.85, side: THREE.DoubleSide }),
    stone: pbr("gravel_concrete_03", 0.5, "#b9b2a4"),
    plaster: new THREE.MeshStandardMaterial({ color: "#d9d2c1", roughness: 0.95 }),
    straw: new THREE.MeshStandardMaterial({ color: "#b99a52", roughness: 1 }),
  };
  const put = (g: THREE.Group, x: number, z: number, turn = 0) => {
    g.position.set(x, valleyHeight(x, z), z);
    g.rotation.y = turn;
    root.add(joinStill(g));
  };
  put(farm(look), FARM.x, FARM.z);
  put(ruins(look), RUINS.x, RUINS.z, 0.6);

  const wildlife = new Wildlife();
  root.add(wildlife.group);
  const plants = new Plants(root, loader, renderer, quality);

  const target = buildTarget({ steel, wood: planks, woodDark: beam });
  const idle = {
    wood: beam,
    steel,
    back: new THREE.MeshStandardMaterial({ map: cardboardTexture(), roughness: 0.95 }),
    paper: new THREE.MeshStandardMaterial({ map: paperTexture("mishen4"), roughness: 0.8 }),
    plate: new THREE.MeshStandardMaterial({ color: "#eceae4", roughness: 0.5, metalness: 0.15 }),
  };
  let others: THREE.Group | null = null;

  const pole = new THREE.MeshStandardMaterial({ color: "#d8d4c8", roughness: 0.6 });
  const marks = [0, 1].map(() => new WindMark(pole, new THREE.MeshStandardMaterial({ map: sockTexture(), side: THREE.DoubleSide, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#e06a1f", side: THREE.DoubleSide, roughness: 0.8 })));
  const own = STANDS[0];
  const ownBench = new THREE.Group();
  put(hut(look), own.x, own.z);
  // The rifle lies on this rock at the third position.
  const slab = new THREE.Group();
  const rock = STANDS.find((s) => s.id === "rock")!;
  slab.position.set(rock.x, valleyHeight(rock.x, rock.z), rock.z);
  slab.rotation.y = 0.35;
  root.add(slab);
  loader.loadAsync("./__cursor/assets/range/models/limestone-boulder-medium_1.glb").then(({ scene }) => {
    scene.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(scene);
    scene.scale.set(1.15 / (size.max.x - size.min.x), 0.95 / (size.max.y - size.min.y), 0.8 / (size.max.z - size.min.z));
    scene.position.set(0, 0.81 - size.max.y * scene.scale.y, -0.12);
    scene.traverse((n) => (n.castShadow = n.receiveShadow = true));
    slab.add(scene);
  }, () => undefined);
  const bag = new THREE.Mesh(pillowGeometry(), pbr("hessian_230", 1.6, "#cbb892"));
  bag.scale.set(0.16, 0.05, 0.11);
  bag.position.set(0, 0.83, -0.16);
  slab.add(bag);

  const stage = { x: 0, y: 0, z: 0, heading: 0 };
  let flat = 100;
  let clock = 0;
  const ground = (x: number, z: number) => {
    const c = Math.cos(stage.heading);
    const s = Math.sin(stage.heading);
    return valleyHeight(stage.x + x * c - z * s, stage.z + x * s + z * c) - stage.y;
  };

  return {
    root,
    plants,
    staged: [target.active, target.steel, ...marks.map((m) => m.root)],
    ground,
    ready: () => !pieces.length && plants.ready,
    swinging: target.swinging,
    active: target.active,
    ownBench,
    paper: target.paper,
    plate: target.plate,
    setPaper: target.setPaper,
    setLight: target.setLight,
    setHeat: target.setHeat,
    aimAt(id) {
      const t = VALLEY_TARGETS.find((v) => v.id === id) ?? VALLEY_TARGETS[0];
      const stand = standById(t.stand);
      Object.assign(stage, { x: stand.x, z: stand.z, y: valleyHeight(stand.x, stand.z), heading: headingTo(stand, t) });
      flat = Math.hypot(t.x - stand.x, t.z - stand.z);
      target.place(valleyHeight(t.x, t.z) - stage.y, -flat, targetById(t.kind).kind === "steel");
      others?.removeFromParent();
      others?.traverse((n) => n instanceof THREE.Mesh && n.geometry.dispose());
      others = idleTargets(t.id, idle);
      root.add(others);
      marks.forEach((mark, i) => {
        const [x, z] = i ? [2.6, -flat] : [3.6, -13];
        mark.root.position.set(x, ground(x, z), z);
      });
      return stage;
    },
    setDistance() {},
    tick(time, wind, gust) {
      const from = performance.now();
      while (pieces.length && performance.now() - from < 9) layPiece();
      const dt = Math.min(0.1, Math.max(0, time - clock));
      marks.forEach((mark, i) => mark.tick(time, dt, wind[i * 2]));
      // The wind card counts from the line of fire. Plants stand still while that line turns.
      swayPlants(time, wind[0].speedMps, wind[0].clock + (stage.heading * 6) / Math.PI, gust);
      clock = time;
      wildlife.tick(time);
      target.tick(time, wind[wind.length - 1].speedMps);
    },
    swing: target.swing,
    groundBehind(from, velocity) {
      const at = from.clone();
      const fall = velocity.clone();
      const dt = 0.4 / velocity.length();
      for (let i = 0; i < 6000; i++) {
        if (at.y <= ground(at.x, at.z)) break;
        at.addScaledVector(fall, dt);
        fall.y -= 9.81 * dt;
      }
      return at;
    },
    dispose() {
      plants.dispose();
      land.children.forEach((m) => (m as THREE.Mesh).geometry.dispose());
    },
  };
}
