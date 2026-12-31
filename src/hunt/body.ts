/** Draws an animal: rounded bones melted into one skin, bent at the neck and legs. The numbers come from anatomy.ts. */
import * as THREE from "three";
import { boneGap, BUILDS, type Bone, type Build, type P, type Species } from "./anatomy";

/** Turns the outline into a mesh: one point in every cell that the surface crosses. */
function skin(bones: Bone[], cell: number, melt: number): THREE.BufferGeometry {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const o of bones) for (const p of [o.a, o.b]) p.forEach((v, i) => {
    lo[i] = Math.min(lo[i], v - Math.max(...o.r) - cell * 3);
    hi[i] = Math.max(hi[i], v + Math.max(...o.r) + cell * 3);
  });
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1);
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const field = new Float32Array(n[0] * n[1] * n[2]).fill(1);
  // Each bone only touches the cells around it.
  for (const o of bones) {
    const reach = Math.max(...o.r) + melt * 2.5;
    const from = lo.map((v, i) => Math.max(0, Math.floor((Math.min(o.a[i], o.b[i]) - reach - v) / cell)));
    const to = lo.map((v, i) => Math.min(n[i] - 1, Math.ceil((Math.max(o.a[i], o.b[i]) + reach - v) / cell)));
    for (let k = from[2]; k <= to[2]; k++) for (let j = from[1]; j <= to[1]; j++) for (let i = from[0]; i <= to[0]; i++) {
      const d = boneGap(o, lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
      const id = at(i, j, k);
      const was = field[id];
      const h = Math.max(0, melt - Math.abs(was - d)) / melt;
      field[id] = Math.min(was, d) - (h * h * melt) / 4;
    }
  }
  const points: number[] = [];
  const own = new Int32Array(field.length).fill(-1);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0;
    const p = [0, 0, 0];
    for (let e = 0; e < 12; e++) {
      const axis = e >> 2;
      const u = [e & 1, (e >> 1) & 1];
      const o = [0, 0, 0];
      o[(axis + 1) % 3] = u[0];
      o[(axis + 2) % 3] = u[1];
      const v0 = field[at(i + o[0], j + o[1], k + o[2])];
      const q = [...o];
      q[axis] = 1;
      const v1 = field[at(i + q[0], j + q[1], k + q[2])];
      if (v0 < 0 === v1 < 0) continue;
      o[axis] = v0 / (v0 - v1);
      for (let d = 0; d < 3; d++) p[d] += o[d];
      c++;
    }
    if (!c) continue;
    own[at(i, j, k)] = points.length / 3;
    points.push(lo[0] + (i + p[0] / c) * cell, lo[1] + (j + p[1] / c) * cell, lo[2] + (k + p[2] / c) * cell);
  }
  const index: number[] = [];
  const step = [1, n[0], n[0] * n[1]];
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const id = at(i, j, k);
    for (let axis = 0; axis < 3; axis++) {
      const inside = field[id] < 0;
      if (inside === field[id + step[axis]] < 0) continue;
      const u = step[(axis + 1) % 3];
      const v = step[(axis + 2) % 3];
      const [a, b, c, d] = [own[id], own[id - u], own[id - u - v], own[id - v]];
      if (inside) index.push(a, b, c, a, c, d);
      else index.push(a, c, b, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export interface Pose {
  /** 0 head up, 1 nose in the grass. */
  graze: number;
  /** Step cycle in turns, and how long the stride is, radians. */
  gait: number;
  stride: number;
  /** 0 standing, 1 on its side. */
  fall: number;
}

export class Animal {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  readonly build: Build;
  private rest: Float32Array;
  /** Neck share, then leg number (or -1) and leg share, for every point. */
  private hold: Float32Array;
  private coat: THREE.MeshStandardMaterial;
  private hot = new THREE.MeshBasicMaterial({ fog: false });
  private hips: P[];
  pose: Pose = { graze: 0, gait: 0, stride: 0, fall: 0 };

  constructor(readonly species: Species) {
    this.build = BUILDS[species];
    const b = this.build;
    const cell = b.tall * 0.021;
    const body = skin(b.bones, cell, b.tall * 0.075);
    const horn = skin(b.antlers, cell * 0.36, b.tall * 0.01);
    const join = [body, horn];
    const total = join.reduce((s, g) => s + g.attributes.position.count, 0);
    const position = new Float32Array(total * 3);
    const color = new Float32Array(total * 3);
    const index: number[] = [];
    this.hold = new Float32Array(total * 3);
    const tones = Object.fromEntries(Object.entries(b.coat).map(([k, v]) => [k, v ? new THREE.Color(v) : null])) as Record<keyof Build["coat"], THREE.Color | null>;
    const hornTone = new THREE.Color(species === "boar" ? "#d8ceb4" : "#5d4a36");
    const legTop = b.tall * 0.6;
    const back = b.bones.reduce((z, o) => Math.min(z, o.a[2], o.b[2]), 0);
    this.hips = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => [x * 0.1 * b.tall, b.tall * 0.62, z > 0 ? b.tall * 0.4 : -b.tall * 0.52]);
    let at = 0;
    const c = new THREE.Color();
    join.forEach((g, part) => {
      const p = g.attributes.position.array;
      const start = at;
      for (let i = 0; i < g.attributes.position.count; i++, at++) {
        const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
        position.set([x, y, z], at * 3);
        const ahead = (z - b.neck[2]) * 0.75 + (y - b.neck[1]) * 0.66;
        const neck = part ? 1 : z > b.neck[2] - 0.1 * b.tall && y > legTop * 0.85 ? THREE.MathUtils.smoothstep(ahead, -0.04 * b.tall, 0.3 * b.tall) : 0;
        const leg = part || neck ? 0 : 1 - THREE.MathUtils.smoothstep(y, legTop * 0.62, legTop * 1.05);
        this.hold.set([neck, leg ? (z > 0 ? 0 : 2) + (x > 0 ? 0 : 1) : -1, leg], at * 3);
        const rough = Math.sin(x * 91 + y * 57) * Math.sin(z * 73 - y * 41) * 0.5 + Math.sin(z * 210 + y * 170) * 0.25;
        if (part) c.copy(hornTone);
        else {
          c.copy(tones.back!).lerp(tones.belly!, 1 - THREE.MathUtils.smoothstep(y, b.tall * 0.5, b.tall * 0.78));
          c.lerp(tones.legs!, leg);
          if (tones.rump) c.lerp(tones.rump, THREE.MathUtils.smoothstep(back + 0.09 * b.tall - z, 0, 0.05 * b.tall) * (y > b.tall * 0.62 ? 1 : 0));
          const nose = b.bones.reduce((m, o) => Math.max(m, o.b[2]), 0);
          c.lerp(tones.nose!, THREE.MathUtils.smoothstep(z, nose - 0.01 * b.tall, nose + 0.03 * b.tall));
          if (y < b.tall * 0.05) c.set("#15110e");
        }
        c.multiplyScalar(1 + rough * 0.16);
        color.set([c.r, c.g, c.b], at * 3);
      }
      for (const i of g.index!.array) index.push(i + start);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(position, 3));
    g.setAttribute("color", new THREE.BufferAttribute(color, 3));
    g.setIndex(index);
    this.rest = position.slice();
    this.coat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    this.hot.color.setScalar(4.2);
    this.mesh = new THREE.Mesh(g, this.coat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.bend();
  }

  private turnNeck(y: number, z: number, share: number): [number, number] {
    const angle = this.pose.graze * this.build.graze * share;
    const [, ny, nz] = this.build.neck;
    const [dy, dz] = [y - ny, z - nz];
    return [ny + dy * Math.cos(angle) - dz * Math.sin(angle), nz + dz * Math.cos(angle) + dy * Math.sin(angle)];
  }

  private legAngle(leg: number): number {
    // Diagonal pairs when walking, front and hind pairs when running.
    const fast = this.pose.stride > 0.5;
    const shift = fast ? [0, 0.08, 0.5, 0.58][leg] : [0, 0.5, 0.5, 0][leg];
    return Math.sin((this.pose.gait + shift) * Math.PI * 2) * this.pose.stride;
  }

  /** Puts every point where the pose wants it. */
  bend(): void {
    const g = this.mesh.geometry;
    const p = g.attributes.position.array as Float32Array;
    const { rest, hold } = this;
    const swing = [0, 1, 2, 3].map((l) => this.legAngle(l) * (1 - this.pose.fall));
    for (let i = 0; i < p.length; i += 3) {
      let y = rest[i + 1];
      let z = rest[i + 2];
      if (hold[i]) [y, z] = this.turnNeck(y, z, hold[i]);
      const leg = hold[i + 1];
      if (leg >= 0) {
        const hip = this.hips[leg];
        const angle = swing[leg] * hold[i + 2];
        const [dy, dz] = [y - hip[1], z - hip[2]];
        y = hip[1] + dy * Math.cos(angle) + dz * Math.sin(angle);
        z = hip[2] + dz * Math.cos(angle) - dy * Math.sin(angle);
        // The foot lifts on the way forward.
        y += Math.max(0, Math.cos((this.pose.gait + leg * 0.25) * Math.PI * 2)) * this.pose.stride * 0.12 * hold[i + 2] * this.build.tall;
      }
      p[i] = rest[i];
      p[i + 1] = y;
      p[i + 2] = z;
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
    this.mesh.rotation.order = "YXZ";
    this.mesh.rotation.z = (this.pose.fall * Math.PI) / 2;
  }

  /** Blood soaks the coat around the wound and runs down from it. */
  stain(at: P, size: number, tone: THREE.Color): void {
    const color = this.mesh.geometry.attributes.color as THREE.BufferAttribute;
    const c = new THREE.Color();
    for (let i = 0; i < color.count; i++) {
      const dx = this.rest[i * 3] - at[0];
      const dy = this.rest[i * 3 + 1] - at[1];
      const dz = this.rest[i * 3 + 2] - at[2];
      const below = dy < 0 ? dy * 0.32 : dy;
      const wave = 1 + 0.35 * Math.sin(dz * 130) * Math.sin(dy * 60);
      const d = Math.hypot(dx, below, dz) / (size * wave);
      if (d > 1) continue;
      c.fromBufferAttribute(color, i).lerp(tone, Math.min(0.94, (1 - d) * 2.2));
      color.setXYZ(i, c.r, c.g, c.b);
    }
    color.needsUpdate = true;
  }

  setHeat(on: boolean): void {
    this.mesh.material = on ? this.hot : this.coat;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.coat.dispose();
    this.hot.dispose();
  }
}
