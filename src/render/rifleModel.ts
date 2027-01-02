/**
 * The owner's rifle for the bench and the gear page: CC0 carbine plus our own scope, suppressor and bipod.
 * Built in metres. Origin is the bore axis at the muzzle, muzzle toward -Z, up is +Y.
 */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SURFACES } from "../data/surfaces";
import { joinStill } from "./batch";
import { worn } from "./materials";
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
    joinMarks(rifle);
    rifle.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      // Lettering of a few millimetres, and a lens inside its tube, throw no shadow anybody could see, and each word would be drawn in every shadow picture.
      node.castShadow = !node.name.startsWith("mark") && !(node.material instanceof THREE.MeshPhysicalMaterial);
      node.receiveShadow = true;
    });
    return joinStill(rifle, (node) => node === carbine || node.name.startsWith("mark"));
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
  const bore = barrel.getCenter(new THREE.Vector3());
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const material = (node.material = (node.material as THREE.MeshStandardMaterial).clone());
    // One paint covers the whole model. The small controls are parts of their own, the barrel is found by its place.
    const control = /^(trigger|selector|bolt|charging)/.test(node.name);
    material.customProgramCacheKey = () => (control ? "zb-carbine-steel" : "zb-carbine");
    const toBore = new THREE.Matrix4().makeTranslation(-bore.x, -bore.y, -muzzle).multiply(node.matrixWorld);
    material.envMapIntensity = 1.1;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.furniture = furniture;
      shader.uniforms.toBore = { value: toBore };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 toBore;\nvarying vec3 vBore;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBore = (toBore * vec4(position, 1.0)).xyz;");
      // The model wears tan furniture. The Saint is black, so take the colour out and keep the wear.
      shader.fragmentShader = `uniform vec4 furniture;\nvarying vec3 vBore;\nfloat zbPolymer, zbBarrel;\n${shader.fragmentShader}`.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
          float lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
          float tan_ = smoothstep(0.02, 0.09, hi - lo);
          vec3 black_ = vec3((hi + lo) * 0.075 + 0.006);
          // A colour keeps the light and dark of the worn plastic.
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(black_, furniture.rgb * (0.55 + (hi + lo) * 0.75), furniture.a), tan_);
          zbPolymer = tan_;
          // Within 12 mm of the bore and ahead of the receiver there is only barrel.
          zbBarrel = (1.0 - tan_) * (1.0 - smoothstep(0.011, 0.013, length(vBore.xy))) * step(vBore.z, 0.42);
        }`,
      ).replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        ${control
          ? `roughnessFactor = clamp(roughnessFactor * 0.7, 0.2, ${SURFACES.steel.roughness.toFixed(2)} + 0.12);`
          : `roughnessFactor = mix(mix(clamp(roughnessFactor, 0.34, 0.62), ${SURFACES.polymer.roughness}, zbPolymer), max(roughnessFactor, ${SURFACES.phosphate.roughness}), zbBarrel);`}`)
        .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        ${control
          ? `metalnessFactor = ${SURFACES.steel.metalness};`
          : `metalnessFactor = mix(mix(max(metalnessFactor, ${SURFACES.anodized.metalness}), ${SURFACES.polymer.metalness}, zbPolymer), ${SURFACES.phosphate.metalness}, zbBarrel);`}`);
    };
    material.needsUpdate = true;
  });
  holder.position.set(-bore.x, -bore.y, -muzzle);
  const seated = new THREE.Group();
  seated.add(holder);
  seated.updateMatrixWorld(true);
  seated.add(...receiverMarks(model));
  return seated;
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

/** All lettering shares one picture, a row for each word, so a whole rifle's words can be one draw. */
const ROWS = 16;
const words: string[] = [];
let lettering: { canvas: HTMLCanvasElement; map: THREE.CanvasTexture; material: THREE.MeshStandardMaterial } | null = null;

/** Plain engraved letters filled with off-white. Only what every rifle of the kind says; no maker's name or serial. */
function engraved(text: string, widthM: number): THREE.Mesh {
  if (!lettering) {
    const canvas = Object.assign(document.createElement("canvas"), { width: 256, height: 64 * ROWS });
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    lettering = { canvas, map, material: new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.7, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) };
  }
  let row = words.indexOf(text);
  if (row < 0) {
    row = words.push(text) - 1;
    const ctx = lettering.canvas.getContext("2d")!;
    ctx.font = "600 44px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // A dark lower edge, as light falls into a cut from above.
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillText(text, 128, row * 64 + 30);
    ctx.fillStyle = "#b9b6ab";
    ctx.fillText(text, 128, row * 64 + 33);
    lettering.map.needsUpdate = true;
  }
  const plane = new THREE.PlaneGeometry(widthM, widthM / 4);
  const uv = plane.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (row + 1 - uv.getY(i)) / ROWS);
  const mark = new THREE.Mesh(plane, lettering.material);
  mark.name = `mark ${text}`;
  return mark;
}

/** Nothing of it moves on its own, so the words of one rifle become one mesh. */
function joinMarks(rifle: THREE.Group): void {
  rifle.updateWorldMatrix(true, true);
  const home = rifle.matrixWorld.clone().invert();
  const marks: THREE.Mesh[] = [];
  rifle.traverse((node) => void (node instanceof THREE.Mesh && node.name.startsWith("mark ") && marks.push(node)));
  if (!marks.length) return;
  const all = new THREE.Mesh(mergeGeometries(marks.map((m) => m.geometry.applyMatrix4(m.matrixWorld.clone().premultiply(home)))), marks[0].material);
  all.name = "marks";
  for (const mark of marks) mark.removeFromParent();
  rifle.add(all);
}

/** Selector positions and the chambering, on the left of the receiver where such rifles carry them. */
function receiverMarks(model: THREE.Object3D): THREE.Object3D[] {
  const selector = model.getObjectByName("selector_geo0");
  const body = model.getObjectByName("assault-rifle_body");
  if (!(selector instanceof THREE.Mesh) || !(body instanceof THREE.Mesh)) return [];
  const pin = new THREE.Box3().setFromObject(selector).getCenter(new THREE.Vector3());
  const ray = new THREE.Raycaster();
  return ([["SAFE", -0.016, 0.011, 0.016], ["SEMI", 0.004, 0.019, 0.016], ["5.56 NATO", -0.075, 0.012, 0.034]] as const).flatMap(([text, along, up, width]) => {
    ray.set(new THREE.Vector3(-0.2, pin.y + up, pin.z + along), new THREE.Vector3(1, 0, 0));
    const hit = ray.intersectObject(body, false)[0];
    if (!hit) return [];
    const mark = engraved(text, width);
    mark.position.set(hit.point.x - 0.0003, hit.point.y, hit.point.z);
    mark.rotation.y = -Math.PI / 2;
    return [mark];
  });
}

/** SIG Whiskey3 2-7x32: one-inch tube, capped turrets, 32 mm front lens. Outline is approximate. */
function scope(): THREE.Group {
  const g = new THREE.Group();
  g.position.set(0, SIGHT_HEIGHT_M, 0.315);
  const body = worn("anodized", { color: "#17191b", roughness: 0.42 });
  const dark = worn("anodized", { color: "#0d0e0f", roughness: 0.6, metalness: 0.4 });
  // Coated lens: a dark mirror that shows the sky and the line, violet to green as the eye moves round it.
  const glass = new THREE.MeshPhysicalMaterial({ color: "#4a4f66", roughness: 0.03, metalness: 0.85, envMapIntensity: 1.5, iridescence: 0.35, iridescenceIOR: 1.38, iridescenceThicknessMaximum: 180 });
  // A flat disc mirrors a single point of the sky. A lens is curved and holds the whole scene.
  const lens = (r: number) => new THREE.SphereGeometry(r * 2.2, 32, 10, 0, Math.PI * 2, 0, Math.asin(1 / 2.2)).translate(0, -r * 2.2 * Math.cos(Math.asin(1 / 2.2)), 0).rotateX(Math.PI / 2);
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
  const front = new THREE.Mesh(lens(0.0178), glass);
  front.rotation.y = Math.PI;
  front.position.z = 0.009;
  const rear = new THREE.Mesh(lens(0.0164), glass);
  rear.position.z = 0.2815;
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
  // The power numbers run round the ring; the one set now stands on top.
  for (let n = 2; n <= 7; n++) {
    const mark = engraved(String(n), 0.014);
    const a = (n - 2) * 0.55;
    mark.position.set(Math.sin(a) * 0.0193, Math.cos(a) * 0.0193, 0.2085);
    mark.rotation.set(-Math.PI / 2, 0, 0);
    mark.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -a));
    g.add(mark);
  }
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
  const tube = worn("steel", { color: "#26282a", roughness: 0.46, metalness: 0.65, wear: 0.5 });
  g.add(
    turned(
      [
        [-L + 0.004, 0.0042], [-L, 0.006], [-L, R - 0.004], [-L + 0.004, R - 0.0008], [-L + 0.02, R - 0.0008], [-L + 0.021, R],
        [-0.034, R], [-0.033, R - 0.0012], [-0.008, R - 0.0012], [-0.002, R - 0.005], [0, 0.012], [0.012, 0.0115], [0.012, 0.007],
      ],
      tube,
    ),
  );
  const grip = worn("steel", { color: "#141516", roughness: 0.6, metalness: 0.5, wear: 0.4 });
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
  const alloy = worn("anodized", { color: "#17181a", roughness: 0.5 });
  const polymer = worn("polymer");
  const rubber = worn("rubber");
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
