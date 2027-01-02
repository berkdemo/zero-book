/**
 * Everything small and quick in the air: the glowing bullet and its trail, dust, paper flecks, sparks.
 * One instanced mesh of soft strokes. A stroke is sized in metres, or as a share of the view, so the
 * bullet stays visible at 300 m both in the glass and with the bare eye.
 */

import * as THREE from "three";
import { SHOT_FEEL, TRACER_INK, type TracerInk } from "../data/shotFeel";
import { flightAt, type Flight, type FlightPoint } from "../game/flight";
import { trueTime, type Airborne } from "../game/shotClock";

const MAX = 760;

const VERT = /* glsl */ `
attribute vec3 iA;
attribute vec3 iB;
attribute vec3 iShape; // radius at A, radius at B, round ends. Negative radius = share of half the view height.
attribute vec4 iColor;
attribute float iCover;
varying vec4 vColor;
varying float vCover;
varying vec3 vAt; // along, across, length, in radii
void main() {
  vec4 a = viewMatrix * vec4(iA, 1.0);
  vec4 b = viewMatrix * vec4(iB, 1.0);
  vColor = iColor;
  vCover = iCover;
  vAt = vec3(0.0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (iColor.a <= 0.0 || max(a.z, b.z) > -0.25) return;
  vec2 pa = a.xy / -a.z;
  vec2 pb = b.xy / -b.z;
  float ra = iShape.x > 0.0 ? iShape.x / -a.z : -iShape.x / projectionMatrix[1][1];
  float rb = iShape.y > 0.0 ? iShape.y / -b.z : -iShape.y / projectionMatrix[1][1];
  float len = length(pb - pa);
  vec2 dir = len > 1e-7 ? (pb - pa) / len : vec2(1.0, 0.0);
  bool first = position.x < 0.0;
  float r = first ? ra : rb;
  vec2 p = first ? pa - dir * ra * iShape.z : pb + dir * rb * iShape.z;
  p += vec2(-dir.y, dir.x) * position.y * r;
  float n = len / max(r, 1e-7);
  vAt = vec3(first ? -iShape.z : n + iShape.z, position.y, n);
  vec4 v = first ? a : b;
  gl_Position = projectionMatrix * vec4(p * -v.z, v.z, 1.0);
}`;

const FRAG = /* glsl */ `
varying vec4 vColor;
varying float vCover;
varying vec3 vAt;
void main() {
  float over = vAt.x < 0.0 ? -vAt.x : max(vAt.x - vAt.z, 0.0);
  float edge = 1.0 - min(1.0, length(vec2(over, vAt.y)));
  float a = vColor.a * smoothstep(0.0, 0.55, edge);
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor.rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * vCover);
}`;

interface Particle {
  at: THREE.Vector3;
  move: THREE.Vector3;
  born: number;
  life: number;
  size: number;
  grow: number;
  weight: number;
  color: [number, number, number, number];
  cover: number;
  streak: number;
  /** Wind that takes fine dust along, metres a second. Heavy crumbs fall as they were thrown. */
  carried?: THREE.Vector3;
}

/** A ring of dust running out over a floor. */
interface Ring {
  at: THREE.Vector3;
  born: number;
  life: number;
  reach: number;
  high: number;
  color: [number, number, number, number];
}
const RING_PARTS = 28;

export type Burst = "dirt" | "paper" | "steel";

/** Seconds until a stretch of trail has mostly faded. */
const TRAIL_S = 0.13;
const TRAIL_PARTS = 40;

export class FlightFx {
  readonly mesh: THREE.Mesh;
  /** Daylight on the dust, 0 to 1. */
  light = 1;
  private a = new Float32Array(MAX * 3);
  private b = new Float32Array(MAX * 3);
  private shape = new Float32Array(MAX * 3);
  private color = new Float32Array(MAX * 4);
  private cover = new Float32Array(MAX);
  private geometry = new THREE.InstancedBufferGeometry();
  private used = 0;
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private shots: { flight: Flight; place: (p: FlightPoint) => THREE.Vector3; air: Airborne; ink: TracerInk; path: boolean; landed: number | null }[] = [];

  constructor() {
    const g = this.geometry;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const add = (name: string, data: Float32Array, size: number) =>
      g.setAttribute(name, new THREE.InstancedBufferAttribute(data, size).setUsage(THREE.DynamicDrawUsage));
    add("iA", this.a, 3);
    add("iB", this.b, 3);
    add("iShape", this.shape, 3);
    add("iColor", this.color, 4);
    add("iCover", this.cover, 1);
    g.instanceCount = 0;
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
  }

  /** Start the glowing dot. Where it is comes from the game's own clock, never from this drawing. */
  fire(flight: Flight, place: (p: FlightPoint) => THREE.Vector3, air: Airborne, ink: TracerInk, path: boolean): void {
    this.shots.push({ flight, place, air, ink, path, landed: null });
  }

