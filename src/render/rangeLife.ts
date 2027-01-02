/**
 * Everything that makes the line look like a busy weekend: the player's own body, shooters on the next lanes,
 * people talking, a range officer walking the line, cars, bags, brass and bins.
 */

import { FlashGate } from "../game/access";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Position } from "../data/schema";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { setFiringLine, type Calibre } from "../game/audio";
import { headGear, Person, Shooter, STILL, type BodyState, type PersonId } from "./people";
import { BIPOD_HEAD, BORE_ABOVE_FEET_M } from "./rifleModel";
import { joinStill } from "./batch";
import { photographed } from "./materials";
import { LANE, pillowGeometry, squeezed } from "./rangeEnv";
import { labelTexture, paperTexture } from "./textures";

/** Height of the bipod head over a bench whose boards top out at 0.82 m. */
export const RIFLE_ON_BENCH_Y = 0.82 + BORE_ABOVE_FEET_M + BIPOD_HEAD.y;
const PROPS = "./__cursor/assets/range/props/";

interface Neighbour {
  x: number;
  rifle: THREE.Group;
  body: Shooter;
  state: BodyState;
  flash: THREE.Sprite;
  lit?: boolean;
  phase: number;
}

const LINE: { lane: number; id: PersonId; calibre: Calibre; cap?: string; muffs: string }[] = [
  { lane: -1, id: "man_vest", calibre: ".308", cap: "#4c4632", muffs: "#262a2c" },
  { lane: 1, id: "man_beanie", calibre: ".22lr", muffs: "#a33a22" },
  { lane: 2, id: "man_hood", calibre: ".223", muffs: "#30383f" },
];

/** Parked cars, tables and bags: file, then [x, z, turn in degrees, height] for each copy. */
const PLACED: Record<string, [number, number, number, number?][]> = {
  "pickup-truck": [[-7.5, 11.5, 168], [9.6, 12.2, 192]],
  suv: [[-3.6, 12, 183], [13.4, 11.4, 176]],
  "estate-car": [[1.2, 11.8, 175], [5.4, 12.1, 186]],
  "picnic-table": [[5.1, 6.4, 12]],
  "cooler-box": [[4.0, 7.4, 70], [-8.6, 2.2, 90]],
  "ammo-can": [[0.66, 0.42, 15, 0.82], [-2.62, 0.82, -20, 0.82], [3.8, 0.8, 80, 0.82], [6.95, 0.8, 5, 0.82], [-1.5, 1.7, 40], [2.35, 1.5, 100]],
  "cash-duffel-bag": [[1.35, 1.75, 25], [-4.75, 1.9, 100], [4.9, 1.9, -10]],
  "waste-bin": [[-9.3, 3.9, 180], [8, 4, 180]],
  "red-folding-bistro-chair": [[-7.6, 3.3, 160], [-5.3, 3.7, 200], [4.2, 5.2, 10], [7.7, 3.2, 170]],
  "traffic-cone": [[-9.9, 6.6, 0], [11.3, 6.6, 0]],
  "pine-supply-crate": [[-9.3, 0.9, 5], [11.55, 1.3, -12]],
  "two-tone-tackle-box": [[1.2, 0.9, 95], [-6.0, 0.3, 80, 0.82]],
  "camera-tripod": [[1.32, 0.35, 0], [-4.75, 0.35, 40], [7.55, 0.45, 15]],
};

export class RangeLife {
  /** Width, height and length of every prop as it stands here, metres. For the check against real ones. */
  readonly sizes: Record<string, number[]> = {};
  /** Strength of the flashes along the line, and never more than three in a second. */
  flash = 1;
  flashes = new FlashGate();
  readonly group = new THREE.Group();
  private self: Shooter | null = null;
  private selfParts: THREE.Object3D[] = [];
  private rearBag: THREE.Mesh | null = null;
  private bagRest = new Float32Array();
  private bagSqueeze = -1;
  private line: Neighbour[] = [];
  private walkers: Person[] = [];
  private officer: { person: Person; dir: 1 | -1; pause: number } | null = null;
  private gone = false;
  private readonly prone: boolean;
  private readonly hasBench: (x: number) => boolean;
  /** True once every person and prop is in place, or has failed to load. */
  settled = false;

