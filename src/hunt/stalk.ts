/**
 * One hunt from the first track to the end of the blood trail. Pure rules: no drawing, no page, no clock of its own.
 * Metres, x east, y up, z south. Heading 0 looks along +z. An engine only has to call tick, fire and pass, and draw what stands in the fields.
 */
import { BUILDS, trace, type P, type Species, type Zone } from "./anatomy";
import { notices, strongest, WOUNDS, type Give, type Stance, type Wound } from "./senses";

export interface Land {
  height: (x: number, z: number) => number;
  /** 0 open, 1 thick wood. */
  wood: (x: number, z: number) => number;
  /** Water and the edge of the map. */
  blocked: (x: number, z: number) => boolean;
}

export interface Drop {
  x: number;
  z: number;
  /** Radius, metres. */
  size: number;
  kind: Wound["blood"] | "track";
  turn: number;
}

export type HuntState = "calm" | "watching" | "fled" | "wounded" | "bedded" | "dead";

export interface Hit {
  zone: Zone;
  enter: P;
  exit: P;
}

export interface Walker {
  x: number;
  z: number;
  /** Metres a second over the ground. */
  speed: number;
  stance: Stance;
}

export class Hunt {
  readonly species: Species;
  it: { x: number; z: number; heading: number; speed: number; graze: number; gait: number; fall: number };
  state: HuntState = "calm";
  /** 0 at ease, 1 gone. */
  alarm = 0;
  gave: Give | "shot" | null = null;
  hits: Hit[] = [];
  trail: Drop[] = [];
  wind: { x: number; z: number };
  /** Metres run since the first hit, and seconds of blood lost. */
  ranM = 0;
  bledS = 0;
  private land: Land;
  private seed: number;
  private goal: { x: number; z: number };
  private restS = 6;
  private grazing = true;
  private toRun = 0;
  private sinceDrop = 0;
  private pool = 0;
  private pooled = 0;

  constructor(setup: { species: Species; land: Land; me: { x: number; z: number }; it: { x: number; z: number }; wind: { x: number; z: number }; seed: number }) {
    this.species = setup.species;
    this.land = setup.land;
    this.seed = Math.max(1, Math.floor(setup.seed));
    this.wind = setup.wind;
    this.it = { ...setup.it, heading: this.rnd() * Math.PI * 2, speed: 0, graze: 1, gait: 0, fall: 0 };
    this.goal = { ...setup.it };
    this.oldTracks(setup.me);
  }

  /** Same numbers on every machine for the same seed. */
  private rnd(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  wound(hit: Hit): void {
    this.hits.push(hit);
    const w = WOUNDS[hit.zone];
    this.toRun = Math.max(this.toRun, w.runM * (0.8 + this.rnd() * 0.4));
    this.state = w.runM === 0 ? "dead" : "wounded";
    this.drop(w.runM === 0 ? 0.16 : 0.09);
  }

  /** The worst hit decides how it ends. */
  get worst(): Wound | null {
    return this.hits.map((h) => WOUNDS[h.zone]).sort((a, b) => a.deadS - b.deadS)[0] ?? null;
  }

  /** Hoof prints from where it spent the last hour, so there is something to follow from the start. */
  private oldTracks(me: { x: number; z: number }): void {
    const { x, z } = this.it;
    const [dx, dz] = [me.x - x, me.z - z];
    const d = Math.hypot(dx, dz) || 1;
    const bend = (this.rnd() - 0.5) * 90;
    const steps = Math.floor((d * 0.8) / 0.62);
    let last = { x, z };
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const side = Math.sin(t * Math.PI) * bend + Math.sin(t * 17) * 4;
      const p = { x: x + dx * t * 0.8 - (dz / d) * side, z: z + dz * t * 0.8 + (dx / d) * side };
      const turn = Math.atan2(last.x - p.x, last.z - p.z);
      if (!this.land.blocked(p.x, p.z)) {
        const off = i % 2 ? 0.07 : -0.07;
        this.trail.push({ x: p.x + Math.cos(turn) * off, z: p.z - Math.sin(turn) * off, size: 0.05 * BUILDS[this.species].tall ** 0.6, kind: "track", turn });
      }
      last = p;
    }
  }