  /** The lane was changed or cleared: nothing is in the air any more. */
  drop(): void {
    this.shots = [];
  }

  burst(kind: Burst, at: THREE.Vector3, back: THREE.Vector3, now: number, distanceM: number, air?: THREE.Vector3): void {
    const rnd = (s: number) => (Math.random() - 0.5) * s;
    // Far hits need a bigger puff, or the glass could not show them.
    const big = Math.max(1, distanceM / 120);
    const push = (p: Partial<Particle> & Pick<Particle, "color">) =>
      this.particles.push({ at: at.clone(), move: new THREE.Vector3(), born: now, life: 1, size: 0.03, grow: 0, weight: 1, cover: 1, streak: 0, ...p });
    const l = this.light;
    if (kind === "dirt") {
      for (let i = 0; i < 26; i++) {
        const up = Math.random();
        push({
          move: back.clone().multiplyScalar(0.8 * Math.random() * big).add(new THREE.Vector3(rnd(1.3) * big, (0.5 + up * 2.1) * big, rnd(1) * big)),
          life: 0.9 + Math.random() * 1.1,
          size: (0.05 + Math.random() * 0.09) * big,
          grow: 0.22 * big,
          weight: 0.35 * big,
          carried: air,
          color: [0.6 * l, 0.47 * l, 0.31 * l, 0.5],
        });
      }
      for (let i = 0; i < 16; i++) {
        push({
          move: back.clone().multiplyScalar(Math.random() * 1.4 * big).add(new THREE.Vector3(rnd(2.6) * big, (1 + Math.random() * 3) * big, rnd(1.6) * big)),
          life: 0.5 + Math.random() * 0.4,
          size: 0.014 * big,
          weight: big,
          color: [0.2 * l, 0.14 * l, 0.08 * l, 0.95],
        });
      }
    } else if (kind === "paper") {
      for (let i = 0; i < 14; i++) {
        push({
          move: back.clone().multiplyScalar(0.5 + Math.random()).add(new THREE.Vector3(rnd(1.5), 0.2 + Math.random() * 0.9, 0)),
          life: 0.5 + Math.random() * 0.5,
          size: (0.004 + Math.random() * 0.006) * big,
          weight: 0.25,
          color: [0.95 * l, 0.95 * l, 0.92 * l, 0.95],
        });
      }
      push({ life: 0.45, size: 0.03 * big, grow: 0.16 * big, weight: 0, color: [0.85 * l, 0.84 * l, 0.8 * l, 0.5] });
    } else {
      for (let i = 0; i < 34; i++) {
        const a = Math.random() * Math.PI * 2;
        const out = 2 + Math.random() * 5;
        push({
          move: new THREE.Vector3(Math.cos(a) * out, Math.sin(a) * out + 0.6, 0).add(back.clone().multiplyScalar(Math.random() * 2)),
          life: 0.18 + Math.random() * 0.3,
          size: 0.006 * big,
          color: [9, 4.2, 1.1, 1],
          cover: 0.3,
          streak: 0.035,
        });
      }
      // Flash, a last glow of hot lead, sparks that fall, and paint dust that the wind takes away over three seconds.
      push({ life: 0.05, size: 0.16 * big, weight: 0, color: [12, 8, 4, 1], cover: 0.3 });
      push({ life: 0.4, size: 0.05 * big, grow: 0.12 * big, weight: 0, color: [2.6, 0.8, 0.16, 0.55], cover: 0.5 });
      for (let i = 0; i < 9; i++) push({ move: new THREE.Vector3(rnd(3), 0.6 + Math.random() * 1.6, 0).addScaledVector(back, Math.random() * 2), life: 0.7 + Math.random() * 0.5, size: 0.004 * big, color: [7, 2.6, 0.6, 1], cover: 0.4, streak: 0.02 });
      for (let i = 0; i < 5; i++) push({ move: new THREE.Vector3(rnd(0.3), rnd(0.25), rnd(0.2)), life: 1.8 + Math.random() * 1.2, size: 0.05 * big, grow: 0.16 * big, weight: -0.01, carried: air, color: [0.6 * l, 0.62 * l, 0.62 * l, 0.16] });
    }
  }

