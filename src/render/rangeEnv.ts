import * as THREE from "three";
import type { RangeMap } from "../data/maps";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Foliage, type FoliageQuality } from "./foliage";
import { IPSC_OUTLINE } from "../data/targets";
import {
  cardboardTexture,
  labelTexture,
  paperTexture,
  roofTexture,
  skyTexture,
  type PaperKind,
} from "./textures";

export interface EnvHandles {
  root: THREE.Group;
  active: THREE.Group;
  ownBench: THREE.Group;
  paper: THREE.Mesh;
  steel: THREE.Group;
  /** Swinging part of the gong. Splash marks hang on it. */
  plate: THREE.Group;
  berm: THREE.Mesh;
  fill: THREE.PointLight;
  socks: THREE.Object3D[];
  flags: THREE.Object3D[];
  dust: THREE.Points;
  haze: THREE.Mesh | null;
  setPaper: (kind: PaperKind, w: number, h: number) => void;
  setDistance: (distanceM: number, steel: boolean) => void;
  tick: (time: number, windMps: number, windClock: number, gust: number) => void;
  hit: (steel: boolean, xM: number, yM: number) => void;
  dispose: () => void;
}

export const LANE = 3.2;
const BERM_OFFSET_M = 16;
/** Height of every aim point above the ground at the target. */
export const AIM_Y = 1.2;
const DISTANCES = [25, 50, 100, 200, 300, 400, 600, 800, 1000, 1200, 1500, 1800, 2000];

/** Two posts and two rails as [width, height, x, y], metres from the foot of the stand. */
function standParts(w: number, h: number): [number, number, number, number][] {
  const half = w / 2 + 0.075;
  const top = AIM_Y + h / 2 + 0.09;
  const foot = -0.2;
  return [
    [0.05, top - foot, -half, (top + foot) / 2],
    [0.05, top - foot, half, (top + foot) / 2],
    [half * 2 + 0.12, 0.05, 0, AIM_Y + h / 2 + 0.03],
    [half * 2, 0.05, 0, AIM_Y - h / 2 - 0.03],
  ];
}

export function isSteel(kind: PaperKind): boolean {
  return kind === "steel" || kind === "ipscSteel";
}

function mat(map: THREE.Texture | null, color: string, rough = 0.9): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
  if (map) material.map = map;
  return material;
}

