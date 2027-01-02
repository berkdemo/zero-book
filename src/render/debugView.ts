/**
 * Lines drawn over the range for whoever builds it: the firing corridor, where targets may stand, the bounds of what is
 * solid, and where one wind zone ends and the next begins. In the frame of the line of fire, metres.
 */
import * as THREE from "three";

export interface DebugScene {
  distanceM: number;
  /** Every distance a target can stand at here. */
  distancesM: readonly number[];
  /** Half the width of one lane. */
  halfM: number;
  /** Muzzle height over the bench origin. */
  muzzleY: number;
  /** Middle of the target now. */
  target: THREE.Vector3;
  ground: (x: number, z: number) => number;
  /** Already in the frame of the line of fire. */
  solids: THREE.Box3[];
}

const COLOR = { corridor: "#ffd34d", target: "#ff5a4d", solid: "#4db8ff", wind: "#7dff8a", man: "#ffffff" };
export const MAN_M = 1.8;

export function buildDebugView(s: DebugScene): THREE.Group {
  const group = new THREE.Group();
  const lines = (name: string, color: string, points: number[]) => {
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    const mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.renderOrder = 900;
    group.add(mesh);
  };

  const corridor: number[] = [];
  for (const side of [-1, 1]) {
    // On the ground along the lane, and in the air from the muzzle to the edge of the target.
    const steps = 60;
    for (let i = 0; i < steps; i++) for (const k of [i, i + 1]) {
      const z = (-s.distanceM * k) / steps;
      corridor.push(side * s.halfM, s.ground(side * s.halfM, z) + 0.05, z);
    }
    corridor.push(0, s.muzzleY, 0, s.target.x + side * 0.5, s.target.y, s.target.z);
  }
  corridor.push(0, s.muzzleY, 0, s.target.x, s.target.y, s.target.z);
  lines("corridor", COLOR.corridor, corridor);

  const stands: number[] = [];
  for (const d of s.distancesM) {
    const y = s.ground(0, -d);
    stands.push(0, y, -d, 0, y + 2.4, -d, -0.6, y, -d, 0.6, y, -d);
  }
  const t = s.target;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((c, i, all) => [c, all[(i + 1) % 4]])) stands.push(t.x + a[0] * 0.5, t.y + a[1] * 0.5, t.z, t.x + b[0] * 0.5, t.y + b[1] * 0.5, t.z);
  lines("targets", COLOR.target, stands);

  const bounds: number[] = [];
  for (const { min, max } of s.solids) {
    const at = (i: number) => [i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z];
    for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) bounds.push(...at(i), ...at(i | bit));
  }
  lines("solids", COLOR.solid, bounds);

  // Everything here is in metres. A box as tall as a man, 1.80 m, stands beside the bench to hold things against.
  const man: number[] = [];
  const floor = s.ground(1.9, -1.5);
  for (let i = 0; i < 8; i++) for (const bit of [1, 2, 4]) if (!(i & bit)) for (const k of [i, i | bit]) man.push(1.9 + (k & 1 ? 0.25 : -0.25), floor + (k & 2 ? MAN_M : 0), -1.5 + (k & 4 ? 0.15 : -0.15));
  lines("man", COLOR.man, man);

  // The solver splits every flight into thirds, whatever its length.
  const wind: number[] = [];
  for (const share of [0, 1 / 3, 2 / 3, 1]) {
    const z = -s.distanceM * share;
    const w = s.halfM * 2.5;
    const y = s.ground(0, z);
    wind.push(-w, y, z, w, y, z, w, y, z, w, y + 5, z, w, y + 5, z, -w, y + 5, z, -w, y + 5, z, -w, y, z);
  }
  lines("wind", COLOR.wind, wind);
  return group;
}

export function dropDebugView(group: THREE.Group): void {
  group.removeFromParent();
  for (const mesh of group.children as THREE.LineSegments[]) {
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }
}