  constructor(
    private loader: GLTFLoader,
    private rifle: THREE.Object3D,
    private ground: (x: number, z: number) => number,
    crowd: boolean,
    private pose: Position,
    /** Out in the open there is no line, no car park and no table. */
    private alone = false,
    /** Runs body sums with the firing point at the origin, wherever it lies on the land. */
    private atBench: (sums: () => void) => void = (sums) => sums(),
    /** Half the width people and things may use. A tunnel has no room for five lanes and a car park. */
    private halfM = 20,
    /** Lanes that have a bench. What lies on one goes where there is one, and nobody sits behind a missing one. */
    benches: readonly number[] = [-2, -1, 0, 1, 2],
  ) {
    this.hasBench = (x) => benches.includes(Math.round(x / LANE)) && !(pose === "barricade" && Math.abs(x) < 1);
    this.prone = pose === "prone";
    if (alone) {
      void this.seatPlayer().catch((err) => console.warn("People did not load. Run npm run assets.", err)).then(() => (this.settled = true));
      return;
    }
    this.still();
    const fail = (err: unknown) => console.warn("People or props did not load. Run npm run assets.", err);
    const parts = [this.seatPlayer(), this.placeProps(), ...(crowd ? [this.fillLine()] : [])];
    void Promise.all(parts.map((part) => part.catch(fail))).then(() => (this.settled = true));
  }

  dispose(): void {
    this.gone = true;
    setFiringLine([], () => undefined);
  }

  /** The player's own body is not drawn while looking through the scope: the camera is that man. */
  showPlayer(view: "none" | "hands" | "body"): void {
    for (const part of this.selfParts) part.visible = view !== "none";
    if (this.self) this.self.headless = view === "hands";
  }

  tick(dt: number, time: number, own: BodyState): void {
    if (this.self) {
      this.self.update(own);
      // The stool goes with him sideways; the mat stays where it lies.
      if (this.rearBag) this.rearBag.position.set(Math.sin(this.rifle.rotation.y) * 0.61, this.prone ? 0.14 : 0.915, -0.14 + Math.cos(this.rifle.rotation.y) * 0.61);
      this.squeezeBag(own, dt);
      if (!this.prone) this.selfParts[1].position.set(this.self.scoot.x, 0, this.self.scoot.z);
    }
    for (const n of this.line) {
      n.state.recoil *= Math.exp(-dt * 7);
      n.state.breath = (time / 4.4 + n.phase) % 1;
      n.state.trigger = 0.25 + 0.75 * Math.max(0, n.state.recoil);
      n.rifle.rotation.set(n.state.recoil * 0.028 + Math.sin(time * 0.7 + n.phase * 9) * 0.0016, Math.sin(time * 0.43 + n.phase * 5) * 0.004, 0);
      n.rifle.position.z = n.rifle.userData.z + n.state.recoil * 0.024;
      n.flash.visible = n.lit === true && n.state.recoil > 0.72;
      if (n.flash.visible) n.flash.material.opacity = 0.9 * this.flash;
      n.body.update(n.state);
    }
    for (const walker of this.walkers) walker.mixer.update(dt);
    this.walk(dt);
  }

