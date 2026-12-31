import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { pickPlants, pickShade, thinCards, type PlantField } from "./plants";

const field = (...plants: [number, number, number, number][]): PlantField => ({ count: plants.length, at: Float32Array.from(plants.flat()) });
const sight = { eye: new THREE.Vector3(0, 1.5, 0), forward: new THREE.Vector3(0, 0, -1), half: 0.5, pixels: 1000 };

describe("plants for one camera", () => {
  it("keeps what is in the cone and drops what is behind or far aside", () => {
    const out = [[]] as number[][];
    pickPlants(field([0, 1, -50, 2], [0, 1, 50, 2], [60, 1, -50, 2], [28, 1, -50, 2]), sight, [0], out);
    expect(out[0]).toEqual([0, 3]);
  });

  it("picks the level by size on screen and leaves specks out", () => {
    const out = [[], [], []] as number[][];
    pickPlants(field([0, 1.5, -10, 2], [0, 1.5, -100, 2], [0, 1.5, -400, 2], [0, 1.5, -900, 2]), sight, [150, 15, 4], out);
    expect(out).toEqual([[0], [1], [2]]);
  });

  it("lists a plant for a shadow slice when its shadow can touch it", () => {
    const out: number[] = [];
    const box = { right: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 0, 1), x: 0, y: -20, half: 10 };
    pickShade(field([0, 9, -20, 1], [12, 0, -20, 3], [14, 0, -20, 3], [0, 0, -34, 3]), box, out);
    expect(out).toEqual([0, 1]);
  });

  it("thins a crown to whole cards, grown in place", () => {
    const cards = new THREE.BufferGeometry();
    const at: number[] = [];
    const index: number[] = [];
    for (let i = 0; i < 8; i++) {
      at.push(i * 5, 0, 0, i * 5 + 1, 0, 0, i * 5 + 1, 1, 0, i * 5, 1, 0);
      index.push(...[0, 1, 2, 0, 2, 3].map((k) => k + i * 4));
    }
    cards.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    cards.setIndex(index);
    const thin = thinCards(cards, 4, 2);
    expect(thin.getAttribute("position").count).toBe(12);
    thin.computeBoundingBox();
    expect(thin.boundingBox!.max.y - thin.boundingBox!.min.y).toBeCloseTo(2, 5);
  });
});
