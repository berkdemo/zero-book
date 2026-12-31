/** Birds over the valley and deer far off at the edge of the wood. They are never targets. */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STANDS, targetsOf, valleyHeight, VALLEY_TARGETS, woodAt } from "../data/valley";
import { seeded } from "./foliage";

/** Deer keep well away from every line of fire and from people. */
export function deerSpots(): { x: number; z: number; turn: number }[] {
  const rnd = seeded(31);
  const out: { x: number; z: number; turn: number }[] = [];
  for (let i = 0; i < 6000 && out.length < 14; i++) {
    const x = -1100 + rnd() * 2300;
    const z = -1500 + rnd() * 1450;
    const near = woodAt(x, z);
    if (near > 0.1 || Math.max(woodAt(x + 30, z), woodAt(x - 30, z), woodAt(x, z - 30)) < 0.5) continue;
    if (STANDS.some((s) => Math.hypot(x - s.x, z - s.z) < 170)) continue;
    const inLine = STANDS.some((s) => targetsOf(s.id).some((t) => {
      const [dx, dz] = [t.x - s.x, t.z - s.z];
      const long = Math.hypot(dx, dz);
      const along = ((x - s.x) * dx + (z - s.z) * dz) / long;
      return along > 0 && along < long + 150 && Math.abs((x - s.x) * dz - (z - s.z) * dx) / long < 28;
    }));
    if (inLine || VALLEY_TARGETS.some((t) => Math.hypot(t.x - x, t.z - z) < 60)) continue;
    out.push({ x, z, turn: rnd() * Math.PI * 2 });
    if (rnd() < 0.7) out.push({ x: x + 3 + rnd() * 5, z: z + (rnd() - 0.5) * 6, turn: rnd() * Math.PI * 2 });
  }
  return out;
}

function limb(from: [number, number, number], to: [number, number, number], r0: number, r1: number, flat = 1): THREE.BufferGeometry {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), 8, 1).scale(flat, 1, 1);
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return g.applyQuaternion(turn).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** A grazing or watching roe deer. It is only ever seen from a few hundred metres. */
function deer(grazing: boolean): THREE.BufferGeometry {
  const body = new THREE.SphereGeometry(1, 14, 10).scale(0.17, 0.2, 0.46).translate(0, 0.74, 0);
  const rump = new THREE.SphereGeometry(1, 10, 8).scale(0.16, 0.19, 0.2).translate(0, 0.76, 0.3);
  const neckTop: [number, number, number] = grazing ? [0, 0.38, -0.78] : [0, 1.14, -0.62];
  const head: [number, number, number] = grazing ? [0, 0.16, -0.9] : [0, 1.12, -0.86];
  const parts = [body, rump, limb([0, 0.82, -0.36], neckTop, 0.11, 0.06), limb(neckTop, head, 0.065, 0.032)];
  for (const [x, z] of [[-0.09, -0.32], [0.09, -0.28], [-0.09, 0.34], [0.09, 0.4]]) parts.push(limb([x, 0.7, z], [x, 0.36, z + (z > 0 ? 0.06 : 0)], 0.06, 0.026), limb([x, 0.36, z + (z > 0 ? 0.06 : 0)], [x, 0, z], 0.024, 0.018));
  for (const side of [-1, 1]) parts.push(limb(neckTop, [side * 0.12, neckTop[1] + 0.13, neckTop[2] + 0.02], 0.035, 0.008, 0.5));
  const merged = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  merged.computeVertexNormals();
  return merged;
}

export class Wildlife {
  readonly group = new THREE.Group();
  private birds: THREE.InstancedMesh;
  private flights = [
    { x: -150, z: -700, r: 170, up: 95, n: 11, speed: 0.055 },
    { x: 520, z: -1050, r: 230, up: 120, n: 8, speed: -0.042 },
    { x: 180, z: -260, r: 120, up: 62, n: 5, speed: 0.07 },
  ];
  private flap = { value: 0 };

  constructor() {
    const coat = new THREE.MeshStandardMaterial({ color: "#7b5a3c", roughness: 1 });
    const spots = deerSpots();
    for (const grazing of [true, false]) {
      const some = spots.filter((_, i) => (i % 3 !== 0) === grazing);
      const herd = new THREE.InstancedMesh(deer(grazing), coat, some.length);
      some.forEach((s, i) => herd.setMatrixAt(i, new THREE.Matrix4().makeRotationY(s.turn).setPosition(s.x, valleyHeight(s.x, s.z), s.z)));
      herd.castShadow = true;
      this.group.add(herd);
    }
    const wing = new THREE.BufferGeometry();
    // Body, and a wing on each side that folds about it.
    wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.24, -0.05, 0, 0.2, 0.05, 0, 0.2, 0, 0, -0.1, -0.62, 0, 0.1, 0, 0, 0.12, 0, 0, -0.1, 0, 0, 0.12, 0.62, 0, 0.1], 3));
    wing.computeVertexNormals();
    const feather = new THREE.MeshBasicMaterial({ color: "#1d1e20", side: THREE.DoubleSide });
    feather.onBeforeCompile = (shader) => {
      shader.uniforms.uFlap = this.flap;
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uFlap;").replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nfloat beat = sin(uFlap * 11.0 + instanceMatrix[3].x * 0.7) * smoothstep(-0.3, 0.5, sin(uFlap * 0.6 + instanceMatrix[3].z));\ntransformed.y += abs(position.x) * beat * 0.75;",
      );
    };
    this.birds = new THREE.InstancedMesh(wing, feather, this.flights.reduce((n, f) => n + f.n, 0));
    this.birds.frustumCulled = false;
    this.group.add(this.birds);
  }

  tick(time: number): void {
    this.flap.value = time;
    const m = new THREE.Matrix4();
    let at = 0;
    for (const f of this.flights) {
      for (let i = 0; i < f.n; i++) {
        const a = time * f.speed + i * 0.09 + Math.sin(time * 0.11 + i * 2.1) * 0.05;
        const r = f.r * (1 + 0.16 * Math.sin(i * 1.9) + 0.2 * Math.sin(time * 0.03));
        const x = f.x + Math.cos(a) * r;
        const z = f.z + Math.sin(a) * r;
        const way = f.speed > 0 ? Math.PI - a : -a;
        m.makeRotationY(way).setPosition(x, valleyHeight(f.x, f.z) + f.up + Math.sin(time * 0.2 + i) * 5, z);
        this.birds.setMatrixAt(at++, m);
      }
    }
    this.birds.instanceMatrix.needsUpdate = true;
  }
}