  /** Gas at the muzzle. A suppressor leaves a slow little cloud, a bare or braked muzzle a flash and a fast one. */
  muzzle(at: THREE.Vector3, out: THREE.Vector3, air: THREE.Vector3, suppressed: boolean, now: number, flash = 1, floorY: number | null = null): void {
    const l = this.light;
    const rnd = (s: number) => (Math.random() - 0.5) * s;
    const add = (p: Partial<Particle> & Pick<Particle, "color" | "life" | "size">) =>
      this.particles.push({ at: at.clone(), move: new THREE.Vector3(), born: now, grow: 0, weight: 0, cover: 1, streak: 0, ...p });
    if (!suppressed && flash > 0) add({ life: 0.05, size: 0.05, grow: 1.2 * flash, color: [14 * flash, 8 * flash, 3 * flash, 0.8 * flash], cover: 0.3 });
    if (!suppressed && flash > 0) {
      // Gas that still burns in front of the muzzle, out within four tenths of a second.
      for (let i = 0; i < 5; i++) add({ move: out.clone().multiplyScalar(1.2 + Math.random() * 2.4).add(new THREE.Vector3(rnd(0.5), rnd(0.4), 0)), life: 0.14 + Math.random() * 0.26, size: 0.022, grow: 0.24, color: [3.4 * flash, 1.05 * flash, 0.18 * flash, 0.5 * flash], cover: 0.55 });
      // Grains of powder that burn as they fall.
      for (let i = 0; i < 16; i++) add({ move: out.clone().multiplyScalar(3 + Math.random() * 7).add(new THREE.Vector3(rnd(3), rnd(2.4) + 0.6, 0)), life: 0.25 + Math.random() * 0.5, size: 0.0035, weight: 1, color: [8 * flash, 3.4 * flash, 0.8 * flash, 1], cover: 0.4, streak: 0.012 });
    }
    // The blow runs out over whatever lies under the muzzle.
    if (!suppressed && floorY !== null) this.rings.push({ at: new THREE.Vector3(at.x, floorY, at.z), born: now, life: 0.45, reach: 0.8, high: 0.05, color: [0.62 * l, 0.56 * l, 0.46 * l, 0.3] });
    const count = suppressed ? 7 : 12;
    for (let i = 0; i < count; i++) {
      const push = suppressed ? 0.15 + Math.random() * 0.35 : 0.5 + Math.random() * 1.6;
      add({
        move: out.clone().multiplyScalar(push).add(air).add(new THREE.Vector3(rnd(0.12), 0.05 + Math.random() * 0.14, rnd(0.1))),
        life: suppressed ? 0.9 + Math.random() * 0.8 : i % 2 ? 0.5 + Math.random() * 0.5 : 1.8 + Math.random() * 1.2,
        size: suppressed ? 0.012 : 0.02,
        grow: suppressed ? 0.07 : 0.2,
        color: [0.72 * l, 0.73 * l, 0.74 * l, suppressed ? 0.13 : 0.1],
      });
    }
  }

  /** Red path up to the bullet and the straight line of sight, for the slow replay. */
  private replay: { path: THREE.Vector3[]; sight: [THREE.Vector3, THREE.Vector3]; upTo: number } | null = null;
  setReplay(replay: { path: THREE.Vector3[]; sight: [THREE.Vector3, THREE.Vector3]; upTo: number } | null): void {
    this.replay = replay;
  }

  tick(now: number): void {
    this.used = 0;
    if (this.replay) this.drawReplay(this.replay);
    else this.shots = this.shots.filter((s) => this.drawShot(s, now));
    this.particles = this.particles.filter((p) => now - p.born < p.life);
    for (const p of this.particles) {
      const t = now - p.born;
      const at = p.at.clone().addScaledVector(p.move, t);
      at.y -= 4.9 * p.weight * t * t;
      // The cloud takes up the speed of the wind within about half a second.
      if (p.carried) at.addScaledVector(p.carried, t - 0.4 * (1 - Math.exp(-t / 0.4)));
      const tail = p.streak ? at.clone().addScaledVector(p.move, -p.streak) : at;
      const fade = 1 - t / p.life;
      const [r, g, b, a] = p.color;
      this.stroke(tail, at, p.size + p.grow * t, p.size + p.grow * t, 1, r, g, b, a * Math.min(1, fade * 1.6), p.cover);
    }
    this.rings = this.rings.filter((r) => now - r.born < r.life);
    for (const r of this.rings) {
      const k = (now - r.born) / r.life;
      // Fast at first and then spent.
      const out = r.reach * (1 - (1 - k) ** 3);
      const [cr, cg, cb, a] = r.color;
      const on = (i: number) => new THREE.Vector3(r.at.x + Math.cos((i / RING_PARTS) * Math.PI * 2) * out, r.at.y + r.high * k, r.at.z + Math.sin((i / RING_PARTS) * Math.PI * 2) * out);
      for (let i = 0; i < RING_PARTS; i++) this.stroke(on(i), on(i + 1), r.high * (0.4 + k), r.high * (0.4 + k), 0, cr, cg, cb, a * (1 - k), 1);
    }
    const g = this.geometry;
    g.instanceCount = this.used;
    this.mesh.visible = this.used > 0;
    if (!this.used) return;
    for (const name of ["iA", "iB", "iShape", "iColor", "iCover"]) g.getAttribute(name).needsUpdate = true;
  }

