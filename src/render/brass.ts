/** Draws the spent cases of the player's own rifle: one instanced mesh, the oldest is taken back first. */

import * as THREE from "three";
import { moveCase, throwCase, type Board, type Case } from "../game/brass";

const MOST = 100;

export class Brass {
  readonly mesh: THREE.InstancedMesh;
  private cases: { c: Case; due: number }[] = [];
  private last = 0;
  cap = MOST;

  constructor() {
    // One unit long and one unit wide. Each case stretches it to its own size. The neck is narrower, the rim stands out.
    const outline = [[0, -0.5], [0.94, -0.5], [1, -0.49], [1, -0.465], [0.86, -0.455], [0.86, -0.435], [0.98, -0.42], [0.93, 0.24], [0.66, 0.33], [0.66, 0.5], [0.56, 0.5], [0.56, 0.2]];
    const shape = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), 14);
    shape.rotateX(Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ color: "#c79a45", roughness: 0.28, metalness: 0.95, side: THREE.DoubleSide }), MOST);
    this.mesh.count = 0;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }

  eject(caliber: string, port: THREE.Vector3, manual: boolean, now: number): void {
    this.cases.push({ c: throwCase(caliber, port.toArray(), manual, Math.random), due: now + (manual ? 1.15 : 0.02) });
    while (this.cases.length > this.cap) this.cases.shift();
  }

  clear(): void {
    this.cases = [];
    this.mesh.count = 0;
  }

  tick(now: number, board: Board | null, groundM: number): void {
    const dt = Math.max(0, now - this.last);
    this.last = now;
    if (this.mesh.count === this.cases.length && this.cases.every(({ c }) => c.rests)) return;
    const place = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    let n = 0;
    for (const { c, due } of this.cases) {
      if (now < due) continue;
      moveCase(c, dt, board, groundM);
      turn.setFromEuler(new THREE.Euler(c.tumble, c.yaw, 0, "YXZ"));
      place.compose(new THREE.Vector3(...c.at), turn, new THREE.Vector3(c.radiusM, c.radiusM, c.lengthM));
      this.mesh.setMatrixAt(n++, place);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
