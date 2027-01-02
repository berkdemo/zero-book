/** Falling flakes, the white on everything that faces the sky, the shine of rain, and mist that lies in the low ground. */

import * as THREE from "three";
import type { Weather } from "../game/valley";
import { VALLEY, waterY } from "../data/valley";
import { windComponents, type WindState } from "../game/wind";

/** The river: its level at the south end and how much it falls for each metre north to south. As in data/valley.ts. */
const RIVER: [level: number, south: number, fall: number] = [waterY(VALLEY.south), VALLEY.south, 0.0035];
const FLAT: typeof RIVER = [0, 0, 0];

const BOX = 18;

export interface Flake {
  count: number;
  /** Metres a second, and metres across; each flake has up to this much more of its own. */
  fall: number;
  size: number;
  color: [number, number, number];
  cover: number;
  /** Seen only in the light under the lamps of the tunnel. */
  lamps?: boolean;
}
export const SNOWFLAKE: Flake = { count: 3200, fall: 0.9, size: 0.01, color: [0.86, 0.89, 0.93], cover: 0.95 };
/** Seed fluff over grass and dust over dry ground, in the sun. Small and pale: they tell the wind near the shooter and hide nothing. */
export const POLLEN: Flake = { count: 2200, fall: 0.05, size: 0.011, color: [0.98, 0.96, 0.8], cover: 0.8 };
export const LAMP_DUST: Flake = { count: 7000, fall: 0.02, size: 0.01, color: [1, 0.96, 0.86], cover: 0.7, lamps: true };
export const DUST: Flake = { count: 2200, fall: 0.03, size: 0.009, color: [0.93, 0.85, 0.7], cover: 0.75 };

export class Snow {
  readonly mesh: THREE.Points;
  private uniforms = { uTime: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uSize: { value: 600 } };
  private drift = new THREE.Vector2();
  private last = 0;

