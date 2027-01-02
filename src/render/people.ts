/**
 * People on the range: Microsoft Rocketbox avatars (MIT). The shooter is posed by inverse kinematics from
 * points on the rifle, so hands, cheek and shoulder stay on it wherever it is aimed.
 */

import { snap } from "../game/feel";
import * as THREE from "three";
import { joinStill } from "./batch";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const PEOPLE = "./__cursor/assets/range/people/";
export type PersonId = "shooter" | "man_vest" | "man_beanie" | "man_hood" | "man_officer";

/** What the body is doing this frame. */
export interface BodyState {
  /** 0 to 1 through one breath, as in the shooter model. */
  breath: number;
  holding: boolean;
  /** 0 to 1 press of the trigger. */
  trigger: number;
  /** 1 at the shot, falling to 0 as the body settles. */
  recoil: number;
  /** 0 to 1 through a magazine change, 0 when idle. */
  reload?: number;
}

export const STILL: BodyState = { breath: 0.8, holding: true, trigger: 0, recoil: 0 };

const loads = new Map<string, Promise<GLTF>>();
function load(loader: GLTFLoader, name: string): Promise<GLTF> {
  let got = loads.get(name);
  if (!got) loads.set(name, (got = loader.loadAsync(`${PEOPLE}${name}.glb`)));
  return got;
}

const V = () => new THREE.Vector3();
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();

export class Person {
  readonly root = new THREE.Group();
  readonly bones = new Map<string, THREE.Object3D>();
  readonly mixer: THREE.AnimationMixer;
  readonly gaze = new THREE.Vector3(0, 0, 1);
  readonly crown = new THREE.Vector3(0, 1, 0);
  private clips: THREE.AnimationClip[];
  private playing: THREE.AnimationAction | null = null;
  private pose = new Map<THREE.Object3D, { p: THREE.Vector3; q: THREE.Quaternion }>();

  private constructor(model: THREE.Object3D, clips: THREE.AnimationClip[]) {
    this.root.add(model);
    model.traverse((node) => {
      if (node.name.startsWith("Bip01")) this.bones.set(node.name.replace(/^Bip01_?/, "").replace(/_/g, " "), node);
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = true;
      node.receiveShadow = true;
      for (const material of [node.material].flat() as THREE.MeshStandardMaterial[]) material.envMapIntensity = 0.7;
    });
    // The rest pose looks level along +Z. Remember that in the head's own frame.
    this.root.updateWorldMatrix(true, true);
    // A posed body leaves the ball measured in the rest pose, so it gets a much bigger one.
    model.traverse((node) => {
      if (!(node instanceof THREE.SkinnedMesh)) return;
      node.computeBoundingSphere();
      node.boundingSphere!.radius *= 2;
    });
    const head = this.bone("Head").getWorldQuaternion(new THREE.Quaternion()).invert();
    this.gaze.applyQuaternion(head);
    this.crown.applyQuaternion(head);
    this.clips = clips;
    this.mixer = new THREE.AnimationMixer(model);
  }

  static async load(loader: GLTFLoader, id: PersonId): Promise<Person> {
    const [body, moves] = await Promise.all([load(loader, id), load(loader, "moves")]);
    return new Person(cloneSkinned(body.scene), moves.animations);
  }

  bone(name: string): THREE.Object3D {
    const found = this.bones.get(name);
    if (!found) throw new Error(`No bone ${name}`);
    return found;
  }

  at(name: string, out: THREE.Vector3): THREE.Vector3 {
    return this.bone(name).getWorldPosition(out);
  }

  play(name: string, fade = 0.4, offset = 0): void {
    const clip = this.clips.find((c) => c.name === name);
    if (!clip) return;
    const next = this.mixer.clipAction(clip);
    next.reset().fadeIn(this.playing ? fade : 0).play();
    next.time = offset % clip.duration;
    this.playing?.fadeOut(fade);
    this.playing = next;
  }

  /** Freeze one frame of a clip as the pose that `rest()` returns to. */
  freeze(name: string, time = 0): void {
    this.play(name, 0, time);
    this.mixer.update(0);

    this.snapshot();
  }

  snapshot(): void {
    for (const bone of this.bones.values()) this.pose.set(bone, { p: bone.position.clone(), q: bone.quaternion.clone() });
  }

  rest(): void {
    for (const [bone, { p, q }] of this.pose) {
      bone.position.copy(p);
      bone.quaternion.copy(q);
    }
    this.root.updateWorldMatrix(true, true);
  }

