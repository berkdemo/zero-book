import * as THREE from "three";
import type { RangeMap } from "../data/maps";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import {
  labelTexture,
  paperTexture,
  roofTexture,
  skyTexture,
  type PaperKind,
} from "./textures";

export interface EnvHandles {
  root: THREE.Group;
  active: THREE.Group;
  paper: THREE.Mesh;
  steel: THREE.Group;
  berm: THREE.Mesh;
  fill: THREE.PointLight;
  socks: THREE.Object3D[];
  flags: THREE.Object3D[];
  blades: THREE.InstancedMesh;
  dust: THREE.Points;
  haze: THREE.Mesh | null;
  setPaper: (kind: PaperKind, w: number, h: number) => void;
  setDistance: (distanceM: number, steel: boolean) => void;
  tick: (time: number, windMps: number, windClock: number, gust: number) => void;
  hit: (steel: boolean, xM: number, yM: number) => void;
}

const LANE = 3.2;
const DISTANCES = [25, 50, 100, 200, 300, 400, 600, 800, 1000, 1200, 1500, 1800, 2000];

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
  return Math.max(0, lane + bank + shoulder + hills + ridge + swell + skyline + horizon + farRidge + meadow + pasture + nearRoll);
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

export function buildRange(map: RangeMap): EnvHandles {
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
  const groundMat = pbr(dry ? "grass_lawn" : "grass_ground", groundW / tileM, dry ? "#ffffff" : "#ffffff", groundD / tileM);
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
    const dirt = pbr("dry_ground_rocks", 1, dry ? "#cbb892" : "#ffffff", 1);
    dirt.normalMap = null;
    dirt.roughnessMap = null;
    dirt.envMapIntensity = 0.2;
    // Drape the path on the rolls. A flat strip sat under the corridor and vanished.
    root.add(drapedStrip(dry ? 1.45 : 1.15, -laneLen + 20, 18, lane * LANE, dirt));
  }
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(20, 6.2), pbr("gravel_concrete_03", 8, "#d5d0c6", 3));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.02, 1.4);
  pad.receiveShadow = true;
  root.add(pad);

  const timber = pbr("wood_planks", 1.4, "#c4a574");
  const timberDark = pbr("wood_planks", 1.4, "#6e5336");
  const steelMat = new THREE.MeshStandardMaterial({ color: "#6d675e", roughness: 0.45, metalness: 0.55 });

  // Side fences, not a mountain wall.
  const fenceEnd = dry ? farM + 30 : 330;
  for (const side of [-1, 1]) {
    const step = dry ? 12 : 4;
    const fx = side * 16.4;
    let prevZ = 4;
    let prevY = groundHeight(fx, prevZ);
    root.add(box(0.1, 1.15, 0.1, timberDark, fx, prevY + 0.58, prevZ, false));
    for (let z = 4 - step; z >= -fenceEnd - 0.01; z -= step) {
      const y = groundHeight(fx, z);
      root.add(box(0.1, 1.15, 0.1, timberDark, fx, y + 0.58, z, false));
      const dz = prevZ - z;
      const dy = prevY - y;
      const len = Math.hypot(dz, dy);
      for (const lift of [0.45, 0.95]) {
        const rail = box(0.045, 0.045, len, timber, fx, (prevY + y) / 2 + lift, (prevZ + z) / 2, false);
        // Box depth runs toward -Z. Tip it so the downrange end follows the slope.
        rail.rotation.x = Math.atan2(dy, dz);
        root.add(rail);
      }
      prevZ = z;
      prevY = y;
    }
  }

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

  for (let lane = -2; lane <= 2; lane++) {
    const x = lane * LANE;
    // Lane 3 is long enough for the carbine, bipod, and rear bag to rest on the boards.
    const depth = lane === 0 ? 1.55 : 0.72;
    const benchZ = lane === 0 ? 0.42 : 0.85;
    root.add(box(1.7, 0.08, depth, timber, x, 0.78, benchZ));
    const legZ0 = benchZ - depth / 2 + 0.1;
    const legZ1 = benchZ + depth / 2 - 0.1;
    root.add(box(0.08, 0.74, 0.08, timberDark, x - 0.72, 0.37, legZ0));
    root.add(box(0.08, 0.74, 0.08, timberDark, x + 0.72, 0.37, legZ0));
    root.add(box(0.08, 0.74, 0.08, timberDark, x - 0.72, 0.37, legZ1));
    root.add(box(0.08, 0.74, 0.08, timberDark, x + 0.72, 0.37, legZ1));
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.18),
      new THREE.MeshStandardMaterial({ map: labelTexture(String(lane + 3), "#efe4cc", "#1c1914", 128, 80), roughness: 0.7 }),
    );
    plate.position.set(x, 0.62, legZ0 - 0.02);
    root.add(plate);
  }

  // Bench kit on lane 3.
  const bagMap = photo("hessian_230_diff.jpg", 1.6, true);
  const bagNor = photo("hessian_230_nor_gl.jpg", 1.6, false);
  const bagRough = photo("hessian_230_rough.jpg", 1.6, false);
  const bag = new THREE.MeshStandardMaterial({ map: bagMap, normalMap: bagNor, roughnessMap: bagRough, color: "#cbb892", roughness: 0.92, metalness: 0 });
  const bagDark = new THREE.MeshStandardMaterial({ map: bagMap, normalMap: bagNor, roughnessMap: bagRough, color: "#b39a72", roughness: 0.94, metalness: 0 });
  const sandbag = (material: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.rotation.y = x * 0.8;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  // Bags sit on the far side of the bench so the left camera keeps the bipod and suppressor clear.
  sandbag(bag, 0.42, 0.875, 0.48, 0.16, 0.052, 0.11);
  sandbag(bagDark, 0.58, 0.872, 0.62, 0.14, 0.048, 0.1);
  sandbag(bag, 0.28, 0.868, 0.7, 0.13, 0.046, 0.095);
  const can = new THREE.MeshStandardMaterial({ color: "#3d4634", roughness: 0.42, metalness: 0.4 });
  const canLid = new THREE.MeshStandardMaterial({ color: "#2b3228", roughness: 0.36, metalness: 0.48 });
  // Far side of the bench from the left camera so the can does not hide the bipod.
  root.add(box(0.28, 0.15, 0.17, can, 0.64, 0.895, 0.78));
  root.add(box(0.29, 0.022, 0.18, canLid, 0.64, 0.98, 0.78));
  root.add(box(0.07, 0.018, 0.028, canLid, 0.64, 1.0, 0.78));
  // Spotting scope on a tripod, just off the shooting elbow.
  root.add(box(0.03, 1.05, 0.03, steelMat, 1.55, 0.55, 0.15, false));
  root.add(box(0.03, 0.7, 0.03, steelMat, 1.68, 0.38, 0.38, false));
  root.add(box(0.03, 0.7, 0.03, steelMat, 1.42, 0.38, 0.38, false));
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 10), steelMat);
  spot.rotation.x = Math.PI / 2;
  spot.position.set(1.55, 1.12, 0.02);
  spot.castShadow = true;
  root.add(spot);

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

  // Side-lane frames so the club looks used. The ranch keeps the centre lane open.
  if (!dry) {
    for (const d of map.distancesM) {
      for (const lane of [-2, -1, 1, 2]) {
        root.add(frameAt(lane * LANE, d, timber, timberDark, d >= 200 && lane % 2 === 0));
      }
    }
  }

  // Earth bank behind the paper. Wings rise beside the lane; the centre stays open so the pasture continues.
  const dirtFace = pbr("grass_lawn", 2.2, dry ? "#c5d4a0" : "#d5e2b0", 2.2);
  dirtFace.roughness = 0.94;
  dirtFace.envMapIntensity = 0.02;
  dirtFace.metalness = 0;
  dirtFace.normalMap = null;
  dirtFace.roughnessMap = null;
  dirtFace.vertexColors = true;
  const berm = new THREE.Mesh(bermGeometry(), dirtFace);
  berm.position.set(0, 0, -140);
  berm.receiveShadow = true;
  berm.castShadow = false;
  root.add(berm);
  const bermCover = new THREE.Group();
  bermCover.name = "berm-cover";
  root.add(bermCover);
  const sightCover = new THREE.Group();
  sightCover.name = "sight-cover";
  root.add(sightCover);

  const active = new THREE.Group();
  const paperMat = new THREE.MeshBasicMaterial({
    map: paperTexture("grid"),
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMat);
  paper.position.set(0, 1.2, 0.03);
  const backingMat = timberDark.clone();
  backingMat.fog = false;
  const backing = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), backingMat);
  backing.position.set(0, 1.2, 0.01);
  const postL = box(0.07, 1.7, 0.07, timberDark, -0.42, 0.85, 0);
  const postR = box(0.07, 1.7, 0.07, timberDark, 0.42, 0.85, 0);
  const rail = box(0.95, 0.06, 0.06, timber, 0, 1.7, 0);
  active.add(postL, postR, rail, backing, paper);
  root.add(active);

  const steel = new THREE.Group();
  const gong = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), new THREE.MeshStandardMaterial({
    map: paperTexture("steel"),
    roughness: 0.4,
    metalness: 0.65,
    side: THREE.DoubleSide,
    fog: false,
  }));
  gong.position.set(0, 1.15, 0.04);
  const hanger = box(0.03, 0.28, 0.03, steelMat, 0, 1.42, 0.02, false);
  const standL = box(0.05, 1.35, 0.05, steelMat, -0.28, 0.68, 0);
  const standR = box(0.05, 1.35, 0.05, steelMat, 0.28, 0.68, 0);
  steel.add(standL, standR, hanger, gong);
  steel.visible = false;
  root.add(steel);

  const fill = new THREE.PointLight("#fff6e4", 1.4, 8, 1.6);
  fill.position.set(0.4, 1.8, -98);
  root.add(fill);

  const bladeGeo = new THREE.PlaneGeometry(0.04, 0.28);
  bladeGeo.translate(0, 0.14, 0);
  const blades = new THREE.InstancedMesh(
    bladeGeo,
    new THREE.MeshStandardMaterial({ color: dry ? "#c2b06a" : "#5d7040", side: THREE.DoubleSide, roughness: 0.9 }),
    280,
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 280; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    dummy.position.set(side * (1.3 + (i % 7) * 0.35), 0, -2 - (i % 70) * 1.6);
    dummy.rotation.y = (i % 5) * 0.4;
    dummy.scale.setScalar(0.7 + (i % 5) * 0.12);
    dummy.updateMatrix();
    blades.setMatrixAt(i, dummy.matrix);
  }
  blades.instanceMatrix.needsUpdate = true;
  blades.castShadow = false;
  blades.visible = false;
  root.add(blades);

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

  let swing = 0;
  let dustLife = 0;

  const handles: EnvHandles = {
    root,
    active,
    paper,
    steel,
    berm,
    fill,
    socks,
    flags,
    blades,
    dust,
    haze,
    setPaper(kind, w, h) {
      const material = paper.material as THREE.MeshBasicMaterial;
      material.map?.dispose();
      material.map = paperTexture(kind);
      material.needsUpdate = true;
      paper.scale.set(w, h, 1);
      backing.scale.set(w + 0.08, h + 0.08, 1);
      paper.position.y = 1.2;
      backing.position.y = 1.2;
      const half = w / 2 + 0.06;
      const top = 1.2 + h / 2 + 0.06;
      const bottom = 1.2 - h / 2 - 0.28;
      const standH = top - bottom;
      postL.position.set(-half, (top + bottom) / 2, 0);
      postR.position.set(half, (top + bottom) / 2, 0);
      postL.scale.y = standH / 1.7;
      postR.scale.y = standH / 1.7;
      rail.scale.x = (half * 2) / 0.95;
      rail.position.y = top;
    },
    setDistance(distanceM, steelOn) {
      const groundY = groundHeight(0, -distanceM);
      active.position.set(0, groundY, -distanceM);
      steel.position.set(0, groundY, -distanceM);
      active.visible = !steelOn;
      steel.visible = steelOn;
      // Backstop sits just behind the paper so the glass reads a grassy berm, not a far wall.
      const bankZ = -distanceM - 16;
      const bankY = groundHeight(0, bankZ);
      berm.position.set(0, bankY, bankZ);
      bermCover.position.set(0, bankY, bankZ);
      sightCover.position.set(0, groundY, -distanceM);
      for (const child of sightCover.children) {
        if (child instanceof THREE.InstancedMesh) continue;
        child.position.y = groundHeight(child.position.x, -distanceM + child.position.z) - groundY;
      }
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
      blades.rotation.z = Math.sin(time * 1.4) * 0.03 * Math.max(0.3, windMps);
      if (swing > 0) {
        swing = Math.max(0, swing - 0.035);
        gong.rotation.x = Math.sin(swing * 18) * swing * 0.8;
      }
      if (dustLife > 0) {
        dustLife -= 0.04;
        (dust.material as THREE.PointsMaterial).opacity = Math.max(0, dustLife);
        dust.position.y += 0.004;
      }
    },
    hit(steelHit, xM, yM) {
      const dist = -active.position.z;
      dust.position.set(xM, 1.15 + yM, -dist + 0.2);
      const arr = dust.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < 36; i++) {
        arr.setXYZ(i, (Math.random() - 0.5) * 0.25, Math.random() * 0.2, (Math.random() - 0.5) * 0.1);
      }
      arr.needsUpdate = true;
      dustLife = 1;
      (dust.material as THREE.PointsMaterial).opacity = 0.85;
      if (steelHit) swing = 1;
    },
  };

  handles.setDistance(100, false);
  return handles;
}

