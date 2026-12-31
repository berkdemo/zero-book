/** A closed sky whose cloud moves with the wind. The rim is the colour of the far air, so land and sky meet without a line. */
import * as THREE from "three";

export class Clouds {
  readonly mesh: THREE.Mesh;
  private uniforms = { uAir: { value: new THREE.Color() }, uDrift: { value: new THREE.Vector2() } };
  private last = 0;

  constructor() {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      // Only the turn of the camera counts: the sky is the same from everywhere.
      vertexShader: /* glsl */ `
        varying vec3 vWay;
        void main() {
          vWay = position;
          gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 10.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uAir; uniform vec2 uDrift;
        varying vec3 vWay;
        float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          vec3 way = normalize(vWay);
          // Looked at from below, a flat layer of cloud draws together towards the horizon.
          vec2 at = way.xz / max(0.12, way.y) + uDrift;
          float cloud = noise(at * 1.3) * 0.5 + noise(at * 2.9 + 17.0 + uDrift * 0.3) * 0.3 + noise(at * 6.1 + 41.0 + uDrift * 0.7) * 0.2;
          float share = smoothstep(0.12, 0.36, way.y);
          gl_FragColor = vec4(uAir * (1.0 + share * ((cloud - 0.5) * 0.85 + 0.1)), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    this.mesh.visible = false;
  }

  show(on: boolean, air: THREE.Color): void {
    this.mesh.visible = on;
    this.uniforms.uAir.value.copy(air);
  }

  /** `push` is the wind over the land in m/s. Wind aloft is stronger; a layer 900 m up still moves slowly to the eye. */
  tick(time: number, push: THREE.Vector3): void {
    const dt = Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    const k = (dt * 2) / 900;
    this.uniforms.uDrift.value.x -= (push.x + 1.5) * k;
    this.uniforms.uDrift.value.y -= (push.z - 0.8) * k;
  }
}
