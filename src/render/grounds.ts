/** Builds what data/grounds.ts describes: shed, rack, mats, drains, clubhouse, paths. Small shapes, joined afterwards. */

import { photographed } from "./materials";
import * as THREE from "three";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Ground, Plot } from "../data/grounds";
import { box } from "./targetStand";
import { cardboardTexture, labelTexture, paperTexture } from "./textures";

export interface GroundKit {
  timber: THREE.Material;
  timberDark: THREE.Material;
  steel: THREE.Material;
  /** Photo materials by file name, tint and repeat. */
  photo: (name: string, tint: string, repeat: number) => THREE.MeshStandardMaterial;
  height: (x: number, z: number) => number;
}

/** A board or a strip of road between two points, lying on the land. */
function along(points: [number, number][], stepM: number): { x: number; z: number; turn: number }[] {
  const out: { x: number; z: number; turn: number }[] = [];
  let rest = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1];
    const [bx, bz] = points[i];
    const len = Math.hypot(bx - ax, bz - az);
    for (; rest < len; rest += stepM) out.push({ x: ax + ((bx - ax) * rest) / len, z: az + ((bz - az) * rest) / len, turn: Math.atan2(bx - ax, bz - az) });
    rest -= len;
  }
  return out;
}

/** A flat patch on the land whose rim fades out, so gravel or mud runs into the grass. */
function patch([x0, x1, z0, z1]: Plot, material: THREE.Material, height: (x: number, z: number) => number, lift: number, tile: number, rim = 0.45): THREE.Mesh {
  const nx = Math.max(4, Math.ceil((x1 - x0) / 0.5));
  const nz = Math.max(4, Math.ceil((z1 - z0) / 0.5));
  const geo = new THREE.PlaneGeometry(1, 1, nx, nz).rotateX(-Math.PI / 2);
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  const colors = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = x0 + (p.getX(i) + 0.5) * (x1 - x0);
    const z = z0 + (p.getZ(i) + 0.5) * (z1 - z0);
    const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z) + 0.14 * Math.sin(x * 3.1 + z * 2.3) * Math.min(1, Math.min(x - x0, x1 - x, z - z0, z1 - z) * 4);
    p.setXYZ(i, x, height(x, z) + lift, z);
    uv.setXY(i, x / tile, z / tile);
    colors.set([1, 1, 1, Math.min(1, Math.max(0, edge / rim))], i * 4);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 4));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function soft(material: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  return Object.assign(material, { vertexColors: true, transparent: true, depthWrite: false });
}

/** Steel bars over a dark channel, a metre and a half to one picture. */
function grateTexture(): THREE.CanvasTexture {
  const c = Object.assign(document.createElement("canvas"), { width: 256, height: 64 });
  const g = c.getContext("2d")!;
  g.fillStyle = "#0c0c0b";
  g.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = x % 32 ? "#6f6d68" : "#7f7d77";
    g.fillRect(x, 0, 4, 64);
  }
  g.fillStyle = "#77756f";
  for (const y of [0, 29, 58]) g.fillRect(0, y, 256, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function drains(lines: [number, number, number, number][], kit: GroundKit): THREE.Group {
  const g = new THREE.Group();
  const kerb = kit.photo("gravel_concrete_03", "#aaa59a", 2);
  for (const [x0, z0, x1, z1] of lines) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const map = grateTexture();
    map.repeat.x = len / 1.5;
    const grate = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.45 }));
    grate.position.y = 0.032;
    grate.receiveShadow = true;
    const line = new THREE.Group();
    line.add(grate);
    for (const side of [-1, 1]) line.add(box(len, 0.1, 0.07, kerb, 0, -0.008, side * 0.135, false));
    line.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    line.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    g.add(line);
  }
  return g;
}

