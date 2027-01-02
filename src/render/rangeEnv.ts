import { AIM_Y, box, buildTarget, standParts } from "./targetStand";
import type { WindZones } from "../game/windField";
import { sockTexture, WindMark, windYaw } from "./windFlags";
import * as THREE from "three";
import type { RangeMap } from "../data/maps";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { meadowMaterial } from "./ground";
import { landOf } from "../data/lands";
import { groundOf } from "../data/grounds";
import { barricade, buildGrounds } from "./grounds";
import { formatRangeM, type UnitSystem } from "../ballistics/units";
import { buildLitter } from "./litter";
import { joinStill } from "./batch";
import { photographed } from "./materials";
import { picture } from "./pictures";
import type { PlantLists } from "./plants";
import { Foliage, type FoliageQuality } from "./foliage";
import {
  cardboardTexture,
  labelTexture,
  paperTexture,
  roofTexture,
  skyTexture,
  type PaperKind,
} from "./textures";

export interface EnvHandles {
  /** Lists the plants for each camera and shadow slice. */
  plants: PlantLists;
  /** True while a struck plate still moves. */
  swinging: () => boolean;
  root: THREE.Group;
  active: THREE.Group;
  ownBench: THREE.Group;
  /** Stands in place of the bench for whoever shoots from a barricade. */
  ownBarricade?: THREE.Group;
  paper: THREE.Mesh;
  /** Swinging part of the gong. Splash marks hang on it. */
  plate: THREE.Group;
  /** Parts that stand in front of the shooter and turn with the line of fire. Null: they belong to the map. */
  staged: THREE.Object3D[] | null;
  /** Ground height in front of the shooter, in the frame of the line of fire. */
  ground: (x: number, z: number) => number;
  /** Where the line of fire starts on this map and which way it points, radians clockwise from north. */
  aimAt?: (targetId: string) => { x: number; y: number; z: number; heading: number };
  /** False while parts of the ground are still being built. */
  ready?: () => boolean;
  setPaper: (kind: PaperKind, w: number, h: number) => void;
  setLight: (level: number) => void;
  setHeat: (on: boolean) => void;
  setDistance: (distanceM: number, steel: boolean) => void;
  /** Writes the distance boards in yards or metres. */
  setUnits?: (units: UnitSystem) => void;
  /** World bounds of what stands on the range, for the debug view. */
  solids?: () => THREE.Box3[];
  /** Lamps of the covered line, 0 to 1. */
  setLamps?: (level: number) => void;
  tick: (time: number, wind: WindZones, gust: number) => void;
  /** Set a hit plate swinging. */
  swing: (xM: number, yM: number) => void;
  /** Where a bullet that passed the target plane meets the ground. */
  groundBehind: (from: THREE.Vector3, velocity: THREE.Vector3) => THREE.Vector3;
  dispose: () => void;
}

export const LANE = 3.2;
const BERM_OFFSET_M = 16;
const DISTANCES = [25, 50, 100, 200, 300, 400, 600, 800, 1000, 1200, 1500, 1800, 2000];

function mat(map: THREE.Texture | null, color: string, rough = 0.9): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
  if (map) material.map = map;
  return material;
}

export function photo(name: string, repeat: number, color = false, repeatY = repeat): THREE.Texture {
  const tex = picture(name.replace(/\.jpg$/, ""));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeatY);
  tex.anisotropy = 16;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function pbr(base: string, repeat: number, tint: string, repeatY = repeat): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: photo(`${base}_diff.jpg`, repeat, true, repeatY),
    normalMap: photo(`${base}_nor_gl.jpg`, repeat, false, repeatY),
    roughnessMap: photo(`${base}_rough.jpg`, repeat, false, repeatY),
    color: tint,
    roughness: 1,
    metalness: 0.02,
  });
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Flat water with moving light on it. Fog and the picture of the sky give it its distance. */
function seaPlane(from: number): THREE.Mesh {
  const waves = photo("worn_grass_nor_gl.jpg", 1, false);
  const water = new THREE.MeshStandardMaterial({ color: "#123a48", roughness: 0.16, metalness: 0.1, envMapIntensity: 1.1, normalMap: waves, normalScale: new THREE.Vector2(0.5, 0.5) });
  const clock = { value: 0 };
  water.onBeforeCompile = (shader) => {
    shader.uniforms.uSea = clock;
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vSea;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.0)).xz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vSea;\nuniform float uSea;")
      .replace("#include <normal_fragment_maps>", `{
        float far = 1.0 - smoothstep(40.0, 420.0, length(vViewPosition));
        vec2 a = texture2D(normalMap, vSea / 9.0 + vec2(uSea * 0.02, uSea * 0.011)).xy + texture2D(normalMap, vSea.yx / 23.0 - vec2(uSea * 0.012, 0.0)).xy - 1.0;
        normal = normalize(normal + (viewMatrix * vec4(a.x, 0.0, a.y, 0.0)).xyz * (0.12 + 0.5 * far));
      }`);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 6000).rotateX(-Math.PI / 2), water);
  sea.position.set(from - 20 + 2000, -0.75, -1500);
  sea.onBeforeRender = () => void (clock.value = (performance.now() / 1000) % 3600);
  return sea;
}

