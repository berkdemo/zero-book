/** Each camera gets its own short list of the plants it can see, so the work follows the picture and not the map. */

import * as THREE from "three";

/** Who draws what. Layer 0 is for everybody; the shadow slices take the layers from `shade` up. */
export const LAYER = { wide: 1, glass: 2, spotter: 3, shade: 4 };

export interface PlantField {
  count: number;
  /** Middle of the plant and its radius, four numbers each. */
  at: Float32Array;
}

/** Whatever stands on a map, as the renderer sees it. */
export interface PlantLists {
  /** Grows with every plant that arrives or leaves. */
  version: number;
  look: (layer: number, sight: Sight) => void;
  cast: (layer: number, box: ShadeBox, sharp: boolean) => void;
}

/** A cone that holds the whole picture. */
export interface Sight {
  eye: THREE.Vector3;
  forward: THREE.Vector3;
  /** Half angle, radians. */
  half: number;
  /** Pixels covered by one metre at one metre. */
  pixels: number;
}

/** Square seen from the sun: which way it lies, its middle and half its side. */
export interface ShadeBox {
  right: THREE.Vector3;
  up: THREE.Vector3;
  x: number;
  y: number;
  half: number;
}

/**
 * Sort plants into levels of detail. `steps` holds the smallest radius in pixels for each level, finest first.
 * Below the last step a plant is left out.
 */
export function pickPlants(field: PlantField, sight: Sight, steps: number[], out: number[][]): void {
  const { at, count } = field;
  const { eye, forward } = sight;
  const tan = Math.tan(Math.min(1.5, sight.half));
  const slack = 1 / Math.cos(Math.min(1.5, sight.half));
  for (const list of out) list.length = 0;
  for (let i = 0; i < count; i++) {
    const x = at[i * 4] - eye.x;
    const y = at[i * 4 + 1] - eye.y;
    const z = at[i * 4 + 2] - eye.z;
    const r = at[i * 4 + 3];
    const along = x * forward.x + y * forward.y + z * forward.z;
    if (along < -r) continue;
    const d2 = x * x + y * y + z * z;
    const aside = Math.sqrt(Math.max(0, d2 - along * along));
    if (aside > Math.max(0, along) * tan + r * slack) continue;
    const size = (r * sight.pixels) / Math.max(0.5, Math.sqrt(d2));
    const level = steps.findIndex((least) => size >= least);
    if (level >= 0) out[level].push(i);
  }
}

/** Plants whose shadow can fall inside a slice. */
export function pickShade(field: PlantField, box: ShadeBox, out: number[]): void {
  out.length = 0;
  const { at, count } = field;
  for (let i = 0; i < count; i++) {
    const x = at[i * 4];
    const y = at[i * 4 + 1];
    const z = at[i * 4 + 2];
    const reach = box.half + at[i * 4 + 3];
    if (Math.abs(x * box.right.x + y * box.right.y + z * box.right.z - box.x) > reach) continue;
    if (Math.abs(x * box.up.x + y * box.up.y + z * box.up.z - box.y) > reach) continue;
    out.push(i);
  }
}

/** A crown for far away: one leaf card in `keep`, each grown about its middle to cover for the ones left out. */
export function thinCards(from: THREE.BufferGeometry, keep: number, grow: number): THREE.BufferGeometry {
  const index = from.index!;
  const position = from.getAttribute("position");
  const parent = Int32Array.from({ length: position.count }, (_, i) => i);
  const root = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let i = 0; i < index.count; i += 3) {
    const a = root(index.getX(i));
    parent[root(index.getX(i + 1))] = a;
    parent[root(index.getX(i + 2))] = a;
  }
  const cards = new Map<number, number[]>();
  for (let i = 0; i < index.count; i += 3) {
    const key = root(index.getX(i));
    const card = cards.get(key) ?? [];
    if (!card.length) cards.set(key, card);
    card.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  }
  const order: number[] = [];
  const middles: THREE.Vector3[] = [];
  let n = 0;
  for (const card of cards.values()) {
    if (n++ % keep) continue;
    const middle = new THREE.Vector3();
    for (const v of card) middle.add(new THREE.Vector3().fromBufferAttribute(position, v));
    middle.divideScalar(card.length);
    for (const v of card) {
      order.push(v);
      middles.push(middle);
    }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(from.attributes)) {
    const size = attribute.itemSize;
    const data = new Float32Array(order.length * size);
    order.forEach((v, i) => {
      for (let k = 0; k < size; k++) data[i * size + k] = attribute.getComponent(v, k);
    });
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  const p = out.getAttribute("position");
  const v = new THREE.Vector3();
  middles.forEach((middle, i) => {
    v.fromBufferAttribute(p, i).sub(middle).multiplyScalar(grow).add(middle);
    p.setXYZ(i, v.x, v.y, v.z);
  });
  return out;
}

