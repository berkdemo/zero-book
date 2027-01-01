/**
 * A model of any kit, built from its published figures: barrel, overall length, weight class, tube and lens.
 * The outline of receiver and stock is a plain shape of that type, not a copy of a maker's drawing.
 * Metres. Bore on the Z axis, muzzle at the origin pointing to −Z, up is +Y. Each part is one named group.
 */
import * as THREE from "three";
import { mountedBrake, stockFits } from "../data/accessories";
import { objectiveMm } from "../data/compat";
import { GEAR, mountedSuppressor, supportById, type GearLoadout, type GearRifle } from "../data/gear";
import { worn } from "./materials";
import { ridged, turned } from "./rifleModel";

const IN = 0.0254;
export type KitPart = "rifle" | "scope" | "muzzle" | "stock" | "support" | "laser";

interface Shape {
  /** Barrel radius at the chamber and at the muzzle. */
  chamber: number;
  muzzle: number;
  receiverM: number;
  /** Half the height of the receiver. */
  half: number;
  magM: number;
}
const BODY: Record<string, Shape> = {
  ".22 LR": { chamber: 0.0115, muzzle: 0.0105, receiverM: 0.17, half: 0.016, magM: 0.035 },
  ".223 Rem / 5.56": { chamber: 0.0125, muzzle: 0.0095, receiverM: 0.2, half: 0.021, magM: 0.13 },
  "6.5 Creedmoor": { chamber: 0.0155, muzzle: 0.0105, receiverM: 0.22, half: 0.02, magM: 0.085 },
  ".308 Win": { chamber: 0.0155, muzzle: 0.0105, receiverM: 0.22, half: 0.02, magM: 0.085 },
  ".300 Win Mag": { chamber: 0.0155, muzzle: 0.011, receiverM: 0.24, half: 0.021, magM: 0.075 },
  ".338 Lapua": { chamber: 0.017, muzzle: 0.0125, receiverM: 0.27, half: 0.024, magM: 0.1 },
  ".50 BMG": { chamber: 0.023, muzzle: 0.0165, receiverM: 0.33, half: 0.032, magM: 0.13 },
};

const kept = new Map<string, THREE.MeshStandardMaterial>();
/** Materials are shared, so a new kit compiles nothing. */
function paint(name: "steel" | "dark" | "polymer" | "wood" | "laminate" | "glass" | "rubber"): THREE.MeshStandardMaterial {
  let m = kept.get(name);
  if (!m) {
    m = {
      steel: () => worn("anodized", { color: "#2a2c2e", roughness: 0.4, metalness: 0.7 }),
      dark: () => worn("anodized", { color: "#141517", roughness: 0.55, metalness: 0.5 }),
      polymer: () => worn("polymer", { color: "#23251f", roughness: 0.8, metalness: 0.05 }),
      wood: () => worn("polymer", { color: "#3f2817", roughness: 0.55, metalness: 0 }),
      laminate: () => worn("polymer", { color: "#54493f", roughness: 0.6, metalness: 0 }),
      glass: () => new THREE.MeshStandardMaterial({ color: "#23163a", roughness: 0.05, metalness: 0.9 }),
      rubber: () => worn("rubber", { color: "#101010", roughness: 0.95, metalness: 0 }),
    }[name]();
    kept.set(name, m);
  }
  return m;
}