  /** The left hand closes round the bag to lift the stock: narrower in the middle, higher, with folds in the cloth. */
  private squeezeBag(own: BodyState, dt: number): void {
    if (!this.rearBag?.visible) return;
    const want = own.holding ? 1 : 0.3 + 0.12 * Math.sin(own.breath * Math.PI * 2);
    const now = this.bagSqueeze < 0 ? want : this.bagSqueeze + (want - this.bagSqueeze) * Math.min(1, dt * 5);
    if (Math.abs(now - this.bagSqueeze) < 0.004) return;
    this.bagSqueeze = now;
    const at = this.rearBag.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < at.count; i++) at.setXYZ(i, ...squeezed(this.bagRest[i * 3], this.bagRest[i * 3 + 1], this.bagRest[i * 3 + 2], now));
    at.needsUpdate = true;
    this.rearBag.geometry.computeVertexNormals();
  }

  private walk(dt: number): void {
    const o = this.officer;
    if (!o) return;
    const root = o.person.root;
    if (o.pause > 0) {
      o.pause -= dt;
      if (o.pause <= 0) o.person.play("walk");
    } else {
      root.position.x += o.dir * dt * 1.15;
      if (root.position.x * o.dir > Math.min(8, this.halfM - 0.9)) {
        o.dir = o.dir === 1 ? -1 : 1;
        o.pause = 5 + Math.random() * 6;
        o.person.play("idle_look_around");
      }
    }
    const want = o.pause > 0 ? Math.PI : o.dir * (Math.PI / 2);
    const turn = Math.atan2(Math.sin(want - root.rotation.y), Math.cos(want - root.rotation.y));
    root.rotation.y += turn * Math.min(1, dt * 3);
    o.person.mixer.update(dt);
  }

  private async seatPlayer(): Promise<void> {
    const person = await Person.load(this.loader, "shooter");
    if (this.gone) return;
    headGear(person, { cap: "#2e3b2c", muffs: "#3a4a34", glasses: true });
    this.group.add(person.root);
    this.atBench(() => {
      this.rifle.updateWorldMatrix(true, false);
      this.self = new Shooter(person, this.rifle, this.prone, this.alone && this.pose === "kneeling");
    });
    this.rearBag = new THREE.Mesh(pillowGeometry(), photographed("fabric"));
    this.bagRest = Float32Array.from(this.rearBag.geometry.getAttribute("position").array);
    this.bagSqueeze = -1;
    this.rearBag.scale.set(0.07, this.prone ? 0.09 : 0.1, 0.075);
    this.rearBag.castShadow = this.rearBag.receiveShadow = true;
    this.group.add(this.rearBag);
    const kneeling = this.alone && this.pose === "kneeling";
    // On a bare knee there is nothing to put a bag on.
    this.rearBag.visible = !kneeling && (this.alone || this.pose !== "barricade");
    this.selfParts = [person.root, this.prone ? this.mat() : kneeling ? new THREE.Group() : this.stool(this.self!)];
  }

  /** Padded mat for the prone position. */
  private mat(): THREE.Group {
    const g = new THREE.Group();
    const cloth = photographed("fabric", "#8a9478", 0.9);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 2.5), cloth);
    pad.position.set(0, 0.035, 0.95);
    g.add(pad);
    g.traverse((n) => {
      n.castShadow = true;
      n.receiveShadow = true;
    });
    this.group.add(g);
    return g;
  }

  private stool(body: Shooter): THREE.Group {
    const g = new THREE.Group();
    const pad = new THREE.MeshStandardMaterial({ color: "#2b2d2e", roughness: 0.8 });
    const leg = new THREE.MeshStandardMaterial({ color: "#77736b", roughness: 0.4, metalness: 0.7 });
    const { x, z } = body.hipPosition;
    const h = body.seatHeight;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.06, 28), pad);
    seat.position.set(x, h - 0.03, z + 0.03);
    g.add(seat);
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (Math.PI / 2);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, h - 0.04, 10), leg);
      rod.position.set(x + Math.cos(a) * 0.17, (h - 0.05) / 2, z + 0.03 + Math.sin(a) * 0.17);
      rod.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
      g.add(rod);
    }
    g.traverse((n) => {
      n.castShadow = true;
      n.receiveShadow = true;
    });
    this.group.add(joinStill(g));
    return g;
  }

  private async fillLine(): Promise<void> {
    const lanes = LINE.filter((s) => Math.abs(s.lane * LANE) + 1 < this.halfM && this.hasBench(s.lane * LANE));
    const glow = new THREE.SpriteMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, map: flashTexture() });
    await Promise.all(
      lanes.map(async (spot, i) => {
        const person = await Person.load(this.loader, spot.id);
        if (this.gone) return;
        headGear(person, { cap: spot.cap, muffs: spot.muffs, glasses: true });
        const rifle = onePiece(this.rifle);
        rifle.position.set(spot.lane * LANE, RIFLE_ON_BENCH_Y, -0.14);
        rifle.rotation.set(0, 0, 0);
        rifle.userData.z = -0.14;
        const flash = new THREE.Sprite(glow);
        flash.scale.setScalar(0.34);
        flash.position.set(0, 0.024, -0.5);
        flash.visible = false;
        rifle.add(flash);
        this.group.add(rifle, person.root);
        rifle.updateWorldMatrix(true, true);
        const body = new Shooter(person, rifle);
        this.stool(body);
        this.line.push({ x: spot.lane * LANE, rifle, body, flash, state: { ...STILL, holding: false }, phase: i * 0.37 });
      }),
    );
    if (this.gone) return;
    // The gun that is heard is the gun that moves.
    setFiringLine(
      lanes.map((s) => ({ calibre: s.calibre, x: s.lane * LANE })),
      (shot) => {
        const who = this.line.find((n) => Math.abs(n.x - shot.x) < 0.1);
        if (!who) return;
        who.state.recoil = 1;
        who.lit = this.flash > 0 && this.flashes.open(performance.now() / 1000);
      },
    );

    const pair: [PersonId, string, number, number, number, string][] = [
      ["man_hood", "talk", 2.15, 5.3, 1.35, "#30383f"],
      ["man_vest", "listen", 3.1, 5.45, -1.6, "#a33a22"],
    ];
    for (const [id, clip, x, z, turn, muffs] of pair) {
      const person = await Person.load(this.loader, id);
      if (this.gone) return;
      headGear(person, { muffs, cap: clip === "listen" ? "#39424c" : undefined, glasses: clip === "listen" });
      person.root.position.set(x, 0.02, z);
      person.root.rotation.y = turn;
      person.play(clip, 0, x * -1);
      person.mixer.update(0.01);
      this.group.add(person.root);
      this.walkers.push(person);
    }
    const person = await Person.load(this.loader, "man_officer");
    if (this.gone) return;
    headGear(person, { cap: "#5a4632", muffs: "#1c1e20", glasses: true });
    person.root.position.set(3.4, 0.02, 2.95);
    person.root.rotation.y = -Math.PI / 2;
    person.play("walk", 0);
    this.group.add(person.root);
    this.officer = { person, dir: -1, pause: 0 };
  }

  /** Spotting scopes wait for their tripods, so none hangs in the air. */
  private onTripods: THREE.Object3D[] = [];

  private async placeProps(): Promise<void> {
    // Two lots, so a view downrange does not draw the car park.
    const beside = new THREE.Group();
    const behind = new THREE.Group();
    await Promise.all(
      Object.entries(PLACED).map(async ([file, spots]) => {
        const { scene } = await this.loader.loadAsync(`${PROPS}${file}.glb`);
        if (this.prone) spots = spots.filter(([x, , , y]) => !(y && Math.abs(x) < 1));
        spots = spots.filter(([x, , , y]) => !y || this.hasBench(x));
        if (this.halfM < 20) spots = spots.filter(([x, z]) => Math.abs(x) < this.halfM - 0.5 && z < 5.4);
        if (!spots.length) return;
        if (this.gone) return;
        if (file === "camera-tripod") this.group.add(...this.onTripods);
        scene.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(scene);
        const lift = bounds.min.y;
        this.sizes[file] = bounds.getSize(new THREE.Vector3()).toArray();
        scene.traverse((node) => {
          if (!(node instanceof THREE.Mesh)) return;
          for (const m of [node.material].flat()) {
            if (!(m instanceof THREE.MeshPhysicalMaterial) || !m.transmission) continue;
            // Real refraction makes three.js draw the whole range a second time. Tinted glass reads the same from here.
            m.transmission = 0;
            m.color.set("#0f1416");
            m.roughness = 0.06;
            m.metalness = 0.4;
          }
          for (const [x, z, turn, y] of spots) {
            const copy = new THREE.Mesh(node.geometry, node.material);
            new THREE.Matrix4()
              .makeRotationY((turn * Math.PI) / 180)
              .setPosition(x, (y ?? (Math.abs(z - 1.4) < 3.1 || z > 6.5 ? 0.02 : this.ground(x, z))) - lift, z)
              .multiply(node.matrixWorld)
              .decompose(copy.position, copy.quaternion, copy.scale);
            copy.castShadow = copy.receiveShadow = true;
            (z > 6 ? behind : beside).add(copy);
          }
        });
      }),
    );
    if (!this.gone) this.group.add(joinStill(beside), joinStill(behind));
  }

  /** Brass, spotting scopes, rifle cases, used sheets, a sign: small shapes made here. */
  private still(): void {
    const still = new THREE.Group();
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const brass = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.0048, 0.0048, 0.045, 8),
      new THREE.MeshStandardMaterial({ color: "#c79a45", roughness: 0.3, metalness: 0.95 }),
      260,
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < brass.count; i++) {
      const lane = Math.floor(rnd() * 5) - 2;
      const onBench = i % 9 === 0 && this.hasBench(lane * LANE);
      const x = lane * LANE + 0.35 + (onBench ? rnd() * 0.45 : (rnd() + rnd()) * 0.75);
      const z = onBench ? 0.15 + rnd() * 0.7 : 0.2 + rnd() * 1.9;
      m.makeRotationFromEuler(new THREE.Euler(Math.PI / 2, 0, rnd() * Math.PI * 2)).setPosition(x, onBench ? 0.825 : 0.026, z);
      brass.setMatrixAt(i, m);
    }
    brass.receiveShadow = true;
    still.add(brass);

    const dark = new THREE.MeshStandardMaterial({ color: "#1f2223", roughness: 0.55, metalness: 0.2 });
    const tube = new THREE.MeshStandardMaterial({ color: "#3c4238", roughness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: "#1c2333", roughness: 0.05, metalness: 0.9 });
    for (const [x, , , ] of PLACED["camera-tripod"]) {
      const z = PLACED["camera-tripod"].find((p) => p[0] === x)![1];
      const spot = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.17, 20), tube);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.032, 0.13, 20), tube);
      bell.position.y = 0.14;
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), glass);
      lens.rotation.x = -Math.PI / 2;
      lens.position.y = 0.206;
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.07, 16), dark);
      eye.position.y = -0.115;
      spot.add(body, bell, lens, eye);
      spot.rotation.x = -Math.PI / 2;
      spot.position.set(x, 1.4, z - 0.02);
      this.onTripods.push(spot);
    }

    // Hard rifle cases behind the benches.
    for (const [x, z, turn] of [[-3.9, 1.75, 0.2], [3.95, 2.05, -0.15], [0.9, 2.3, 1.45], [7.2, 1.9, 0.1]]) {
      const box = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.34), dark);
      const seam = new THREE.Mesh(new THREE.BoxGeometry(1.09, 0.012, 0.35), new THREE.MeshStandardMaterial({ color: "#0f1011", roughness: 0.7 }));
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 8, 16, Math.PI), dark);
      handle.position.z = 0.17;
      handle.rotation.x = Math.PI / 2;
      box.add(shell, seam, handle);
      for (const lx of [-0.38, 0.38]) {
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.012), new THREE.MeshStandardMaterial({ color: "#8b8d8f", metalness: 0.8, roughness: 0.35 }));
        latch.position.set(lx, 0, 0.175);
        box.add(latch);
      }
      box.position.set(x, 0.085, z);
      box.rotation.y = turn;
      still.add(box);
    }

    // Shot sheets leaning on the crates and the end bench.
    const used = new THREE.MeshStandardMaterial({ map: paperTexture("mishen4", true), roughness: 0.85, side: THREE.DoubleSide });
    for (const [x, z, turn] of [[-8.75, 0.95, 1.2], [11, 1.4, -1.1], [-7.35, 0.62, 0.1]]) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.594), used);
      sheet.position.set(x, 0.3, z);
      sheet.rotation.set(-0.22, turn, 0, "YXZ");
      still.add(sheet);
    }
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.4),
      new THREE.MeshStandardMaterial({ map: labelTexture("ATIŞ HATTI", "#efe4cc", "#1c1914", 512, 136), roughness: 0.8, side: THREE.DoubleSide }),
    );
    sign.position.set(-8.4, 2.1, 3.42);
    sign.rotation.y = Math.PI;
    still.add(sign);
    still.traverse((node) => {
      if (node instanceof THREE.Mesh && node !== brass) node.castShadow = node.receiveShadow = true;
    });
    joinStill(still);
    for (const spot of this.onTripods) joinStill(spot);
    this.group.add(still);
  }
}

/** The bench rifle has some sixty parts. A neighbour's copy is one mesh per material. */
function onePiece(source: THREE.Object3D): THREE.Group {
  source.updateWorldMatrix(true, true);
  const home = source.matrixWorld.clone().invert();
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  source.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || Array.isArray(node.material)) return;
    // Nobody reads the lettering on the next bench.
    if (node.name.startsWith("mark")) return;
    const from = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry;
    const flat = new THREE.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) {
      const attribute = from.getAttribute(name);
      const out = new Float32Array(from.getAttribute("position").count * size);
      if (attribute) for (let i = 0; i < attribute.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = attribute.getComponent(i, k);
      flat.setAttribute(name, new THREE.BufferAttribute(out, size));
    }
    flat.applyMatrix4(node.matrixWorld.clone().premultiply(home));
    byMaterial.set(node.material, [...(byMaterial.get(node.material) ?? []), flat]);
  });
  const g = new THREE.Group();
  for (const [material, parts] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    mesh.castShadow = !(material instanceof THREE.MeshPhysicalMaterial);
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

function flashTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, "#fffbe8");
  g.addColorStop(0.3, "rgba(255, 196, 110, 0.8)");
  g.addColorStop(1, "rgba(255, 140, 40, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
