/** One library for wood, steel, polymer and cloth. The numbers live in data/surfaces.ts; here they become materials. */

import * as THREE from "three";
import { SURFACES, type Surface, type SurfaceId } from "../data/surfaces";

/** A part that hands touch. `over` changes a number for one part, such as the darker ring of a scope. */
export function worn(id: SurfaceId, over: Partial<Surface> = {}): THREE.MeshStandardMaterial {
  const { color, roughness, metalness, wear } = { ...SURFACES[id], ...over };
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const uWear = { value: wear };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWear = uWear;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPart;\nvarying vec3 vPartN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPart = position;\nvPartN = normal;");
    // A gun that gets used: handling polish in patches, fine scratches, bare metal rubbed through on the edges.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vPart;
        varying vec3 vPartN;
        uniform float uWear;
        float wHash(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float wNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(wHash(i), wHash(i + vec3(1, 0, 0)), f.x), mix(wHash(i + vec3(0, 1, 0)), wHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(wHash(i + vec3(0, 0, 1)), wHash(i + vec3(1, 0, 1)), f.x), mix(wHash(i + vec3(0, 1, 1)), wHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        float hand = wNoise(vPart * 90.0) * 0.6 + wNoise(vPart * 310.0) * 0.4;
        float grain = wNoise(vPart * vec3(2600.0, 2600.0, 700.0));
        float fineness = 1.0 - smoothstep(0.0002, 0.0012, length(fwidth(vPart)));
        roughnessFactor = clamp(roughnessFactor + (hand - 0.5) * 0.3 + (grain - 0.5) * 0.12 * fineness, 0.12, 1.0);
        float edge = smoothstep(0.35, 1.1, length(fwidth(vPartN)) / max(length(fwidth(vPart)) * 260.0, 0.0001));
        float bare = edge * smoothstep(0.52, 0.72, hand) * fineness * uWear;
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.88 + 0.24 * hand), vec3(0.34, 0.34, 0.35), bare * 0.8);
        roughnessFactor = mix(roughnessFactor, 0.3, bare * 0.7);`,
      );
  };
  material.customProgramCacheKey = () => "zb-worn";
  return material;
}

const photos = new Map<string, THREE.Texture>();
function photo(name: string, repeat: number, color: boolean): THREE.Texture {
  const key = `${name} ${repeat}`;
  let tex = photos.get(key);
  if (!tex) {
    tex = new THREE.TextureLoader().load(`./__cursor/assets/range/tex/${name}.jpg`);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    photos.set(key, tex);
  }
  return tex;
}

const made = new Map<string, THREE.MeshStandardMaterial>();
/** Cloth, or anything else with a photo under it. `sizeM` is the width one turn of the part's own texture covers. */
export function photographed(id: "fabric" | "wood", tint: string = SURFACES[id].color, sizeM = 0.15): THREE.MeshStandardMaterial {
  const key = [id, tint, sizeM].join();
  const old = made.get(key);
  if (old) return old;
  const { photo: name, perM, roughness, metalness } = SURFACES[id];
  const repeat = Math.max(0.5, perM * sizeM);
  const material = new THREE.MeshStandardMaterial({
    color: tint, roughness, metalness,
    map: photo(`${name}_diff`, repeat, true), normalMap: photo(`${name}_nor_gl`, repeat, false), roughnessMap: photo(`${name}_rough`, repeat, false),
  });
  made.set(key, material);
  return material;
}