/** Side outline from [z, y] points, `wide` across, with soft edges. */
function slab(points: [number, number][], wide: number, material: THREE.Material, soft = 0.004): THREE.Mesh {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.001, wide - soft * 2), bevelEnabled: true, bevelSize: soft, bevelThickness: soft, bevelSegments: 3 });
  // Shape x is z here, so the slab is turned to stand across the bore.
  geo.translate(0, 0, -wide / 2 + soft);
  geo.rotateY(-Math.PI / 2);
  return new THREE.Mesh(geo, material);
}
function box(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

const named = (name: KitPart, ...inside: THREE.Object3D[]): THREE.Group => {
  const g = new THREE.Group();
  g.name = name;
  g.add(...inside);
  return g;
};

export interface KitModel {
  root: THREE.Group;
  /** From muzzle device to butt, in metres. */
  lengthM: number;
}

/** Rails, slots and the bolt handle of an AR pattern or a bolt rifle. */
function action(rifle: GearRifle): { parts: THREE.Object3D[]; stock: THREE.Object3D[]; buttM: number; railY: number; foreM: number } {
  const body = BODY[rifle.caliber] ?? BODY[".308 Win"];
  const barrel = rifle.barrelIn * IN;
  const steel = paint("steel");
  const dark = paint("dark");
  const semi = rifle.action === "semi";
  const ar = semi && ["carbine", "spr", "battle"].includes(rifle.category ?? "");
  const bullpup = rifle.stock === "bullpup";
  const back = barrel + body.receiverM;
  const oal = rifle.oalIn ? rifle.oalIn * IN : bullpup ? barrel + 0.27 : back + (ar ? 0.22 : 0.32);
  const butt = Math.max(oal, bullpup ? barrel + 0.18 : back + 0.14);
  const parts: THREE.Object3D[] = [
    turned([[0, 0.003], [0, body.muzzle - 0.0006], [0.001, body.muzzle], [barrel * 0.55, body.muzzle + (body.chamber - body.muzzle) * 0.45], [barrel - 0.06, body.chamber], [barrel, body.chamber], [barrel, 0.004]], steel),
  ];
  const stock: THREE.Object3D[] = [];
  const railY = body.half + 0.008;
  if (rifle.thread) for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(body.muzzle - 0.0006, 0.0006, 5, 28), dark);
    ring.position.z = 0.002 + i * 0.0026;
    parts.push(ring);
  }
  const railAt = (from: number, to: number) => {
    parts.push(box(0.021, 0.006, to - from, 0, railY - 0.004, (from + to) / 2, dark));
    for (let z = from + 0.005; z < to - 0.004; z += 0.01) parts.push(box(0.021, 0.0035, 0.0055, 0, railY, z, dark));
  };
  let fore = Math.max(0.1, barrel - 0.3);
  if (ar) {
    fore = Math.max(0.06, Math.min(0.13, barrel * 0.28));
    const tube = turned([[fore, 0.016], [fore, 0.0225], [fore + 0.004, 0.0235], [barrel, 0.0235], [barrel, 0.016]], dark);
    parts.push(tube);
    for (const side of [-1, 1]) for (let z = fore + 0.03; z < barrel - 0.03; z += 0.042) parts.push(box(0.003, 0.007, 0.032, side * 0.0232, 0, z, paint("rubber")));
    railAt(fore, back - 0.01);
    // Upper, then the lower with its well, guard and grip.
    parts.push(slab([[barrel, -body.half * 0.55], [barrel, body.half], [back, body.half], [back, -body.half * 0.55]], 0.031, steel));
    const well = barrel + 0.012;
    parts.push(slab([[well, -0.05 - body.half * 0.4], [well, -body.half * 0.5], [back, -body.half * 0.5], [back, -0.033], [well + 0.075, -0.04], [well + 0.068, -0.05 - body.half * 0.4]], 0.027, steel));
    const long = rifle.caliber === ".223 Rem / 5.56" ? 0.125 : 0.11;
    parts.push(slab([[well + 0.006, -0.055], [well + 0.062, -0.055], [well + 0.05, -0.06 - long], [well - 0.006, -0.052 - long]], 0.021, dark, 0.003));
    parts.push(slab([[back - 0.058, -0.036], [back - 0.02, -0.036], [back + 0.012, -0.128], [back - 0.022, -0.132]], 0.026, dark, 0.006));
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0022, 6, 20, Math.PI), dark);
    guard.rotation.set(Math.PI, Math.PI / 2, 0);
    guard.position.set(0, -0.042, back - 0.083);
    parts.push(guard);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, butt - back - 0.02, 20), steel);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(0, -0.002, (butt + back - 0.02) / 2);
    const from = Math.max(back + 0.02, butt - (rifle.stock === "fixed" ? 0.24 : 0.16));
    stock.push(tail, slab([[from, 0.016], [butt - 0.004, 0.018], [butt - 0.004, -0.112], [butt - 0.03, -0.112], [from + 0.03, -0.034], [from, -0.022]], 0.038, dark, 0.007), box(0.036, 0.13, 0.008, 0, -0.047, butt - 0.002, paint("rubber")));
  } else if (bullpup) {
    fore = Math.max(0.08, barrel - 0.38);
    railAt(barrel - 0.3, barrel - 0.02);
    parts.push(slab([[barrel - 0.33, -0.028], [barrel - 0.33, 0.02], [barrel - 0.02, 0.022], [butt - 0.01, 0.02], [butt - 0.01, -0.12], [butt - 0.09, -0.115], [barrel + 0.02, -0.05], [barrel - 0.1, -0.05]], 0.046, dark, 0.008));
    parts.push(slab([[barrel - 0.14, -0.045], [barrel - 0.095, -0.045], [barrel - 0.07, -0.135], [barrel - 0.105, -0.138]], 0.03, dark, 0.006));
    parts.push(slab([[barrel + 0.03, -0.05], [barrel + 0.03 + body.magM * 0.75, -0.06], [barrel + 0.02 + body.magM * 0.75, -0.07 - body.magM], [barrel + 0.02, -0.065 - body.magM]], 0.024, steel, 0.003));
  } else {
    const round = new THREE.Mesh(new THREE.CylinderGeometry(body.half, body.half, body.receiverM, 28), steel);
    round.rotation.x = Math.PI / 2;
    round.position.z = barrel + body.receiverM / 2;
    parts.push(round);
    railAt(barrel + 0.005, back - 0.02);
    if (!semi) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0045, 0.05, 12), steel);
      arm.rotation.z = Math.PI / 3.2;
      arm.position.set(body.half + 0.018, -0.014, back - 0.03);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 18, 14), steel);
      knob.position.set(body.half + 0.04, -0.028, back - 0.03);
      parts.push(arm, knob);
    }
    const chassis = rifle.stock?.includes("chassis") || rifle.category === "bmg50";
    const skin = rifle.stock === "wood" ? paint("wood") : rifle.stock === "laminate" ? paint("laminate") : chassis ? dark : paint("polymer");
    fore = Math.max(0.09, barrel - (chassis ? 0.36 : 0.3));
    const wide = body.half * 2 + 0.008;
    if (chassis) {
      parts.push(slab([[fore, -body.half * 1.5], [fore, -0.004], [back, -0.004], [back, -body.half * 2.1], [barrel + 0.03, -body.half * 2.1]], wide, skin));
      for (const side of [-1, 1]) for (let z = fore + 0.03; z < barrel - 0.02; z += 0.045) parts.push(box(0.003, 0.008, 0.033, (side * wide) / 2, -body.half * 0.8, z, paint("rubber")));
      parts.push(slab([[back - 0.045, -body.half * 2], [back - 0.005, -body.half * 2], [back + 0.02, -0.14], [back - 0.016, -0.143]], 0.03, skin, 0.007));
      stock.push(slab([[back - 0.005, -0.014], [back - 0.005, -body.half * 1.9], [butt - 0.12, -body.half * 1.7], [butt - 0.05, -0.1], [butt - 0.022, -0.1], [butt - 0.022, 0.006], [butt - 0.05, 0.006], [butt - 0.06, -0.016]], 0.032, skin, 0.005));
      stock.push(slab([[back + 0.06, 0.006], [back + 0.065, 0.026], [butt - 0.065, 0.026], [butt - 0.06, 0.006]], 0.034, skin, 0.007), box(0.036, 0.13, 0.02, 0, -0.04, butt - 0.01, paint("rubber")));
    } else {
      // One piece: forend, belly, wrist and butt.
      stock.push(slab([[fore, -body.half * 1.15], [fore - 0.004, -0.006], [back - 0.01, -0.006], [back + 0.035, -0.026], [back + 0.09, -0.012], [butt - 0.018, -0.02], [butt - 0.022, -0.135], [butt - 0.05, -0.138], [back + 0.06, -0.085], [back + 0.02, -0.115], [back - 0.02, -0.11], [back - 0.03, -0.055], [barrel + 0.02, -body.half * 2], [barrel - 0.08, -body.half * 1.9]], wide - 0.004, skin, 0.009));
      stock.push(box(wide - 0.006, 0.118, 0.016, 0, -0.078, butt - 0.01, paint("rubber")));
    }
    if (rifle.caliber !== ".50 BMG" || semi) parts.push(slab([[barrel + 0.05, -body.half * 1.9], [barrel + 0.05 + 0.08, -body.half * 1.9], [barrel + 0.05 + 0.078, -body.half * 1.9 - body.magM * 0.55], [barrel + 0.052, -body.half * 1.9 - body.magM * 0.55]], 0.024, steel, 0.003));
  }
  return { parts, stock, buttM: butt, railY, foreM: fore };
}