/** Steps of boards between two posts, the lowest top at the height of a bench. Also stands before the player who shoots from a barricade. */
export function barricade(kit: Pick<GroundKit, "timber" | "timberDark">): THREE.Group {
  const g = new THREE.Group();
  for (const [x, top] of [[-0.75, 0.82], [-0.25, 0.82], [0.25, 0.82], [0.75, 1.15]]) {
    g.add(box(0.5, 0.04, 0.24, kit.timber, x, top - 0.02, 0));
    for (let y = 0.1; y < top - 0.1; y += 0.24) g.add(box(0.5, 0.14, 0.025, kit.timber, x, y, -0.08));
  }
  for (const [x, top] of [[-0.98, 0.78], [0, 0.78], [0.5, 1.11], [0.98, 1.11]]) g.add(box(0.07, top, 0.09, kit.timberDark, x, top / 2, 0));
  for (const x of [-0.98, 0.98]) g.add(box(0.09, 0.07, 0.9, kit.timberDark, x, 0.035, 0));
  return g;
}

function prop(kind: NonNullable<Ground["props"]>[number]["kind"], kit: GroundKit): THREE.Group {
  const g = new THREE.Group();
  if (kind === "barricade") return barricade(kit);
  if (kind === "roof") {
    // A piece of roof on a frame, steep enough that a bipod slides.
    for (const z of [-0.5, 0.5]) {
      const slope = box(1.5, 0.05, 1.12, kit.timber, 0, 0.72, z);
      slope.rotation.x = z > 0 ? 0.52 : -0.52;
      g.add(slope);
    }
    for (const x of [-0.68, 0.68]) g.add(box(0.07, 0.95, 0.07, kit.timberDark, x, 0.47, 0), box(0.07, 0.4, 0.07, kit.timberDark, x, 0.2, -0.9), box(0.07, 0.4, 0.07, kit.timberDark, x, 0.2, 0.9));
  } else if (kind === "trap") {
    // Three steel angles crossed.
    for (const [rx, rz] of [[0.95, 0], [-0.5, 0.82], [-0.5, -0.82]]) {
      const bar = box(0.11, 1.7, 0.11, kit.steel, 0, 0.55, 0);
      bar.rotation.set(rx, 0, rz);
      g.add(bar);
    }
  } else if (kind === "spools") {
    for (const [x, r] of [[-0.45, 0.45], [0.5, 0.33]]) {
      for (const y of [0.03, r * 1.7]) g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 28), kit.timber).translateX(x).translateY(y));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 1.7, 20), kit.timberDark).translateX(x).translateY(r * 0.85));
    }
  } else {
    const stone = kit.photo("dry_ground_rocks", "#b9ad9a", 1);
    for (const [x, y, z, r, turn] of [[0, 0.28, 0, 0.55, 0.4], [0.75, 0.2, 0.15, 0.4, 1.3], [-0.7, 0.16, 0.2, 0.34, 2.2], [0.25, 0.68, 0.05, 0.3, 0.9]]) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), stone);
      const p = rock.geometry.getAttribute("position");
      // Every corner of the same place moves alike, so the faces stay closed.
      for (let i = 0; i < p.count; i++) {
        const k = 1 + 0.13 * Math.sin(p.getX(i) * 9.1 + turn * 5) * Math.cos(p.getZ(i) * 8.3 + p.getY(i) * 6.7);
        p.setXYZ(i, p.getX(i) * k * 1.15, p.getY(i) * k * 0.72, p.getZ(i) * k);
      }
      rock.geometry.computeVertexNormals();
      rock.position.set(x, y, z);
      rock.rotation.y = turn;
      g.add(rock);
    }
  }
  g.traverse((n) => (n.castShadow = n.receiveShadow = true));
  return g;
}

