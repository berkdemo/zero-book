import * as THREE from "three";
import { expect, it } from "vitest";
import { buildDebugView } from "./debugView";

it("draws the corridor, the stands, the solids and the thirds of the wind where the solver has them", () => {
  const view = buildDebugView({
    distanceM: 300, distancesM: [50, 100, 300], halfM: 1.6, muzzleY: 1, target: new THREE.Vector3(0, 1.4, -300), ground: () => 0,
    solids: [new THREE.Box3(new THREE.Vector3(1, 0, 1), new THREE.Vector3(2, 3, 4))],
  });
  const points = (name: string) => {
    const at = (view.getObjectByName(name) as THREE.LineSegments).geometry.getAttribute("position");
    return Array.from({ length: at.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(at, i));
  };
  expect([...new Set(points("wind").map((p) => Math.round(p.z) + 0))]).toEqual([0, -100, -200, -300]);
  expect(points("solids")).toHaveLength(24);
  expect(new THREE.Box3().setFromPoints(points("solids")).max).toEqual(new THREE.Vector3(2, 3, 4));
  const man = new THREE.Box3().setFromPoints(points("man"));
  expect(man.max.y - man.min.y).toBeCloseTo(1.8);
  expect(points("targets").some((p) => p.z === -50)).toBe(true);
  expect(Math.max(...points("corridor").map((p) => Math.abs(p.x)))).toBeCloseTo(1.6);
});
