/** Falling flakes, the white on everything that faces the sky, the shine of rain, and mist that lies in the low ground. */

import * as THREE from "three";
import type { Weather } from "../game/valley";
import { VALLEY, waterY } from "../data/valley";
import { windComponents, type WindState } from "../game/wind";

/** The river: its level at the south end and how much it falls for each metre north to south. As in data/valley.ts. */
const MIST = { level: waterY(VALLEY.south), south: VALLEY.south, fall: 0.0035 };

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
const cover = { uSnow: { value: 0 }, uWet: { value: 0 }, uRoof: { value: new THREE.Vector4() }, uMist: { value: 0 }, uMistColor: { value: new THREE.Color() } };

export function setCover(weather: Weather, roof: [number, number, number, number]): void {
  cover.uSnow.value = weather === "snow" ? 1 : 0;
  cover.uWet.value = weather === "rain" ? 1 : 0;
  cover.uRoof.value.set(...roof);
}

/** Mist over the river on a clear morning. `air` is the colour of the far air. */
export function setMist(amount: number, air: THREE.Color): void {
  cover.uMist.value = amount;
  cover.uMistColor.value.copy(air);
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
          .replace("#include <common>", "#include <common>\nvarying vec3 vOpenAt;\nuniform float uSnow, uWet, uMist;\nuniform vec3 uMistColor;\nuniform vec4 uRoof;\nfloat oHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }\nfloat oNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oHash(i), oHash(i + vec2(1.0, 0.0)), f.x), mix(oHash(i + vec2(0.0, 1.0)), oHash(i + vec2(1.0, 1.0)), f.x), f.y); }")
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
          #include <lights_physical_fragment>`)
          .replace("#include <fog_fragment>", /* glsl */ `#include <fog_fragment>
          if (uMist > 0.0) {
            // It lies on the water and the river falls to the south, so its top does too. Never so thick that a target is lost.
            float over = vOpenAt.y - (${MIST.level.toFixed(3)} + (${MIST.south.toFixed(1)} - vOpenAt.z) * ${MIST.fall});
            float away = distance(vOpenAt, cameraPosition);
            float bank = 0.55 + 0.45 * oNoise(vOpenAt.xz * 0.011);
            float mist = uMist * bank * exp(-max(0.0, over) / 5.0) * (1.0 - exp(-away / 420.0));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColor, min(0.62, mist));
          }`);
      };
      material.customProgramCacheKey = () => `${key()}|open`;
      material.needsUpdate = true;
    }
  });
}