/** Shelves of angle iron with rolled faces, a stack of sheets, two plates and a paint can. */
function rack(kit: GroundKit): THREE.Group {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: "#e9e4d8", roughness: 0.85 });
  const card = new THREE.MeshStandardMaterial({ map: cardboardTexture(), roughness: 0.95 });
  const paint = new THREE.MeshStandardMaterial({ color: "#dcdad4", roughness: 0.5 });
  for (const x of [-0.95, 0.95]) for (const z of [-0.24, 0.24]) g.add(box(0.04, 1.8, 0.04, kit.steel, x, 0.9, z));
  for (const y of [0.25, 0.85, 1.45]) g.add(box(1.94, 0.03, 0.52, kit.timberDark, 0, y, 0));
  for (let i = 0; i < 9; i++) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 12).rotateX(Math.PI / 2), white);
    roll.position.set(-0.8 + (i % 6) * 0.075 + (i > 5 ? 0.037 : 0), 0.9 + (i > 5 ? 0.063 : 0), 0);
    g.add(roll);
  }
  g.add(box(0.5, 0.07, 0.42, card, 0.15, 0.9, 0), box(0.46, 0.04, 0.4, white, 0.16, 0.955, 0.01), box(0.5, 0.1, 0.42, card, 0.68, 0.915, 0));
  for (const [x, r] of [[-0.55, 0.2], [-0.25, 0.16]]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.012, 36).rotateX(Math.PI / 2 - 0.2), paint);
    plate.position.set(x, 0.27 + r, 0.12);
    g.add(plate);
  }
  for (const x of [0.2, 0.4, 0.62]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.18, 20), x === 0.4 ? white : kit.steel);
    can.position.set(x, 0.355, -0.02);
    g.add(can);
  }
  g.add(box(0.7, 0.24, 0.36, kit.timber, -0.45, 1.585, 0), box(0.5, 0.16, 0.36, card, 0.4, 1.545, 0));
  g.traverse((n) => (n.castShadow = true));
  return g;
}

/** Used backers and empty frames, each leaning a little more than the one behind it. */
function spares(backers: number, frames: number, kit: GroundKit): THREE.Group {
  const g = new THREE.Group();
  const card = new THREE.MeshStandardMaterial({ map: cardboardTexture(), roughness: 0.95, side: THREE.DoubleSide });
  const shot = new THREE.MeshStandardMaterial({ map: paperTexture("mishen4", true), roughness: 0.9 });
  for (let i = 0; i < backers; i++) {
    const leaf = new THREE.Group();
    leaf.add(box(0.52, 0.694, 0.006, card, 0, 0.347, 0));
    if (i > backers - 3) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.594), shot);
      face.position.set(0, 0.36, 0.005);
      leaf.add(face);
    }
    leaf.position.set(-0.55 + (i % 3) * 0.03 + (i === backers - 1 ? 0.3 : 0), 0.02, 0.03 + i * 0.016);
    leaf.rotation.set(-0.2 - i * 0.012, 0, (i % 2 ? 1 : -1) * 0.02);
    g.add(leaf);
  }
  for (let i = 0; i < frames; i++) {
    const frame = new THREE.Group();
    for (const x of [-0.27, 0.27]) frame.add(box(0.05, 1.7, 0.045, kit.timberDark, x, 0.85, 0));
    for (const y of [0.9, 1.6]) frame.add(box(0.6, 0.05, 0.045, kit.timber, 0, y, 0.01));
    frame.position.set(0.45 + (i % 2) * 0.07, 0.02, 0.05 + i * 0.055);
    frame.rotation.x = -0.17 - i * 0.01;
    g.add(frame);
  }
  return g;
}

/** One lying place: a thin padded mat, a low front edge of wood and its plate. */
function mats(xs: number[], kit: GroundKit): THREE.Group {
  const g = new THREE.Group();
  const cloth = photographed("fabric", "#77866f", 0.9);
  const seam = new THREE.MeshStandardMaterial({ color: "#2a3029", roughness: 0.96 });
  const bag = photographed("fabric", "#b39a72");
  xs.forEach((x, i) => {
    const y = kit.height(x, 0.9) + 0.03;
    g.add(box(0.95, 0.03, 2.3, cloth, x, y, 0.95));
    for (const z of [0.35, 0.95, 1.55]) g.add(box(0.95, 0.004, 0.02, seam, x, y + 0.016, z, false));
    g.add(box(1.5, 0.12, 0.09, kit.timberDark, x, y + 0.03, -0.42));
    const support = box(0.3, 0.12, 0.2, bag, x, y + 0.07, -0.18);
    support.rotation.y = 0.1;
    g.add(support);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.16), new THREE.MeshStandardMaterial({ map: labelTexture(`P${i + 1}`, "#efe4cc", "#1c1914", 128, 80), roughness: 0.7 }));
    plate.position.set(x + 0.6, y + 0.24, -0.36);
    g.add(plate, box(0.03, 0.3, 0.02, kit.timberDark, x + 0.6, y + 0.14, -0.375, false));
  });
  return g;
}