export interface PlantPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrix: THREE.Matrix4;
}

/** All plants of one model, ready to be listed for any camera or shadow slice. */
export class Planting {
  readonly field: PlantField;
  private lists: number[][];
  private shade: number[] = [];
  private meshes = new Map<string, THREE.InstancedMesh[]>();
  private placed = new Map<PlantPart, Float32Array>();

  /** `levels` runs from fine to coarse. The plants themselves are given as one matrix and one tint each. */
  constructor(
    private group: THREE.Group,
    private levels: PlantPart[][],
    private spots: THREE.Matrix4[],
    private tints: THREE.Color[],
    readonly steps: number[],
    /** Level that throws the shadow in a sharp slice and in a coarse one. Null throws none. */
    private caster: { sharp: number; coarse: number } | null,
  ) {
    this.lists = levels.map(() => []);
    const at = new Float32Array(spots.length * 4);
    const bounds = new THREE.Box3();
    for (const part of levels[Math.min(1, levels.length - 1)]) {
      part.geometry.computeBoundingBox();
      bounds.union(part.geometry.boundingBox!.clone().applyMatrix4(part.matrix));
    }
    const ball = bounds.getBoundingSphere(new THREE.Sphere());
    const middle = new THREE.Vector3();
    spots.forEach((spot, i) => {
      middle.copy(ball.center).applyMatrix4(spot);
      at.set([middle.x, middle.y, middle.z, ball.radius * spot.getMaxScaleOnAxis()], i * 4);
    });
    this.field = { count: spots.length, at };
  }

  look(layer: number, sight: Sight, detail: number): void {
    pickPlants(this.field, sight, this.steps.map((step) => (step === 1 ? 1 : step / detail)), this.lists);
    this.lists.forEach((list, level) => this.fill(layer, level, list, false));
  }

  cast(layer: number, box: ShadeBox, sharp: boolean): void {
    if (!this.caster) return;
    pickShade(this.field, box, this.shade);
    this.fill(layer, sharp ? this.caster.sharp : this.caster.coarse, this.shade, true);
  }

  private fill(layer: number, level: number, list: number[], shadow: boolean): void {
    const key = `${layer}/${level}`;
    let meshes = this.meshes.get(key);
    if (meshes && meshes[0].instanceMatrix.count < list.length) {
      // The list outgrew its buffers. Half as much again, so this stays rare.
      meshes.forEach((mesh) => mesh.removeFromParent().dispose());
      meshes = undefined;
    }
    if (!meshes) {
      if (!list.length) return;
      const room = Math.min(this.field.count, Math.max(64, Math.ceil(list.length * 1.5)));
      meshes = this.levels[level].map((part) => {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, room);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3).setUsage(THREE.DynamicDrawUsage);
        mesh.castShadow = shadow;
        mesh.receiveShadow = !shadow;
        // The list is the culling.
        mesh.frustumCulled = false;
        mesh.layers.set(layer);
        this.group.add(mesh);
        return mesh;
      });
      this.meshes.set(key, meshes);
    }
    meshes.forEach((mesh, p) => {
      const from = this.matrices(this.levels[level][p]);
      const to = mesh.instanceMatrix.array as Float32Array;
      const color = mesh.instanceColor!.array as Float32Array;
      for (let i = 0; i < list.length; i++) {
        const plant = list[i];
        for (let k = 0; k < 16; k++) to[i * 16 + k] = from[plant * 16 + k];
        this.tints[plant].toArray(color, i * 3);
      }
      mesh.count = list.length;
      mesh.visible = list.length > 0;
      for (const [attribute, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3]] as const) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, list.length * size);
        attribute.needsUpdate = true;
      }
    });
  }

  private matrices(part: PlantPart): Float32Array {
    let all = this.placed.get(part);
    if (!all) {
      all = new Float32Array(this.spots.length * 16);
      const m = new THREE.Matrix4();
      this.spots.forEach((spot, i) => m.multiplyMatrices(spot, part.matrix).toArray(all!, i * 16));
      this.placed.set(part, all);
    }
    return all;
  }

  dispose(): void {
    // Geometry and material belong to the model cache. Only the instance buffers are ours.
    for (const mesh of [...this.meshes.values()].flat()) {
      mesh.removeFromParent();
      mesh.dispose();
    }
    this.meshes.clear();
  }
}
