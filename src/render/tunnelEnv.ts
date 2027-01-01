/** The indoor line: a concrete tunnel with lamps along the ceiling and a wall of rubber at the end. */

import * as THREE from "three";
import type { RangeMap } from "../data/maps";
import { joinStill } from "./batch";
import { buildTarget, box } from "./targetStand";
import { labelTexture } from "./textures";
import { benches, LANE, pbr, type EnvHandles } from "./rangeEnv";
import type { PlantLists } from "./plants";

/** Colour of the lamps and of all light in the tunnel. */
export const LAMP_LIGHT = new THREE.Color(1, 0.952, 0.839);
export const TUNNEL = { halfM: 5.2, heightM: 3.1, endM: 108, backM: 6 };

const NO_PLANTS: PlantLists = { version: 0, look: () => {}, cast: () => {} };

export function buildTunnel(map: RangeMap): EnvHandles {
  const root = new THREE.Group();
  const { halfM, heightM, endM, backM } = TUNNEL;
  const long = endM + backM;
  const midZ = (backM - endM) / 2;
  const still = new THREE.Group();
  root.add(still);
  const plane = (w: number, h: number, material: THREE.Material, at: [number, number, number], turn: [number, number, number]) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    mesh.receiveShadow = true;
    still.add(mesh);
    return mesh;
  };
  plane(halfM * 2, long, pbr("gravel_concrete_03", halfM / 1.6, "#9a9890", long / 3.2), [0, 0, midZ], [-Math.PI / 2, 0, 0]);
  const wall = pbr("gravel_concrete_03", long / 4.4, "#fbf8ee", heightM / 4.4);
  plane(long, heightM, wall, [-halfM, heightM / 2, midZ], [0, Math.PI / 2, 0]);
  plane(long, heightM, wall, [halfM, heightM / 2, midZ], [0, -Math.PI / 2, 0]);
  plane(halfM * 2, long, pbr("gravel_concrete_03", halfM / 2, "#e4e1d6", long / 4), [0, heightM, midZ], [Math.PI / 2, 0, 0]);
  plane(halfM * 2, heightM, pbr("gravel_concrete_03", 2, "#efece2", 0.7), [0, heightM / 2, backM], [0, Math.PI, 0]);
  // A dark dado and a line at eye level give the length something to be read by.
  const dado = new THREE.MeshStandardMaterial({ color: "#56624f", roughness: 0.8 });
  for (const side of [-1, 1]) plane(long, 1.05, dado, [side * (halfM - 0.012), 0.525, midZ], [0, (-side * Math.PI) / 2, 0]);

  // Sheets of rubber hung in front of the plate that stops everything.
  const rubber = new THREE.MeshStandardMaterial({ color: "#23211f", roughness: 0.95 });
  const strips = Math.ceil((halfM * 2) / 0.52);
  for (let i = 0; i < strips; i++) still.add(box(0.5, heightM, 0.05, rubber, -halfM + 0.26 + i * 0.52, heightM / 2, -endM + 0.1 + (i % 2) * 0.06, false));

  // Ribs, conduit and duct every few metres, lamps between them.
  const steel = new THREE.MeshStandardMaterial({ color: "#6d6a62", roughness: 0.5, metalness: 0.6 });
  const duct = new THREE.MeshStandardMaterial({ color: "#8f9192", roughness: 0.42, metalness: 0.7 });
  const glow = new THREE.MeshBasicMaterial({ color: LAMP_LIGHT.clone().multiplyScalar(3.1), fog: false });
  const pool = new THREE.MeshBasicMaterial({ map: poolTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: LAMP_LIGHT.clone().multiplyScalar(0.1) });
  for (let z = 4; z > -endM + 2; z -= 6) {
    still.add(box(halfM * 2, 0.16, 0.22, steel, 0, heightM - 0.08, z, false));
    for (const x of [-2.1, 2.1]) {
      still.add(box(0.3, 0.07, 1.5, steel, x, heightM - 0.06, z - 3, false));
      const tube = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 1.4).rotateX(Math.PI / 2), glow);
      tube.position.set(x, heightM - 0.1, z - 3);
      still.add(tube);
    }
    const light = new THREE.Mesh(new THREE.PlaneGeometry(halfM * 1.9, 5.6).rotateX(-Math.PI / 2), pool);
    light.position.set(0, 0.012, z - 3);
    root.add(light);
  }
  still.add(box(0.46, 0.36, long - 2, duct, halfM - 0.4, heightM - 0.42, midZ, false));

  for (const d of map.distancesM) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), new THREE.MeshStandardMaterial({ map: labelTexture(String(d), "#f3ead7", "#1c1914"), roughness: 0.75 }));
    board.position.set(-halfM + 0.03, 1.75, -d);
    board.rotation.y = Math.PI / 2;
    root.add(board);
    // A band on floor and walls at each distance.
    const band = new THREE.MeshStandardMaterial({ color: "#c9a13b", roughness: 0.7 });
    still.add(box(halfM * 2, 0.006, 0.1, band, 0, 0.006, -d, false));
  }

  const timber = pbr("wood_planks", 1.4, "#c4a574");
  const dark = pbr("wood_planks", 1.4, "#6e5336");
  const ownBench = new THREE.Group();
  root.add(ownBench);
  const makeBench = benches(timber, dark, steel);
  for (const lane of [-1, 0, 1]) makeBench(lane === 0 ? ownBench : still, lane);
  // Panels between the lanes.
  const panel = new THREE.MeshStandardMaterial({ color: "#4a4f48", roughness: 0.85 });
  for (const x of [-LANE / 2, LANE / 2]) still.add(box(0.06, 1.5, 1.5, panel, x, 1.25, 0.1));

  joinStill(ownBench);
  joinStill(still);
  const target = buildTarget({ steel, wood: timber, woodDark: dark });
  root.add(target.active, target.steel);
  // Lamps that light: one over the line, one at the target. The rest only glow.
  const over = new THREE.PointLight("#ffedcf", 9, 14, 1.4);
  over.position.set(0, heightM - 0.3, 0.6);
  const at = new THREE.PointLight("#ffedcf", 8, 12, 1.4);
  root.add(over, at);

  let clock = 0;
  const handles: EnvHandles = {
    root,
    plants: NO_PLANTS,
    swinging: target.swinging,
    active: target.active,
    ownBench,
    paper: target.paper,
    plate: target.plate,
    staged: null,
    ground: () => 0,
    setPaper: target.setPaper,
    setLight: target.setLight,
    setHeat: target.setHeat,
    setDistance(distanceM, steelOn) {
      target.place(0, -distanceM, steelOn);
      at.position.set(0, heightM - 0.35, -distanceM + 1.4);
    },
    tick(time) {
      clock = time;
      target.tick(clock, 0);
    },
    swing: target.swing,
    groundBehind(from, velocity) {
      // Everything ends in the rubber.
      const t = (from.z + endM - 0.2) / Math.max(1, -velocity.z);
      return from.clone().addScaledVector(velocity, Math.max(0, t));
    },
    dispose() {},
  };
  handles.setDistance(map.distancesM[0], false);
  return handles;
}

/** The soft pool a ceiling lamp leaves on the floor. */
function poolTexture(): THREE.CanvasTexture {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
  const g = c.getContext("2d")!;
  const glow = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  glow.addColorStop(0, "#fff");
  glow.addColorStop(0.5, "#777");
  glow.addColorStop(1, "#000");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