function glass(load: GearLoadout, railY: number, at: number): THREE.Object3D[] {
  const row = GEAR.scopes.find((s) => s.id === load.scopeId) ?? GEAR.scopes[0];
  const mount = GEAR.mounts.find((m) => m.id === load.mountId) ?? GEAR.mounts[0];
  const tube = (row.tubeMm ?? 30) / 2000;
  const lens = (objectiveMm(row.name) ?? 32) / 2000;
  const bell = Math.max(tube, lens + 0.003);
  const long = Math.min(0.4, 0.24 + row.magMax * 0.0055);
  const steel = paint("dark");
  const g = new THREE.Group();
  // The tube turns in its rings, and they slide along it: see `poseScope`.
  const body = new THREE.Group();
  body.name = "tube";
  g.add(body);
  g.userData = { at: at - long * 0.42, long };
  g.position.set(0, mount.sightHeightIn * IN, at - long * 0.42);
  body.add(turned([[0.004, lens], [0, bell - 0.001], [0, bell], [long * 0.13, bell], [long * 0.25, tube], [long * 0.43, tube], [long * 0.435, tube + 0.003], [long * 0.55, tube + 0.003], [long * 0.555, tube], [long * 0.74, tube], [long * 0.78, 0.0185], [long, 0.0205], [long, 0.0165], [long - 0.004, 0.016]], steel));
  for (const [z, r, turn] of [[0.005, lens, Math.PI], [long - 0.005, 0.0165, 0]] as const) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(r, 36), paint("glass"));
    face.rotation.y = turn;
    face.position.z = z;
    body.add(face);
  }
  const tall = row.capped ? 0.012 : 0.022;
  for (const [x, y, rx, ry] of [[0, tube, -Math.PI / 2, 0], [tube, 0, 0, Math.PI / 2]] as const) {
    const knob = ridged(row.capped ? 0.012 : 0.0155, tall, 30, steel);
    knob.rotation.set(rx, ry, 0);
    knob.position.set(x, y, long * 0.49);
    body.add(knob);
  }
  const drop = mount.sightHeightIn * IN - railY;
  for (const z of [long * 0.33, long * 0.66]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(tube + 0.0035, tube + 0.0035, 0.018, 32), steel);
    ring.rotation.x = Math.PI / 2;
    const clamp = new THREE.Group();
    clamp.name = "ring";
    clamp.add(ring, box(0.018, Math.max(0.004, drop - tube), 0.018, 0, -(drop + tube) / 2, 0, steel));
    clamp.position.z = z;
    g.add(clamp);
  }
  g.add(box(0.026, 0.01, long * 0.45, 0, -drop + 0.004, long * 0.495, steel));
  return [g];
}