  /** Rotate a bone by a world-space turn. */
  turn(bone: THREE.Object3D, delta: THREE.Quaternion): void {
    bone.parent!.getWorldQuaternion(q2);
    bone.getWorldQuaternion(q3).premultiply(delta);
    bone.quaternion.copy(q2.invert().multiply(q3));
    bone.updateWorldMatrix(false, true);
  }

  turnAbout(name: string, axis: THREE.Vector3, angle: number): void {
    this.turn(this.bone(name), q1.setFromAxisAngle(axis, angle));
  }

  /** Bend a chain of joints until the effector reaches the target. Each joint takes a share. */
  reachWith(chain: string[], effector: (out: THREE.Vector3) => THREE.Vector3, target: THREE.Vector3, share = 0.5, rounds = 6): void {
    for (let i = 0; i < rounds; i++) {
      for (const name of chain) {
        const bone = this.bone(name);
        bone.getWorldPosition(v1);
        effector(v2).sub(v1).normalize();
        v3.copy(target).sub(v1).normalize();
        q1.setFromUnitVectors(v2, v3);
        q1.slerp(q2.identity(), 1 - share);
        this.turn(bone, q1);
      }
    }
  }

  /** Two-bone reach with the middle joint pushed toward `pole`. Lengths never change. */
  limb(upper: string, lower: string, end: string, target: THREE.Vector3, pole: THREE.Vector3): void {
    const a = this.at(upper, v1).clone();
    const b = this.at(lower, v2).clone();
    const c = this.at(end, v3).clone();
    const l1 = a.distanceTo(b);
    const l2 = b.distanceTo(c);
    const dir = v4.copy(target).sub(a);
    const d = Math.min(Math.max(dir.length(), Math.abs(l1 - l2) + 0.01), (l1 + l2) * 0.998);
    dir.normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const side = v5.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = a.clone().addScaledVector(dir, along).addScaledVector(side, out);
    const tip = a.clone().addScaledVector(dir, d);
    this.turn(this.bone(upper), q1.setFromUnitVectors(b.clone().sub(a).normalize(), elbow.clone().sub(a).normalize()));
    this.at(lower, v1);
    this.at(end, v2).sub(v1).normalize();
    this.turn(this.bone(lower), q1.setFromUnitVectors(v2, tip.sub(v1).normalize()));
  }

  /** Point a hand: `fingers` is wrist to knuckles, `thumbSide` is little finger to index. */
  hand(side: "L" | "R", fingers: THREE.Vector3, thumbSide: THREE.Vector3): void {
    this.handBasis(side, m1);
    basis(fingers, thumbSide, m2);
    q1.setFromRotationMatrix(m2.multiply(m1.transpose()));
    this.turn(this.bone(`${side} Hand`), q1);
  }

  private handBasis(side: "L" | "R", out: THREE.Matrix4): THREE.Matrix4 {
    const wrist = this.at(`${side} Hand`, v1);
    const fingers = this.at(`${side} Finger2`, v2).sub(wrist);
    const across = this.at(`${side} Finger1`, v3).sub(this.at(`${side} Finger4`, v4));
    return basis(fingers, across, out);
  }

  /** Curl one finger toward the palm. Angles in radians for the three joints. */
  curl(side: "L" | "R", finger: number, angles: [number, number, number]): void {
    const across = this.at(`${side} Finger1`, V()).sub(this.at(`${side} Finger4`, v4)).normalize();
    // The palm faces opposite ways on the two hands for the same finger order.
    const sign = side === "R" ? 1 : -1;
    ["", "1", "2"].forEach((joint, i) => this.turnAbout(`${side} Finger${finger}${joint}`, across, angles[i] * sign));
  }
}

function basis(forward: THREE.Vector3, up: THREE.Vector3, out: THREE.Matrix4): THREE.Matrix4 {
  const f = forward.clone().normalize();
  const u = up.clone().addScaledVector(f, -up.dot(f)).normalize();
  return out.makeBasis(f, u, f.clone().cross(u));
}

/** Points on the rifle, in the frame of its pivot (muzzle toward -Z). Measured on the carbine model. */
const RIFLE = {
  butt: new THREE.Vector3(0, 0.0, 0.66),
  eye: new THREE.Vector3(0, 0.094, 0.512),
  gripWrist: new THREE.Vector3(0.032, -0.05, 0.462),
  /** Left side of the handguard, behind the bipod. The arm is nearly straight here. */
  guardWrist: new THREE.Vector3(-0.056, -0.03, 0.212),
  magWrist: new THREE.Vector3(-0.06, -0.24, 0.31),
};

const SPINE = ["Spine", "Spine1", "Spine2"];

