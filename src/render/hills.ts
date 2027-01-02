/** Wooded hills all around the range, paler with distance the way real air makes them. */

import * as THREE from "three";
import { SUN_AIR_GLSL } from "./air";
import type { Land } from "../data/lands";

const NOISE = /* glsl */ `
float zbHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float zbNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(zbHash(i), zbHash(i + vec2(1.0, 0.0)), f.x), mix(zbHash(i + vec2(0.0, 1.0)), zbHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;

interface Ridge {
  radius: number;
  depth: number;
  height: number;
  air: number;
  seed: number;
  /** The sea lies on the right: the ridge sinks under it. */
  sea?: boolean;
}

/** 1 where the view goes out over the water, 0 over land. */
function overSea(angle: number): number {
  const t = Math.min(1, Math.max(0, (Math.cos(angle) - 0.3) / 0.25));
  return t * t * (3 - 2 * t);
}

function crest(angle: number, ridge: Ridge): number {
  let sum = 0;
  let weight = 1;
  for (const f of [3, 7, 13, 29, 61, 127]) {
    sum += weight * Math.sin(angle * f + ridge.seed * f * 1.7 + 1.3 * Math.sin(angle * (f - 1) + ridge.seed));
    weight *= 0.56;
  }
  return ridge.height * Math.max(0.16, 0.56 + sum * 0.24) * (ridge.sea ? 1 - overSea(angle) : 1);
}

/** A place on the slope: 0 at its foot, 1 on the crest. */
function onSlope(angle: number, t: number, top: number, ridge: Ridge): [number, number, number] {
  // Spurs and gullies run down the slope, so light and shade have something to hold.
  const spur = Math.sin(angle * 47 + ridge.seed * 3 + t * 2.4) + 0.6 * Math.sin(angle * 101 + t * 4);
  const r = ridge.radius + ridge.depth * t + spur * ridge.depth * 0.055 * Math.sin(Math.PI * t);
  const y = -14 + top * (t * t * (3 - 2 * t)) + spur * top * 0.035 * Math.sin(Math.PI * t);
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
}

export class Hills {
  readonly group = new THREE.Group();
  private uniforms = {
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color("#ffffff") },
    uAir: { value: new THREE.Color("#a8bccd") },
    uWoods: { value: new THREE.Color() },
    uMeadow: { value: new THREE.Color() },
  };

  constructor([woods, meadow, k]: Land["hills"], trees: Land["ridge"], valley = false, openM = 0, sea = false) {
    this.uniforms.uWoods.value.set(woods);
    this.uniforms.uMeadow.value.set(meadow);
    const ridges: Ridge[] = valley ? [
      { radius: 2150, depth: 700, height: 420, air: 0.42, seed: 2.3 },
      { radius: 3100, depth: 900, height: 620, air: 0.6, seed: 5.9 },
      { radius: 4500, depth: 1200, height: 860, air: 0.76, seed: 8.3 },
    ] : [
      { radius: 1500, depth: 520, height: 90 * k, air: 0.3, seed: 1.1 },
      { radius: 2500, depth: 800, height: 185 * k, air: 0.54, seed: 4.7 },
      { radius: 4100, depth: 1100, height: 350 * k, air: 0.74, seed: 8.3 },
    ];
    if (sea) for (const ridge of ridges) ridge.sea = true;
    for (const ridge of ridges) this.group.add(this.build(ridge));
    this.group.add(this.stands(ridges, trees, openM));
  }

  setLight(sun: THREE.Vector3, color: THREE.Color, intensity: number, air: THREE.Color): void {
    this.uniforms.uSun.value.copy(sun).normalize();
    this.uniforms.uSunColor.value.copy(color).multiplyScalar(intensity / Math.PI);
    this.uniforms.uAir.value.copy(air);
  }

  /** Single trees on the crests and slopes of the nearer ridges. Against the sky they are what makes a hill a hill. */
  private stands(ridges: Ridge[], [dense, conifers, tall]: Land["ridge"], openM: number): THREE.Mesh {
    const place: number[] = [];
    const kind: number[] = [];
    let seed = 20011;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const [n, ridge] of ridges.entries()) {
      const rows = n ? [1] : [1, 0.94, 0.86, 0.76, 0.64, 0.5];
      for (const row of rows) {
        const around = Math.round(((ridge.radius + ridge.depth * row) * Math.PI * 2) / [11, 13, 19][n]);
        for (let i = 0; i < around; i++) {
          const angle = ((i + next()) / around) * Math.PI * 2;
          // Trees keep together and leave gaps, more so where few of them grow.
          const grove = 0.5 + 0.3 * Math.sin(angle * 37 + row * 9 + ridge.seed) + 0.2 * Math.sin(angle * 91 + row * 23);
          const chance = next();
          const size = 0.6 + 0.6 * next();
          const shape = next();
          if (chance > dense * (0.25 + grove * 1.3) || (dense < 1 && grove > 0.35 + dense)) continue;
          const [x, y, z] = onSlope(angle, Math.min(1, row + (next() - 0.5) * 0.05), crest(angle, ridge), ridge);
          if (ridge.sea && overSea(angle) > 0.5) continue;
          // A range that reaches past the first ridge keeps its lane open.
          if (openM > ridge.radius - 100 && z < 0 && Math.abs(x) < 90) continue;
          place.push(x, y - 1, z, tall * size);
          kind.push(shape < conifers ? 1 : 0, next(), ridge.air);
        }
      }
    }
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute("aPlace", new THREE.InstancedBufferAttribute(new Float32Array(place), 4));
    geometry.setAttribute("aKind", new THREE.InstancedBufferAttribute(new Float32Array(kind), 3));
    geometry.instanceCount = kind.length / 3;
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        side: THREE.DoubleSide,
        alphaToCoverage: true,
        vertexShader: /* glsl */ `
          attribute vec4 aPlace; attribute vec3 aKind;
          varying vec2 vAcross; varying vec3 vKind; varying float vUp; varying vec3 vWay;
          void main() {
            // Turned to the middle of the range. The far ridges are never seen from the side.
            vec2 away = normalize(aPlace.xz);
            float wide = aPlace.w * (aKind.x > 0.5 ? 0.42 : 0.85);
            vec3 at = aPlace.xyz + vec3(-away.y, 0.0, away.x) * position.x * wide + vec3(0.0, position.y * aPlace.w, 0.0);
            vAcross = vec2(position.x * 2.0, position.y);
            vKind = aKind;
            vUp = at.y;
            vWay = (modelMatrix * vec4(at, 1.0)).xyz - cameraPosition;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vAcross; varying vec3 vKind; varying float vUp; varying vec3 vWay;
          uniform vec3 uSun, uSunColor, uAir, uWoods;
          ${SUN_AIR_GLSL}
          ${NOISE}
          void main() {
            float h = vAcross.y, side = abs(vAcross.x);
            float rag = zbNoise(vec2(vAcross.x * 4.0 + vKind.y * 40.0, h * 9.0)) - 0.5;
            float edge;
            if (vKind.x > 0.5) {
              // Conifer: whorls of branches, each a little longer than the one above.
              float whorl = fract(h * 9.0 + vKind.y);
              edge = (1.0 - h) * (0.95 - 0.35 * whorl) + 0.03 + rag * 0.16 - side;
            } else {
              // Broad crown over a short trunk.
              vec2 c = vec2(side, (h - 0.58) * 2.25);
              edge = max(0.76 + rag * 0.36 - length(c), h < 0.3 ? 0.06 - side : -1.0);
            }
            float soft = max(fwidth(edge), 0.0001);
            float cover = clamp(edge / soft + 0.5, 0.0, 1.0);
            if (cover < 0.05) discard;
            vec3 n = normalize(vec3(vAcross.x, 0.35 + h * 0.6, 0.0));
            float sun = 0.25 + 0.55 * max(0.0, uSun.y) + 0.25 * n.y;
            vec3 c = uWoods * (0.5 + 0.55 * h + rag * 0.5 + 0.25 * (vKind.y - 0.5)) * (uSunColor * sun + uAir * 0.5);
            float air = clamp(vKind.z * 0.92 + 0.16 * exp(-max(0.0, vUp) / 60.0), 0.0, 0.96);
            gl_FragColor = vec4(mix(c, zbSunAir(uAir, normalize(vWay), uSun, uSunColor + 1e-4), air), cover);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    mesh.name = "ridge-trees";
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return mesh;
  }

  private build(ridge: Ridge): THREE.Mesh {
    const around = 520;
    const rows = 9;
    const positions: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= around; i++) {
      const angle = (i / around) * Math.PI * 2;
      const top = crest(angle, ridge);
      for (let k = 0; k <= rows; k++) {
        positions.push(...onSlope(angle, k / rows, top, ridge));
        if (i && k) {
          const a = (i - 1) * (rows + 1) + k - 1;
          const b = a + rows + 1;
          index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { ...this.uniforms, uAirAmount: { value: ridge.air }, uRound: { value: ridge.radius + ridge.depth / 2 } },
        vertexShader: /* glsl */ `
          varying vec3 vAt; varying vec3 vN; varying vec3 vWay;
          void main() { vAt = position; vWay = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 vAt; varying vec3 vN; varying vec3 vWay;
          ${SUN_AIR_GLSL}
          uniform vec3 uSun, uSunColor, uAir, uWoods, uMeadow;
          uniform float uAirAmount, uRound;
          ${NOISE}
          void main() {
            // Seen from the range a slope is mostly height, so depth counts for little. Otherwise every wood becomes a stripe.
            vec2 p = vec2(atan(vAt.z, vAt.x) * uRound, vAt.y * 1.1 + length(vAt.xz) * 0.03);
            float stand = zbNoise(p / 120.0) * 0.5 + zbNoise(p / 41.0) * 0.5;
            float wood = smoothstep(0.36, 0.5, stand + (zbNoise(p / 9.0) - 0.5) * 0.26);
            // Crowns: lit on one side, dark between. Below a pixel they melt into an even tone.
            float px = max(length(dFdx(p)), length(dFdy(p)));
            float crown = mix(zbNoise(p / 7.0) * 0.6 + zbNoise(p / 3.1 + 7.0) * 0.4, 0.5, clamp(px / 5.0, 0.0, 1.0));
            vec3 base = mix(uMeadow * (0.85 + 0.3 * zbNoise(p / 23.0)), uWoods * (0.45 + 1.1 * crown), wood);
            vec3 n = normalize(vN);
            if (n.y < 0.0) n = -n;
            float sun = max(0.0, dot(n, uSun));
            vec3 c = base * (uSunColor * sun + uAir * 0.55);
            // More air in the valleys than on the tops.
            float air = clamp(uAirAmount + 0.16 * exp(-max(0.0, vAt.y) / 60.0), 0.0, 0.96);
            gl_FragColor = vec4(mix(c, zbSunAir(uAir, normalize(vWay), uSun, uSunColor + 1e-4), air), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    mesh.frustumCulled = false;
    // Behind everything else, and never worth a shadow.
    mesh.renderOrder = -1;
    return mesh;
  }
}
