/** Wooded hills all around the range, paler with distance the way real air makes them. */

import * as THREE from "three";

const NOISE = /* glsl */ `
float zbHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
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
}

function crest(angle: number, ridge: Ridge): number {
  let sum = 0;
  let weight = 1;
  for (const f of [3, 7, 13, 29, 61, 127]) {
    sum += weight * Math.sin(angle * f + ridge.seed * f * 1.7 + 1.3 * Math.sin(angle * (f - 1) + ridge.seed));
    weight *= 0.56;
  }
  return ridge.height * Math.max(0.16, 0.56 + sum * 0.24);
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

  constructor(dry: boolean, valley = false) {
    this.uniforms.uWoods.value.set(dry ? "#4d5a34" : "#34512b");
    this.uniforms.uMeadow.value.set(dry ? "#a59a62" : "#7d9250");
    const k = dry ? 0.62 : 1;
    const ridges: Ridge[] = valley ? [
      { radius: 2150, depth: 700, height: 420, air: 0.42, seed: 2.3 },
      { radius: 3100, depth: 900, height: 620, air: 0.6, seed: 5.9 },
      { radius: 4500, depth: 1200, height: 860, air: 0.76, seed: 8.3 },
    ] : [
      { radius: 1500, depth: 520, height: 90 * k, air: 0.3, seed: 1.1 },
      { radius: 2500, depth: 800, height: 185 * k, air: 0.54, seed: 4.7 },
      { radius: 4100, depth: 1100, height: 350 * k, air: 0.74, seed: 8.3 },
    ];
    for (const ridge of ridges) this.group.add(this.build(ridge));
  }

  setLight(sun: THREE.Vector3, color: THREE.Color, intensity: number, air: THREE.Color): void {
    this.uniforms.uSun.value.copy(sun).normalize();
    this.uniforms.uSunColor.value.copy(color).multiplyScalar(intensity / Math.PI);
    this.uniforms.uAir.value.copy(air);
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
        const t = k / rows;
        // Spurs and gullies run down the slope, so light and shade have something to hold.
        const spur = Math.sin(angle * 47 + ridge.seed * 3 + t * 2.4) + 0.6 * Math.sin(angle * 101 + t * 4);
        const r = ridge.radius + ridge.depth * t + spur * ridge.depth * 0.055 * Math.sin(Math.PI * t);
        const y = -14 + top * (t * t * (3 - 2 * t)) + spur * top * 0.035 * Math.sin(Math.PI * t);
        positions.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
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
        uniforms: { ...this.uniforms, uAirAmount: { value: ridge.air } },
        vertexShader: /* glsl */ `
          varying vec3 vAt; varying vec3 vN;
          void main() { vAt = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 vAt; varying vec3 vN;
          uniform vec3 uSun, uSunColor, uAir, uWoods, uMeadow;
          uniform float uAirAmount;
          ${NOISE}
          void main() {
            vec2 p = vec2(atan(vAt.z, vAt.x) * length(vAt.xz), vAt.y * 2.4 + length(vAt.xz) * 0.5);
            float stand = zbNoise(p / 160.0) * 0.6 + zbNoise(p / 52.0) * 0.4;
            float wood = smoothstep(0.36, 0.5, stand + (zbNoise(p / 11.0) - 0.5) * 0.18);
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
            gl_FragColor = vec4(mix(c, uAir, air), 1.0);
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