  /** False once there is nothing left to draw of it. */
  private drawShot(shot: (typeof this.shots)[number], now: number): boolean {
    const { flight, place, air, ink, path } = shot;
    const t = trueTime(air);
    const [hr, hg, hb] = TRACER_INK[ink].halo;
    if (t >= air.realS) shot.landed ??= now;
    const since = shot.landed === null ? 0 : now - shot.landed;
    // From the muzzle, about a metre ahead of the scope's own line.
    const born = flight.timeS * (1.2 / flight.rangeM);
    if (shot.landed !== null && path && since < SHOT_FEEL.pathLingerS) {
      const fade = 0.5 * (1 - since / SHOT_FEEL.pathLingerS);
      const dashes = 46;
      for (let i = 0; i < dashes; i++) {
        const at = (k: number) => place(flightAt(flight, born + ((air.realS - born) * k) / dashes));
        this.stroke(at(i), at(i + 0.5), -0.0016, -0.0016, 0, hr, hg, hb, fade, 1);
      }
    }
    const slowed = air.pace === "slowed";
    const fades = slowed ? (SHOT_FEEL.tail * air.realS) / 2 : TRAIL_S;
    // The clock stops at the target, and the tail of a real flight goes on fading there.
    const late = t + (slowed ? 0 : since);
    const head = Math.min(t, air.realS);
    const from = Math.max(born, late - fades * 4);
    if (from < head && !(slowed && since > 0)) {
      let last = place(flightAt(flight, from));
      for (let i = 1; i <= TRAIL_PARTS; i++) {
        const when = from + ((head - from) * i) / TRAIL_PARTS;
        const next = place(flightAt(flight, when));
        const heat = Math.exp(-(late - when) / fades);
        const wide = -(SHOT_FEEL.haloRatio * (0.05 + 0.2 * heat));
        this.stroke(last, next, wide, wide, 0, hr, hg, hb, heat * 0.85, 1);
        last = next;
      }
      if (shot.landed === null && t >= born) {
        // Plain blending, not added light: a glow that only adds cannot be seen on white paper.
        this.stroke(last, last, -SHOT_FEEL.haloRatio, -SHOT_FEEL.haloRatio, 1, hr, hg, hb, 0.95, 1);
        const [cr, cg, cb] = TRACER_INK[ink].core;
        const core = SHOT_FEEL.haloRatio * SHOT_FEEL.coreRatio;
        this.stroke(last, last, -core, -core, 1, cr, cg, cb, 1, 1);
      }
    }
    return shot.landed === null || since < Math.max(path ? SHOT_FEEL.pathLingerS : 0, TRAIL_S * 4);
  }

  private drawReplay({ path, sight, upTo }: NonNullable<typeof this.replay>): void {
    const dashes = 90;
    const [from, to] = sight;
    for (let i = 0; i < dashes; i++) {
      // Dashes bunch up near the player, where the camera passes them slowly.
      const a = from.clone().lerp(to, i / dashes);
      const b = from.clone().lerp(to, (i + 0.5) / dashes);
      this.stroke(a, b, 0.006, 0.006, 0, 0.16, 0.5, 1.5, 0.85, 0.85);
    }
    const count = 220;
    for (let i = 0; i < count; i++) {
      const u = i / count;
      if (u >= upTo) break;
      const pick = (v: number) => {
        const k = Math.min(path.length - 1.001, Math.min(v, upTo) * (path.length - 1));
        return path[Math.floor(k)].clone().lerp(path[Math.floor(k) + 1], k % 1);
      };
      this.stroke(pick(u), pick(u + 1 / count), 0.009, 0.009, 0, 3.2, 0.5, 0.12, 0.9, 0.8);
    }
  }

  private stroke(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, round: number, r: number, g: number, bl: number, alpha: number, cover: number): void {
    if (this.used >= MAX) return;
    const i = this.used++;
    this.a.set([a.x, a.y, a.z], i * 3);
    this.b.set([b.x, b.y, b.z], i * 3);
    this.shape.set([ra, rb, round], i * 3);
    this.color.set([r, g, bl, alpha], i * 4);
    this.cover[i] = cover;
  }

  dispose(): void {
    this.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/** A boat-tailed .223 bullet, nose toward -Z, 1 unit long. */
export function bulletMesh(): THREE.Mesh {
  const profile: [number, number][] = [[0, 0.5], [0.105, 0.5], [0.15, 0.38], [0.15, -0.02], [0.142, -0.16], [0.118, -0.3], [0.075, -0.42], [0.03, -0.49], [0, -0.5]];
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 28);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#c9824d", metalness: 0.95, roughness: 0.24 }));
  m.visible = false;
  return m;
}