/** A man behind a rifle, at a bench or lying on a mat. Call `update` after the rifle has been turned. */
export class Shooter {
  private hip = V();
  private home = V();
  /** How far the body has moved off its first seat to stay behind the butt. */
  readonly scoot = V();
  private seatY = 0;

  constructor(
    readonly person: Person,
    private rifle: THREE.Object3D,
    private prone = false,
    private kneel = false,
  ) {
    if (prone) person.snapshot();
    else person.freeze("sit_table_idle", 0.2);
    this.settle();
  }

  /** Height of the seat under this body, metres. */
  get seatHeight(): number {
    return this.seatY;
  }

  get hipPosition(): THREE.Vector3 {
    return this.hip;
  }

  private rifleBase(): THREE.Matrix4 {
    // Rest direction of the rifle: same place, no pan or tilt.
    return m1.makeTranslation(this.rifle.getWorldPosition(v1));
  }

  /** Sit the body so the shoulder meets the butt with the rifle pointing straight at the target. */
  private settle(): void {
    const { person } = this;
    person.root.position.set(0, 0, 0);
    if (this.prone) {
      // Face down, head downrange, legs a few degrees off to the left of the bore.
      person.root.quaternion.setFromRotationMatrix(m2.makeBasis(v1.set(-1, 0, 0), v2.set(0, 0, -1), v3.set(0, -1, 0)));
      person.root.quaternion.premultiply(q1.setFromAxisAngle(v1.set(0, 1, 0), -0.16));
    } else {
      // The avatars face +Z. A right-handed shooter sits a little open to the right of the line.
      person.root.rotation.y = Math.PI - 0.3;
    }
    person.rest();
    this.lean();
    const butt = RIFLE.butt.clone().applyMatrix4(this.rifleBase());
    this.pocket(v2);
    person.root.position.set(butt.x - v2.x, butt.y - v2.y, butt.z - v2.z);
    person.root.updateWorldMatrix(true, true);
    this.home.copy(person.root.position);
    person.at("Pelvis", this.hip);
    this.seatY = this.hip.y - 0.13;
  }

  /** Hollow of the right shoulder, on the surface of the jacket. */
  private pocket(out: THREE.Vector3): THREE.Vector3 {
    const shoulder = this.person.at("R UpperArm", out);
    const neck = this.person.at("Neck", v5);
    const y = shoulder.y;
    out.lerp(neck, 0.62);
    out.y = y + 0.028;
    out.z -= this.prone ? 0.05 : 0.085;
    return out;
  }

  private eye(out: THREE.Vector3): THREE.Vector3 {
    return this.person.at("REye", out);
  }

  private lean(): void {
    const right = v4.set(1, 0, 0);
    if (this.prone) {
      for (const name of SPINE) this.person.turnAbout(name, right.clone(), 0.13);
      for (const [side, out] of [["L", -0.2], ["R", 0.2]] as const) {
        this.person.turnAbout(`${side} Thigh`, new THREE.Vector3(0, 1, 0), out);
        this.person.turnAbout(`${side} Foot`, new THREE.Vector3(1, 0, 0), -0.5);
      }
      return;
    }
    this.person.turnAbout("Spine", right.clone(), -0.52);
    this.person.turnAbout("Spine1", right.clone(), -0.12);
    this.person.turnAbout("Spine2", right.clone(), -0.06);
  }

  /** In the player's own eyes the head is not drawn. Hands and arms stay. */
  headless = false;

  update(state: BodyState): void {
    const { person, rifle } = this;
    person.bone("Head").scale.setScalar(1);
    rifle.updateWorldMatrix(true, false);
    person.rest();
    this.lean();
    const on = (p: THREE.Vector3) => p.clone().applyMatrix4(rifle.matrixWorld);
    const dir = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).transformDirection(rifle.matrixWorld);

    // Chest rises on the inhale and stays put while the breath is held.
    const lungs = state.holding ? 0 : Math.max(0, Math.sin(Math.PI * Math.min(1, state.breath / 0.72)));
    // The torso follows the butt. Recoil drives the shoulder back and up, and it comes forward again.
    const butt = on(RIFLE.butt);
    butt.y += lungs * 0.006;
    butt.z += state.recoil * 0.028;
    person.root.position.copy(this.home);
    person.root.updateWorldMatrix(true, true);
    person.reachWith(SPINE, (out) => this.pocket(out), butt, 0.35, 5);
    // Past what the spine can bend, he scoots over, seat and all.
    this.scoot.copy(butt).sub(this.pocket(v2));
    person.root.position.add(this.scoot);
    person.root.updateWorldMatrix(true, true);