function mapHasCutout(map: THREE.Texture | null): boolean {
  const image = map?.image as { width?: number; height?: number } | undefined;
  if (!map || !image?.width || !image.height) return false;
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  ctx.drawImage(image as CanvasImageSource, 0, 0, 32, 32);
  const data = ctx.getImageData(0, 0, 32, 32).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
}

function prepPlant(material: THREE.Material | THREE.Material[], cutout = false): void {
  const materials = Array.isArray(material) ? material : [material];
  for (const item of materials) {
    item.transparent = false;
    item.depthWrite = true;
    const mapped = item as THREE.MeshStandardMaterial;
    item.side = THREE.DoubleSide;
    if (mapped.map) {
      mapped.map.colorSpace = THREE.SRGBColorSpace;
      mapped.map.anisotropy = 8;
    }
    // JPEG foliage has no alpha. A cutout test on those maps discards the whole plant.
    const cut = cutout || mapHasCutout(mapped.map ?? null);
    item.alphaTest = cut ? 0.28 : 0;
    // Mipmaps average thin blades below the cutout and erase distant grass.
    if (cut) item.alphaToCoverage = true;
    if (cut && mapped.map) {
      mapped.map.generateMipmaps = false;
      mapped.map.minFilter = THREE.LinearFilter;
      mapped.map.needsUpdate = true;
    }
    item.needsUpdate = true;
  }
}