  constructor(flake = SNOWFLAKE) {
    // Dice of its own, so the rest of the picture does not change with it.
    let seed = 77;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const at = Float32Array.from({ length: flake.count * 3 }, () => (flake === SNOWFLAKE ? Math.random() : next()) * BOX);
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
          vec3 moved = position + vec3(uDrift.x, -uTime * ${flake.fall.toFixed(3)} * (1.0 + own * 0.67), uDrift.y);
          moved.xz += 0.22 * vec2(sin(uTime * (0.8 + own) + own * 40.0), cos(uTime * (0.7 + own) + own * 23.0));
          vec3 p = mod(moved - uEye + ${half}, ${BOX.toFixed(1)}) - ${half};
          vFade = (1.0 - length(p) / ${half}) * smoothstep(0.8, 2.4, length(p));
          ${flake.lamps ? `vec3 in_ = p + uEye;
          // A pair of lamps every six metres, as tunnelEnv.ts hangs them.
          vFade *= smoothstep(1.7, 0.2, abs(mod(in_.z - 1.0 + 3.0, 6.0) - 3.0)) * smoothstep(1.2, 0.1, abs(abs(in_.x) - 2.1)) * step(in_.y, 3.0);` : ""}
          vec4 seen = viewMatrix * vec4(p + uEye, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = clamp(${flake.size.toFixed(4)} * (1.0 + own) * uSize / max(0.5, -seen.z), 1.0, 9.0);
        }`,
      fragmentShader: /* glsl */ `
        varying float vFade;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(${flake.color.join(", ")}), max(0.0, vFade) * smoothstep(1.0, 0.35, r) * ${flake.cover.toFixed(2)});
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
  }

  drop(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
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
const cover = { uSnow: { value: 0 }, uWet: { value: 0 }, uRoof: { value: new THREE.Vector4() }, uMist: { value: 0 }, uMistColor: { value: new THREE.Color() }, uMistBed: { value: new THREE.Vector3(...RIVER) }, uMistSize: { value: new THREE.Vector2(5, 420) }, uPool: { value: 0 }, uMirror: { value: 0 } };

/** Water standing in the hollows, 0 to 1. Rain fills them; on soft ground a little of it is there on a dry day too. */
export function setPools(share: number): void {
  cover.uPool.value = share;
}

/** While this is on, water writes its share into the alpha of the picture, for the pass that lays the mirrored scene into it. */
export function markWater(on: boolean): void {
  cover.uMirror.value = on ? 1 : 0;
}

export function setCover(weather: Weather, roof: [number, number, number, number]): void {
  cover.uSnow.value = weather === "snow" ? 1 : 0;
  cover.uWet.value = weather === "rain" ? 1 : 0;
  cover.uRoof.value.set(...roof);
}

/** Mist on a clear morning: over the river, which falls to the south, or flat over a meadow. `air` is the colour of the far air. */
export function setMist(amount: number, air: THREE.Color, river = true): void {
  cover.uMistBed.value.set(...(river ? RIVER : FLAT));
  // Height it reaches and the distance at which it thickens. A meadow is seen along the ground, so the bank is deeper there.
  cover.uMistSize.value.set(river ? 5 : 16, river ? 420 : 340);
  cover.uMist.value = amount;
  cover.uMistColor.value.copy(air);
}

const covered = new WeakSet<THREE.Material>();

/**
 * Teaches the materials under `root` to take snow and water, and gives every surface an uneven shine and tone.
 * Runs again as models arrive; each one is taught once. `own`: the grain sticks to the thing, for whatever moves.
 */
export function takeWeather(root: THREE.Object3D, own = false): void {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial) || covered.has(material)) continue;
      covered.add(material);
      const before = material.onBeforeCompile;
      // Taken now: asked later, the plain key would be the text of the wrapper below, the same for every material.
      const key = material.customProgramCacheKey();
      const leaf = material.alphaTest > 0;
      const pool = Boolean(material.userData.pools) && !own;
      material.defines = { ...material.defines, ...(own ? { ZB_OWN: 1 } : {}), ...(leaf || own ? {} : { ZB_BLOTCH: 1 }), ...(pool ? { ZB_POOL: 1 } : {}), ...(material.userData.accent ? {} : { ZB_QUIET: 1 }) };
      material.onBeforeCompile = function (shader, renderer) {
        before.call(material, shader, renderer);
        Object.assign(shader.uniforms, cover);
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vOpenAt;\n#ifdef ZB_OWN\nvarying vec3 vOwnAt;\n#endif")
          .replace("#include <project_vertex>", `#include <project_vertex>
          #ifdef ZB_OWN
          vOwnAt = position;
          #endif
          {
            vec4 openAt = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
            openAt = instanceMatrix * openAt;
            #endif
            vOpenAt = (modelMatrix * openAt).xyz;
          }`);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vOpenAt;\n#ifdef ZB_OWN\nvarying vec3 vOwnAt;\n#endif\nfloat zbWater = 0.0;\nuniform float uSnow, uWet, uMist, uPool, uMirror;\nuniform vec3 uMistColor, uMistBed;\nuniform vec2 uMistSize;\nuniform vec4 uRoof;\nfloat oHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }\nfloat oNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(oHash(i), oHash(i + vec2(1.0, 0.0)), f.x), mix(oHash(i + vec2(0.0, 1.0)), oHash(i + vec2(1.0, 1.0)), f.x), f.y); }")
          .replace("#include <lights_physical_fragment>", /* glsl */ `
          {
            // No surface shines the same all over: hands, dust and weather see to that.
            #ifdef ZB_OWN
            vec2 worn = vOwnAt.xy * 31.0 + vOwnAt.z * 23.0;
            #else
            vec2 worn = vOpenAt.xz * 5.3 + vOpenAt.y * 7.1;
            #endif
            roughnessFactor = clamp(roughnessFactor * (0.84 + 0.32 * oNoise(worn)), 0.03, 1.0);
            #ifdef ZB_QUIET
            {
              // Three colours carry the picture: the land, the sky, and one accent for what a shooter must find.
              // Strong reds, oranges and blues on anything else step back. Greens are the land.
              float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
              float lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
              float strong = (hi - lo) / max(hi, 1e-4);
              float notGreen = 1.0 - smoothstep(0.72, 0.95, diffuseColor.g / max(hi, 1e-4));
              float keep = mix(1.0, min(1.0, 0.56 / max(strong, 1e-4)), notGreen);
              diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, keep);
            }
            #endif
            #ifdef ZB_BLOTCH
            // Wide stains over the picture of the material, so its tiles cannot be counted.
            diffuseColor.rgb *= 0.9 + 0.2 * oNoise(vOpenAt.xz * 0.37 + vOpenAt.y * 0.61 + 40.0);
            #endif
          }
          #ifdef ZB_POOL
          if (uPool > 0.0 && uSnow < 0.5) {
            float deep = oNoise(vOpenAt.xz * vec2(0.55, 0.34) + 61.0) * 0.72 + oNoise(vOpenAt.xz * 1.9 + 17.0) * 0.28;
            float under = min(min(vOpenAt.x - uRoof.x, uRoof.y - vOpenAt.x), min(vOpenAt.z - uRoof.z, uRoof.w - vOpenAt.z));
            float flat_ = smoothstep(0.985, 0.997, inverseTransformDirection(nonPerturbedNormal, viewMatrix).y);
            float level = mix(0.16, 0.37, uPool);
            float damp = (1.0 - smoothstep(level, level + 0.14, deep)) * flat_ * (1.0 - step(-0.3, under));
            zbWater = (1.0 - smoothstep(level - 0.035, level, deep)) * flat_ * (1.0 - step(-0.3, under)) * (1.0 - smoothstep(60.0, 140.0, length(vViewPosition)));
            diffuseColor.rgb *= 1.0 - 0.4 * damp;
            roughnessFactor = mix(roughnessFactor * (1.0 - 0.3 * damp), 0.05, zbWater);
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35, zbWater);
            normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), zbWater));
            // A strip that lies over the ground lets the water of the ground show through.
            diffuseColor.a *= 1.0 - zbWater;
          }
          #endif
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
            float over = vOpenAt.y - (uMistBed.x + (uMistBed.y - vOpenAt.z) * uMistBed.z);
            float away = distance(vOpenAt, cameraPosition);
            float bank = 0.55 + 0.45 * oNoise(vOpenAt.xz * 0.011);
            float mist = uMist * bank * exp(-max(0.0, over) / uMistSize.x) * (1.0 - exp(-away / uMistSize.y));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uMistColor, min(0.62, mist));
          }
          #if defined( ZB_POOL ) && defined( OPAQUE )
          gl_FragColor.a = 1.0 - 0.95 * zbWater * uMirror;
          #endif`);
      };
      material.customProgramCacheKey = () => `${key}|open`;
      material.needsUpdate = true;
    }
  });
}