  private drop(size: number): void {
    const w = this.worst;
    if (!w) return;
    const splash = size > 0.08 ? 7 : 1 + Math.floor(this.rnd() * 3);
    for (let i = 0; i < splash; i++) {
      const r = i ? size * (1 + this.rnd() * 3) : 0;
      const a = this.rnd() * Math.PI * 2;
      this.trail.push({ x: this.it.x + Math.cos(a) * r, z: this.it.z + Math.sin(a) * r, size: size * (i ? 0.2 + this.rnd() * 0.5 : 1), kind: w.blood, turn: a });
    }
  }

  /** Away from a point, bending towards cover and round water. */
  private away(from: { x: number; z: number }): number {
    const { x, z } = this.it;
    const straight = Math.atan2(x - from.x, z - from.z);
    let best = straight;
    let top = -Infinity;
    for (let i = -7; i <= 7; i++) {
      const a = straight + i * 0.28;
      let score = -Math.abs(i) * 0.09;
      for (const d of [6, 15, 40, 80]) {
        const [px, pz] = [x + Math.sin(a) * d, z + Math.cos(a) * d];
        if (this.land.blocked(px, pz)) score -= 3;
        score += this.land.wood(px, pz) * 0.12;
      }
      if (score > top) [top, best] = [score, a];
    }
    return best;
  }

  private turnTo(heading: number, rate: number): void {
    const gap = Math.atan2(Math.sin(heading - this.it.heading), Math.cos(heading - this.it.heading));
    this.it.heading += Math.max(-rate, Math.min(rate, gap));
  }

  private step(dt: number, speed: number): void {
    const { it } = this;
    it.speed = speed;
    it.x += Math.sin(it.heading) * speed * dt;
    it.z += Math.cos(it.heading) * speed * dt;
    const tall = BUILDS[this.species].tall;
    it.gait += (speed * dt) / (tall * (speed > 4 ? 3.1 : 1.5));
  }

