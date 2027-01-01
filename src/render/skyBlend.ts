/** Two skies laid over each other, so the hour can pass without a cut. Used only while the light is changing. */

import * as THREE from "three";

export interface SkySide {
  /** Photo of the whole sky, or null for air of one colour. */
  photo: THREE.DataTexture | null;
  flat: THREE.Color;
  /** Brightness of the photo as the picture shows it, and as it lights the land. */
  shown: number;
  fill: number;
  /** Where the sun stands in the photo: round the horizon and above it, radians. */
  azimuth: number;
  elevation: number;
}

const BLANK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
BLANK.needsUpdate = true;

export class SkyBlend {
  readonly mesh: THREE.Mesh;
  private uniforms = {
    tA: { value: BLANK as THREE.Texture }, tB: { value: BLANK as THREE.Texture },
    uFlatA: { value: new THREE.Color() }, uFlatB: { value: new THREE.Color() },
    /** Brightness, azimuth and height of the sun in each photo. */
    uA: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3() },
    /** Share of the second sky; azimuth and height of the sun now. */
    uNow: { value: new THREE.Vector3() },
  };

  constructor() {
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vWay;
        void main() {
          vWay = position;
          vec4 seen = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
          gl_Position = seen.xyww;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWay;
        uniform sampler2D tA, tB;
        uniform vec3 uFlatA, uFlatB, uA, uB, uNow;
        // Both photos are turned and stretched until their suns stand in one place. The horizon and the zenith stay.
        vec3 sky(sampler2D map, vec3 own, vec3 flat_) {
          if (own.x < 0.0) return flat_;
          vec3 d = normalize(vWay);
          float up = asin(clamp(d.y, -1.0, 1.0));
          float top = 1.5707963;
          float h = up <= 0.0 ? up : up < uNow.z ? up * own.z / uNow.z : own.z + (up - uNow.z) * (top - own.z) / (top - uNow.z);
          float round = atan(d.z, d.x) + own.y - uNow.y;
          vec2 uv = vec2(fract(round / 6.2831853 + 0.5), h / 3.1415927 + 0.5);
          // The seam of the photo has a jump in uv, which would fetch its smallest copy.
          return textureLod(map, uv, 0.0).rgb * own.x;
        }
        void main() {
          gl_FragColor = vec4(mix(sky(tA, uA, uFlatA), sky(tB, uB, uFlatB), uNow.x), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.mesh.visible = false;
  }

  set(a: SkySide, b: SkySide, share: number, azimuth: number, elevation: number, light = false): void {
    const u = this.uniforms;
    for (const [side, map, flat, own] of [[a, u.tA, u.uFlatA, u.uA], [b, u.tB, u.uFlatB, u.uB]] as const) {
      const photo = light ? side.photo ?? null : side.photo;
      map.value = photo ?? BLANK;
      flat.value.copy(side.flat);
      own.value.set(photo ? (light ? side.fill : side.shown) : -1, side.azimuth, side.elevation);
    }
    u.uNow.value.set(share, azimuth, Math.max(0.02, elevation));
  }

  /** The blended sky as light on the land. */
  bake(pmrem: THREE.PMREMGenerator, size: number): THREE.WebGLRenderTarget {
    const room = new THREE.Scene();
    const ball = new THREE.Mesh(this.mesh.geometry, this.mesh.material);
    ball.frustumCulled = false;
    room.add(ball);
    return pmrem.fromScene(room, 0, 0.1, 100, { size });
  }
}