/** Two rooms in one: table, chairs, a shelf of cups and a board, seen through the panes. The floor stands over the slope. */
function clubhouse(w: number, d: number, kit: GroundKit, lit: THREE.MeshStandardMaterial, glow: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  const wall = kit.photo("wood_planks", "#e6d7bb", 2.2);
  const plaster = new THREE.MeshStandardMaterial({ color: "#cfc6b4", roughness: 0.95, side: THREE.BackSide, emissive: "#ffc98a", emissiveIntensity: 0 });
  glow.push(plaster);
  const tin = new THREE.MeshStandardMaterial({ color: "#7c8276", roughness: 0.6, metalness: 0.35 });
  const glass = new THREE.MeshStandardMaterial({ color: "#9fb4b8", roughness: 0.06, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  // Floor to ceiling 3 m, the door 2.10 m.
  const h = 3;
  const front = -d / 2;
  g.add(box(w + 0.3, 1.4, d + 0.3, kit.photo("gravel_concrete_03", "#9f9a8f", 2), 0, -0.72, 0));
  // Front: panes left and right of the door, so wall stands only between, under and over them.
  const gaps: [number, number, number, number][] = [[-w * 0.3, 2.1, 0.85, 1.95], [w * 0.3, 2.1, 0.85, 1.95], [0, 1, 0, 2.1]];
  const edges = [-w / 2, ...gaps.flatMap(([x, gw]) => [x - gw / 2, x + gw / 2]).sort((a, b) => a - b), w / 2];
  for (let i = 0; i < edges.length - 1; i += 2) g.add(box(edges[i + 1] - edges[i], h, 0.12, wall, (edges[i] + edges[i + 1]) / 2, h / 2, front));
  for (const [x, gw, y0, y1] of gaps) {
    if (y0) g.add(box(gw, y0, 0.12, wall, x, y0 / 2, front));
    g.add(box(gw, h - y1, 0.12, wall, x, (h + y1) / 2, front));
    for (const side of [-1, 1]) g.add(box(0.07, y1 - y0, 0.16, kit.timberDark, x + (side * gw) / 2, (y0 + y1) / 2, front));
    g.add(box(gw + 0.14, 0.07, 0.18, kit.timberDark, x, y1, front));
    if (!y0) continue;
    g.add(box(gw + 0.14, 0.06, 0.22, kit.timberDark, x, y0, front), box(0.05, y1 - y0, 0.06, kit.timberDark, x, (y0 + y1) / 2, front));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(gw, y1 - y0).rotateY(Math.PI), glass);
    pane.position.set(x, (y0 + y1) / 2, front - 0.01);
    g.add(pane);
  }
  g.add(box(0.94, 2.06, 0.05, kit.timberDark, 0, 1.03, front + 0.03));
  for (const side of [-1, 1]) g.add(box(0.12, h, d, wall, (side * w) / 2, h / 2, 0));
  g.add(box(w, h, 0.12, wall, 0, h / 2, d / 2));
  const room = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, h - 0.02, d - 0.14), plaster);
  room.position.y = h / 2;
  // The inside of the front wall would close the panes from behind.
  const index = Array.from(room.geometry.index!.array).filter((_, i) => i < 30);
  room.geometry.setIndex(index);
  g.add(room, box(w - 0.2, 0.03, d - 0.2, kit.timber, 0, 0.015, 0, false));
  // Gable roof, ridge along x.
  const rise = 1.1;
  const slope = Math.hypot(d / 2 + 0.45, rise);
  for (const side of [-1, 1]) {
    const leaf = box(w + 0.7, 0.07, slope, tin, 0, h + rise / 2, (side * (d / 2 + 0.45)) / 2);
    leaf.rotation.x = side * Math.atan2(rise, d / 2 + 0.45);
    g.add(leaf);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise * 0.84)]);
  for (const side of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.1, bevelEnabled: false }).rotateY(Math.PI / 2), wall);
    end.position.set((side * w) / 2 - 0.05, h, 0);
    g.add(end);
  }
  // Inside.
  for (const x of [-w * 0.3, w * 0.3]) {
    g.add(box(1.6, 0.05, 0.8, kit.timber, x, 0.74, -0.5));
    for (const lx of [-0.72, 0.72]) for (const lz of [-0.34, 0.34]) g.add(box(0.05, 0.72, 0.05, kit.timberDark, x + lx, 0.36, -0.5 + lz));
    for (const [cx, cz, back] of [[-0.45, 0.25, 1], [0.45, 0.25, 1], [-0.45, -1.25, -1]]) {
      g.add(box(0.42, 0.04, 0.42, kit.timberDark, x + cx, 0.45, cz), box(0.42, 0.5, 0.03, kit.timberDark, x + cx, 0.7, cz + back * 0.2));
      for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) g.add(box(0.03, 0.45, 0.03, kit.timberDark, x + cx + lx, 0.22, cz + lz, false));
    }
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.16, 20, 1, true), tin);
    lamp.position.set(x, 2.15, -0.5);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), lit);
    bulb.position.set(x, 2.1, -0.5);
    g.add(lamp, bulb, box(0.01, 0.8, 0.01, kit.timberDark, x, 2.6, -0.5, false));
  }
  const back = d / 2 - 0.09;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.594).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: paperTexture("mishen4", true), roughness: 0.9 }));
  face.position.set(w * 0.3, 1.6, back - 0.02);
  g.add(box(1.7, 1, 0.03, kit.timberDark, w * 0.3, 1.6, back, false), face, box(1.9, 0.04, 0.24, kit.timber, -w * 0.3, 1.5, back - 0.1), box(2.2, 0.95, 0.5, kit.timber, -w * 0.3, 0.475, back - 0.3));
  const cup = new THREE.MeshStandardMaterial({ color: "#b99a4a", roughness: 0.3, metalness: 0.9 });
  for (let i = 0; i < 5; i++) {
    const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.05, 0.02], [0.012, 0.04], [0.012, 0.09], [0.05, 0.14], [0.06, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 16), cup);
    body.position.set(-w * 0.3 - 0.7 + i * 0.35, 1.52, back - 0.1);
    body.scale.setScalar(0.8 + (i % 3) * 0.18);
    g.add(body);
  }
  return g;
}