    // Head down on the stock, looking along the tube.
    const eye = on(RIFLE.eye);
    eye.z += state.recoil * 0.02;
    eye.y += state.recoil * 0.006;
    this.face(dir(0, 0, -1), -0.2);
    // The collarbones hang off the neck in this skeleton. Bend the neck without dragging the shoulders along.
    const collar = (["L Clavicle", "R Clavicle"] as const).map((name) => ({ bone: person.bone(name), was: person.bone(name).getWorldQuaternion(new THREE.Quaternion()), at: person.at(name, V()) }));
    // Turning the head level again moves the eye, so the neck is corrected for that a few times.
    const goal = eye.clone();
    for (let i = 0; i < 4; i++) {
      person.reachWith(["Neck"], (out) => this.eye(out), goal, 0.6, 4);
      this.face(dir(0, 0, -1), -0.2);
      goal.add(eye).sub(this.eye(v2));
    }
    // Heads come forward onto the stock, further than this skeleton's neck bends. The last few centimetres are a stretch.
    const neck = person.bone("Neck");
    const short = eye.clone().sub(this.eye(v2)).clampLength(0, 0.065);
    neck.position.copy(neck.parent!.worldToLocal(person.at("Neck", v3).add(short)));
    neck.updateWorldMatrix(false, true);
    for (const { bone, was, at } of collar) {
      bone.position.copy(bone.parent!.worldToLocal(at.clone()));
      person.turn(bone, was.clone().multiply(bone.getWorldQuaternion(new THREE.Quaternion()).invert()));
    }

    person.limb("R UpperArm", "R Forearm", "R Hand", on(RIFLE.gripWrist), v1.set(0.75, -1, 0.35).clone());
    person.hand("R", dir(-0.12, -0.28, -1), dir(-0.1, 1, -0.3));
    for (const finger of [2, 3, 4]) person.curl("R", finger, [0.95, 1.25, 0.8]);
    // Finger lies along the frame until the player presses.
    const press = Math.min(1, state.trigger * 3);
    person.curl("R", 1, [0.12 + press * 0.42, 0.1 + press * 0.65, 0.08 + press * 0.3]);
    person.curl("R", 0, [0.1, 0.2, 0.25]);

    // The left hand holds the handguard and leaves it only for a magazine change.
    const left = on(RIFLE.guardWrist);
    // Out to the magazine and back: two strokes, each a little too far before it settles.
    const k = Math.min(1, Math.max(0, state.reload ?? 0));
    const grab = k <= 0 || k >= 1 ? 0 : k < 0.3 ? snap(k / 0.3) : k < 0.65 ? 1 : 1 - snap((k - 0.65) / 0.35);
    left.lerp(on(RIFLE.magWrist), grab);
    person.limb("L UpperArm", "L Forearm", "L Hand", left, v1.set(-0.5, -1, 0).clone());
    person.hand("L", dir(0.14, -0.06, -1), dir(-0.15, 1, 0));
    for (const finger of [1, 2, 3, 4]) person.curl("L", finger, [0.55, 0.8, 0.5]);
    person.curl("L", 0, [0.1, 0.15, 0.2]);

    if (this.headless) person.bone("Head").scale.setScalar(0.01);
    if (this.prone) return;
    // Boots flat on the ground, knees forward.
    for (const side of ["L", "R"] as const) {
      // Kneeling, the right knee is on the ground and the right heel under the seat.
      const down = this.kneel && side === "R";
      const foot = down ? new THREE.Vector3(this.hip.x + 0.1, 0.11, this.hip.z + 0.2) : new THREE.Vector3(this.hip.x + (side === "L" ? -0.2 : 0.2), 0.1, this.hip.z - 0.36);
      const toe = person.at(`${side} Toe0`, V()).sub(person.at(`${side} Foot`, v2));
      person.limb(`${side} Thigh`, `${side} Calf`, `${side} Foot`, foot, v1.set(side === "L" ? -0.15 : down ? 0.5 : 0.15, down ? -0.6 : 0.5, -1).clone());
      if (down) continue;
      const now = person.at(`${side} Toe0`, V()).sub(person.at(`${side} Foot`, v2));
      person.turn(person.bone(`${side} Foot`), q1.setFromUnitVectors(now.normalize(), new THREE.Vector3(side === "L" ? -0.2 : 0.3, toe.y < 0 ? -0.45 : 0, -1).normalize()));
    }
  }

  /** Turn the head to look along `ahead`, rolled onto the stock. */
  private face(ahead: THREE.Vector3, roll: number): void {
    const { person } = this;
    const head = person.bone("Head");
    head.getWorldQuaternion(q3);
    const forward = person.gaze.clone().applyQuaternion(q3);
    const up = person.crown.clone().applyQuaternion(q3);
    const wantUp = new THREE.Vector3(0, 1, 0).applyAxisAngle(ahead, roll);
    basis(forward, up, m1);
    basis(ahead, wantUp, m2);
    person.turn(head, q1.setFromRotationMatrix(m2.multiply(m1.transpose())));
  }
}

