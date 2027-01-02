/**
 * Sun shadows in slices: fine beside the camera, coarser with distance. The bench view and the glass each keep
 * their own maps, and a map is drawn again only when it no longer covers the view or something in it can have moved.
 */

import * as THREE from "three";
import { LAYER, type ShadeBox } from "./plants";

/**
 * Where each slice ends, metres from the camera. The bench view is sharp close up.
 * Through the scope the sharp slice sits on the target, where the player is looking.
 */
export function shadowEnds(cascades: number, targetM: number | null): number[] {
  if (targetM === null) return cascades >= 4 ? [10, 26, 70, 220] : cascades === 3 ? [10, 45, 220] : [10, 160];
  const near = Math.max(2, targetM - 8);
  const at = targetM + 8;
  return cascades >= 4 ? [near, at, targetM + 60, targetM + 420] : cascades === 3 ? [near, at, targetM + 240] : [at, targetM + 200];
}

/** Middle (metres ahead of the eye) and radius of the ball around one slice of a view. It does not change as the view turns. */
export function sliceBall(fovDeg: number, aspect: number, near: number, far: number): { ahead: number; radius: number } {
  const k = Math.tan((fovDeg * Math.PI) / 360) ** 2 * (1 + aspect * aspect);
  if (k >= (far - near) / (far + near)) return { ahead: far, radius: far * Math.sqrt(k) };
  return {
    ahead: 0.5 * (far + near) * (1 + k),
    radius: 0.5 * Math.sqrt((far - near) ** 2 + 2 * (far * far + near * near) * k + (far + near) ** 2 * k * k),
  };
}

/** Does the square drawn earlier still hold this ball, without being far too coarse for it? */
export function covers(box: { x: number; y: number; half: number }, x: number, y: number, radius: number): boolean {
  return Math.abs(x - box.x) + radius <= box.half && Math.abs(y - box.y) + radius <= box.half && radius > box.half * 0.45;
}

// Every lamp with a shadow map is a slice of the one sun. The finest slice that holds a point shades it,
// so any camera can use any set of maps.
const STOCK = THREE.ShaderChunk.lights_fragment_begin;
const BLOCK = /#if \( NUM_DIR_LIGHTS > 0 \) && defined\( RE_Direct \)[\s\S]*?#pragma unroll_loop_end\s*#endif/;
if (!BLOCK.test(STOCK)) throw new Error("three.js changed its light shader. Update shadows.ts.");
THREE.ShaderChunk.lights_fragment_begin = STOCK.replace(
  BLOCK,
  /* glsl */ `#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
		DirectionalLightShadow directionalLightShadow;
		directionalLight = directionalLights[ 0 ];
		getDirectionalLightInfo( directionalLight, directLight );
		if ( receiveShadow ) {
			vec3 sliceAt;
			float sliceEdge;
			float sliceShade = 1.0;
			bool sliceFound = false;
			// Grain hides the seam between two slices.
			float sliceSeam = 0.004 + 0.03 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
			#pragma unroll_loop_start
			for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
				sliceAt = vDirectionalShadowCoord[ i ].xyz;
				sliceEdge = 0.5 - max( abs( sliceAt.x - 0.5 ), abs( sliceAt.y - 0.5 ) );
				if ( ! sliceFound && sliceEdge > sliceSeam && sliceAt.z < 1.0 ) {
					sliceFound = true;
					directionalLightShadow = directionalLightShadows[ i ];
					sliceShade = getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] );
					#if UNROLLED_LOOP_INDEX == NUM_DIR_LIGHT_SHADOWS - 1
						sliceShade = mix( 1.0, sliceShade, smoothstep( 0.0, 0.06, sliceEdge ) );
					#endif
				}
			}
			#pragma unroll_loop_end
			directLight.color *= sliceShade;
		}
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	#endif
	#if ( NUM_DIR_LIGHTS > NUM_DIR_LIGHT_SHADOWS )
		#pragma unroll_loop_start
		for ( int i = NUM_DIR_LIGHT_SHADOWS; i < NUM_DIR_LIGHTS; i ++ ) {
			directionalLight = directionalLights[ i ];
			getDirectionalLightInfo( directionalLight, directLight );
			RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		}
		#pragma unroll_loop_end
	#endif
#endif`,
);

export type EyeId = "wide" | "glass";

interface Slice extends ShadeBox {
  z: number;
  map: THREE.WebGLRenderTarget | null;
  matrix: THREE.Matrix4;
  bias: number;
  age: number;
  stale: boolean;
}

/** How far toward the sun something can stand and still throw a shadow into a slice. */
const TOWARD_SUN_M = 220;

export class SunShadows {
  private lights: THREE.DirectionalLight[] = [];
  private sets: Record<EyeId, Slice[]>;
  private toSun = new THREE.Vector3(0, 1, 0);
  private right = new THREE.Vector3(1, 0, 0);
  private up = new THREE.Vector3(0, 0, 1);
  private using: EyeId = "wide";