/** Two bottles of water, an open notebook and a pencil, left on the front boards of a bench. */
function notes(x: number): THREE.Group {
  const g = new THREE.Group();
  const top = 0.82;
  const water = new THREE.MeshStandardMaterial({ color: "#c9dde3", roughness: 0.08, transparent: true, opacity: 0.5 });
  const cap = new THREE.MeshStandardMaterial({ color: "#2d6ea3", roughness: 0.5 });
  const label = new THREE.MeshStandardMaterial({ color: "#e8eef0", roughness: 0.7 });
  const shape = [[0, 0], [0.032, 0], [0.033, 0.01], [0.033, 0.14], [0.028, 0.165], [0.013, 0.195], [0.013, 0.21]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const [bx, bz, lying] of [[0.56, -0.2, false], [0.7, -0.06, true]] as const) {
    const bottle = new THREE.Group();
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 16), cap);
    lid.position.y = 0.214;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.0335, 0.055, 24, 1, true), label);
    band.position.y = 0.085;
    bottle.add(new THREE.Mesh(new THREE.LatheGeometry(shape, 24), water), lid, band);
    bottle.position.set(x + bx, top + (lying ? 0.034 : 0), bz);
    if (lying) bottle.rotation.set(0, 0.5, Math.PI / 2, "YXZ");
    g.add(bottle);
  }
  const paper = new THREE.MeshStandardMaterial({ map: noteTexture(), roughness: 0.9 });
  const cover = new THREE.MeshStandardMaterial({ color: "#23382c", roughness: 0.7 });
  const book = new THREE.Group();
  book.add(box(0.304, 0.004, 0.214, cover, 0, 0.002, 0));
  for (const side of [-1, 1]) {
    const leaf = box(0.146, 0.007, 0.206, paper, side * 0.0745, 0.0075, 0);
    leaf.rotation.z = side * 0.03;
    book.add(leaf);
  }
  book.position.set(x + 0.36, top, 0.16);
  book.rotation.y = 0.22;
  const pencil = new THREE.Group();
  const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 0.16, 6), new THREE.MeshStandardMaterial({ color: "#c98a1b", roughness: 0.55 }));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.016, 6), new THREE.MeshStandardMaterial({ color: "#3a2c20", roughness: 0.8 }));
  tip.position.y = 0.088;
  pencil.add(wood, tip);
  pencil.rotation.set(Math.PI / 2, 0, 0.7);
  pencil.position.set(x + 0.41, top + 0.016, 0.17);
  g.add(book, pencil);
  g.traverse((n) => (n.castShadow = n.receiveShadow = true));
  return g;
}