function muzzle(load: GearLoadout, rifle: GearRifle): { parts: THREE.Object3D[]; addM: number } {
  const can = mountedSuppressor(load);
  if (can) {
    const long = (can.lengthCm ?? can.lengthIn * 2.54) / 100;
    const r = Math.min(0.03, ((can as { diameterCm?: number }).diameterCm ?? 4.2) / 200);
    return { parts: [turned([[-long + 0.014 + 0.004, 0.0042], [-long + 0.014, 0.006], [-long + 0.014, r - 0.003], [-long + 0.018, r], [-0.02, r], [0.006, r - 0.006], [0.014, 0.0125], [0.014, 0.007]], paint("steel"))], addM: long - 0.014 };
  }
  const brake = mountedBrake(load, rifle);
  if (!brake) return { parts: [], addM: 0 };
  const parts: THREE.Object3D[] = [turned([[-0.05, 0.005], [-0.05, 0.0105], [-0.046, 0.0125], [0.012, 0.0125], [0.014, 0.0105], [0.014, 0.006]], paint("steel"))];
  for (const z of [-0.04, -0.026, -0.012]) parts.push(box(0.0262, 0.011, 0.007, 0, 0, z, paint("rubber")));
  return { parts, addM: 0.05 };
}

function legs(load: GearLoadout, under: number, z: number): THREE.Object3D[] {
  const row = supportById(load.bipodId);
  if (!row || row.kind === "bag") return [];
  const reach = Math.min(0.34, Math.max(row.minHeightIn, Math.min(row.maxHeightIn, load.legHeightIn)) * IN);
  const out: THREE.Object3D[] = [box(0.04, 0.018, 0.045, 0, under - 0.009, z, paint("dark"))];
  const feet = row.kind === "tripod" ? [[-0.42, 0.3], [0.42, 0.3], [0, -0.5]] : [[-0.38, 0], [0.38, 0]];
  for (const [side, fore] of feet) {
    const leg = new THREE.Group();
    leg.position.set(Math.sign(side) * 0.018, under - 0.014, z);
    leg.rotation.set(fore, 0, side);
    const length = reach / Math.cos(side) / Math.cos(fore);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, length * 0.55, 16), paint("dark"));
    upper.position.y = -length * 0.275;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, length * 0.5, 14), paint("steel"));
    lower.position.y = -length * 0.74;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.011, 16, 12), paint("rubber"));
    foot.position.y = -length + 0.01;
    leg.add(upper, lower, foot);
    out.push(leg);
  }
  return out;
}