  tick(dt: number, me: Walker, dark = 0): void {
    const { it, land } = this;
    const run = BUILDS[this.species].run;
    const gap = Math.hypot(me.x - it.x, me.z - it.z);
    if (this.hits.length && this.state !== "dead") {
      this.bledS += dt;
      if (this.bledS >= this.worst!.deadS) this.state = "dead";
    }
    if (this.state === "dead") {
      it.speed *= Math.exp(-dt * 2.4);
      this.step(dt, it.speed < 0.05 ? 0 : it.speed);
      it.fall = Math.min(1, it.fall + dt / 0.7);
      // It keeps bleeding where it lies.
      if (this.pool < 9 && it.speed === 0) {
        this.pool += dt * 3;
        if (Math.floor(this.pool) > this.pooled) {
          this.pooled++;
          this.drop(0.1 + this.pooled * 0.018);
        }
      }
      it.graze = Math.max(0, it.graze - dt);
      return;
    }
    if (this.state === "wounded" || this.state === "fled") {
      it.graze = Math.max(0, it.graze - dt * 4);
      this.turnTo(this.away(me), dt * 3.5);
      // A hit animal slows as it bleeds out or limps.
      const w = this.worst;
      const share = w ? Math.max(0.35, 1 - (this.bledS / Math.max(8, w.deadS)) * 0.5) * (w.blood === "bright" ? 1 : 0.7) : 1;
      const was = { x: it.x, z: it.z };
      this.step(dt, run * share);
      const went = Math.hypot(it.x - was.x, it.z - was.z);
      this.ranM += went;
      if (w) {
        this.sinceDrop += went;
        if (this.sinceDrop > w.gapM) {
          this.sinceDrop = 0;
          this.drop(w.blood === "bright" ? 0.055 : 0.032);
        }
        if (this.ranM > this.toRun) this.state = "bedded";
      } else if (gap > 420 || this.ranM > 420) {
        // Gone to the next meadow. It calms down there and can be stalked again.
        this.state = "calm";
        this.alarm = 0.35;
        this.ranM = 0;
        this.goal = { x: it.x, z: it.z };
      }
      return;
    }
    if (this.state === "bedded") {
      it.speed = 0;
      it.fall = Math.min(0.55, it.fall + dt * 0.5);
      this.sinceDrop += dt;
      if (this.sinceDrop > 20) {
        this.sinceDrop = 0;
        this.drop(0.1);
      }
      // Pushed too early it gets up and runs on.
      if (gap < 28) {
        this.state = "wounded";
        it.fall = 0;
        this.toRun = this.ranM + 120 + this.rnd() * 120;
      }
      return;
    }

    const n = notices({ ...me, cover: Math.min(1, land.wood(me.x, me.z)) }, { x: it.x, z: it.z, heading: it.heading, grazing: it.graze > 0.6 }, this.wind, dark);
    const all = n.scent + n.sight + n.sound;
    this.alarm = Math.max(0, Math.min(1, this.alarm + (all > 0.02 ? all * 0.55 : -0.07) * dt));
    if (all > 0.05) this.gave = strongest(n);
    if (this.alarm >= 1) {
      this.state = "fled";
      this.ranM = 0;
      return;
    }
    this.state = this.alarm > 0.45 ? "watching" : "calm";
    if (this.state === "watching") {
      it.speed = 0;
      it.graze = Math.max(0, it.graze - dt * 3);
      if (all > 0.05) this.turnTo(Math.atan2(me.x - it.x, me.z - it.z), dt * 0.7);
      return;
    }
    // Grazing: some bites, a look round, a few steps on.
    this.restS -= dt;
    if (this.restS > 0) {
      it.speed = 0;
      it.graze = Math.max(0, Math.min(1, it.graze + (this.grazing ? dt : -dt) * 1.3));
      return;
    }
    const [dx, dz] = [this.goal.x - it.x, this.goal.z - it.z];
    if (Math.hypot(dx, dz) < 1) {
      this.restS = 5 + this.rnd() * 9;
      this.grazing = this.rnd() < 0.68;
      for (let i = 0; i < 12; i++) {
        const a = this.rnd() * Math.PI * 2;
        const d = 4 + this.rnd() * 14;
        this.goal = { x: it.x + Math.sin(a) * d, z: it.z + Math.cos(a) * d };
        if (!land.blocked(this.goal.x, this.goal.z) && land.wood(this.goal.x, this.goal.z) < 0.4) break;
      }
      return;
    }
    it.graze = Math.max(0.15, it.graze - dt * 1.3);
    this.turnTo(Math.atan2(dx, dz), dt * 1.4);
    this.step(dt, 0.75);
  }

  /** From the world into the animal's own frame. */
  toOwn([x, y, z]: P): P {
    const { it } = this;
    const [dx, dz] = [x - it.x, z - it.z];
    const [s, c] = [Math.sin(it.heading), Math.cos(it.heading)];
    return [dx * c - dz * s, y - this.land.height(it.x, it.z), dx * s + dz * c];
  }

  /** The bullet's way through the last metres. A miss frightens it as well. */
  fire(from: P, to: P): Hit | null {
    const a = this.toOwn(from);
    const b = this.toOwn(to);
    // Only the part near the animal needs a close look.
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const long = Math.hypot(d[0], d[1], d[2]);
    const mid = Math.max(0, Math.min(1, -(a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / long ** 2));
    const reach = 2.6 / long;
    const at = (t: number): P => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    const hit = this.state === "dead" ? null : trace(BUILDS[this.species], this.it.graze, at(mid - reach), at(mid + reach));
    if (hit) this.wound(hit);
    else if (this.state === "calm" || this.state === "watching") {
      this.state = "fled";
      this.gave = "shot";
      this.ranM = 0;
    }
    return hit;
  }

  /** Sit and wait. A bedded animal that is left alone stays where it is. */
  pass(seconds: number): void {
    if (this.state !== "bedded" && this.state !== "wounded") return;
    this.bledS += seconds;
    this.state = this.bledS >= this.worst!.deadS ? "dead" : "bedded";
    this.it.speed = 0;
    if (this.state === "dead") this.it.fall = 1;
  }
}
