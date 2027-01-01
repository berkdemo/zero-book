import * as THREE from "three";
import { loadRifleModel } from "./rifleModel";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/** Slow turntable of the bench carbine for the gear page. */
export function mountGearPreview(canvas: HTMLCanvasElement): () => void {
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
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  const ktx = new KTX2Loader().setTranscoderPath("./range/basis/").detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  loadRifleModel(loader)
    .then((rifle) => {
      if (!alive) return;
      const center = new THREE.Box3().setFromObject(rifle).getCenter(new THREE.Vector3());
      rifle.position.sub(center);
      const turntable = new THREE.Group();
      turntable.add(rifle);
      // Side on, so the whole kit reads at the start of the turn.
      turntable.rotation.y = Math.PI * 0.42;
      root.add(turntable);
    })
    .catch((err) => console.warn("The rifle model did not load. Run npm run assets.", err));

  const tick = () => {
    if (!alive) return;
    resize();
    if (spin) root.rotation.y += 0.004;
    camera.position.set(0.85 * near, (0.38 + tilt) * near + 0.08 * (1 - near), 1.15 * near);
    camera.lookAt(0, 0.08, 0);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };
  tick();

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    renderer.dispose();
  };
}
