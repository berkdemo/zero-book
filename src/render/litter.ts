/** Small things on the ground: stones, twigs and dry leaves by the line, along the lanes and round the stands. */

import * as THREE from "three";

export interface LitterSpot {
  x: number;
  z: number;
  turn: number;
  size: number;
}

/** A repeatable stream of numbers from 0 to 1. */
function stream(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Where they lie. They gather in clumps: most by the line, where the eye is close, and some round each stand, where the glass is.
 * `clear` keeps the slab free. Nothing here is ever tall enough to hide a target.
 */
export function litterSpots(count: number, seed: number, lanesX: number[], standsM: number[]): LitterSpot[] {
  const rnd = stream(seed);
  const spots: LitterSpot[] = [];
  let hub = { x: 0, z: 0, reach: 1 };
  for (let i = 0; i < count; i++) {
    if (i % 7 === 0) {
      const lane = lanesX[Math.floor(rnd() * lanesX.length)];
      hub = rnd() < 0.62 ? { x: (rnd() - 0.5) * 24, z: -2.4 - rnd() ** 1.6 * 26, reach: 1.6 } : { x: lane + (rnd() - 0.5) * 3, z: -standsM[Math.floor(rnd() * standsM.length)] + (rnd() - 0.35) * 5, reach: 1.1 };
    }
    const far = rnd() * hub.reach;
    const way = rnd() * Math.PI * 2;
    spots.push({ x: hub.x + Math.cos(way) * far, z: Math.min(-1.9, hub.z + Math.sin(way) * far), turn: rnd() * Math.PI * 2, size: 0.55 + rnd() ** 2 * 1.3 });
  }
  return spots;
}

export function buildLitter(count: number, lanesX: number[], standsM: number[], ground: (x: number, z: number) => number, dry: boolean): THREE.Group {
  const root = new THREE.Group();
  const stone = new THREE.IcosahedronGeometry(0.022, 1);
  const p = stone.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const k = 1 + 0.22 * Math.sin(x * 190 + z * 70) + 0.14 * Math.sin(z * 230 - y * 120);
    p.setXYZ(i, x * k * 1.25, y * k * 0.62, z * k);
  }
  stone.computeVertexNormals();
  const twig = new THREE.CylinderGeometry(0.0025, 0.0045, 0.24, 5, 3).rotateZ(Math.PI / 2);
  const t = twig.getAttribute("position");
  for (let i = 0; i < t.count; i++) t.setZ(i, t.getZ(i) + 0.014 * Math.sin(t.getX(i) * 22));
  const leaf = new THREE.PlaneGeometry(0.052, 0.034, 4, 2).rotateX(-Math.PI / 2);
  const l = leaf.getAttribute("position");
  for (let i = 0; i < l.count; i++) {
    const along = l.getX(i) / 0.026;
    l.setZ(i, l.getZ(i) * Math.sqrt(Math.max(0, 1 - along * along)));
    l.setY(i, 0.007 * along * along);
  }
  leaf.computeVertexNormals();
  const at = new THREE.Object3D();
  const tone = new THREE.Color();
  const kinds: [THREE.BufferGeometry, number, string[], number][] = [
    [stone, 0.5, ["#8d867a", "#a39a8a", "#6f6a62"], 0.004],
    [twig, 0.16, ["#6b5236", "#54402c"], 0.005],
    [leaf, dry ? 0.12 : 0.34, ["#8a6a35", "#a07a3c", "#6d5a34"], 0.006],
  ];
  kinds.forEach(([geometry, share, tones, lift], k) => {
    const spots = litterSpots(Math.round(count * share), 71 + k * 13, lanesX, standsM);
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, side: geometry === leaf ? THREE.DoubleSide : THREE.FrontSide }), spots.length);
    spots.forEach((s, i) => {
      at.position.set(s.x, ground(s.x, s.z) + lift, s.z);
      at.rotation.set(0, s.turn, 0);
      at.scale.setScalar(s.size);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
      mesh.setColorAt(i, tone.set(tones[i % tones.length]));
    });
    mesh.receiveShadow = true;
    root.add(mesh);
  });
  return root;
}