/** Height of the range floor. The firing corridor stays clear; pasture rolls beside and behind it. */
export function landHeight(x: number, z: number, relief = 1): number {
  const ax = Math.abs(x);
  const ahead = Math.max(0, -z);
  const roll =
    Math.sin(x * 0.028 + z * 0.01) * 0.85 +
    Math.cos(z * 0.014 + 0.3) * 0.62 +
    Math.sin((x + z) * 0.009) * 0.5 +
    Math.sin(x * 0.11 + z * 0.07) * 0.16;
  // The 7× glass looks hundreds of metres past the paper. A rise inside that cone reads as a trench wall.
  const corridor = 1 - smoothstep(18, 34, ax);
  const bank = smoothstep(36, 62, ax) * (2.4 + roll * 0.5 + smoothstep(80, 280, ahead) * 1.05);
  const shoulder = smoothstep(52, 92, ax) * (3.6 + roll * 0.55);
  const hills = smoothstep(78, 140, ax) * (5.4 + Math.sin(z * 0.007 + x * 0.012) * 2.0);
  const ridge = smoothstep(120, 220, ax) * (7.4 + Math.sin(z * 0.005) * 2.6);
  const swell = smoothstep(42, 78, ax) * smoothstep(140, 460, ahead) * (2.4 + Math.sin(z * 0.01) * 0.8);
  // Side skyline the bench can see. The rise stays outside the glass so the paper sits in open pasture.
  const skyline =
    smoothstep(120, 280, ahead) *
    (0.08 +
      4.6 * smoothstep(38, 68, ax) +
      0.7 * Math.sin(x * 0.018) * smoothstep(34, 58, ax) +
      0.16 * Math.sin(z * 0.014));
  const horizon =
    smoothstep(280, 680, ahead) *
    (0.12 + 4.4 * smoothstep(40, 72, ax) + 0.5 * Math.sin(x * 0.011) * smoothstep(36, 62, ax));
  const farRidge =
    smoothstep(700, 1500, ahead) * (0.28 + 4.6 * smoothstep(42, 78, ax) + Math.sin(x * 0.007) * 1.1);
  // Gentle rolls the glass can see. They stay well below the sight line to the paper.
  const lane =
    corridor *
    (0.14 +
      Math.sin(z * 0.048) * 0.38 +
      Math.sin(z * 0.019 + 0.7) * 0.26 +
      Math.sin(x * 0.55 + z * 0.03) * 0.1 +
      Math.sin(z * 0.11 + x * 0.2) * 0.08);
  // Meadow rolls beside the lane. The firing corridor itself stays low.
  const meadow =
    smoothstep(8, 36, ahead) *
    (1 - corridor) *
    (0.55 + 0.38 * Math.sin(z * 0.031 + x * 0.05) + 0.22 * Math.cos(z * 0.017 - 0.4));
  // Pasture behind the target rolls across the glass, not only off the centre line.
  const pasture =
    smoothstep(24, 90, ahead) *
    (0.2 + 0.16 * Math.sin(z * 0.015 + 0.5) + 0.1 * Math.cos(x * 0.028 - z * 0.01) + (1 - corridor) * 0.85);
  // Near shoulders the bench camera can see, kept off the bullet line.
  const nearRoll = smoothstep(14, 30, ax) * (1.7 + 0.65 * Math.sin(z * 0.036 + x * 0.03) + 0.24 * Math.sin(z * 0.09));
  // The firing point and the car park behind it were graded flat. A few centimetres down, so the gravel sits on top.
  const off = Math.max(smoothstep(2, 8, ahead), smoothstep(16, 27, z), smoothstep(18, 27, ax));
  const hill = lane + bank + shoulder + hills + ridge + swell + skyline + horizon + farRidge + meadow + pasture + nearRoll;
  // Steeper country rises beside the line, never in it.
  const steep = 1 + (relief - 1) * smoothstep(24, 90, ax);
  // Far out the swells of the middle lanes are cut by more than half, or their tops reach into the line of sight at a kilometre.
  const graded = 1 - 0.72 * (1 - smoothstep(9, 20, ax)) * smoothstep(40, 160, ahead);
  return Math.max(0, hill) * steep * graded * off - 0.03 * (1 - off);
}

function steppedAxis(min: number, max: number, stepFor: (value: number) => number): number[] {
  const values = [min];
  let cursor = min;
  while (cursor < max - 1e-3) {
    cursor = Math.min(max, cursor + stepFor(cursor));
    values.push(cursor);
  }
  return values;
}

