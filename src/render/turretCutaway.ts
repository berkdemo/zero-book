import * as THREE from "three";

export interface CutawayView {
  clicks: number;
  perRev: number;
  backlash: boolean;
}

/** Small cutaway of a capped turret and the erector spring. */
export class TurretCutaway {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 40);
  private drum = new THREE.Group();
  private spring: THREE.Mesh | null = null;
  private tube: THREE.Mesh | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene.background = new THREE.Color("#f3ead7");
    this.camera.position.set(3.4, 2.1, 4.6);
    this.camera.lookAt(0, 0.2, 0);
    const hemi = new THREE.HemisphereLight("#fff6e4", "#6d5a3c", 1.2);
    const sun = new THREE.DirectionalLight("#fff1d2", 1.1);
    sun.position.set(3, 5, 2);
    this.scene.add(hemi, sun);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.72, 0.72, 1.5, 28),
      new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 0.55 }),
    );
    body.position.y = 0.2;
    this.drum.add(body);
    for (let i = 0; i < 24; i++) {
      const mark = new THREE.Mesh(
        new THREE.BoxGeometry(i % 6 === 0 ? 0.08 : 0.04, 0.16, 0.03),
        new THREE.MeshStandardMaterial({ color: i === 0 ? "#a67c3d" : "#f3ead7" }),
      );
      const a = (i / 24) * Math.PI * 2;
      mark.position.set(Math.sin(a) * 0.74, 0.55, Math.cos(a) * 0.74);
      mark.lookAt(0, 0.55, 0);
      this.drum.add(mark);
    }
    this.scene.add(this.drum);

    this.tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 2.4, 18),
      new THREE.MeshStandardMaterial({ color: "#5c564c", roughness: 0.4, metalness: 0.2 }),
    );
    this.tube.rotation.z = Math.PI / 2;
    this.tube.position.set(0, -0.85, 0);
    this.scene.add(this.tube);

    this.spring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.045, 8, 18),
      new THREE.MeshStandardMaterial({ color: "#a67c3d", roughness: 0.35, metalness: 0.4 }),
    );
    this.spring.position.set(1.15, -0.85, 0);
    this.scene.add(this.spring);
  }

  setView(view: CutawayView): void {
    if (!this.renderer) return;
    const turn = (view.clicks / Math.max(view.perRev, 1)) * Math.PI * 2;
    this.drum.rotation.y = turn;
    if (this.tube) this.tube.position.y = -0.85 + Math.sin(turn) * 0.08;
    if (this.spring) this.spring.scale.setScalar(view.backlash ? 1.18 : 1);
    const w = this.canvas.clientWidth || 280;
    const h = this.canvas.clientHeight || 160;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(h, 1);
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.renderer?.dispose();
  }
}