function photo(name: string, repeat: number, color = false, repeatY = repeat): THREE.Texture {
  const tex = new THREE.TextureLoader().load(`./__cursor/assets/range/tex/${name}`);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeatY);
  tex.anisotropy = 16;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function pbr(base: string, repeat: number, tint: string, repeatY = repeat): THREE.MeshStandardMaterial {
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

/** Height of the range floor. The firing corridor stays clear; pasture rolls beside and behind it. */
export function groundHeight(x: number, z: number): number {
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
  return Math.max(0, hill) * off - 0.03 * (1 - off);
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
function groundGeometry(width: number, depth: number, zShift: number): THREE.BufferGeometry {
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

function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** Hundreds of fence boards as one draw. */
function mergeStatic(meshes: THREE.Mesh[], material: THREE.Material): THREE.Mesh {
  const parts = meshes.map((mesh) => {
    mesh.updateMatrix();
    return mesh.geometry.applyMatrix4(mesh.matrix);
  });
  const merged = new THREE.Mesh(mergeGeometries(parts), material);
  parts.forEach((part) => part.dispose());
  merged.receiveShadow = true;
  return merged;
}

export function buildRange(map: RangeMap, plantLoader: GLTFLoader, quality: FoliageQuality): EnvHandles {
  const root = new THREE.Group();
  const dry = map.ground === "dry-grass";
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
  const groundGeo = groundGeometry(groundW, groundD, -1600);
  // Square tiles. The plane is deeper than it is wide, so the repeats must follow that ratio.
  // Tiles large enough that the lawn photo survives grazing mips. A 1 m tile crushed to flat green.
  const tileM = dry ? 6.4 : 3.2;
  // ambientCG Grass004 keeps blade variation at eye height. The Poly Haven ranch maps crushed to khaki.
  const groundMat = pbr(dry ? "grass_lawn" : "grass_ground", groundW / tileM, dry ? "#f2edcb" : "#e6e9d2", groundD / tileM);
  groundMat.roughness = 0.94;
  groundMat.metalness = 0;
  // Grazing sky reflection bleaches the lawn. Keep the photo, not the HDRI, on the ground.
  groundMat.envMapIntensity = 0.04;
  groundMat.vertexColors = true;
  // Fine ground normals streak at eye height and have crashed the software GL path.
  groundMat.normalMap = null;
  groundMat.roughnessMap = null;
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.name = "ground";
  ground.receiveShadow = true;
  root.add(ground);

  // Worn lanes and the gravel firing pad. The ranch keeps one dirt path; the club keeps five.
  const laneIds = dry ? [0] : [-2, -1, 0, 1, 2];
  for (const lane of laneIds) {
    const laneLen = farM + 80;
    const dirt = pbr("dry_ground_rocks", 1, dry ? "#c3cdbc" : "#dcdcd0", 1);
    dirt.normalMap = null;
    dirt.roughnessMap = null;
    dirt.envMapIntensity = 0.2;
    // The edges fade into the grass through the vertex alpha.
    dirt.vertexColors = true;
    dirt.transparent = true;
    dirt.depthWrite = false;
    // Drape the path on the rolls. A flat strip sat under the corridor and vanished.
    root.add(drapedStrip(dry ? 1.45 : 1.15, -laneLen + 20, -1.6, lane * LANE, dirt));
  }
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(20, 6.2), pbr("gravel_concrete_03", 8, "#d5d0c6", 3));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.02, 1.4);
  pad.receiveShadow = true;
  root.add(pad);

  // Car park behind the line, on the same gravel.
  const park = new THREE.Mesh(new THREE.PlaneGeometry(33, 9.5), pbr("gravel_concrete_03", 13, "#bdb6a8", 4));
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
    const step = dry ? 12 : 4;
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
  root.add(mergeStatic(posts, timberDark), mergeStatic(rails, timber));

  if (map.coveredLine) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.12, 4.4), mat(roofTexture(), "#6e675c", 0.7));
    roof.position.set(0, 2.72, 1.5);
    roof.castShadow = true;
    roof.receiveShadow = true;
    root.add(roof);
    root.add(box(19.6, 0.16, 0.16, timberDark, 0, 2.58, -0.6));
    root.add(box(19.6, 0.16, 0.16, timberDark, 0, 2.58, 3.5));
    for (const x of [-9.2, -6.1, -3.1, 3.1, 6.4, 9.2]) {
      root.add(box(0.16, 2.6, 0.16, timberDark, x, 1.3, -0.55));
      root.add(box(0.16, 2.6, 0.16, timberDark, x, 1.3, 3.45));
    }
  }

  if (dry) {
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
  for (let lane = -2; lane <= 2; lane++) {
    const x = lane * LANE;
    const bench = lane === 0 ? ownBench : root;
    // L-shaped shooting bench: the rifle lies on the front boards, the firing elbow rests on the right wing.
    bench.add(box(1.7, 0.08, 0.86, timber, x, 0.78, 0.07));
    bench.add(box(0.62, 0.08, 0.56, timber, x + 0.54, 0.78, 0.78));
    const legZ0 = -0.26;
    for (const [lx, lz] of [[-0.72, legZ0], [0.72, legZ0], [-0.72, 0.4], [0.3, 0.98], [0.78, 0.98]]) {
      bench.add(box(0.08, 0.74, 0.08, timberDark, x + lx, 0.37, lz));
    }
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.18),
      new THREE.MeshStandardMaterial({ map: labelTexture(String(lane + 3), "#efe4cc", "#1c1914", 128, 80), roughness: 0.7 }),
    );
    plate.position.set(x, 0.62, legZ0 - 0.02);
    bench.add(plate);
  }

  // Bench kit on lane 3.
  const bagMap = photo("hessian_230_diff.jpg", 1.6, true);
  const bagNor = photo("hessian_230_nor_gl.jpg", 1.6, false);
  const bagRough = photo("hessian_230_rough.jpg", 1.6, false);
  const bag = new THREE.MeshStandardMaterial({ map: bagMap, normalMap: bagNor, roughnessMap: bagRough, color: "#cbb892", roughness: 0.92, metalness: 0 });
  const bagDark = new THREE.MeshStandardMaterial({ map: bagMap, normalMap: bagNor, roughnessMap: bagRough, color: "#b39a72", roughness: 0.94, metalness: 0 });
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
  for (const lane of [-2, -1, 1, 2]) sandbag(bagDark, lane * LANE, 0.915, 0.47, 0.07, 0.1, 0.075);
  // Bags sit on the far side of the bench so the left camera keeps the bipod and suppressor clear.
  sandbag(bag, 0.62, 0.872, 0.1, 0.16, 0.052, 0.11);
  sandbag(bagDark, 0.6, 0.94, 0.1, 0.13, 0.04, 0.1);
  // Red range flag at the line.
  root.add(box(0.06, 3.4, 0.06, timberDark, -8.4, 1.7, 0.2));
  const redFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.55),
    new THREE.MeshStandardMaterial({ color: "#b4332a", side: THREE.DoubleSide, roughness: 0.7 }),
  );
  redFlag.position.set(-7.9, 3.05, 0.2);
  root.add(redFlag);

  const socks: THREE.Object3D[] = [];
  const flags: THREE.Object3D[] = [redFlag];
  for (const z of [-35, -90, -170, -250]) {
    const pole = box(0.05, 2.4, 0.05, timberDark, 8.6, 1.2, z, false);
    root.add(pole);
    const sock = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.95, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: "#d4652f", side: THREE.DoubleSide, roughness: 0.65 }),
    );
    sock.rotation.z = Math.PI / 2;
    sock.position.set(8.95, 2.25, z);
    root.add(sock);
    socks.push(sock);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.32),
      new THREE.MeshStandardMaterial({ color: z % 80 === 0 ? "#d8c27a" : "#efe6d2", side: THREE.DoubleSide }),
    );
    flag.position.set(8.95, 1.7, z);
    root.add(flag);
    flags.push(flag);
  }

  for (const d of DISTANCES) {
    if (!map.distancesM.includes(d)) continue;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.42),
      new THREE.MeshStandardMaterial({ map: labelTexture(String(d), "#f3ead7", "#1c1914"), roughness: 0.75 }),
    );
    const boardY = groundHeight(-7.3, -d);
    board.position.set(-7.3, boardY + 1.2, -d);
    board.rotation.y = Math.PI / 2.4;
    root.add(board);
    root.add(box(0.08, 1.2, 0.08, timberDark, -7.3, boardY + 0.55, -d, false));
  }

  // Every neighbouring stand carries the same sheet as the owner's club. Some have been shot already.
  const sideWood: THREE.Mesh[] = [];
  const sideBack: THREE.Mesh[] = [];
  const sideFaces: THREE.Mesh[][] = [[], []];
  for (const d of map.distancesM) {
    for (const lane of [-2, -1, 1, 2]) {
      const x = lane * LANE;
      const y = groundHeight(x, -d);
      for (const [w, h, px, py] of standParts(0.42, 0.594)) sideWood.push(box(w, h, 0.045, timberDark, x + px, y + py, -d, false));
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.694), timber);
      back.position.set(x, y + AIM_Y, -d + 0.026);
      sideBack.push(back);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.594), timber);
      // The gap to the backer grows with distance so far sheets do not flicker through it.
      face.position.set(x, y + AIM_Y, -d + 0.034 + d * 0.0002);
      sideFaces[(d / 25 + lane + 4) % 3 < 1 ? 0 : 1].push(face);
    }
  }
  const cardboard = new THREE.MeshStandardMaterial({ map: cardboardTexture(), roughness: 0.95 });
  root.add(mergeStatic(sideWood, timberDark), mergeStatic(sideBack, cardboard));
  sideFaces.forEach((faces, i) => {
    if (faces.length) root.add(mergeStatic(faces, new THREE.MeshStandardMaterial({ map: paperTexture("mishen4", i === 1), roughness: 0.8 })));
  });

  // Earth bank behind the paper. Wings rise beside the lane; the centre stays open so the pasture continues.
  const dirtFace = pbr(dry ? "grass_lawn" : "grass_ground", 1, dry ? "#f2edcb" : "#e6e9d2", 1);
  dirtFace.roughness = 0.94;
  dirtFace.envMapIntensity = 0.04;
  dirtFace.metalness = 0;
  dirtFace.normalMap = null;
  dirtFace.roughnessMap = null;
  dirtFace.vertexColors = true;
  const berm = new THREE.Mesh(bermGeometry(), dirtFace);
  berm.position.set(0, 0, -140);
  berm.receiveShadow = true;
  berm.castShadow = false;
  root.add(berm);

  const foliage = new Foliage(root, plantLoader, {
    dry,
    quality,
    lanesX: laneIds.map((lane) => lane * LANE),
    groundHeight,
    bermHeight,
    bermOffsetM: BERM_OFFSET_M,
  });

  const active = new THREE.Group();
  const paperMat = new THREE.MeshBasicMaterial({
    map: paperTexture("mishen4"),
    fog: false,
    alphaTest: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMat);
  paper.position.set(0, AIM_Y, 0.04);
  const boardMat = new THREE.MeshBasicMaterial({ map: cardboardTexture(), color: "#cfcabf", fog: false });
  const backing = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BoxGeometry(1, 1, 0.006), boardMat);
  backing.position.set(0, AIM_Y, 0.027);
  const stand = new THREE.Group();
  const stapleMat = new THREE.MeshBasicMaterial({ color: "#c9ccd0", fog: false });
  active.add(stand, backing, paper);
  root.add(active);

  // Painted plate on two chains under a steel cross bar. The whole hanger swings about the bar.
  const steel = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ color: "#eceae4", roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide, fog: false });
  const hangY = 1.78;
  const hanger = new THREE.Group();
  hanger.position.set(0, hangY, 0);
  const plate = new THREE.Group();
  plate.position.set(0, AIM_Y - hangY, 0.02);
  const chains = new THREE.Group();
  hanger.add(chains, plate);
  const barHalf = 0.42;
  steel.add(
    box(barHalf * 2, 0.05, 0.05, steelMat, 0, hangY, 0),
    box(0.05, hangY + 0.2, 0.05, steelMat, -barHalf, hangY / 2 - 0.1, 0),
    box(0.05, hangY + 0.2, 0.05, steelMat, barHalf, hangY / 2 - 0.1, 0),
    hanger,
  );
  steel.visible = false;
  root.add(steel);
  const buildPlate = (kind: PaperKind) => {
    for (const group of [plate, chains]) {
      for (const child of [...group.children]) {
        if (!(child instanceof THREE.Mesh)) continue;
        group.remove(child);
        child.geometry.dispose();
      }
    }
    const shape = new THREE.Shape();
    if (kind === "ipscSteel") IPSC_OUTLINE.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    else shape.absarc(0, 0, 0.16, 0, Math.PI * 2);
    const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.01, bevelEnabled: false, curveSegments: 32 }), paintMat);
    slab.castShadow = true;
    plate.add(slab);
    const [cx, top] = kind === "ipscSteel" ? [0.1, AIM_Y + 0.19] : [0.09, AIM_Y + 0.12];
    const link = new THREE.TorusGeometry(0.012, 0.0035, 5, 10);
    link.scale(0.75, 1.35, 1);
    const count = Math.ceil((hangY - top) / 0.026);
    for (const side of [-1, 1]) {
      const row = new THREE.InstancedMesh(link, steelMat, count);
      const turn = new THREE.Matrix4();
      for (let i = 0; i < count; i++) {
        turn.makeRotationY((i % 2) * (Math.PI / 2)).setPosition(side * cx, -(i + 0.5) * 0.026, 0.032);
        row.setMatrixAt(i, turn);
      }
      chains.add(row);
    }
  };
  buildPlate("steel");

  const fill = new THREE.PointLight("#fff6e4", 1.4, 8, 1.6);
  fill.position.set(0.4, 1.8, -98);
  root.add(fill);

  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(36 * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: "#cbb892", size: 0.045, transparent: true, opacity: 0 }),
  );
  root.add(dust);

  // Distance haze comes from scene fog. A standing haze card read as a white cone on the horizon.
  const haze: THREE.Mesh | null = null;

  let swungAt = -1;
  let clock = 0;
  let swingSize = 0;
  let twist = 0;
  let dustLife = 0;

  const handles: EnvHandles = {
    root,
    active,
    ownBench,
    paper,
    steel,
    plate,
    berm,
    fill,
    socks,
    flags,
    dust,
    haze,
    setPaper(kind, w, h) {
      if (isSteel(kind)) {
        buildPlate(kind);
        return;
      }
      const material = paper.material as THREE.MeshBasicMaterial;
      material.map?.dispose();
      material.map = paperTexture(kind);
      material.needsUpdate = true;
      paper.scale.set(w, h, 1);
      backing.scale.set(w + 0.1, h + 0.1, 1);
      // A round face hangs on boards. A sheet is stapled to cardboard.
      backing.material = kind === "bull" ? timber : boardMat;
      for (const child of [...stand.children]) {
        stand.remove(child);
        (child as THREE.Mesh).geometry.dispose();
      }
      for (const [pw, ph, px, py] of standParts(w, h)) stand.add(box(pw, ph, 0.045, timberDark, px, py, 0));
      if (kind !== "bull") {
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            const staple = box(0.012, 0.0018, 0.002, stapleMat, sx * (w / 2 - 0.014), AIM_Y + sy * (h / 2 - 0.007), 0.042, false);
            staple.rotation.z = sx * sy * 0.5;
            stand.add(staple);
          }
        }
      }
    },
    setDistance(distanceM, steelOn) {
      const groundY = groundHeight(0, -distanceM);
      active.position.set(0, groundY, -distanceM);
      steel.position.set(0, groundY, -distanceM);
      active.visible = !steelOn;
      steel.visible = steelOn;
      // Backstop sits just behind the paper so the glass reads a grassy berm, not a far wall.
      const bankZ = -distanceM - BERM_OFFSET_M;
      const bankY = groundHeight(0, bankZ);
      berm.position.set(0, bankY, bankZ);
      foliage.setDistance(distanceM);
      fill.position.set(0.3, groundY + 1.9, -distanceM + 1.6);
    },
    tick(time, windMps, windClock, gust) {
      const ang = ((windClock % 12) / 12) * Math.PI * 2;
      const lean = Math.min(1.15, windMps * 0.16 + Math.sin(time * 1.7) * gust * 0.12);
      for (const sock of socks) {
        sock.rotation.y = ang;
        sock.rotation.z = Math.PI / 2 - lean;
      }
      for (const flag of flags) {
        flag.rotation.y = ang * 0.4;
        flag.rotation.z = -lean * 0.7 + Math.sin(time * 3 + flag.position.z) * 0.05 * Math.max(windMps, 0.4);
      }
      foliage.tick(time, windMps, windClock, gust);
      clock = time;
      if (swungAt >= 0) {
        const t = time - swungAt;
        // Pendulum of the chain length. It is pushed away from the shooter first and settles in a few seconds.
        hanger.rotation.x = t < 7 ? swingSize * Math.exp(-t * 0.6) * Math.sin(t * 4.1) : 0;
        plate.rotation.y = t < 7 ? twist * Math.exp(-t * 0.5) * Math.sin(t * 7) : 0;
        if (t >= 7) swungAt = -1;
      }
      if (dustLife > 0) {
        dustLife -= 0.04;
        (dust.material as THREE.PointsMaterial).opacity = Math.max(0, dustLife);
        dust.position.y += 0.004;
      }
    },
    hit(steelHit, xM, yM) {
      const dist = -active.position.z;
      const groundY = active.position.y;
      let at = new THREE.Vector3(xM, groundY + AIM_Y + yM, -dist + 0.2);
      const past = !steelHit && Math.hypot(xM, yM) > 0.5;
      if (past) {
        // A wide miss flies on until it meets dirt. Follow the straight line; the extra drop is small here.
        const eye = new THREE.Vector3(0, 1.34, 0);
        const dir = at.clone().sub(eye).divideScalar(dist);
        for (let along = Math.min(20, dist); along < dist + 900; along += 0.5) {
          at = eye.clone().addScaledVector(dir, along);
          const bank = bermHeight(at.x - berm.position.x, at.z - berm.position.z);
          if (at.y <= Math.max(groundHeight(at.x, at.z), berm.position.y + bank)) break;
        }
      }
      dust.position.copy(at);
      // The puff has to be visible at the far end of the glass.
      const puff = past ? Math.max(1.4, dist / 60) : 0.25;
      (dust.material as THREE.PointsMaterial).size = puff * 0.18;
      const arr = dust.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < 36; i++) {
        arr.setXYZ(i, (Math.random() - 0.5) * puff, Math.random() * puff * 0.8, (Math.random() - 0.5) * puff * 0.4);
      }
      arr.needsUpdate = true;
      dustLife = 1;
      (dust.material as THREE.PointsMaterial).opacity = 0.85;
      if (steelHit) {
        swungAt = clock;
        // Hits low on the plate have more leverage about the bar.
        swingSize = 0.16 + Math.max(0, hangY - AIM_Y - yM) * 0.22;
        twist = xM * 2.4;
      }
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
      uvs.push(((x - xCenter) / width + 0.5) * (width / 3.6), (z - z0) / 14 + Math.sin(z * 0.31) * 0.05);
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
  // It lies 3 cm over the ground, too close for the shadow map to tell them apart. It would only show stripes.
  return new THREE.Mesh(geo, material);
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