/** Fine cells beside the lane so a bank can rise without lifting the sight line between coarse vertices. */
function groundGeometry(width: number, depth: number, zShift: number, groundHeight: (x: number, z: number) => number): THREE.BufferGeometry {
  const xs = steppedAxis(-width / 2, width / 2, (x) => (Math.abs(x) < 56 ? 1.6 : Math.abs(x) < 180 ? 6 : 22));
  const z0 = zShift - depth / 2;
  const z1 = zShift + depth / 2;
  const zs = steppedAxis(z0, z1, (z) => (z < 80 && z > -980 ? 2.4 : 16));
  const positions = new Float32Array(xs.length * zs.length * 3);
  const uvs = new Float32Array(xs.length * zs.length * 2);
  const colors = new Float32Array(xs.length * zs.length * 3);
  let cursor = 0;
  for (let iz = 0; iz < zs.length; iz++) {
    const z = zs[iz];
    for (let ix = 0; ix < xs.length; ix++) {
      const x = xs[ix];
      const y = groundHeight(x, z);
      positions[cursor * 3] = x;
      positions[cursor * 3 + 1] = y;
      positions[cursor * 3 + 2] = z;
      uvs[cursor * 2] = (x + width / 2) / width;
      uvs[cursor * 2 + 1] = (z - z0) / depth;
      const patch = 0.5 + 0.5 * Math.sin(x * 0.031 + z * 0.024) * Math.cos(z * 0.019 - x * 0.016);
      const field = 0.5 + 0.5 * Math.sin(x * 0.009 - z * 0.007 + 1.2);
      const dryPatch = smoothstep(0.55, 0.9, patch) * 0.28;
      colors[cursor * 3] = 0.74 + patch * 0.16 + field * 0.1 + dryPatch;
      colors[cursor * 3 + 1] = 0.86 + patch * 0.1 + field * 0.06 - dryPatch * 0.42;
      colors[cursor * 3 + 2] = 0.58 + patch * 0.1 - dryPatch * 0.22;
      cursor++;
    }
  }
  const indices: number[] = [];
  for (let iz = 0; iz < zs.length - 1; iz++) {
    for (let ix = 0; ix < xs.length - 1; ix++) {
      const a = iz * xs.length + ix;
      const b = a + 1;
      const c = a + xs.length;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Hundreds of fence boards as one draw. */
/** An empty list gives an empty mesh: a range from a file need not have stands or fences. */
function mergeStatic(meshes: THREE.Mesh[], material: THREE.Material): THREE.Mesh {
  const parts = meshes.map((mesh) => {
    mesh.updateMatrix();
    return mesh.geometry.applyMatrix4(mesh.matrix);
  });
  const merged = new THREE.Mesh(parts.length ? mergeGeometries(parts) : new THREE.BufferGeometry(), material);
  parts.forEach((part) => part.dispose());
  merged.receiveShadow = true;
  return merged;
}

/** The L-shaped shooting bench of one lane. Lane 0 is the player's, number 3 on its plate. */
export function benches(timber: THREE.MeshStandardMaterial, timberDark: THREE.Material, steelMat: THREE.Material): (bench: THREE.Group, lane: number) => void {
  // Boards of one bench top: each from another part of the log, two tones, a dark joint between, screws at both ends.
  const timberPale = timber.clone();
  timberPale.color.set("#b3925f");
  const boards = (to: THREE.Group, w: number, d: number, count: number, x: number, z: number, seed: number) => {
    const deep = d / count;
    for (let i = 0; i < count; i++) {
      const at = z - d / 2 + (i + 0.5) * deep;
      const board = box(w, 0.08, deep - 0.004, (i * 5 + seed) % 3 ? timber : timberPale, x, 0.78, at);
      const uv = board.geometry.getAttribute("uv");
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w * 0.62 + i * 0.37 + seed * 0.21, uv.getY(k) * 0.12 + i * 0.27 + seed * 0.11);
      to.add(board);
      for (const side of [-1, 1]) to.add(box(0.009, 0.002, 0.009, steelMat, x + side * (w / 2 - 0.045), 0.8202, at, false));
    }
    to.add(box(w - 0.004, 0.06, d - 0.004, timberDark, x, 0.778, z, false));
  };

  return (bench, lane) => {
    const x = lane * LANE;
    // L-shaped shooting bench: the rifle lies on the front boards, the firing elbow rests on the right wing.
    boards(bench, 1.7, 0.84, 6, x, 0.06, lane + 2);
    boards(bench, 0.5, 0.56, 4, x + 0.6, 0.76, lane + 9);
    const legZ0 = -0.26;
    for (const [lx, lz] of [[-0.72, legZ0], [0.72, legZ0], [-0.72, 0.4], [0.41, 0.98], [0.78, 0.98]]) {
      bench.add(box(0.08, 0.74, 0.08, timberDark, x + lx, 0.37, lz));
      // An angle iron under the top, with two bolt heads.
      const inward = lz > 0.3 ? -1 : 1;
      bench.add(box(0.05, 0.11, 0.004, steelMat, x + lx, 0.68, lz + inward * 0.042, false), box(0.05, 0.004, 0.06, steelMat, x + lx, 0.737, lz + inward * 0.07, false));
      for (const y of [0.65, 0.7]) bench.add(box(0.012, 0.012, 0.006, steelMat, x + lx, y, lz + inward * 0.046, false));
    }
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.18),
      new THREE.MeshStandardMaterial({ map: labelTexture(String(lane + 3), "#efe4cc", "#1c1914", 128, 80), roughness: 0.7 }),
    );
    plate.position.set(x, 0.62, legZ0 - 0.02);
    bench.add(plate);
  };
}