let panels: THREE.CanvasTexture | null = null;
/** Stitched seams between the six panels of a cap. */
function capPanels(): THREE.CanvasTexture {
  if (panels) return panels;
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 384, 64);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = "#8a8a8a";
    ctx.fillRect(i * 64 + 31, 0, 2, 64);
    ctx.fillStyle = "#d8d8d8";
    ctx.fillRect(i * 64 + 27, 0, 1, 64);
    ctx.fillRect(i * 64 + 36, 0, 1, 64);
  }
  panels = new THREE.CanvasTexture(c);
  panels.colorSpace = THREE.SRGBColorSpace;
  return panels;
}

/** Cap, muffs and glasses, seated on the head by the eye positions of the rest pose. */
export function headGear(person: Person, options: { cap?: string; muffs?: string; glasses?: boolean }): void {
  person.root.updateWorldMatrix(true, true);
  const left = person.at("LEye", V());
  const right = person.at("REye", V());
  const gear = new THREE.Group();
  gear.position.copy(left).add(right).multiplyScalar(0.5);
  // Rest pose faces +Z, so the gear is modelled facing +Z.
  const cloth = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide });
  if (options.cap) {
    // Six-panel crown: steep band, round top, drawn as a profile turned around the head.
    const profile = [[1, 0], [1, 0.28], [0.975, 0.5], [0.9, 0.7], [0.74, 0.87], [0.5, 0.965], [0.22, 0.998], [0, 1]];
    const crown = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 36), cloth(options.cap));
    (crown.material as THREE.MeshStandardMaterial).map = capPanels();
    crown.scale.set(0.091, 0.108, 0.113);
    crown.position.set(0, 0.022, -0.084);
    crown.rotation.x = -0.12;
    const bill = new THREE.PlaneGeometry(2, 1, 16, 6);
    const pos = bill.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i) + 0.5;
      const inner = Math.sqrt(Math.max(0, 1 - (u * 0.9) ** 2));
      // Rounded front edge, sides bent down.
      pos.setXYZ(i, u * 0.08, -0.02 * u * u - v * 0.012, inner * 0.106 - 0.084 + v * 0.076 * Math.sqrt(Math.max(0, 1 - u ** 4)));
    }
    bill.computeVertexNormals();
    const brim = new THREE.Mesh(bill, cloth(options.cap));
    brim.position.set(0, 0.038, 0);
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), cloth(options.cap));
    button.position.set(0, 0.129, -0.097);
    gear.add(crown, brim, button);
  }
  if (options.muffs) {
    const shell = new THREE.MeshStandardMaterial({ color: options.muffs, roughness: 0.5, metalness: 0.05 });
    const pad = new THREE.MeshStandardMaterial({ color: "#101112", roughness: 0.85 });
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.022, 6, 16), shell);
      cup.scale.set(0.62, 1, 1);
      cup.position.set(side * 0.1, -0.012, -0.09);
      const ring = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.02, 4, 16), pad);
      ring.scale.set(0.34, 1, 1);
      ring.position.set(side * 0.082, -0.012, -0.09);
      gear.add(cup, ring);
    }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.103, 0.0065, 8, 28, Math.PI), pad);
    band.scale.set(1, 1.42, 2.2);
    band.position.set(0, -0.005, -0.09);
    gear.add(band);
  }
  if (options.glasses) {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.072, 0.04, 28, 1, true, -1.15, 2.3),
      new THREE.MeshStandardMaterial({ color: "#c9a13a", roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    lens.position.set(0, -0.004, -0.032);
    const frame = new THREE.MeshStandardMaterial({ color: "#141516", roughness: 0.5 });
    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.0765, 0.0022, 6, 28, 2.3), frame);
    brow.rotation.set(Math.PI / 2, 0, Math.PI / 2 - 1.15);
    brow.position.set(0, 0.016, -0.032);
    gear.add(lens, brow);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.007, 0.07), frame);
      arm.position.set(side * 0.074, 0.012, -0.036);
      gear.add(arm);
    }
  }
  gear.traverse((node) => {
    if (node instanceof THREE.Mesh) node.castShadow = true;
  });
  joinStill(gear);
  person.root.add(gear);
  gear.updateWorldMatrix(true, true);
  person.bone("Head").attach(gear);
}