  constructor(
    private scene: THREE.Scene,
    readonly cascades: number,
    private mapSize: number,
    /** Told about each slice that is about to be drawn, to list the plants in it. */
    private shade: (layer: number, box: ShadeBox, sharp: boolean) => void,
  ) {
    for (let i = 0; i < cascades; i++) {
      const light = new THREE.DirectionalLight();
      light.castShadow = true;
      light.shadow.autoUpdate = false;
      light.shadow.mapSize.setScalar(mapSize);
      light.shadow.camera.near = 1;
      light.shadow.camera.far = 900;
      light.shadow.bias = -0.00012;
      light.shadow.radius = 2.4 / (i + 1);
      this.scene.add(light, light.target);
      this.lights.push(light);
    }
    const set = () =>
      this.lights.map((): Slice => ({ right: this.right, up: this.up, x: 0, y: 0, z: 0, half: 0, map: null, matrix: new THREE.Matrix4(), bias: 0.02, age: 0, stale: true }));
    this.sets = { wide: set(), glass: set() };
  }

  setSun(direction: THREE.Vector3, color: THREE.Color, intensity: number): void {
    this.toSun.copy(direction).normalize();
    // The same frame a shadow camera gets from lookAt, so the squares line up with its picture.
    this.right.set(0, 1, 0).cross(this.toSun).normalize();
    this.up.copy(this.toSun).cross(this.right).normalize();
    for (const light of this.lights) {
      light.color.copy(color);
      light.intensity = intensity;
    }
    this.refresh();
  }

  /** Something still has changed: a model arrived, the target moved, another map. */
  refresh(eye?: EyeId): void {
    for (const id of eye ? [eye] : (["wide", "glass"] as const)) for (const slice of this.sets[id]) slice.stale = true;
  }

  /**
   * Get the maps ready for one camera, just before it renders. `targetM` is set when it looks through the scope.
   * `every` says for each slice after how many pictures it is redrawn although nothing asked for it. 0 means never.
   */
  fit(eye: EyeId, camera: THREE.PerspectiveCamera, targetM: number | null, every: number[]): void {
    this.keep();
    this.using = eye;
    camera.updateMatrixWorld();
    const from = camera.getWorldPosition(new THREE.Vector3());
    const forward = camera.getWorldDirection(new THREE.Vector3());
    const ends = shadowEnds(this.cascades, targetM);
    this.sets[eye].forEach((slice, i) => {
      const { ahead, radius } = sliceBall(camera.fov, camera.aspect, i ? ends[i - 1] : camera.near, ends[i]);
      const middle = from.clone().addScaledVector(forward, ahead);
      const x = middle.dot(this.right);
      const y = middle.dot(this.up);
      if (!covers(slice, x, y, radius)) {
        // Room to turn before the next redraw. The glass moves less but shows more, so it gets more of it.
        slice.half = radius * (targetM === null ? 1.2 : 1.45);
        const texel = (slice.half * 2) / this.mapSize;
        slice.x = Math.round(x / texel) * texel;
        slice.y = Math.round(y / texel) * texel;
        slice.z = middle.dot(this.toSun);
        slice.bias = Math.min(0.14, Math.max(0.02, texel * 1.1));
        slice.stale = true;
      }
      const { shadow } = this.lights[i];
      const light = this.lights[i];
      if (slice.stale || (every[i] && ++slice.age >= every[i])) {
        slice.stale = false;
        slice.age = 0;
        light.target.position.set(0, 0, 0).addScaledVector(this.right, slice.x).addScaledVector(this.up, slice.y).addScaledVector(this.toSun, slice.z);
        light.position.copy(light.target.position).addScaledVector(this.toSun, slice.half + TOWARD_SUN_M);
        const { camera: box } = shadow;
        box.left = box.bottom = -slice.half;
        box.right = box.top = slice.half;
        box.far = slice.half * 2 + TOWARD_SUN_M * 2;
        box.updateProjectionMatrix();
        const layer = LAYER.shade + i + (eye === "glass" ? this.cascades : 0);
        box.layers.mask = 1 | (1 << layer);
        this.shade(layer, slice, (slice.half * 2) / this.mapSize < 0.06);
        shadow.needsUpdate = true;
      }
      shadow.map = slice.map as typeof shadow.map;
      shadow.matrix.copy(slice.matrix);
      shadow.normalBias = slice.bias;
    });
  }

  /** The renderer makes the maps and their matrices. Put them back with the camera they belong to. */
  private keep(): void {
    this.sets[this.using].forEach((slice, i) => {
      slice.map = this.lights[i].shadow.map as THREE.WebGLRenderTarget | null;
      slice.matrix.copy(this.lights[i].shadow.matrix);
    });
  }

  dispose(): void {
    this.keep();
    for (const slice of [...this.sets.wide, ...this.sets.glass]) {
      slice.map?.depthTexture?.dispose();
      slice.map?.dispose();
    }
    for (const light of this.lights) {
      light.shadow.map = null;
      light.removeFromParent();
      light.target.removeFromParent();
      light.dispose();
    }
  }
}
