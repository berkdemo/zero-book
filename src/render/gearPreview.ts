import * as THREE from "three";
import type { GearLoadout } from "../data/gear";
import { buildKit, changedPart, dropKit, poseScope, type KitModel, type KitPart } from "./kitModel";
import { EYE_MM, type Pose } from "../game/mounting";
import { loadCarbine } from "./rifleModel";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { unpacker } from "./packed";
import { packedWith } from "./pictures";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** The rifle the finished carbine model stands for. Every other one is built from its figures. */
const OWN = "saint-223";
const GLOW_MS = 700;

export interface GearStage {
  /** Stands on the page. It outlives a redraw, so a changed part needs no new drawing context. */
  canvas: HTMLCanvasElement;
  show: (load: GearLoadout) => void;
  /** The scope while it is being mounted, seen close. Null: back to the turning kit. */
  mount: (pose: Pose | null) => void;
  /** Time the last change took to build and draw, in ms. */
  tookMs: () => number;
  stop: () => void;
}

/** Slow turntable of the kit for the gear page. */
export function gearStage(canvas: HTMLCanvasElement): GearStage {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 20);
  camera.position.set(0.85, 0.38, 1.15);
  camera.lookAt(0, 0.08, 0);
  scene.add(new THREE.HemisphereLight("#f4f0e4", "#5a5248", 2.6));
  const key = new THREE.DirectionalLight("#fff4dc", 4.2);
  key.position.set(2, 3, 2);
  scene.add(key);
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 32),
    new THREE.MeshStandardMaterial({ color: "#1a1d20", roughness: 0.9 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.22;
  scene.add(ground);

  const root = new THREE.Group();
  scene.add(root);
  let alive = true;
  let frame = 0;
  // It turns by itself until someone takes hold of it. Double click puts it back.
  const calm = document.documentElement.classList.contains("calm");
  let spin = !calm;
  let tilt = 0;
  let near = 1;
  let held: number | null = null;
  const turn = (yaw: number, pitch: number) => {
    spin = false;
    root.rotation.y += yaw;
    tilt = Math.min(0.7, Math.max(-0.5, tilt + pitch));
  };
  const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void) => canvas.addEventListener(type, fn, { passive: false });
  on("pointerdown", (e) => {
    held = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
  });
  on("pointermove", (e) => {
    if (e.pointerId === held) turn(e.movementX * 0.008, e.movementY * 0.006);
  });
  on("pointerup", () => (held = null));
  on("pointercancel", () => (held = null));
  on("wheel", (e) => {
    // Scrolling the page past the picture must stay possible: only a pinch or a held key zooms.
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey) return;
    e.preventDefault();
    near = Math.min(1.6, Math.max(0.45, near * Math.exp((e.deltaY || e.deltaX) * 0.002)));
  });
  const reset = () => {
    [spin, tilt, near, root.rotation.y] = [!calm, 0, 1, 0];
  };
  on("dblclick", reset);
  on("keydown", (e) => {
    const step: Record<string, () => void> = { ArrowLeft: () => turn(-0.15, 0), ArrowRight: () => turn(0.15, 0), ArrowUp: () => turn(0, -0.1), ArrowDown: () => turn(0, 0.1), "+": () => (near = Math.max(0.45, near * 0.9)), "-": () => (near = Math.min(1.6, near / 0.9)), Home: reset };
    if (!step[e.key]) return;
    e.preventDefault();
    step[e.key]();
  });

  const resize = () => {
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 280;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const ktx = unpacker(renderer);
  packedWith(ktx);
  const loader = new GLTFLoader().setKTX2Loader(ktx as KTX2Loader).setMeshoptDecoder(MeshoptDecoder);
  const turntable = new THREE.Group();
  // Side on, so the whole kit reads at the start of the turn.
  turntable.rotation.y = Math.PI * 0.42;
  root.add(turntable);
  let carbine: THREE.Object3D | null = null;
  let asked = false;
  let model: KitModel | null = null;
  let shown: GearLoadout | null = null;
  let took = 0;
  let pose: Pose | null = null;
  /** The part just changed shines for a moment. */
  let glow: { meshes: THREE.Mesh[]; until: number } | null = null;
  const shine = new THREE.MeshStandardMaterial({ color: "#e6c46a", emissive: "#c9962e", emissiveIntensity: 0.8, roughness: 0.5 });
  const calmDown = () => {
    for (const mesh of glow?.meshes ?? []) mesh.material = mesh.userData.own as THREE.Material;
    glow = null;
  };
  const light = (part: KitPart) => {
    const meshes: THREE.Mesh[] = [];
    model!.root.getObjectByName(part)?.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      node.userData.own = node.material;
      node.material = shine;
      meshes.push(node);
    });
    glow = { meshes, until: performance.now() + GLOW_MS };
  };
  const build = (load: GearLoadout) => {
    calmDown();
    if (model) dropKit(model, carbine ?? undefined);
    const own = load.rifleId === OWN;
    if (own && !asked) {
      asked = true;
      loadCarbine(loader)
        .then((ready) => {
          carbine = ready;
          if (alive && shown?.rifleId === OWN) build(shown);
        })
        .catch((err) => console.warn("The rifle model did not load. Run npm run assets.", err));
    }
    model = buildKit(load, own && carbine ? carbine : undefined);
    const center = new THREE.Box3().setFromObject(model.root).getCenter(new THREE.Vector3());
    model.root.position.sub(center);
    // Every kit fills the same length of the picture.
    const fit = Math.min(1.7, 1.55 / model.lengthM);
    turntable.scale.setScalar(fit);
    turntable.add(model.root);
    if (pose) poseScope(model, pose, EYE_MM);
    ground.position.y = Math.min(-0.22, (new THREE.Box3().setFromObject(model.root).min.y));
  };

  const tick = () => {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    if (glow && performance.now() > glow.until) calmDown();
    if (!canvas.isConnected) return;
    resize();
    if (spin) root.rotation.y += 0.004;
    camera.position.set(0.85 * near, (0.38 + tilt) * near + 0.08 * (1 - near), 1.15 * near);
    camera.lookAt(0, 0.08, 0);
    renderer.render(scene, camera);
  };
  tick();

  return {
    canvas,
    tookMs: () => took,
    mount(next) {
      if (Boolean(next) !== Boolean(pose)) {
        reset();
        if (next) [spin, near, root.rotation.y] = [false, 0.55, 0.35];
      }
      const was = pose;
      pose = next && { ...next };
      if (pose && model) poseScope(model, pose, EYE_MM);
      else if (was && shown) build(shown);
    },
    show(load) {
      const from = performance.now();
      const part = shown ? changedPart(shown, load) : null;
      if (shown && !part && shown.legHeightIn === load.legHeightIn) {
        shown = load;
        return;
      }
      shown = load;
      build(load);
      if (part) light(part);
      if (canvas.isConnected) renderer.render(scene, camera);
      took = performance.now() - from;
      canvas.dataset.tookMs = took.toFixed(0);
      canvas.dataset.changed = part ?? "";
    },
    stop() {
      alive = false;
      cancelAnimationFrame(frame);
      if (model) dropKit(model);
      shine.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
