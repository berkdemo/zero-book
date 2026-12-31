import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { joinStill } from "./batch";

const board = (color: string, x: number) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color }));
  mesh.position.x = x;
  return mesh;
};

describe("joining still parts", () => {
  it("makes one mesh of plain parts in different colours, each where it stood", () => {
    const root = new THREE.Group();
    root.position.y = 5;
    const inner = new THREE.Group();
    inner.position.z = 2;
    inner.add(board("#ff0000", 0), board("#00ff00", 10));
    root.add(inner);
    joinStill(root);
    const meshes: THREE.Mesh[] = [];
    root.traverse((n) => n instanceof THREE.Mesh && meshes.push(n));
    expect(meshes).toHaveLength(1);
    const box = new THREE.Box3().setFromObject(root);
    expect(box.min.toArray()).toEqual([-0.5, 4.5, 1.5]);
    expect(box.max.toArray()).toEqual([10.5, 5.5, 2.5]);
    const uv = meshes[0].geometry.getAttribute("uv");
    expect(uv.getX(0)).not.toBe(uv.getX(uv.count - 1));
  });

  it("leaves pictures, glass and skipped branches apart", () => {
    const root = new THREE.Group();
    const picture = board("#fff", 0);
    (picture.material as THREE.MeshStandardMaterial).map = new THREE.Texture();
    const glass = board("#fff", 1);
    (glass.material as THREE.Material).transparent = true;
    const moving = new THREE.Group();
    moving.add(board("#fff", 2), board("#fff", 3));
    root.add(picture, glass, moving);
    joinStill(root, (n) => n === moving);
    let count = 0;
    root.traverse((n) => n instanceof THREE.Mesh && count++);
    expect(count).toBe(4);
  });
});
