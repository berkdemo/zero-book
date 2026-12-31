/** Light rain around the camera: short streaks that lean with the wind. */

import * as THREE from "three";
import { windComponents, type WindState } from "../game/wind";

const DROPS = 1400;
const BOX = 16;

export class Rain {
  readonly mesh: THREE.LineSegments;
  private uniforms = { uTime: { value: 0 }, uLean: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() } };

  constructor() {
    const at: number[] = [];
    for (let i = 0; i < DROPS; i++) {
      const [x, y, z] = [Math.random() * BOX, Math.random() * BOX, Math.random() * BOX];
      at.push(x, y, z, 0, x, y, z, 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array(at), 4), 3, 0));
    geometry.setAttribute("tail", new THREE.InterleavedBufferAttribute((geometry.getAttribute("position") as unknown as THREE.InterleavedBufferAttribute).data, 1, 3));
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float tail;
        uniform float uTime; uniform vec2 uLean; uniform vec3 uEye;
        varying float vFade;
        void main() {
          vec3 fall = vec3(uLean.x, -8.5, uLean.y);
          // The box of drops goes with the camera and wraps round, so it never runs out.
          vec3 p = mod(position + fall * uTime - uEye + ${(BOX / 2).toFixed(1)}, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)};
          vFade = (1.0 - length(p) / ${(BOX / 2).toFixed(1)}) * smoothstep(0.6, 2.0, length(p));
          p -= fall * tail * 0.028;
          gl_Position = projectionMatrix * viewMatrix * vec4(p + uEye, 1.0);
        }`,
      fragmentShader: "varying float vFade; void main() { gl_FragColor = vec4(0.82, 0.86, 0.9, max(0.0, vFade) * 0.34); }",
    });
    this.mesh = new THREE.LineSegments(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
  }

  tick(time: number, on: boolean, camera: THREE.Camera, stage: THREE.Object3D, wind: WindState): void {
    this.mesh.visible = on;
    if (!on) return;
    camera.updateMatrixWorld();
    camera.getWorldPosition(this.uniforms.uEye.value);
    const { crossMps, headMps } = windComponents(wind);
    const push = new THREE.Vector3(crossMps, 0, headMps).applyQuaternion(stage.quaternion);
    this.uniforms.uLean.value.set(push.x, push.z);
    this.uniforms.uTime.value = time % 1000;
  }
}
