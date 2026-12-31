/** Sun shadows in slices: fine beside the camera, coarser with distance. Wraps three's CSM so it keeps our own shader edits. */

import * as THREE from "three";
import { CSM } from "three/examples/jsm/csm/CSM.js";

type Patch = THREE.Material["onBeforeCompile"];

/**
 * Where each slice ends, metres from the camera. The bench view is sharp close up.
 * Through the scope the sharp slice sits on the target, where the player is looking.
 */
export function shadowEnds(cascades: number, targetM: number | null): number[] {
  if (targetM === null) return cascades >= 4 ? [6, 18, 60, 220] : cascades === 3 ? [8, 40, 220] : [16, 160];
  const near = Math.max(2, targetM - 8);
  const at = targetM + 8;
  return cascades >= 4 ? [near, at, targetM + 60, targetM + 420] : cascades === 3 ? [near, at, targetM + 240] : [at, targetM + 200];
}

export class SunShadows {
  private csm: CSM;
  private adopted = new Map<THREE.Material, { patch: Patch; key: () => string }>();
  private splits: number[];

  constructor(
    private scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    readonly cascades: number,
    mapSize: number,
  ) {
    this.splits = shadowEnds(cascades, null);
    this.csm = new CSM({
      parent: scene,
      camera,
      cascades,
      mode: "custom",
      maxFar: 150,
      shadowMapSize: mapSize,
      shadowBias: -0.00012,
      lightMargin: 220,
      lightFar: 900,
      customSplitsCallback: (_n: number, _near: number, far: number, target: number[]) => {
        for (const at of this.splits) target.push(Math.min(1, at / far));
      },
    });
    this.csm.lights.forEach((light, i) => {
      light.shadow.normalBias = 0.02 + i * 0.05;
      light.shadow.radius = 2.4 / (i + 1);
    });
  }

  setSun(direction: THREE.Vector3, color: THREE.Color, intensity: number): void {
    // CSM wants the way the light travels, not where it comes from.
    this.csm.lightDirection.copy(direction).normalize().negate();
    for (const light of this.csm.lights) {
      light.color.copy(color);
      light.intensity = intensity;
    }
  }

  /** Fit the slices to one camera, just before it renders. `targetM` is set when it looks through the scope. */
  fit(camera: THREE.PerspectiveCamera, targetM: number | null): void {
    this.splits = shadowEnds(this.cascades, targetM);
    this.csm.camera = camera;
    this.csm.maxFar = this.splits[this.splits.length - 1];
    camera.updateMatrixWorld();
    this.csm.updateFrustums();
    this.csm.update();
  }

  /** Every lit material has to know about the slices. Models arrive late, so this runs each frame. */
  adopt(): void {
    this.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      if (Array.isArray(node.material)) node.material.forEach((m) => this.take(m));
      else this.take(node.material);
    });
  }

  private take(material: THREE.Material): void {
    if (this.adopted.has(material) || !(material instanceof THREE.MeshStandardMaterial)) return;
    const patch = material.onBeforeCompile;
    const key = material.customProgramCacheKey;
    const was = key.call(material);
    this.adopted.set(material, { patch, key });
    this.csm.setupMaterial(material);
    const slices = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      patch.call(material, shader, renderer);
      slices.call(material, shader, renderer);
    };
    material.customProgramCacheKey = () => `${was}/csm${this.cascades}`;
    material.needsUpdate = true;
  }

  dispose(): void {
    for (const [material, { patch, key }] of this.adopted) {
      material.onBeforeCompile = patch;
      material.customProgramCacheKey = key;
      delete material.defines?.USE_CSM;
      delete material.defines?.CSM_CASCADES;
      material.needsUpdate = true;
    }
    this.adopted.clear();
    for (const light of this.csm.lights) light.dispose();
    this.csm.remove();
  }
}
