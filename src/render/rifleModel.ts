/**
 * The owner's rifle for the bench and the gear page: CC0 carbine plus our own scope, suppressor and bipod.
 * Built in metres. Origin is the bore axis at the muzzle, muzzle toward -Z, up is +Y.
 */

import * as THREE from "three";
import { joinStill } from "./batch";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const SIGHT_HEIGHT_M = 0.07;
const CAN_LENGTH_M = 0.215;
const CAN_RADIUS_M = 0.0225;
/** MAG933 at full extension, 10.3 in. A 30-round magazine needs it on a bench. */
const LEG_M = 0.262;

/** Bipod head behind the muzzle. The rifle pans and tilts about this point. */
export const BIPOD_HEAD = new THREE.Vector3(0, -0.024, 0.2);
/** Bore axis above the surface the bipod feet stand on. */
export const BORE_ABOVE_FEET_M = LEG_M + 0.024;

/** The carbine alone, bore on the origin. The kit preview hangs its own parts on it. */
export const loadCarbine = (loader: GLTFLoader): Promise<THREE.Group> => loader.loadAsync("./__cursor/assets/range/models/carbine.glb").then((gltf) => seatCarbine(gltf.scene));

export function loadRifleModel(loader: GLTFLoader): Promise<THREE.Group> {
  return loader.loadAsync("./__cursor/assets/range/models/carbine.glb").then((gltf) => {
    const rifle = new THREE.Group();
    const carbine = seatCarbine(gltf.scene);
    rifle.add(carbine, scope(), suppressor(), bipod());
    rifle.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.castShadow = true;
      node.receiveShadow = true;
    });
    return joinStill(rifle, (node) => node === carbine);
  });
}

const furniture = { value: new THREE.Vector4(0, 0, 0, 0) };
/** Colour of grip, stock and handguard. Null is the black it came with. */
export function setFinish(rgb: readonly [number, number, number] | null): void {
  furniture.value.set(...(rgb ?? [0, 0, 0]), rgb ? 1 : 0);
}

/** Turn the model downrange and put its bore on the origin by measuring the barrel. */
function seatCarbine(model: THREE.Group): THREE.Group {
  const holder = new THREE.Group();
  model.rotation.y = Math.PI;
  holder.add(model);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const muzzle = box.min.z;
  const barrel = new THREE.Box3();
  let rail = -Infinity;
  const v = new THREE.Vector3();
  const each = (visit: (v: THREE.Vector3, mesh: THREE.Mesh, i: number) => void) =>
    model.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const position = node.geometry.getAttribute("position");
      for (let i = 0; i < position.count; i++) visit(v.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld), node, i);
    });
  each((p) => {
    if (p.z < muzzle + 0.05) barrel.expandByPoint(p);
    if (p.z > muzzle + 0.3 && p.z < muzzle + 0.5) rail = Math.max(rail, p.y);
  });
  // Fold the backup sights onto the rail. Standing up, they would sit inside the scope.
  const inverse = new THREE.Matrix4();
  each((p, mesh, i) => {
    if (p.y <= rail + 0.001 || p.z > muzzle + 0.68) return;
    p.y = rail + 0.001;
    const local = p.applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
    mesh.geometry.getAttribute("position").setXYZ(i, local.x, local.y, local.z);
  });
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const material = node.material as THREE.MeshStandardMaterial;
    material.envMapIntensity = 1.1;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.furniture = furniture;
      // The model wears tan furniture. The Saint is black, so take the colour out and keep the wear.
      shader.fragmentShader = `uniform vec4 furniture;\n${shader.fragmentShader}`.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
          float lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
          float tan_ = smoothstep(0.02, 0.09, hi - lo);
          vec3 black_ = vec3((hi + lo) * 0.075 + 0.006);
          // A colour keeps the light and dark of the worn plastic.
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(black_, furniture.rgb * (0.55 + (hi + lo) * 0.75), furniture.a), tan_);
        }`,
      );
    };
    material.needsUpdate = true;
  });
  const bore = barrel.getCenter(new THREE.Vector3());
  holder.position.set(-bore.x, -bore.y, -muzzle);
  const seated = new THREE.Group();
  seated.add(holder);
  return seated;
}

export function metal(color: string, roughness: number, metalness = 0.75): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPart;\nvarying vec3 vPartN;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPart = position;\nvPartN = normal;");
    // A gun that gets used: handling polish in patches, fine scratches, bare metal rubbed through on the edges.
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vPart;
        varying vec3 vPartN;
        float wHash(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float wNoise(vec3 p) {
          vec3 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(wHash(i), wHash(i + vec3(1, 0, 0)), f.x), mix(wHash(i + vec3(0, 1, 0)), wHash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(wHash(i + vec3(0, 0, 1)), wHash(i + vec3(1, 0, 1)), f.x), mix(wHash(i + vec3(0, 1, 1)), wHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        float hand = wNoise(vPart * 90.0) * 0.6 + wNoise(vPart * 310.0) * 0.4;
        float grain = wNoise(vPart * vec3(2600.0, 2600.0, 700.0));
        float fineness = 1.0 - smoothstep(0.0002, 0.0012, length(fwidth(vPart)));
        roughnessFactor = clamp(roughnessFactor + (hand - 0.5) * 0.3 + (grain - 0.5) * 0.12 * fineness, 0.12, 1.0);
        float edge = smoothstep(0.35, 1.1, length(fwidth(vPartN)) / max(length(fwidth(vPart)) * 260.0, 0.0001));
        float bare = edge * smoothstep(0.52, 0.72, hand) * fineness;
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.88 + 0.24 * hand), vec3(0.34, 0.34, 0.35), bare * 0.55);`,
      );
  };
  material.customProgramCacheKey = () => "zb-worn";
  return material;
}

