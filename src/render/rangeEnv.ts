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
  const tex = new THREE.TextureLoader().load(`./range/tex/${name}`);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeatY);
  tex.anisotropy = 8;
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
  const backZ = -(farM + 22);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2600, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(map.sky, map.fog), side: THREE.BackSide, fog: false }),
  );
  sky.name = "fallback-sky";
  root.add(sky);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(5200, 5200),
    pbr(dry ? "aerial_grass_rock" : "leafy_grass", 420, dry ? "#d7c48a" : "#ffffff"),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Worn lanes and the gravel firing pad.
  for (let lane = -2; lane <= 2; lane++) {
    const laneLen = farM + 80;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.15, laneLen), pbr("brown_mud_leaves_01", 1.2, dry ? "#c4a06a" : "#ffffff", Math.max(8, laneLen / 2.4)));
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(lane * LANE, 0.015, -laneLen / 2 + 20);
    strip.receiveShadow = true;
    root.add(strip);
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
    for (let z = 4; z > -fenceEnd; z -= dry ? 12 : 4) {
      root.add(box(0.1, 1.15, 0.1, timberDark, side * 11.2, 0.58, z, false));
    }
    for (const y of [0.45, 0.95]) {
      root.add(box(0.04, 0.04, fenceEnd + 4, timber, side * 11.2, y, -(fenceEnd / 2) + 2, false));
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
  } else {
    // Ranch shade: one timber ramada over the centre bench only.
    root.add(box(4.2, 0.1, 2.6, timberDark, 0, 2.45, 1.3));
    root.add(box(0.12, 2.4, 0.12, timber, -1.9, 1.2, 0.2));
    root.add(box(0.12, 2.4, 0.12, timber, 1.9, 1.2, 0.2));
    root.add(box(0.12, 2.4, 0.12, timber, -1.9, 1.2, 2.4));
    root.add(box(0.12, 2.4, 0.12, timber, 1.9, 1.2, 2.4));
  }

  for (let lane = -2; lane <= 2; lane++) {
    const x = lane * LANE;
    root.add(box(1.7, 0.08, 0.72, timber, x, 0.78, 0.85));
    root.add(box(0.08, 0.74, 0.08, timberDark, x - 0.72, 0.37, 0.58));
    root.add(box(0.08, 0.74, 0.08, timberDark, x + 0.72, 0.37, 0.58));
    root.add(box(0.08, 0.74, 0.08, timberDark, x - 0.72, 0.37, 1.12));
    root.add(box(0.08, 0.74, 0.08, timberDark, x + 0.72, 0.37, 1.12));
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.18),
      new THREE.MeshStandardMaterial({ map: labelTexture(String(lane + 3), "#efe4cc", "#1c1914", 128, 80), roughness: 0.7 }),
    );
    plate.position.set(x, 0.62, 0.48);
    root.add(plate);
  }

  // Bench kit on lane 3.
  const bag = mat(null, "#c2b48a", 0.95);
  root.add(box(0.28, 0.12, 0.18, bag, -0.28, 0.88, 0.7));
  root.add(box(0.28, 0.12, 0.18, bag, 0.22, 0.88, 0.7));
  root.add(box(0.22, 0.1, 0.16, bag, 0.02, 0.87, 1.05));
  const can = new THREE.MeshStandardMaterial({ color: "#3f4a32", roughness: 0.55, metalness: 0.25 });
  root.add(box(0.28, 0.16, 0.16, can, 0.62, 0.9, 1.05));
  // Spotting scope on a tripod, just off the shooting elbow.
  root.add(box(0.03, 1.05, 0.03, steelMat, 1.15, 0.55, 0.55, false));
  root.add(box(0.03, 0.7, 0.03, steelMat, 1.28, 0.38, 0.78, false));
  root.add(box(0.03, 0.7, 0.03, steelMat, 1.02, 0.38, 0.78, false));
  const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 10), steelMat);
  spot.rotation.x = Math.PI / 2;
  spot.position.set(1.15, 1.12, 0.42);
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
    board.position.set(-7.3, 1.2, -d);
    board.rotation.y = Math.PI / 2.4;
    root.add(board);
    root.add(box(0.08, 1.2, 0.08, timberDark, -7.3, 0.55, -d, false));
  }

  // Side-lane frames so the club looks used. Centre lane stays clear except the active target.
  for (const d of map.distancesM) {
    for (const lane of [-2, -1, 1, 2]) {
      root.add(frameAt(lane * LANE, d, timber, timberDark, d >= 200 && lane % 2 === 0));
    }
  }

  // Fence-line growth stays low. The backstop carries the only tree line.
  const back = new THREE.Mesh(new THREE.BoxGeometry(28, 7.5, 10), pbr("brown_mud_leaves_01", 6, "#8a6840"));
  back.position.set(0, 3.1, backZ);
  back.receiveShadow = true;
  back.castShadow = true;
  root.add(back);

  const berm = new THREE.Mesh(new THREE.BoxGeometry(10, 2.6, 3.2), pbr("brown_mud_leaves_01", 3, "#c4a574"));
  berm.position.set(0, 1.15, -104);
  berm.receiveShadow = true;
  berm.castShadow = true;
  root.add(berm);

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
  root.add(blades);

  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(36 * 3);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: "#cbb892", size: 0.045, transparent: true, opacity: 0 }),
  );
  root.add(dust);

  let haze: THREE.Mesh | null = null;
  if (map.heatHaze > 0) {
    haze = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 3.2),
      new THREE.MeshBasicMaterial({ color: "#f0e2c0", transparent: true, opacity: 0.08 * map.heatHaze, depthWrite: false }),
    );
    haze.position.set(0, 1.4, -80);
    root.add(haze);
  }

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
      active.position.set(0, 0, -distanceM);
      steel.position.set(0, 0, -distanceM);
      active.visible = !steelOn;
      steel.visible = steelOn;
      berm.position.set(0, 1.15, -distanceM - 3.4);
      fill.position.set(0.3, 1.9, -distanceM + 1.6);
      if (haze) haze.position.z = -Math.max(40, distanceM * 0.55);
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
      if (haze) {
        haze.position.y = 1.35 + Math.sin(time * 2.2) * 0.04;
        (haze.material as THREE.MeshBasicMaterial).opacity = 0.06 + Math.sin(time * 1.3) * 0.02;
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

/** Photographic ground cover and scanned plants. Loaded after the range exists. */
export function dressRange(root: THREE.Group, dry: boolean): void {
  const draco = new DRACOLoader().setDecoderPath("./range/draco/");
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const place = (url: string, spots: Array<[number, number, number, number]>) => {
    loader.load(url, (gltf) => {
      const source = gltf.scene;
      const meshes: THREE.Mesh[] = [];
      source.traverse((child) => {
        if (child instanceof THREE.Mesh) meshes.push(child);
      });
      const lod = meshes.filter((mesh) => /LOD0/i.test(`${mesh.name} ${mesh.parent?.name ?? ""}`));
      const pool = lod.length ? lod : meshes;
      const pick =
        pool.find((mesh) => /_a_|medium_a/i.test(`${mesh.name} ${mesh.parent?.name ?? ""}`)) ?? pool[0] ?? source;
      for (const [x, z, scale, rot] of spots) {
        const node = pick.clone(true);
        node.position.set(x, 0, z);
        node.rotation.set(0, rot, 0);
        node.scale.setScalar(scale);
        node.updateMatrixWorld(true);
        node.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.frustumCulled = true;
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            for (const material of materials) {
              if (material.transparent) {
                material.transparent = false;
                material.alphaTest = 0.35;
                material.depthWrite = true;
                material.side = THREE.DoubleSide;
              }
            }
          }
        });
        root.add(node);
      }
    });
  };
  const grassSpots: Array<[number, number, number, number]> = [];
  for (let i = 0; i < (dry ? 22 : 42); i++) {
    const side = i % 2 === 0 ? -1 : 1;
    grassSpots.push([side * (1.7 + (i % 6) * 0.55), -2.2 - i * 1.8, 1.15 + (i % 3) * 0.18, i * 0.7]);
  }
  place("./range/models/grass_medium_01/grass_medium_01_1k.gltf", grassSpots);
  place("./range/models/shrub_01/shrub_01_1k.gltf", [
    [-12.4, -12, 2.2, 0.2],
    [12.6, -14, 2.4, 1.1],
    [-13.2, -22, 2.6, 2.2],
    [13.4, -28, 2.3, 0.6],
    [-13.5, -18, 2.0, 0.4],
    [13.8, -26, 2.1, 1.1],
    [-14.2, -48, 2.4, 2.2],
    [14.4, -70, 2.2, 0.6],
    [-13.2, -96, 2.5, 1.8],
    [13.6, -120, 2.6, 2.6],
  ]);
  place("./range/models/rock_07/rock_07_1k.gltf", [
    [-9.5, -14, 1.3, 0.4],
    [10.2, -22, 1.1, 1.7],
    [-11.4, -60, 1.6, 2.4],
    [12.1, -88, 1.4, 0.9],
  ]);
  // The compressed sapling kept bark and dead twigs only, so it reads as bare sticks.
  // Shrubs and grass carry the fence line until a foliaged tree can ship.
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
