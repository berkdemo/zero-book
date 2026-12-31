/** Falling flakes, the white on everything that faces the sky, the shine of rain, and a closed grey sky. */

import * as THREE from "three";
import type { Weather } from "../game/valley";
import { windComponents, type WindState } from "../game/wind";

const FLAKES = 3200;
const BOX = 18;

export class Snow {
  readonly mesh: THREE.Points;
  private uniforms = { uTime: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uSize: { value: 600 } };
  private drift = new THREE.Vector2();
  private last = 0;

  constructor() {
    const at = Float32Array.from({ length: FLAKES * 3 }, () => Math.random() * BOX);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
    const half = (BOX / 2).toFixed(1);
    this.mesh = new THREE.Points(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTime, uSize; uniform vec2 uDrift; uniform vec3 uEye;
        varying float vFade;
        void main() {
          float own = fract(position.x * 7.31 + position.z * 3.17);
          vec3 moved = position + vec3(uDrift.x, -uTime * (0.9 + own * 0.6), uDrift.y);
          moved.xz += 0.22 * vec2(sin(uTime * (0.8 + own) + own * 40.0), cos(uTime * (0.7 + own) + own * 23.0));
          vec3 p = mod(moved - uEye + ${half}, ${BOX.toFixed(1)}) - ${half};
          vFade = (1.0 - length(p) / ${half}) * smoothstep(0.8, 2.4, length(p));
          vec4 seen = viewMatrix * vec4(p + uEye, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = clamp((0.010 + own * 0.010) * uSize / max(0.5, -seen.z), 1.0, 9.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vFade;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(0.86, 0.89, 0.93), max(0.0, vFade) * smoothstep(1.0, 0.35, r) * 0.95);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
  }

  tick(time: number, on: boolean, camera: THREE.PerspectiveCamera, stage: THREE.Object3D, wind: WindState, heightPx: number): void {
    this.mesh.visible = on;
    const dt = Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    if (!on) return;
    camera.updateMatrixWorld();
    camera.getWorldPosition(this.uniforms.uEye.value);
    const { crossMps, headMps } = windComponents(wind);
    const push = new THREE.Vector3(crossMps, 0, headMps).applyQuaternion(stage.quaternion);
    // The path is summed up, so a change of wind bends it instead of throwing every flake aside.
    this.drift.x = (this.drift.x + push.x * dt) % (BOX * 100);
    this.drift.y = (this.drift.y + push.z * dt) % (BOX * 100);
    this.uniforms.uDrift.value.copy(this.drift);
    this.uniforms.uTime.value = time % 1000;
    this.uniforms.uSize.value = heightPx / Math.tan((camera.fov * Math.PI) / 360) / 2;
  }
}

/** Shared by every surface of the land. uRoof: the covered firing point as x from, x to, z front, z back. */
const cover = { uSnow: { value: 0 }, uWet: { value: 0 }, uRoof: { value: new THREE.Vector4() } };

export function setCover(weather: Weather, roof: [number, number, number, number]): void {
  cover.uSnow.value = weather === "snow" ? 1 : 0;
  cover.uWet.value = weather === "rain" ? 1 : 0;
  cover.uRoof.value.set(...roof);
}

const covered = new WeakSet<THREE.Material>();

/** Teaches the materials under `root` to take snow and water. Runs again as models arrive; each one is taught once. */
export function takeWeather(root: THREE.Object3D): void {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial) || covered.has(material)) continue;
      covered.add(material);
      const own = material.onBeforeCompile;
      const key = material.customProgramCacheKey.bind(material);
      material.onBeforeCompile = function (shader, renderer) {
        own.call(material, shader, renderer);
        Object.assign(shader.uniforms, cover);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vOpenAt;")
          .replace("#include <project_vertex>", `#include <project_vertex>
          {
            vec4 openAt = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
            openAt = instanceMatrix * openAt;
            #endif
            vOpenAt = (modelMatrix * openAt).xyz;
          }`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vOpenAt;\nuniform float uSnow, uWet;\nuniform vec4 uRoof;\nfloat oHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }\nfloat oNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oHash(i), oHash(i + vec2(1.0, 0.0)), f.x), mix(oHash(i + vec2(0.0, 1.0)), oHash(i + vec2(1.0, 1.0)), f.x), f.y); }")
          .replace("#include <lights_physical_fragment>", /* glsl */ `
          if (uSnow + uWet > 0.0) {
            float rough = oNoise(vOpenAt.xz * 1.9);
            // Wind carries some of it in under the edge of the roof.
            float open = 1.0;
            {
              vec2 blown = vOpenAt.xz + (rough - 0.5) * 1.2;
              float inside = min(min(blown.x - uRoof.x, uRoof.y - blown.x), min(blown.y - uRoof.z, uRoof.w - blown.y));
              open = 1.0 - smoothstep(-0.2, 0.9, inside);
            }
            float up = inverseTransformDirection(normal, viewMatrix).y;
            float white = uSnow * open * smoothstep(0.4 + rough * 0.16, 0.8, up);
            // Drifts and hollows. Without them a white field has no shape under a grey sky.
            float drift = oNoise(vOpenAt.xz * vec2(0.09, 0.16)) * 0.6 + oNoise(vOpenAt.xz * vec2(0.42, 0.75) + 7.0) * 0.4;
            float thin = smoothstep(0.62, 0.9, drift * 0.6 + rough * 0.5);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.40, 0.45, 0.53), vec3(0.62, 0.66, 0.72), smoothstep(0.2, 0.75, drift)), white * (0.96 - 0.4 * thin));
            roughnessFactor = mix(roughnessFactor, 0.92, white);
            float wet = uWet * open;
            diffuseColor.rgb *= 1.0 - 0.28 * wet;
            roughnessFactor *= 1.0 - 0.42 * wet * smoothstep(0.2, 0.9, up);
          }
          #include <lights_physical_fragment>`);
      };
      material.customProgramCacheKey = () => `${key()}|open`;
      material.needsUpdate = true;
    }
  });
}