function cutoutTexture(url: string): THREE.Texture {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function firstMesh(source: THREE.Object3D, prefer: RegExp): THREE.Mesh | null {
  const meshes: THREE.Mesh[] = [];
  source.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes.push(child);
  });
  return meshes.find((mesh) => prefer.test(`${mesh.name} ${mesh.parent?.name ?? ""}`)) ?? meshes[0] ?? null;
}

/** Photographic ground cover, scanned plants, and horizon trees. */
export function dressRange(root: THREE.Group, dry: boolean, quality: "low" | "medium" | "high" = "high"): void {
  const draco = new DRACOLoader().setDecoderPath("./range/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const dummy = new THREE.Object3D();

  const grassMesh = (mesh: THREE.Mesh, count: number, tint: string) => {
    mesh.updateWorldMatrix(true, false);
    const geo = mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    const material = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material).clone();
    prepPlant(material, true);
    const tinted = material as THREE.MeshStandardMaterial;
    tinted.color.set(tint);
    tinted.roughness = 0.86;
    tinted.envMapIntensity = 0.35;
    const grass = new THREE.InstancedMesh(geo, material, count);
    grass.castShadow = false;
    grass.receiveShadow = true;
    grass.frustumCulled = false;
    return grass;
  };

  const scatterGrass = (
    mesh: THREE.Mesh,
    count: number,
    scale: number,
    inner: number,
    spread: number,
    depth: number,
    z0 = -2.5,
  ) => {
    const grass = grassMesh(mesh, count, dry ? "#b7c878" : "#d5e4b4");
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const lane = inner + ((i * 0.618) % 1) * spread;
      const x = side * lane + Math.sin(i * 1.7) * 0.28;
      const z = z0 - ((i * 1.37) % depth);
      dummy.position.set(x, groundHeight(x, z), z);
      dummy.rotation.set(0, i * 0.73, 0);
      dummy.scale.setScalar(scale + (i % 5) * 0.12);
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
    root.add(grass);
  };

  loader.load("./__cursor/assets/range/models/grass_medium_01/grass_medium_01_1k.gltf", (gltf) => {
    const tall = firstMesh(gltf.scene, /tall_a_LOD0/);
    const patch = firstMesh(gltf.scene, /large_a_LOD0/);
    const mid = firstMesh(gltf.scene, /mid_a_LOD0/);
    const small = firstMesh(gltf.scene, /small_a_LOD0/);
    const tiny = firstMesh(gltf.scene, /tiny_c_LOD0/) ?? firstMesh(gltf.scene, /tiny_a_LOD0/);
    if (!tall) return;
    const carpetCount = quality === "low" ? 280 : quality === "medium" ? 400 : 520;
    const tallCount = quality === "low" ? 140 : quality === "medium" ? 190 : 230;
    const patchCount = quality === "low" ? 24 : quality === "medium" ? 36 : 48;
    // Dense near carpet. Eye-height grass is what makes the lane read as a field.
    if (small) scatterGrass(small, carpetCount, dry ? 2.4 : 2.05, 0.55, dry ? 18 : 14, dry ? 240 : 160, 3.2);
    if (tiny) scatterGrass(tiny, Math.round(carpetCount * 0.85), dry ? 3.1 : 2.6, 0.42, dry ? 16 : 12, dry ? 200 : 140, 2.4);
    // Field cover beside the lane, out past 2000 m, so the long glass is pasture rather than a bare plane.
    scatterGrass(tall, tallCount, dry ? 2.55 : 2.15, 1.15, dry ? 22 : 16, dry ? 2100 : 420, -4);
    if (mid) scatterGrass(mid, Math.round(tallCount * 0.7), dry ? 2.45 : 2.1, 1.5, dry ? 20 : 15, dry ? 1900 : 380, -6);
    if (patch) scatterGrass(patch, patchCount, dry ? 2.7 : 2.25, 2.4, dry ? 24 : 18, dry ? 1600 : 320, -12);
    const verge = quality === "low" ? 80 : quality === "medium" ? 110 : 150;
    // Clumps beside the lane, inside the magnified picture and clear of the paper.
    scatterGrass(tall, verge, dry ? 2.35 : 2.0, 0.62, 1.8, dry ? 2100 : 360, -6);
    if (mid) scatterGrass(mid, Math.round(verge * 0.7), dry ? 2.4 : 2.05, 0.82, 1.9, dry ? 1800 : 320, -8);
    if (small) scatterGrass(small, Math.round(verge * 1.4), dry ? 2.2 : 1.9, 0.5, 2.2, dry ? 420 : 280, -3);
    // Bench and near lane read as a grass field, not a bare texture.
    const carpet = quality === "low" ? 50 : quality === "medium" ? 70 : 90;
    scatterGrass(tall, carpet, dry ? 1.85 : 1.6, 1.2, 16, 110, 2.6);
    if (mid) scatterGrass(mid, Math.round(carpet * 0.7), dry ? 1.95 : 1.7, 1.4, 16, 110, 1.6);
    if (small) scatterGrass(small, carpet * 2, dry ? 2.15 : 1.85, 0.7, 18, 120, 3.4);
    // Near banks and hill shoulders so the slopes are grass, not bare dirt.
    const banks = quality === "low" ? 60 : quality === "medium" ? 90 : 120;
    scatterGrass(tall, banks, dry ? 2.45 : 2.05, 3.2, 16, dry ? 520 : 240, -6);
    if (mid) scatterGrass(mid, Math.round(banks * 0.8), dry ? 2.5 : 2.1, 3.8, 18, dry ? 480 : 220, -10);
    if (patch) scatterGrass(patch, Math.round(banks * 0.35), dry ? 2.6 : 2.15, 4.6, 18, dry ? 420 : 200, -14);
    if (small) scatterGrass(small, banks * 2, dry ? 2.3 : 2.0, 2.6, 20, dry ? 360 : 200, -4);
    const hills = quality === "low" ? 28 : quality === "medium" ? 40 : 56;
    scatterGrass(tall, hills, dry ? 2.2 : 1.9, 16, 34, 520, -6);
    if (patch) scatterGrass(patch, Math.round(hills * 0.45), dry ? 2.4 : 2.05, 20, 36, 540, -14);
    // Slope carpet across the banks the bench camera sees, not only two thin strips beside the lane.
    const slope = quality === "low" ? 90 : quality === "medium" ? 130 : 170;
    const plantSlope = (mesh: THREE.Mesh, count: number, scale: number) => {
      const grass = grassMesh(mesh, count, dry ? "#b7c878" : "#d5e4b4");
      let placed = 0;
      for (let i = 0; i < count * 2 && placed < count; i++) {
        const x = ((i * 0.618) % 1) * 52 - 26;
        const z = 3.5 - ((i * 1.37) % 120);
        if (Math.abs(x) < 1.7) continue;
        dummy.position.set(x, groundHeight(x, z), z);
        dummy.rotation.set(0, i * 0.73, 0);
        dummy.scale.setScalar(scale + (i % 5) * 0.1);
        dummy.updateMatrix();
        grass.setMatrixAt(placed, dummy.matrix);
        placed++;
      }
      grass.count = placed;
      grass.instanceMatrix.needsUpdate = true;
      root.add(grass);
    };
      if (small) plantSlope(small, slope, dry ? 3.15 : 2.6);
    if (mid) plantSlope(mid, Math.round(slope * 0.7), dry ? 3.25 : 2.7);
    plantSlope(tall, Math.round(slope * 0.55), dry ? 3.2 : 2.65);
    // Close carpet on the bank the bench camera looks across.
    const nearBank = quality === "low" ? 110 : 210;
    const plantNear = (mesh: THREE.Mesh, count: number, scale: number) => {
      const grass = grassMesh(mesh, count, dry ? "#b9c97c" : "#d5e4b4");
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const x = side * (2.4 + ((i * 0.618) % 1) * 14);
        const z = 2.2 - ((i * 1.31) % 46);
        dummy.position.set(x, groundHeight(x, z), z);
        dummy.rotation.set(0, i * 0.67, 0);
        dummy.scale.setScalar(scale + (i % 4) * 0.12);
        dummy.updateMatrix();
        grass.setMatrixAt(i, dummy.matrix);
      }
      grass.instanceMatrix.needsUpdate = true;
      root.add(grass);
    };
    if (small) plantNear(small, nearBank, dry ? 3.8 : 3.1);
    if (mid) plantNear(mid, Math.round(nearBank * 0.75), dry ? 3.9 : 3.2);
    plantNear(tall, Math.round(nearBank * 0.6), dry ? 3.85 : 3.15);

    const cover = root.getObjectByName("berm-cover");
    if (cover) {
      const plantBank = (mesh: THREE.Mesh, count: number, scale: number) => {
        const bank = grassMesh(mesh, count, dry ? "#b7c878" : "#d5e4b4");
        for (let i = 0; i < count; i++) {
          const x = ((i * 0.618) % 1) * 36 - 18;
          const z = ((i * 0.37) % 1) * 7.2 - 3.6;
          const crest = bermCrest(x);
          dummy.position.set(x, crest * (1 - Math.abs(z) * 0.08), z);
          dummy.rotation.set(0, i * 0.61, 0);
          dummy.scale.setScalar(scale + (i % 4) * 0.08);
          dummy.updateMatrix();
          bank.setMatrixAt(i, dummy.matrix);
        }
        bank.instanceMatrix.needsUpdate = true;
        cover.add(bank);
      };
      plantBank(tall, quality === "low" ? 48 : 80, dry ? 2.3 : 1.9);
      if (mid) plantBank(mid, quality === "low" ? 32 : 52, dry ? 2.4 : 2.0);
    }

    // Grass that travels with the target, so every distance has blades beside the paper.
    const sight = root.getObjectByName("sight-cover");
    if (sight) {
      const plantSight = (mesh: THREE.Mesh, count: number, scale: number) => {
        const grass = grassMesh(mesh, count, dry ? "#c2d086" : "#d5e4b4");
        for (let i = 0; i < count; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const x = side * (0.58 + ((i * 0.618) % 1) * 1.35);
          const z = 3.2 - ((i * 1.17) % 16);
          const y = groundHeight(x, sight.position.z + z) - sight.position.y;
          dummy.position.set(x, y + 0.01, z);
          dummy.rotation.set(0, i * 0.83, 0);
          dummy.scale.setScalar(scale + (i % 4) * 0.1);
          dummy.updateMatrix();
          grass.setMatrixAt(i, dummy.matrix);
        }
        grass.instanceMatrix.needsUpdate = true;
        sight.add(grass);
      };
      plantSight(tall, quality === "low" ? 24 : 40, dry ? 2.45 : 2.05);
      if (mid) plantSight(mid, quality === "low" ? 16 : 28, dry ? 2.5 : 2.1);
      if (small) plantSight(small, quality === "low" ? 28 : 48, dry ? 2.2 : 1.9);
      // Pasture behind the backstop, so the glass sees grass instead of a bare band.
      const plantField = (mesh: THREE.Mesh, count: number, scale: number) => {
        const grass = grassMesh(mesh, count, dry ? "#b7c878" : "#d5e4b4");
        for (let i = 0; i < count; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const x = side * (0.85 + ((i * 0.618) % 1) * 2.8);
          const z = -6 - ((i * 1.31) % 74);
          const y = groundHeight(x, sight.position.z + z) - sight.position.y;
          dummy.position.set(x, y + 0.02, z);
          dummy.rotation.set(0, i * 0.77, 0);
          dummy.scale.setScalar(scale + (i % 5) * 0.1);
          dummy.updateMatrix();
          grass.setMatrixAt(i, dummy.matrix);
        }
        grass.instanceMatrix.needsUpdate = true;
        sight.add(grass);
      };
      plantField(tall, quality === "low" ? 32 : 56, dry ? 2.35 : 2.0);
      if (mid) plantField(mid, quality === "low" ? 20 : 36, dry ? 2.4 : 2.05);
      if (small) plantField(small, quality === "low" ? 36 : 64, dry ? 2.15 : 1.85);
      // Bare ground behind the paper mips into a pale band. Cover that lane with grass.
      const plantLane = (mesh: THREE.Mesh, count: number, scale: number) => {
        const grass = grassMesh(mesh, count, dry ? "#b0c274" : "#d5e4b4");
        for (let i = 0; i < count; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const x = side * (0.82 + ((i * 0.618) % 1) * 1.7);
          const z = -3.2 - ((i * 1.19) % 82);
          const y = groundHeight(x, sight.position.z + z) - sight.position.y;
          dummy.position.set(x, y + 0.015, z);
          dummy.rotation.set(0, i * 0.69, 0);
          dummy.scale.setScalar(scale + (i % 5) * 0.08);
          dummy.updateMatrix();
          grass.setMatrixAt(i, dummy.matrix);
        }
        grass.instanceMatrix.needsUpdate = true;
        sight.add(grass);
      };
      plantLane(tall, quality === "low" ? 56 : 100, dry ? 2.55 : 1.9);
      if (mid) plantLane(mid, quality === "low" ? 36 : 70, dry ? 2.6 : 1.95);
      if (small) plantLane(small, quality === "low" ? 48 : 90, dry ? 2.35 : 1.75);
    }
  });

  loader.load("./__cursor/assets/range/models/grass_medium_02/grass_medium_02_1k.gltf", (gltf) => {
    const clump = firstMesh(gltf.scene, /grass_medium_02_c/) ?? firstMesh(gltf.scene, /grass_medium_02/);
    const wide = firstMesh(gltf.scene, /grass_medium_02_e/) ?? clump;
    if (!clump) return;
    const count = quality === "low" ? 50 : quality === "medium" ? 70 : 90;
    scatterGrass(clump, count, dry ? 2.8 : 2.3, 0.95, dry ? 16 : 12, dry ? 280 : 180, 2.2);
    if (wide) scatterGrass(wide, Math.round(count * 0.6), dry ? 2.6 : 2.15, 1.3, dry ? 18 : 14, dry ? 420 : 220, -2);
    const sight = root.getObjectByName("sight-cover");
    if (sight && wide) {
      const grass = grassMesh(wide, quality === "low" ? 20 : 36, dry ? "#b7c878" : "#d5e4b4");
      for (let i = 0; i < grass.count; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (0.9 + ((i * 0.618) % 1) * 1.5);
        const z = 2.4 - ((i * 1.21) % 28);
        const y = groundHeight(x, sight.position.z + z) - sight.position.y;
        dummy.position.set(x, y + 0.01, z);
        dummy.rotation.set(0, i * 0.71, 0);
        dummy.scale.setScalar((dry ? 2.7 : 2.2) + (i % 4) * 0.1);
        dummy.updateMatrix();
        grass.setMatrixAt(i, dummy.matrix);
      }
      grass.instanceMatrix.needsUpdate = true;
      sight.add(grass);
    }
  });

  loader.load("./__cursor/assets/range/models/grass_bermuda_01/grass_bermuda_01_1k.gltf", (gltf) => {
    const tuft = firstMesh(gltf.scene, /medium_c/) ?? firstMesh(gltf.scene, /medium_a/);
    const low = firstMesh(gltf.scene, /small_c/) ?? firstMesh(gltf.scene, /small_a/);
    if (!tuft) return;
    const count = quality === "low" ? 50 : quality === "medium" ? 70 : 90;
    scatterGrass(tuft, count, dry ? 3.4 : 2.8, 0.88, dry ? 14 : 11, dry ? 220 : 150, 3.0);
    if (low) scatterGrass(low, Math.round(count * 0.7), dry ? 3.8 : 3.1, 0.8, dry ? 12 : 10, dry ? 160 : 120, 2.6);
    // Carpet the bank the bench camera looks across.
    const bank = grassMesh(tuft, quality === "low" ? 40 : 70, dry ? "#b9c97c" : "#d5e4b4");
    for (let i = 0; i < bank.count; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side * (2.2 + ((i * 0.618) % 1) * 16);
      const z = 2.4 - ((i * 1.27) % 54);
      dummy.position.set(x, groundHeight(x, z), z);
      dummy.rotation.set(0, i * 0.63, 0);
      dummy.scale.setScalar((dry ? 3.6 : 3.0) + (i % 4) * 0.12);
      dummy.updateMatrix();
      bank.setMatrixAt(i, dummy.matrix);
    }
    bank.instanceMatrix.needsUpdate = true;
    root.add(bank);
  });

  const leafMap = cutoutTexture("./__cursor/assets/range/models/tree_small_02/textures/tree_small_02_leaves_diff_1k.png");
  const pineMap = cutoutTexture("./__cursor/assets/range/models/pine_sapling_small/textures/pine_sapling_small_twig_diff_1k.png");

  const place = (
    url: string,
    spots: Array<[number, number, number, number]>,
    swap?: { match: RegExp; map: THREE.Texture },
  ) => {
    if (!spots.length) return;
    loader.load(url, (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = [];
      gltf.scene.traverse((child) => {
        if (child instanceof THREE.Mesh) meshes.push(child);
      });
      for (const mesh of meshes) {
        const geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        const source = mesh.material;
        const cloned = Array.isArray(source) ? source.map((item) => item.clone()) : source.clone();
        const materials = Array.isArray(cloned) ? cloned : [cloned];
        for (const item of materials) {
          const named = `${item.name} ${mesh.name}`;
          if (swap && swap.match.test(named)) {
            const mapped = item as THREE.MeshStandardMaterial;
            mapped.map = swap.map;
            prepPlant(item, true);
          } else {
            prepPlant(item);
          }
        }
        const inst = new THREE.InstancedMesh(geo, cloned, spots.length);
        // Software GL drops the context when every horizon tree writes the shadow map.
        inst.castShadow = false;
        inst.receiveShadow = true;
        inst.frustumCulled = false;
        spots.forEach(([x, z, scale, rot], i) => {
          dummy.position.set(x, groundHeight(x, z), z);
          dummy.rotation.set(0, rot, 0);
          dummy.scale.setScalar(scale);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        root.add(inst);
      }
    });
  };

  const shrubs: Array<[number, number, number, number]> = [];
  const trees: Array<[number, number, number, number]> = [];
  const pines: Array<[number, number, number, number]> = [];
  const bushD: Array<[number, number, number, number]> = [];
  const bushF: Array<[number, number, number, number]> = [];
  const bushG: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    shrubs.push([side * (6.2 + (i % 4) * 1.7), -8 - i * 12, 1.8 + (i % 3) * 0.25, i * 0.7]);
  }
  const farTrees: Array<[number, number, number, number]> = [];
  const treeCount = quality === "low" ? 4 : quality === "medium" ? 6 : 6;
  for (let i = 0; i < treeCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (14.5 + (i % 4) * 4.4);
    const z = -28 - i * (dry ? 20 : 16);
    trees.push([x, z, 1.22 + (i % 4) * 0.08, i * 0.8]);
    if (i < 8) pines.push([side * (20 + (i % 4) * 5.2), -80 - i * 34, 3.2 + (i % 3) * 0.3, i * 1.1]);
  }
  // Bushy searsia stands make the horizon a treeline instead of a few bare saplings.
  const stand = quality === "low" ? 6 : quality === "medium" ? 8 : 10;
  for (let i = 0; i < stand; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.4 + (i % 4) * 1.7);
    const z = -22 - i * 18;
    bushD.push([x, z, 2.35 + (i % 4) * 0.18, i * 0.9]);
    bushF.push([side * (4.6 + (i % 3) * 1.2), z - 8, 2.55 + (i % 3) * 0.2, i * 1.3]);
    bushG.push([side * (7.2 + (i % 3) * 1.4), z - 12, 2.7 + (i % 3) * 0.15, i * 0.6]);
  }
  // Treeline on the flanks and the far ridge, clear of the bullet path.
  for (const z of [-160, -280, -460, -720, -1100, -1600, -2200]) {
    farTrees.push([-13.2, z, 1.28, 0.4]);
    farTrees.push([13.8, z - 14, 1.32, 1.2]);
    bushD.push([-11.4, z - 8, 2.7, 0.5]);
    bushD.push([12.2, z - 20, 2.8, 1.4]);
    bushF.push([-16.4, z - 16, 3.0, 0.8]);
    pines.push([-22, z - 18, 3.8, 0.7]);
    pines.push([22.4, z - 8, 3.9, 1.6]);
  }
  // Horizon belt so the bench and the glass both see trees, not a bare skyline.
  for (let i = 0; i < 28; i++) {
    const x = -92 + i * 6.8;
    if (Math.abs(x) < 8) continue;
    const z = -120 - (i % 7) * 12;
    bushG.push([x, z, 3.7 + (i % 3) * 0.28, i * 0.45]);
    bushF.push([x + 3.0, z - 9, 3.55 + (i % 3) * 0.22, i * 0.7]);
    if (i % 2 === 0) farTrees.push([x * 0.94, z - 16, 1.62, i * 0.3]);
    if (i % 3 === 0) pines.push([x * 1.06, z - 26, 4.8, i * 0.5]);
  }
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    bushD.push([side * (9.5 + (i % 4) * 3.4), -70 - i * 11, 2.8 + (i % 3) * 0.2, i * 0.55]);
  }
  // Near hill copses so the bench view is a ranch slope with trees, not a bare bank.
  for (const [x, z, scale] of [
    [-12, -26, 2.6],
    [-18, -40, 2.9],
    [-15, -54, 2.7],
    [-24, -68, 3.1],
    [13, -30, 2.7],
    [19, -46, 3.0],
    [16, -62, 2.8],
    [26, -78, 3.2],
    [-28, -92, 3.1],
    [30, -108, 3.2],
  ] as Array<[number, number, number]>) {
    bushF.push([x, z, scale, x * 0.15]);
    bushG.push([x + Math.sign(x) * 3.4, z - 7, scale + 0.15, x * 0.2]);
  }
  // Bushes on the slope the bench camera actually sees.
  for (const [x, z, scale] of [
    [5.6, -10, 2.7],
    [8.4, -18, 3.0],
    [6.8, -28, 2.85],
    [10.6, -38, 3.15],
    [7.6, -50, 2.95],
    [12.2, -22, 3.05],
    [-7.2, -16, 2.8],
    [-10.4, -30, 3.0],
  ] as Array<[number, number, number]>) {
    bushG.push([x, z, scale, x * 0.18]);
  }
  for (const z of [-520, -860, -1240, -1680, -2100]) {
    bushD.push([-8.8, z, 2.7, 0.5]);
    bushD.push([9.2, z - 24, 2.8, 1.3]);
    pines.push([-18.6, z, 3.8, 0.5]);
    pines.push([19.0, z - 24, 4.0, 1.3]);
  }
  for (let i = 0; i < 10; i++) {
    const x = -54 + i * 12;
    if (Math.abs(x) < 8) continue;
    bushD.push([x, -340 - (i % 4) * 22, 2.4 + (i % 3) * 0.15, i * 0.5]);
    farTrees.push([x * 0.85, -300 - (i % 4) * 18, 1.12 + (i % 3) * 0.06, i * 0.5]);
  }
  // Treeline the 100 m glass can see, set off the paper so the lane stays open.
  for (const [x, z, scale] of [
    [-4.6, -280, 1.12],
    [4.9, -304, 1.16],
    [-6.2, -360, 1.24],
    [6.5, -392, 1.28],
    [-8.0, -460, 1.36],
    [8.4, -498, 1.4],
    [-3.8, -250, 1.02],
    [4.1, -268, 1.04],
    [-10.4, -560, 1.48],
    [10.8, -600, 1.5],
  ] as Array<[number, number, number]>) {
    farTrees.push([x, z, scale, x * 0.2]);
    bushF.push([x + Math.sign(x) * 1.4, z - 10, 2.35, x * 0.3]);
  }
  // Horizon belt inside the 100 m glass, above the far grass.
  for (let i = 0; i < 16; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (3.6 + (i % 5) * 1.15);
    const z = -210 - i * 14;
    farTrees.push([x, z, 1.28 + (i % 3) * 0.1, i * 0.55]);
    bushG.push([x + side * 0.8, z - 8, 2.45 + (i % 3) * 0.14, i * 0.4]);
  }
  // Near hill trees so the bench view is a ranch slope, not a bare bank.
  for (const [x, z, scale] of [
    [-16, -18, 2.3],
    [-22, -36, 2.5],
    [-18, -58, 2.2],
    [-28, -82, 2.6],
    [17, -24, 2.35],
    [24, -48, 2.55],
    [19, -74, 2.25],
    [30, -100, 2.7],
    [-34, -128, 2.65],
    [36, -148, 2.6],
  ] as Array<[number, number, number]>) {
    bushD.push([x, z, scale, x * 0.2]);
  }
  place("./__cursor/assets/range/models/shrub_01/shrub_01_1k.gltf", shrubs);
  place(
    "./__cursor/assets/range/models/shrub_03/shrub_03_1k.gltf",
    shrubs.map(([x, z, , r], i) => [x * 0.92, z - 3, 2.4 + (i % 3) * 0.2, r + 0.4]),
  );
  place("./__cursor/assets/range/models/rock_07/rock_07_1k.gltf", [
    [-9.5, -14, 2.4, 0.4],
    [10.2, -22, 2.1, 1.7],
    [-12.4, -60, 2.8, 2.4],
    [13.1, -88, 2.6, 0.9],
    [-20, -150, 3.2, 0.3],
    [22, -210, 3.4, 1.4],
    [-16, -420, 3.0, 0.8],
    [18, -860, 3.3, 1.9],
  ]);
  place("./__cursor/assets/range/models/tree_small_02.glb", trees, { match: /leaf/i, map: leafMap });
  place("./__cursor/assets/range/models/tree_small_02_far.glb", farTrees, { match: /leaf/i, map: leafMap });
  place("./__cursor/assets/range/models/pine_sapling_small.glb", pines, { match: /twig/i, map: pineMap });
  place("./__cursor/assets/range/models/searsia_d.glb", bushD, { match: /leaf|twig/i, map: cutoutTexture("./__cursor/assets/range/models/searsia_lucida/textures/searsia_lucida_diff_1k.png") });
  place("./__cursor/assets/range/models/searsia_f.glb", bushF, { match: /leaf|twig/i, map: cutoutTexture("./__cursor/assets/range/models/searsia_lucida/textures/searsia_lucida_diff_1k.png") });
  place("./__cursor/assets/range/models/searsia_g.glb", bushG, { match: /leaf|twig/i, map: cutoutTexture("./__cursor/assets/range/models/searsia_lucida/textures/searsia_lucida_diff_1k.png") });

  // Trees and shrubs that follow the target and stay inside the magnified glass.
  const sight = root.getObjectByName("sight-cover");
  if (sight) {
    const plantSight = (
      url: string,
      spots: Array<[number, number, number, number]>,
      swap?: { match: RegExp; map: THREE.Texture },
    ) => {
      loader.load(url, (gltf) => {
        for (const [x, z, scale, rot] of spots) {
          const node = gltf.scene.clone(true);
          node.position.set(x, 0, z);
          node.rotation.set(0, rot, 0);
          node.scale.setScalar(scale);
          node.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;
            child.castShadow = false;
            child.receiveShadow = true;
            const source = child.material;
            const cloned = Array.isArray(source) ? source.map((item) => item.clone()) : source.clone();
            child.material = cloned;
            const materials = Array.isArray(cloned) ? cloned : [cloned];
            for (const item of materials) {
              const named = `${item.name} ${child.name}`;
              if (swap && swap.match.test(named)) {
                const mapped = item as THREE.MeshStandardMaterial;
                mapped.map = swap.map;
                prepPlant(item, true);
              } else {
                prepPlant(item);
              }
            }
          });
          sight.add(node);
        }
      });
    };
    // Flank trees sit at the edge of the glass. The lane behind the paper stays open.
    plantSight(
      "./__cursor/assets/range/models/tree_small_02.glb",
      [
        [-2.85, -62, 0.52, 0.4],
        [2.95, -78, 0.54, 1.3],
        [-3.55, -118, 0.64, 2.1],
        [3.7, -142, 0.66, 0.8],
        [-4.6, -188, 0.78, 1.6],
        [4.8, -214, 0.8, 0.5],
        [-6.1, -280, 0.92, 1.1],
        [6.4, -312, 0.94, 0.7],
      ],
      { match: /leaf/i, map: leafMap },
    );
    plantSight("./__cursor/assets/range/models/shrub_01/shrub_01_1k.gltf", [
      [-2.35, -36, 0.95, 0.3],
      [2.45, -48, 0.92, 1.1],
      [-3.3, -96, 1.08, 0.8],
      [3.45, -118, 1.05, 1.7],
    ]);
    plantSight("./__cursor/assets/range/models/searsia_d.glb", [
      [-2.7, -52, 1.28, 0.4],
      [2.85, -70, 1.32, 1.2],
      [-3.7, -112, 1.48, 0.8],
      [3.9, -136, 1.5, 1.6],
      [-5.1, -190, 1.68, 2.0],
      [5.3, -218, 1.7, 0.7],
      [-6.8, -270, 1.86, 1.5],
      [7.1, -304, 1.88, 0.3],
    ], { match: /leaf|twig/i, map: cutoutTexture("./__cursor/assets/range/models/searsia_lucida/textures/searsia_lucida_diff_1k.png") });
    plantSight("./__cursor/assets/range/models/searsia_g.glb", [
      [-3.15, -84, 1.38, 0.6],
      [3.3, -108, 1.4, 1.4],
      [-4.5, -164, 1.58, 0.9],
      [4.7, -192, 1.6, 1.8],
      [-6.2, -250, 1.78, 0.3],
      [6.5, -282, 1.8, 1.1],
    ], { match: /leaf|twig/i, map: cutoutTexture("./__cursor/assets/range/models/searsia_lucida/textures/searsia_lucida_diff_1k.png") });
  }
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
  const indices: number[] = [];
  for (let i = 0; i < zs.length; i++) {
    const z = zs[i];
    for (const side of [-1, 1]) {
      const x = xCenter + side * width * 0.5;
      positions.push(x, groundHeight(x, z) + 0.03, z);
      uvs.push(side < 0 ? 0 : width / 2.2, (z - z0) / 2.2);
    }
    if (i > 0) {
      const a = (i - 1) * 2;
      // Wind so the face points up toward the shooter.
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Height of the backstop at a local point. The shooter stands toward +Z. */
function bermHeight(x: number, z: number): number {
  const crest = bermCrest(x);
  const rise = smoothstep(4.5, 0.6, z);
  const back = 1 - smoothstep(-2.4, -4.5, z);
  return Math.max(0.02, crest * rise * back);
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
      uvs.push(x / 3.2, z / 3.2);
      const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + z * 0.17);
      colors.push(0.86 + patch * 0.08, 0.94 + patch * 0.04, 0.72 + patch * 0.04);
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

function frameAt(
  x: number,
  distanceM: number,
  timber: THREE.Material,
  timberDark: THREE.Material,
  steel: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, -distanceM);
  g.add(box(0.06, 1.55, 0.06, timberDark, -0.38, 0.78, 0, false));
  g.add(box(0.06, 1.55, 0.06, timberDark, 0.38, 0.78, 0, false));
  if (steel) {
    const plate = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 16),
      new THREE.MeshStandardMaterial({ color: "#8a847c", metalness: 0.6, roughness: 0.4 }),
    );
    plate.position.set(0, 1.1, 0.03);
    g.add(plate);
  } else {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.34),
      new THREE.MeshStandardMaterial({ color: "#f4efe4", roughness: 0.85 }),
    );
    face.position.set(0, 1.15, 0.02);
    g.add(face);
    g.add(box(0.8, 0.05, 0.05, timber, 0, 1.5, 0, false));
  }
  return g;
}