/** Puts the scope as the mounting desk has it. Lengths in mm from the front lens, `eye` to the rear lens. */
export function poseScope(model: KitModel, p: { front: number; back: number; eye: number; roll: number }, seatEye: number): void {
  const g = model.root.getObjectByName("scope")?.children[0];
  if (!g) return;
  g.position.z = (g.userData.at as number) + (seatEye - p.eye) / 1000;
  g.getObjectByName("tube")!.rotation.z = (-p.roll * Math.PI) / 180;
  g.children.filter((c) => c.name === "ring").forEach((ring, i) => (ring.position.z = (i ? p.back : p.front) / 1000));
}

/** @param body The finished carbine, when it is loaded, in place of the built rifle. */
export function buildKit(load: GearLoadout, body?: THREE.Object3D): KitModel {
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const made = action(rifle);
  const root = new THREE.Group();
  const shape = BODY[rifle.caliber] ?? BODY[".308 Win"];
  const end = muzzle(load, rifle);
  const swapped = GEAR.stocks.find((s) => s.id === load.stockId);
  const extra = GEAR.stocks.find((s) => s.id === load.riserId);
  const stock = named("stock", ...(body ? [] : made.stock));
  const butt = made.buttM;
  // The raised cheek piece of a fitted stock or riser sits on the comb.
  for (const part of [swapped, extra]) if (part && stockFits(part, rifle)) stock.add(slab([[butt - 0.17, 0.016], [butt - 0.165, 0.018 + part.cheekIn * IN], [butt - 0.055, 0.018 + part.cheekIn * IN], [butt - 0.05, 0.016]], 0.036, paint("polymer"), 0.006));
  root.add(
    named("rifle", ...(body ? [body] : made.parts)),
    stock,
    named("scope", ...glass(load, made.railY, rifle.barrelIn * IN + (rifle.stock === "bullpup" ? -0.14 : 0.07))),
    named("muzzle", ...end.parts),
    named("support", ...legs(load, rifle.action === "semi" ? -0.024 : -shape.half * 1.6, made.foreM + 0.05)),
  );
  if (load.laserId) root.add(named("laser", box(0.022, 0.018, 0.05, 0.034, 0.004, made.foreM + 0.05, paint("dark"))));
  root.traverse((node) => {
    if (node instanceof THREE.Mesh) node.castShadow = node.receiveShadow = true;
  });
  return { root, lengthM: butt + end.addM };
}

/** Frees what buildKit made. Materials are shared and stay. */
export function dropKit(model: KitModel, keep?: THREE.Object3D): void {
  keep?.removeFromParent();
  model.root.traverse((node) => {
    if (node instanceof THREE.Mesh) node.geometry.dispose();
  });
  model.root.removeFromParent();
}

/** Which part a change of loadout touches, for the short highlight. */
export function changedPart(was: GearLoadout, now: GearLoadout): KitPart | null {
  if (was.rifleId !== now.rifleId) return "rifle";
  if (was.scopeId !== now.scopeId || was.mountId !== now.mountId) return "scope";
  if (was.suppressorId !== now.suppressorId || was.baffleCount !== now.baffleCount || (was.muzzleId ?? null) !== (now.muzzleId ?? null)) return "muzzle";
  if ((was.stockId ?? null) !== (now.stockId ?? null) || (was.riserId ?? null) !== (now.riserId ?? null)) return "stock";
  if (was.bipodId !== now.bipodId || was.legHeightIn !== now.legHeightIn) return "support";
  return was.laserId !== now.laserId ? "laser" : null;
}