/** Cloud from edge to edge. The rim is the colour of the far air, so land and sky meet without a line. */
export function greySky(air: THREE.Color): THREE.DataTexture {
  const [w, h] = [512, 256];
  const data = new Uint16Array(w * h * 4);
  const hash = (x: number, y: number, z: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number, z: number) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, t] = [smooth(x - i), smooth(y - j), smooth(z - k)];
    let out = 0;
    for (let c = 0; c < 8; c++) {
      const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
      out += hash(i + a, j + b, k + d) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? t : 1 - t);
    }
    return out;
  };
  for (let row = 0; row < h; row++) {
    const up = ((row + 0.5) / h - 0.5) * Math.PI;
    for (let col = 0; col < w; col++) {
      const side = ((col + 0.5) / w) * 2 * Math.PI;
      const height = Math.sin(up);
      // Looked at from below, a flat layer of cloud draws together towards the horizon.
      const far = 1 / Math.max(0.16, height);
      const [x, z] = [Math.cos(up) * Math.cos(side) * far, Math.cos(up) * Math.sin(side) * far];
      const cloud = noise(x * 1.3, 0, z * 1.3) * 0.55 + noise(x * 2.9, 5, z * 2.9) * 0.3 + noise(x * 6.1, 9, z * 6.1) * 0.15;
      const share = smooth(Math.min(1, Math.max(0, (height - 0.02) / 0.3)));
      const tone = 1 + share * ((cloud - 0.5) * 0.75 + 0.1);
      const at = (row * w + col) * 4;
      for (let c = 0; c < 3; c++) data[at + c] = THREE.DataUtils.toHalfFloat([air.r, air.g, air.b][c] * tone);
      data[at + 3] = THREE.DataUtils.toHalfFloat(1);
    }
  }
  const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.wrapS = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
