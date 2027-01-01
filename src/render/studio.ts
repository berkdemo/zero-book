/** One small studio for every catalogue picture: same lights, same side view, clear background. Pictures are kept once made. */
import * as THREE from "three";
import type { GearLoadout } from "../data/gear";
import { buildKit, dropKit, type KitModel } from "./kitModel";

let studio: { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.OrthographicCamera } | null = null;

export function studioLights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight("#f6f3ea", "#6a6257", 2.8));
  const key = new THREE.DirectionalLight("#fff6e2", 4);
  key.position.set(3, 2.4, -1);
  const rim = new THREE.DirectionalLight("#dfe9f5", 1.8);
  rim.position.set(1, 2, 3);
  scene.add(key, rim);
}

function open() {
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  studioLights(scene);
  studio = { renderer, scene, camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10) };
  return studio;
}

/** From the right-hand side and a little above, muzzle always to the same side. */
function frame(model: KitModel, camera: THREE.OrthographicCamera, w: number, h: number): void {
  const box = new THREE.Box3().setFromObject(model.root);
  const mid = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const half = Math.max(size.z / 2, (size.y / 2) * (w / h)) * 1.06;
  camera.left = -half;
  camera.right = half;
  camera.top = (half * h) / w;
  camera.bottom = -camera.top;
  camera.position.set(mid.x + 3, mid.y + 0.35, mid.z);
  camera.lookAt(mid);
  camera.updateProjectionMatrix();
}

/** Draws a kit into a 2D canvas of its own. */
export function kitPicture(load: GearLoadout, w: number, h: number): HTMLCanvasElement {
  const { renderer, scene, camera } = open();
  const model = buildKit(load);
  scene.add(model.root);
  renderer.setSize(w, h, false);
  frame(model, camera, w, h);
  renderer.render(scene, camera);
  const out = Object.assign(document.createElement("canvas"), { width: w, height: h });
  out.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
  dropKit(model);
  return out;
}

const kept = new Map<string, Promise<string>>();
/** Address of a finished thumbnail. Each is drawn once per visit, one after another. */
let line: Promise<unknown> = Promise.resolve();
export function thumbnail(load: GearLoadout): Promise<string> {
  const key = [load.rifleId, load.scopeId, load.mountId, load.suppressorId, load.baffleCount, load.muzzleId, load.threadId, load.stockId, load.riserId, load.bipodId, load.legHeightIn, load.laserId].join("|");
  let made = kept.get(key);
  if (!made) {
    made = line.then(async () => {
      await new Promise((go) => setTimeout(go));
      const blob = await new Promise<Blob | null>((go) => kitPicture(load, 480, 200).toBlob(go));
      if (!blob) throw new Error("no picture");
      return URL.createObjectURL(blob);
    });
    line = made.catch(() => kept.delete(key));
    kept.set(key, made);
  }
  return made;
}

/** Fills the picture once it comes near the screen. */
const eye = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((seen) => {
  for (const s of seen) if (s.isIntersecting) fill(s.target as HTMLImageElement);
}, { rootMargin: "200px" });
const waiting = new WeakMap<HTMLImageElement, GearLoadout>();
function fill(img: HTMLImageElement): void {
  eye?.unobserve(img);
  const load = waiting.get(img);
  if (load) void thumbnail(load).then((url) => (img.src = url), () => img.classList.add("none"));
}
export function lazyThumb(load: GearLoadout, alt: string): HTMLImageElement {
  const img = Object.assign(new Image(480, 200), { alt, className: "gear-thumb" });
  waiting.set(img, load);
  if (eye) eye.observe(img);
  else fill(img);
  return img;
}