export function buildRange(map: RangeMap, plantLoader: GLTFLoader, quality: FoliageQuality, bare = false): EnvHandles {
  const root = new THREE.Group();
  const land = landOf(map.id, bare);
  const { dry } = land;
  const built = groundOf(map.id);
  const [padFrom, padTo] = built.pad;
  const shore = land.seaFromM;
  const groundHeight = (x: number, z: number) => {
    const y = landHeight(x, z, land.relief);
    // The beach falls away under the water.
    return shore === undefined ? y : y + (-3.5 - y) * smoothstep(shore - 18, shore + 26, x);
  };
  if (shore !== undefined) {
    root.add(seaPlane(shore));
    void import("./boats").then((m) => root.add(m.boats(shore)), () => {});
  }
  const farM = Math.max(...map.distancesM, 300);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2600, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(map.sky, map.fog), side: THREE.BackSide, fog: false }),
  );
  sky.name = "fallback-sky";
  sky.visible = false;
  root.add(sky);

  const groundW = 1800;
  const groundD = 4600;
  const groundGeo = groundGeometry(groundW, groundD, -1600, groundHeight);
  const groundMat = meadowMaterial(
    {
      lawn: photo("grass_lawn_diff.jpg", 1, true),
      worn: photo("worn_grass_diff.jpg", 1, true),
      wornNormal: photo("worn_grass_nor_gl.jpg", 1, false),
      earth: photo("dry_ground_rocks_diff.jpg", 1, true),
    },
    land,
  );
  if (quality === "high" || quality === "ultra") groundMat.defines = { ...groundMat.defines, GROUND_NORMALS: 1 };
  groundMat.userData.pools = true;
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.name = "ground";
  ground.receiveShadow = true;
  root.add(ground);

  // Worn lanes and the gravel firing pad. The ranch keeps one dirt path; the club keeps five.
  const laneIds = land.lanes;
  for (const lane of laneIds) {
    const laneLen = farM + 80;
    const dirt = pbr("dry_ground_rocks", 1, land.laneTint, 1);
    dirt.normalMap = null;
    dirt.roughnessMap = null;
    dirt.userData.pools = true;
    // The edges fade into the grass through the vertex alpha.
    dirt.vertexColors = true;
    dirt.transparent = true;
    dirt.depthWrite = false;
    // Drape the path on the rolls. A flat strip sat under the corridor and vanished.
    root.add(drapedStrip(land.laneHalfM, -laneLen + 20, -1.6, lane * LANE, dirt, groundHeight));
  }
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(padTo - padFrom, 6.2), pbr("gravel_concrete_03", (padTo - padFrom) / 2.5, "#d5d0c6", 3));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set((padFrom + padTo) / 2, 0.02, 1.4);
  pad.receiveShadow = true;
  root.add(pad);

  // Car park behind the line, on the same gravel.
  const gravel = pbr("gravel_concrete_03", 13, "#bdb6a8", 4);
  gravel.userData.pools = true;
  const park = new THREE.Mesh(new THREE.PlaneGeometry(33, 9.5), gravel);
  park.rotation.x = -Math.PI / 2;
  park.position.set(1, 0.015, 11.2);
  park.receiveShadow = true;
  root.add(park);

  const timber = pbr("wood_planks", 1.4, "#c4a574");
  const timberDark = pbr("wood_planks", 1.4, "#6e5336");
  const steelMat = new THREE.MeshStandardMaterial({ color: "#6d675e", roughness: 0.45, metalness: 0.55 });

  // Side fences, not a mountain wall.
  const posts: THREE.Mesh[] = [];
  const rails: THREE.Mesh[] = [];
  const fenceEnd = dry ? farM + 30 : 330;
  for (const side of [-1, 1]) {
    const step = dry ? 10 : 4;
    const fx = side * 16.4;
    let prevZ = 4;
    let prevY = groundHeight(fx, prevZ);
    posts.push(box(0.1, 1.15, 0.1, timberDark, fx, prevY + 0.58, prevZ, false));
    for (let z = 4 - step; z >= -fenceEnd - 0.01; z -= step) {
      const y = groundHeight(fx, z);
      posts.push(box(0.1, 1.15, 0.1, timberDark, fx, y + 0.58, z, false));
      const dz = prevZ - z;
      const dy = prevY - y;
      const len = Math.hypot(dz, dy);
      for (const lift of [0.45, 0.95]) {
        const rail = box(0.045, 0.045, len, timber, fx, (prevY + y) / 2 + lift, (prevZ + z) / 2, false);
        // Box depth runs toward -Z. Tip it so the downrange end follows the slope.
        rail.rotation.x = Math.atan2(dy, dz);
        rails.push(rail);
      }
      prevZ = z;
      prevY = y;
    }
  }
  // A low peg on both sides of the lane every ten metres: what runs past them shows how fast a bullet or a walker is.
  const pegs: THREE.Mesh[] = [];
  for (let d = 10; d <= farM; d += 10) for (const side of [-1, 1]) {
    const px = side * (land.laneHalfM + 0.25);
    pegs.push(box(0.05, 0.3, 0.05, timberDark, px, groundHeight(px, -d) + 0.11, -d, false));
  }
  root.add(mergeStatic(posts, timberDark), mergeStatic(rails, timber), mergeStatic(pegs, timberDark));

  if (map.coveredLine) {
    const long = padTo - padFrom - 0.5;
    const middle = (padFrom + padTo) / 2;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(long, 0.12, 4.4), mat(roofTexture(), "#6e675c", 0.7));
    roof.position.set(middle, 2.72, 1.5);
    roof.castShadow = true;
    roof.receiveShadow = true;
    root.add(roof);
    root.add(box(long + 0.1, 0.16, 0.16, timberDark, middle, 2.58, -0.6));
    root.add(box(long + 0.1, 0.16, 0.16, timberDark, middle, 2.58, 3.5));
    for (const x of built.posts ?? []) {
      root.add(box(0.16, 2.6, 0.16, timberDark, x, 1.3, -0.55));
      root.add(box(0.16, 2.6, 0.16, timberDark, x, 1.3, 3.45));
    }
  }

  // Boards on a frame, each cut a little differently in tone. Waist high: they part the lanes and hide nothing.
  const boarded = (long: number, high: number, along: "x" | "z", x: number, y: number, z: number) => {
    const count = Math.round(high / 0.15);
    for (let i = 0; i < count; i++) {
      const at = y + (i + 0.5) * (high / count);
      const board = along === "x" ? box(long, high / count - 0.006, 0.024, timberDark, x, at, z) : box(0.024, high / count - 0.006, long, timberDark, x, at, z);
      const uv = board.geometry.getAttribute("uv");
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * long * 0.5 + i * 0.31 + x * 0.17, uv.getY(k) * 0.11 + i * 0.27);
      partings.push(board);
    }
    partings.push(along === "x" ? box(long, 0.045, 0.09, timberDark, x, y + high + 0.02, z) : box(0.09, 0.045, long, timberDark, x, y + high + 0.02, z));
  };
  const partings: THREE.Mesh[] = [];
  for (const x of built.dividers ?? []) {
    boarded(1.25, 0.9, "z", x, 0.12, 0.2);
    for (const z of [-0.4, 0.8]) partings.push(box(0.07, 1.04, 0.07, timberDark, x, 0.52, z));
  }
  for (const [from, to] of built.rearWall ?? []) boarded(to - from, 1.05, "x", (from + to) / 2, 0.1, 3.45);
  if (partings.length) {
    const wood = mergeStatic(partings, timberDark);
    wood.castShadow = true;
    root.add(wood);
  }

  if (dry && !map.coveredLine) {
    // Shade cloth over the ranch line, on slim posts.
    const cloth = new THREE.MeshStandardMaterial({ color: "#c9b78f", roughness: 0.95, side: THREE.DoubleSide });
    for (const sx of [-6.4, 0, 6.4]) {
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.7, 12, 6), cloth);
      const pos = sail.geometry.getAttribute("position");
      for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.16 * Math.cos((pos.getX(i) / 6.2) * Math.PI) * Math.cos((pos.getY(i) / 3.7) * Math.PI));
      sail.geometry.computeVertexNormals();
      sail.rotation.x = -Math.PI / 2 - 0.05;
      sail.position.set(sx, 2.86, 1.75);
      sail.castShadow = true;
      sail.receiveShadow = true;
      root.add(sail);
    }
    for (const x of [-9.5, -3.2 - 1.6, 1.6 + 3.2, 9.5]) {
      root.add(box(0.07, 2.9, 0.07, timberDark, x, 1.45, 3.6), box(0.07, 2.8, 0.07, timberDark, x, 1.4, -0.1));
    }
  }

  /** Lane 3, the player's. Hidden when shooting prone. */
  const ownBench = new THREE.Group();
  root.add(ownBench);
  const makeBench = benches(timber, timberDark, steelMat);
  for (const lane of built.benches) makeBench(lane === 0 ? ownBench : root, lane);

  const ownBarricade = barricade({ timber, timberDark });
  ownBarricade.position.z = -0.16;
  ownBarricade.visible = false;
  ownBarricade.traverse((n) => (n.castShadow = n.receiveShadow = true));
  root.add(ownBarricade);

  // Bench kit on lane 3.
  const bag = photographed("fabric");
  const bagDark = photographed("fabric", "#b39a72");
  const pillow = pillowGeometry();
  const sandbag = (material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(pillow, material);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.y = x * 0.8;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (Math.abs(x) < 1 ? ownBench : root).add(mesh);
  };
  // Rear bag under the stock on every bench. The player's own bag moves with him, see rangeLife.ts.
  for (const lane of built.benches.filter((lane) => lane !== 0)) sandbag(bagDark, lane * LANE, 0.915, 0.47, 0.07, 0.1, 0.075);
  // Bags sit on the far side of the bench so the left camera keeps the bipod and suppressor clear.
  sandbag(bag, 0.62, 0.872, 0.1, 0.16, 0.052, 0.11);
  sandbag(bagDark, 0.6, 0.94, 0.1, 0.13, 0.04, 0.1);
  // Red range flag at the line.
  root.add(box(0.06, 3.4, 0.06, timberDark, -8.4, 1.7, 0.2));
  const redFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.55).translate(0.45, 0, 0),
    new THREE.MeshStandardMaterial({ color: "#b4332a", side: THREE.DoubleSide, roughness: 0.7 }),
  );
  redFlag.material.userData.accent = true;
  redFlag.position.set(-8.37, 3.05, 0.2);
  root.add(redFlag);

  // Near, half way and at the target, between two lanes so the far one shows in the glass.
  const pole = new THREE.MeshStandardMaterial({ color: "#d8d4c8", roughness: 0.6 });
  const sockMat = new THREE.MeshStandardMaterial({ map: sockTexture(), side: THREE.DoubleSide, roughness: 0.8 });
  const clothMat = new THREE.MeshStandardMaterial({ color: "#e06a1f", side: THREE.DoubleSide, roughness: 0.8 });
  const marks = [0, 1, 2].map(() => new WindMark(pole, sockMat, clothMat));
  root.add(...marks.map((mark) => mark.root));

  // One board at every target line, turned to the bench and larger the farther it stands. All their faces share one picture, so they are one draw.
  const lines = map.unposted ? map.distancesM : DISTANCES.filter((d) => map.distancesM.includes(d));
  const rows = Math.ceil(lines.length / 2);
  const sheet = Object.assign(document.createElement("canvas"), { width: 768, height: 192 * rows });
  const sheetMap = new THREE.CanvasTexture(sheet);
  sheetMap.colorSpace = THREE.SRGBColorSpace;
  sheetMap.anisotropy = 8;
  const boards = mergeStatic(lines.map((d, i) => {
    const size = Math.min(2.6, Math.max(1, d / 260));
    const x = -7.3 - (size - 1) * 0.6;
    const face = new THREE.PlaneGeometry(0.9 * size, 0.45 * size);
    const uv = face.getAttribute("uv");
    for (let n = 0; n < uv.count; n++) uv.setXY(n, (uv.getX(n) + (i % 2)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(n)) / rows);
    const board = new THREE.Mesh(face);
    const boardY = groundHeight(x, -d);
    board.position.set(x, boardY + 1 + 0.22 * size, -d);
    board.rotation.y = Math.atan2(-x, d);
    for (const side of [-1, 1]) root.add(box(0.07 * size, 1.1 + 0.4 * size, 0.05, timberDark, x + side * 0.3 * size, boardY + 0.5 + 0.2 * size, -d - 0.05 - side * 0.3 * size * Math.sin(board.rotation.y), false));
    return board;
  }), new THREE.MeshStandardMaterial({ map: sheetMap, roughness: 0.75 }));
  root.add(boards);
  let written: UnitSystem | null = null;
  const setUnits = (units: UnitSystem) => {
    if (units === written) return;
    written = units;
    lines.forEach((d, i) => {
      const label = labelTexture(map.unposted ? String(i + 1) : formatRangeM(d, units), "#f3ead7", "#1c1914", 384, 192);
      sheet.getContext("2d")!.drawImage(label.image as HTMLCanvasElement, (i % 2) * 384, Math.floor(i / 2) * 192);
      label.dispose();
    });
    sheetMap.needsUpdate = true;
  };
  setUnits("metric");

  // Every neighbouring stand carries the same sheet as the owner's club. Some have been shot already.
  const sideWood: THREE.Mesh[] = [];
  const sideBack: THREE.Mesh[] = [];
  const sideFaces: THREE.Mesh[][] = [[], []];
  const stands = [...built.benches.filter((lane) => lane !== 0).map((lane) => lane * LANE), ...(built.mats ?? [])];
  for (const d of map.distancesM) {
    for (const [i, x] of stands.entries()) {
      const y = groundHeight(x, -d);
      for (const [w, h, px, py] of standParts(0.42, 0.594)) sideWood.push(box(w, h, 0.045, timberDark, x + px, y + py, -d, false));
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.694), timber);
      back.position.set(x, y + AIM_Y, -d + 0.026);
      sideBack.push(back);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.594), timber);
      // The gap to the backer grows with distance so far sheets do not flicker through it.
      face.position.set(x, y + AIM_Y, -d + 0.034 + d * 0.0002);
      sideFaces[(d / 25 + i) % 3 < 1 ? 0 : 1].push(face);
    }
  }
  const cardboard = new THREE.MeshStandardMaterial({ map: cardboardTexture(), roughness: 0.95 });
  if (sideWood.length) {
    const standWood = mergeStatic(sideWood, timberDark);
    const standBack = mergeStatic(sideBack, cardboard);
    standWood.castShadow = standBack.castShadow = true;
    root.add(standWood, standBack);
  }
  if (quality !== "low" && !land.snow) root.add(buildLitter({ medium: 700, high: 1400, ultra: 2200 }[quality], [-2, 0, 2].map((lane) => lane * LANE), map.distancesM, groundHeight, dry));
  sideFaces.forEach((faces, i) => {
    if (faces.length) root.add(mergeStatic(faces, new THREE.MeshStandardMaterial({ map: paperTexture("mishen4", i === 1), roughness: 0.8 })));
  });

  // Earth bank behind the paper. Wings rise beside the lane; the centre stays open so the pasture continues.
  const berm = new THREE.Mesh(bermGeometry(), groundMat);
  berm.position.set(0, 0, -140);
  berm.receiveShadow = true;
  berm.castShadow = true;
  root.add(berm);

  const grounds = buildGrounds(built, plantLoader, { timber, timberDark, steel: steelMat, photo: (name, tint, repeat) => pbr(name, repeat, tint), height: groundHeight }, LANE);
  root.add(grounds.group, grounds.late);

  const foliage = new Foliage(root, plantLoader, {
    land,
    built,
    quality,
    lanesX: laneIds.map((lane) => lane * LANE),
    groundHeight,
    bermHeight,
    bermOffsetM: BERM_OFFSET_M,
  });

  // Joined meshes have one box for everything, so the bounds are taken before.
  const builtBounds = [ownBench, ...grounds.group.children].map((node) => new THREE.Box3().setFromObject(node));
  joinStill(ownBench);
  const alone = new Set<THREE.Object3D>([ownBench, ownBarricade, grounds.late, boards, redFlag, berm, ground, ...marks.map((mark) => mark.root)]);
  joinStill(root, (node) => alone.has(node) || node.name.startsWith("foliage"));

  const target = buildTarget({ steel: steelMat, wood: timber, woodDark: timberDark });
  root.add(target.active, target.steel);

  let clock = 0;

  const handles: EnvHandles = {
    root,
    plants: foliage,
    swinging: target.swinging,
    active: target.active,
    ownBench,
    ownBarricade,
    paper: target.paper,
    plate: target.plate,
    staged: null,
    ground: groundHeight,
    setPaper: target.setPaper,
    setLight: target.setLight,
    setHeat: target.setHeat,
    setUnits,
    setLamps: grounds.setLamps,
    solids: () => [...builtBounds, ...[berm, ...grounds.late.children].map((node) => new THREE.Box3().setFromObject(node))].filter((box) => !box.isEmpty() && box.max.y - box.min.y > 0.25),
    setDistance(distanceM, steelOn) {
      const groundY = groundHeight(0, -distanceM);
      target.place(groundY, -distanceM, steelOn);
      // Backstop sits just behind the paper so the glass reads a grassy berm, not a far wall.
      const bankZ = -distanceM - BERM_OFFSET_M;
      const bankY = groundHeight(0, bankZ);
      berm.position.set(0, bankY, bankZ);
      foliage.setDistance(distanceM);
      marks.forEach((mark, i) => {
        const z = -Math.max(6 + i * 4, distanceM * [0.14, 0.5, 0.97][i]);
        mark.root.position.set(4.8, groundHeight(4.8, z), z);
      });
    },
    tick(time, wind, gust) {
      const dt = Math.min(0.1, Math.max(0, time - clock));
      marks.forEach((mark, i) => mark.tick(time, dt, wind[i]));
      const { speedMps, clock: from } = wind[0];
      redFlag.rotation.y = windYaw(wind[0]);
      redFlag.rotation.z = -Math.max(0, 0.9 - speedMps * 0.2) + Math.sin(time * 3) * 0.05 * Math.min(1, speedMps / 3);
      foliage.tick(time, speedMps, from, gust);
      clock = time;
      target.tick(time, wind[wind.length - 1].speedMps);
    },
    swing: target.swing,
    groundBehind(from, velocity) {
      const at = from.clone();
      const fall = velocity.clone();
      const dt = 0.25 / velocity.length();
      for (let i = 0; i < 4000; i++) {
        at.addScaledVector(fall, dt);
        fall.y -= 9.81 * dt;
        const bank = berm.position.y + bermHeight(at.x - berm.position.x, at.z - berm.position.z);
        if (at.y <= Math.max(groundHeight(at.x, at.z), bank)) break;
      }
      return at;
    },
    dispose() {
      foliage.dispose();
    },
  };

  handles.setDistance(100, false);
  return handles;
}

