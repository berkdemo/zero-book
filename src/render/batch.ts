/** Joins still parts that share a look, so a bench of thirty boards is one draw and not thirty. */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Plain = THREE.MeshStandardMaterial;

/** Plain colours become dots of one small picture: colour in one, roughness and metalness in the other. */
const DOTS = 256;
const colorDots = dots(THREE.SRGBColorSpace);
const roughDots = dots(THREE.NoColorSpace);
const known = new Map<string, number>();
const plainFront = plain(THREE.FrontSide);
const plainBoth = plain(THREE.DoubleSide);

function dots(space: string): THREE.DataTexture {
  const texture = new THREE.DataTexture(new Uint8Array(DOTS * 4).fill(255), DOTS, 1);
  texture.colorSpace = space;
  return texture;
}

function plain(side: THREE.Side): Plain {
  return new THREE.MeshStandardMaterial({ map: colorDots, roughnessMap: roughDots, metalnessMap: roughDots, roughness: 1, metalness: 1, side });
}

function dotFor(m: Plain): number {
  const color = m.color.clone().convertLinearToSRGB();
  const bytes = [color.r, color.g, color.b, m.roughness, m.metalness].map((v) => Math.round(Math.min(1, v) * 255));
  const key = bytes.join();
  const had = known.get(key);
  if (had !== undefined) return had;
  const at = known.size;
  if (at >= DOTS) return -1;
  known.set(key, at);
  colorDots.image.data!.set([bytes[0], bytes[1], bytes[2], 255], at * 4);
  roughDots.image.data!.set([255, bytes[3], bytes[4], 255], at * 4);
  colorDots.needsUpdate = roughDots.needsUpdate = true;
  return at;
}

/** No picture, no shader edit, nothing see-through: the look is just a colour. */
function isPlain(m: THREE.Material): m is Plain {
  return (
    m.type === "MeshStandardMaterial" && !m.transparent && !m.alphaTest && !m.vertexColors &&
    !(m as Plain).map && !(m as Plain).normalMap && !(m as Plain).roughnessMap && !(m as Plain).metalnessMap && !(m as Plain).emissiveMap &&
    (m as Plain).envMapIntensity === 1 && (m as Plain).emissive.getHex() === 0 && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
  );
}

/** Join everything under `root` that never moves on its own. `skip` keeps a branch as it is. */
export function joinStill<T extends THREE.Object3D>(root: T, skip: (node: THREE.Object3D) => boolean = () => false): T {
  root.updateWorldMatrix(true, true);
  const home = root.matrixWorld.clone().invert();
  interface Batch {
    material: THREE.Material;
    cast: boolean;
    receive: boolean;
    parts: { mesh: THREE.Mesh; dot: number }[];
  }
  const groups = new Map<string, Batch>();
  const visit = (node: THREE.Object3D) => {
    if (node !== root && (skip(node) || !node.visible)) return;
    if (node instanceof THREE.Mesh && !(node instanceof THREE.InstancedMesh) && !(node instanceof THREE.SkinnedMesh) && !Array.isArray(node.material)) {
      const position = node.geometry.getAttribute("position");
      if (position && !node.material.transparent && !node.material.vertexColors) {
        const dot = isPlain(node.material) ? dotFor(node.material) : -1;
        const material = dot < 0 ? node.material : node.material.side === THREE.DoubleSide ? plainBoth : plainFront;
        const key = [material.uuid, node.castShadow, node.receiveShadow, node.renderOrder].join();
        const group: Batch = groups.get(key) ?? { material, cast: node.castShadow, receive: node.receiveShadow, parts: [] };
        group.parts.push({ mesh: node, dot });
        groups.set(key, group);
      }
    }
    node.children.forEach(visit);
  };
  visit(root);
  for (const { material, cast, receive, parts } of groups.values()) {
    if (parts.length < 2) continue;
    const merged = mergeGeometries(parts.map(({ mesh, dot }) => flat(mesh, home, dot)));
    if (!merged) continue;
    for (const { mesh } of parts) mesh.removeFromParent();
    const joined = new THREE.Mesh(merged, material);
    joined.castShadow = cast;
    joined.receiveShadow = receive;
    // It never moves within its root.
    joined.matrixAutoUpdate = false;
    joined.matrixWorldNeedsUpdate = true;
    root.add(joined);
  }
  return root;
}

function flat(mesh: THREE.Mesh, home: THREE.Matrix4, dot: number): THREE.BufferGeometry {
  const from = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const count = from.getAttribute("position").count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) {
    const attribute = from.getAttribute(name);
    const data = new Float32Array(count * size);
    if (attribute) for (let i = 0; i < count; i++) for (let k = 0; k < size; k++) data[i * size + k] = attribute.getComponent(i, k);
    if (name === "uv" && dot >= 0) for (let i = 0; i < count; i++) data.set([(dot + 0.5) / DOTS, 0.5], i * 2);
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  return out.applyMatrix4(mesh.matrixWorld.clone().premultiply(home));
}