/** Solid of revolution along Z from [z, radius] pairs. */
export function turned(profile: Array<[number, number]>, material: THREE.Material): THREE.Mesh {
  const geo = new THREE.LatheGeometry(
    profile.map(([z, r]) => new THREE.Vector2(r, z)),
    40,
  );
  geo.rotateX(Math.PI / 2);
  return new THREE.Mesh(geo, material);
}

export function ridged(radius: number, height: number, ridges: number, material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  for (let i = 0; i < ridges * 2; i++) {
    const a = (i / (ridges * 2)) * Math.PI * 2;
    const r = i % 2 ? radius : radius * 0.94;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0008, bevelSegments: 2 });
  return new THREE.Mesh(geo, material);
}

/** SIG Whiskey3 2-7x32: one-inch tube, capped turrets, 32 mm front lens. Outline is approximate. */
function scope(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, SIGHT_HEIGHT_M, 0.315);
  const body = metal("#17191b", 0.42, 0.6);
  const dark = metal("#0d0e0f", 0.6, 0.4);
  const glass = new THREE.MeshStandardMaterial({ color: "#23163a", roughness: 0.04, metalness: 0.9, envMapIntensity: 1.8 });
  g.add(
    turned(
      [
        [0.004, 0.0175], [0, 0.0185], [0, 0.0205], [0.034, 0.0205], [0.05, 0.0185], [0.066, 0.0127], [0.12, 0.0127],
        [0.124, 0.0155], [0.156, 0.0155], [0.16, 0.0127], [0.204, 0.0127], [0.212, 0.0165], [0.236, 0.0172], [0.24, 0.0192],
        [0.286, 0.0205], [0.291, 0.0195], [0.291, 0.0165], [0.286, 0.016],
      ],
      body,
    ),
  );
  const front = new THREE.Mesh(new THREE.CircleGeometry(0.0178, 36), glass);
  front.rotation.y = Math.PI;
  front.position.z = 0.005;
  const rear = new THREE.Mesh(new THREE.CircleGeometry(0.0164, 36), glass);
  rear.position.z = 0.2855;
  const elevation = ridged(0.0122, 0.013, 26, body);
  elevation.rotation.x = -Math.PI / 2;
  elevation.position.set(0, 0.0145, 0.14);
  const windage = ridged(0.0122, 0.013, 26, body);
  windage.rotation.y = Math.PI / 2;
  windage.position.set(0.0145, 0, 0.14);
  const power = ridged(0.0186, 0.018, 30, dark);
  power.position.z = 0.214;
  const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.007, 10), body);
  stud.position.set(0, 0.021, 0.223);
  g.add(front, rear, elevation, windage, power, stud);
  // One-piece mount. The rings carry the tube, the base sits on the rail about 4 cm lower.
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.012, 0.12), dark);
  base.position.set(0, -0.0355, 0.135);
  g.add(base);
  for (const z of [0.092, 0.182]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0162, 0.0162, 0.017, 32), dark);
    ring.rotation.x = Math.PI / 2;
    ring.position.z = z;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.017, 0.024, 0.017), dark);
    post.position.set(0, -0.021, z);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.006, 0.015), dark);
    clamp.position.z = z;
    g.add(ring, post, clamp);
  }
  return g;
}

/** AFTactical S44: 21.5 cm long, 4.5 cm across, over the muzzle. */
function suppressor(): THREE.Group {
  const g = new THREE.Group();
  const R = CAN_RADIUS_M;
  const L = CAN_LENGTH_M;
  const tube = metal("#26282a", 0.46, 0.65);
  g.add(
    turned(
      [
        [-L + 0.004, 0.0042], [-L, 0.006], [-L, R - 0.004], [-L + 0.004, R - 0.0008], [-L + 0.02, R - 0.0008], [-L + 0.021, R],
        [-0.034, R], [-0.033, R - 0.0012], [-0.008, R - 0.0012], [-0.002, R - 0.005], [0, 0.012], [0.012, 0.0115], [0.012, 0.007],
      ],
      tube,
    ),
  );
  const grip = metal("#141516", 0.6, 0.5);
  for (let i = 0; i < 5; i++) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(R - 0.0008, 0.0007, 6, 40), grip);
    band.position.z = -0.03 + i * 0.0048;
    g.add(band);
  }
  g.position.z = 0.014;
  return g;
}

/** Magpul MAG933 under the handguard, legs out. */
function bipod(): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(BIPOD_HEAD);
  const alloy = metal("#17181a", 0.5, 0.55);
  const polymer = metal("#1d1e1f", 0.78, 0.05);
  const rubber = metal("#101010", 0.95, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.014, 0.052), alloy);
  head.position.y = -0.004;
  const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.022, 0.03), polymer);
  yoke.position.y = -0.021;
  const knob = ridged(0.009, 0.014, 14, polymer);
  knob.position.set(0, -0.021, 0.015);
  g.add(head, yoke, knob);
  const spread = 0.4;
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.026, -0.022, 0);
    leg.rotation.z = side * spread;
    // Straight-down reach needed, minus the hinge drop, over the cosine of the splay.
    const length = (LEG_M - 0.022) / Math.cos(spread);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, 0.024, 18), alloy);
    hinge.rotation.x = Math.PI / 2;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.02), polymer);
    upper.position.y = -0.062;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.0058, 0.0058, length - 0.11, 14), alloy);
    lower.position.y = -(length + 0.11 - 0.02) / 2;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.018, 16), polymer);
    collar.position.y = -0.126;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 18, 12), rubber);
    foot.scale.set(1, 0.95, 1.15);
    foot.position.y = -length + 0.011;
    leg.add(hinge, upper, lower, collar, foot);
    g.add(leg);
  }
  return g;
}