/** A ruled page with rows of small marks, as nobody can read them from the next lane. */
function noteTexture(): THREE.CanvasTexture {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 192 });
  const g = c.getContext("2d")!;
  g.fillStyle = "#f4f0e2";
  g.fillRect(0, 0, 128, 192);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 18; y < 186; y += 12) {
    g.fillStyle = "#a9bccb";
    g.fillRect(6, y, 116, 1);
    g.fillStyle = "#33363c";
    if (y < 150) for (let x = 10; x < 60 + rnd() * 55; x += 5) if (rnd() > 0.2) g.fillRect(x, y - 7 + rnd() * 2, 2.5, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Prints and ruts pressed into the snow: a little lower light than the snow round them, kept off the snow cover. */
function tracks(list: NonNullable<Ground["tracks"]>, height: (x: number, z: number) => number): THREE.Group {
  const g = new THREE.Group();
  // Drawn as a shade over the ground, so it stays right in any light and no fresh snow is laid on it.
  const shade = new THREE.MeshBasicMaterial({ color: "#5d7288", transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const at = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  for (const { kind, points } of list) {
    const steps = along(points, kind === "feet" ? 0.36 : 0.5);
    const sole = kind === "feet" ? new THREE.CircleGeometry(0.5, 12).rotateX(-Math.PI / 2).scale(0.12, 1, 0.3) : new THREE.PlaneGeometry(0.07, 0.52).rotateX(-Math.PI / 2);
    const marks = new THREE.InstancedMesh(sole, shade, steps.length * (kind === "feet" ? 1 : 2));
    steps.forEach(({ x, z, turn }, i) => {
      for (const side of kind === "feet" ? [i % 2 ? 1 : -1] : [-1, 1]) {
        const off = kind === "feet" ? 0.11 : 0.24;
        const px = x + Math.cos(turn) * off * side;
        const pz = z - Math.sin(turn) * off * side;
        q.setFromEuler(new THREE.Euler(0, turn + (kind === "feet" ? side * 0.14 + Math.sin(i * 7.3) * 0.08 : 0), 0));
        at.compose(new THREE.Vector3(px, Math.max(0.021, height(px, pz)) + 0.012, pz), q, new THREE.Vector3(1, 1, 1));
        marks.setMatrixAt(kind === "feet" ? i : i * 2 + (side > 0 ? 1 : 0), at);
      }
    });
    marks.name = "tracks";
    g.add(marks);
  }
  return g;
}

/** Short walks of boards on two bearers, set one after the other over wet earth. */
function duckboards(paths: [number, number][][], kit: GroundKit): THREE.Group {
  const g = new THREE.Group();
  const mud = soft(kit.photo("dry_ground_rocks", "#4a3a2b", 1));
  mud.roughness = 0.5;
  mud.roughnessMap = null;
  const spots = paths.flatMap((points) => along(points, 2.1));
  for (const [i, { x, z, turn }] of spots.entries()) {
    g.add(patch([x - 0.95 - (i % 3) * 0.12, x + 0.95 + ((i + 1) % 3) * 0.16, z - 1.25, z + 1.25], mud, kit.height, 0.022, 1.6, 0.5));
    const walk = new THREE.Group();
    for (const side of [-1, 1]) walk.add(box(0.06, 0.05, 1.95, kit.timberDark, side * 0.24, 0.03, 0));
    for (let k = 0; k < 11; k++) {
      const slat = box(0.66, 0.025, 0.13, (k * 7 + i) % 4 ? kit.timberDark : kit.timber, Math.sin(k * 5.1 + i) * 0.012, 0.068, -0.9 + k * 0.18);
      slat.rotation.y = Math.sin(k * 3.7 + i * 2) * 0.02;
      walk.add(slat);
    }
    walk.position.set(x, Math.max(kit.height(x, z), Math.abs(x) < 10 && z > -1.7 && z < 4.5 ? 0.02 : -1) + 0.01, z);
    walk.rotation.set(-Math.atan2(kit.height(x, z + 0.9) - kit.height(x, z - 0.9), 1.8), turn, 0, "YXZ");
    g.add(walk);
  }
  return g;
}

export interface Grounds {
  group: THREE.Group;
  /** Arrives later and must not be joined with the rest. */
  late: THREE.Group;
  /** 0 off, 1 full: the lamps under the roof and in the clubhouse. */
  setLamps: (level: number) => void;
}

export function buildGrounds(ground: Ground, loader: GLTFLoader, kit: GroundKit, laneM: number): Grounds {
  const group = new THREE.Group();
  const late = new THREE.Group();
  const lit = new THREE.MeshStandardMaterial({ color: "#e9e6dc", emissive: "#ffe2b0", emissiveIntensity: 0, roughness: 0.4 });
  /** Walls that catch the light of the lamps inside. */
  const glow: THREE.MeshStandardMaterial[] = [];
  const put = (part: THREE.Object3D, at: { x: number; z: number; turnDeg?: number }, y = 0.02) => {
    part.position.set(at.x, Math.max(y, kit.height(at.x, at.z)), at.z);
    part.rotation.y = ((at.turnDeg ?? 0) * Math.PI) / 180;
    group.add(part);
  };
  if (ground.gravel) {
    const stones = soft(kit.photo("gravel_concrete_03", "#b5ac9b", 1));
    for (const plot of ground.gravel) group.add(patch(plot, stones, kit.height, 0.012, 2.4));
  }
  if (ground.drains) group.add(drains(ground.drains, kit));
  if (ground.rack) put(rack(kit), ground.rack);
  if (ground.spares) put(spares(ground.spares.backers, ground.spares.frames, kit), ground.spares);
  for (const p of ground.props ?? []) put(prop(p.kind, kit), p, 0);
  if (ground.mats) group.add(mats(ground.mats, kit));
  if (ground.duckboards) group.add(duckboards(ground.duckboards, kit));
  if (ground.tracks) late.add(tracks(ground.tracks, kit.height));
  group.add(notes(ground.notesLane * laneM));
  if (ground.lamps) {
    const shell = new THREE.MeshStandardMaterial({ color: "#8d8b85", roughness: 0.6, metalness: 0.3 });
    for (const lane of ground.benches) group.add(box(1.25, 0.05, 0.13, shell, lane * laneM, 2.625, 0.75, false), box(1.18, 0.02, 0.08, lit, lane * laneM, 2.592, 0.75, false));
  }
  if (ground.clubhouse) {
    const { x, z, w, d } = ground.clubhouse;
    const house = clubhouse(w, d, kit, lit, glow);
    // The floor clears the highest corner of the land under it.
    const y = Math.max(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => kit.height(x + (a * w) / 2, z + (b * d) / 2)))) + 0.12;
    house.position.set(x, y, z);
    group.add(house);
    for (let i = 0; y - i * 0.17 > 0.17; i++) group.add(box(1.4, 0.17, 0.32, kit.timberDark, x, y - 0.1 - i * 0.17, z - d / 2 - 0.3 - i * 0.3));
  }
  if (ground.shed) {
    const { x, z, turnDeg } = ground.shed;
    loader.loadAsync("./__cursor/assets/range/props/tool-shed.glb").then(
      ({ scene }) => {
        scene.updateMatrixWorld(true);
        const low = new THREE.Box3().setFromObject(scene).min.y;
        scene.position.set(x, 0.01 - low, z);
        scene.rotation.y = (turnDeg * Math.PI) / 180;
        scene.traverse((n) => (n.castShadow = n.receiveShadow = true));
        late.add(scene);
      },
      (err) => console.warn("The shed did not load. Run npm run assets.", err),
    );
  }
  return { group, late, setLamps: (level) => {
    lit.emissiveIntensity = level * 5;
    for (const wall of glow) wall.emissiveIntensity = level * 0.28;
  } };
}
