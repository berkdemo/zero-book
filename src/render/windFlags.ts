/** A sock and a flag on one pole. Three stand along the lane, each in its own wind. */
import * as THREE from "three";
import { flagAngleDeg, windComponents, type WindState } from "../game/wind";

const CLOTH_W = 0.62;
const CLOTH_H = 0.38;

export function sockTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 8;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#efeadd" : "#d9551f";
    ctx.fillRect(0, i * 16, 8, 16);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** World direction the wind blows to, as a turn about the pole for something that points along +x. */
export function windYaw(wind: WindState): number {
  const { headMps, crossMps } = windComponents(wind);
  // Right is +x, and a headwind blows from the target back to the bench, +z.
  return Math.atan2(-headMps, crossMps);
}

export class WindMark {
  readonly root = new THREE.Group();
  private arm = new THREE.Group();
  private sock: THREE.Mesh;
  private cloth: THREE.Mesh<THREE.PlaneGeometry, THREE.Material> | null;
  private yaw = 0;
  private droop = 0;
  private phase = Math.random() * 9;

  constructor(pole: THREE.Material, sockMat: THREE.Material, clothMat: THREE.Material | null) {
    // One of the few things a shooter has to find at once: it keeps its full colour. See takeWeather().
    for (const m of [sockMat, clothMat]) if (m) m.userData.accent = true;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 2.7, 8), pole);
    post.position.y = 1.35;
    // Mouth of the sock at the pole, tail downwind.
    const tube = new THREE.CylinderGeometry(0.07, 0.15, 0.95, 12, 6, true);
    tube.rotateZ(-Math.PI / 2);
    tube.translate(0.5, 0, 0);
    this.sock = new THREE.Mesh(tube, sockMat);
    this.sock.position.y = 2.55;
    this.cloth = clothMat ? new THREE.Mesh(new THREE.PlaneGeometry(CLOTH_W, CLOTH_H, 10, 3).translate(CLOTH_W / 2, 0, 0), clothMat) : null;
    if (this.cloth) this.cloth.position.y = 1.95;
    this.arm.add(this.sock, ...(this.cloth ? [this.cloth] : []));
    this.root.add(post, this.arm);
  }

  tick(time: number, dt: number, wind: WindState): void {
    const ease = 1 - Math.exp(-dt * 2.2);
    const want = windYaw(wind);
    this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * ease;
    // Hangs down in still air and flies straight at about 6 m/s.
    this.droop += ((90 - flagAngleDeg(wind.speedMps)) * (Math.PI / 180) - this.droop) * ease;
    const life = Math.min(1, wind.speedMps / 4);
    this.arm.rotation.y = this.yaw + Math.sin(time * 1.9 + this.phase) * 0.07 * life;
    this.sock.rotation.z = -Math.min(1.35, this.droop) + Math.sin(time * 5 + this.phase) * 0.05 * life;
    if (!this.cloth) return;
    this.cloth.rotation.z = -Math.min(1.2, this.droop);
    const at = this.cloth.geometry.getAttribute("position");
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / CLOTH_W;
      at.setZ(i, Math.sin(u * 7 - time * (4 + wind.speedMps) + this.phase) * 0.055 * u * (0.25 + life));
    }
    at.needsUpdate = true;
    this.cloth.geometry.computeVertexNormals();
  }
}