/** Crest of the backstop. The centre stays under the paper; the wings rise beside the lane. */
function bermCrest(x: number): number {
  const ax = Math.abs(x);
  const wing = smoothstep(3.6, 10.5, ax);
  const ripple = Math.sin(x * 0.37) * 0.07 + Math.sin(x * 0.81 + 0.4) * 0.035;
  // Grassy backstop behind the paper. The face stays under the sight line; wings rise outside the glass.
  return 1.42 + wing * 1.15 + ripple * (0.4 + wing);
}

/** Dirt path that follows the range floor, so the lane stays visible through the glass. */
function drapedStrip(
  width: number,
  z0: number,
  z1: number,
  xCenter: number,
  material: THREE.Material,
  groundHeight: (x: number, z: number) => number,
): THREE.Mesh {
  const zs = steppedAxis(z0, z1, () => 2.4);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const across = [-1, -0.62, 0, 0.62, 1];
  const fade = [0, 0.8, 0.92, 0.8, 0];
  for (let i = 0; i < zs.length; i++) {
    const z = zs[i];
    for (let c = 0; c < across.length; c++) {
      // Feet wander, so the worn edge does too.
      const wander = 1 + 0.16 * Math.sin(z * 0.83 + c * 2.1) + 0.1 * Math.sin(z * 0.29 + c);
      const x = xCenter + across[c] * width * 0.72 * wander;
      positions.push(x, groundHeight(x, z) + 0.03, z);
      // Stretched along the lane. At a grazing angle square stones squash into plank-like stripes.
      uvs.push(((x - xCenter) / width + 0.5) * (width / 3.6), (z - z0) / 7 + Math.sin(z * 0.31) * 0.05);
      colors.push(1, 1, 1, fade[c]);
      if (i > 0 && c > 0) {
        const a = (i - 1) * across.length + c - 1;
        const b = a + across.length;
        // Wind so the face points up toward the shooter.
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const strip = new THREE.Mesh(geo, material);
  strip.receiveShadow = true;
  return strip;
}

/** A filled bag, 2 units across: flat faces, soft edges, pinched seams. */
export function pillowGeometry(): THREE.BufferGeometry {
  const pillow = new THREE.BoxGeometry(2, 2, 2, 14, 8, 14);
  const p = pillow.getAttribute("position");
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = (Math.abs(v.x) ** 5 + Math.abs(v.y) ** 3 + Math.abs(v.z) ** 5) ** (1 / 4);
    const puff = 1 - 0.32 * Math.max(Math.abs(v.x), Math.abs(v.z)) ** 6;
    p.setXYZ(i, v.x / k, (v.y / k) * puff, v.z / k);
  }
  pillow.computeVertexNormals();
  return pillow;
}

/** A point of the bag, -1 to 1 on each axis, when a hand closes round it. Its foot stays where it stands. */
export function squeezed(x: number, y: number, z: number, amount: number): [number, number, number] {
  const waist = 1 - Math.min(1, y * y);
  const fold = 0.035 * amount * waist * Math.sin(y * 13 + z * 4);
  // The stock lies in a groove along the top.
  const groove = y > 0 ? 0.16 * y * Math.exp(-((x / 0.3) ** 2)) : 0;
  return [x * (1 - 0.3 * amount * waist) + Math.sign(x) * fold, -1 + (y + 1) * (1 + 0.1 * amount) - groove, z * (1 - 0.06 * amount * waist)];
}

/** Height of the backstop at a local point. The shooter stands toward +Z. */
function bermHeight(x: number, z: number): number {
  const crest = bermCrest(x);
  const rise = smoothstep(4.5, 0.6, z);
  // smoothstep needs its edges in rising order, so the far slope runs on -z.
  const back = 1 - smoothstep(1.6, 4.5, -z);
  // The bank runs out into the pasture at both ends instead of stopping like a box.
  const ends = 1 - smoothstep(11, 20.5, Math.abs(x) + Math.sin(z * 0.9) * 0.6);
  return crest * rise * back * ends - 0.04;
}

/** Earth bank: open behind the paper, grassy wings beside the lane, a sloped face. */
function bermGeometry(): THREE.BufferGeometry {
  const xs = steppedAxis(-21, 21, () => 0.7);
  const zs = steppedAxis(-4.5, 4.5, () => 0.45);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  for (const z of zs) {
    for (const x of xs) {
      const y = bermHeight(x, z);
      positions.push(x, y, z);
      // Same lawn tile as the range floor, laid out on the ground plane.
      uvs.push(x / 5.2, (z - y) / 5.2);
      const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + z * 0.17);
      // Bullets keep the middle of the face bare. Worn earth marks where the backstop is.
      const worn =
        smoothstep(3.4 + Math.sin(z * 2.1) * 0.5, 0.9, Math.abs(x + 0.2 * Math.sin(z * 3))) *
        smoothstep(-0.6, 0.6, z) *
        smoothstep(4.4, 3.1, z);
      const grassy = [0.8 + patch * 0.16, 0.9 + patch * 0.1, 0.62 + patch * 0.08];
      const earth = [1.55, 1.08, 1.12];
      colors.push(...grassy.map((c, i) => c + (earth[i] - c) * worn * 0.9));
    }
  }
  const indices: number[] = [];
  const cols = xs.length;
  for (let iz = 0; iz < zs.length - 1; iz++) {
    for (let ix = 0; ix < xs.length - 1; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
