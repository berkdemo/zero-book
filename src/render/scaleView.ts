/** Two or three rifles at one scale, muzzles in line, over a floor marked every ten centimetres. Drag turns it. */
import * as THREE from "three";
import { rifleShape, type ShapeInput } from "../data/rifleShape";
import { SURFACES } from "../data/surfaces";

export function mountScaleView(canvas: HTMLCanvasElement, rifles: ShapeInput[]): void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#f4f0e4", "#5a5248", 3.4));
  const key = new THREE.DirectionalLight("#fff4dc", 4);
  key.position.set(1, 3, 2);
  scene.add(key);
  const shapes = rifles.map(rifleShape);
  const long = Math.max(...shapes.map((s) => s.drawnM));
  const gap = 0.25;
  const all = new THREE.Group();
  shapes.forEach((shape, n) => {
    for (const s of shape.solids) {
      const [w, h] = [s.x[1] - s.x[0], s.y[1] - s.y[0]];
      const look = SURFACES[s.surface];
      const color = s.surface === "wood" ? "#7a5636" : look.color;
      const mesh = new THREE.Mesh(
        s.round ? new THREE.CylinderGeometry(h / 2, h / 2, w, 20).rotateZ(Math.PI / 2) : new THREE.BoxGeometry(w, h, s.wide),
        // No room is mirrored here, so metal is drawn a little lighter and less metallic.
        new THREE.MeshStandardMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#8a8d90"), 0.22), roughness: look.roughness, metalness: look.metalness * 0.3 }),
      );
      mesh.position.set((s.x[0] + s.x[1]) / 2 - long / 2, (s.y[0] + s.y[1]) / 2 - n * gap, 0);
      all.add(mesh);
    }
  });
  const marks: number[] = [];
  const foot = -(shapes.length - 1) * gap - 0.22;
  for (let cm = 0; cm <= Math.ceil(long * 10) * 10; cm += 10) marks.push(cm / 100 - long / 2, foot, 0, cm / 100 - long / 2, foot + (cm % 50 ? 0.015 : 0.035), 0);
  marks.push(-long / 2, foot, 0, Math.ceil(long * 10) / 10 - long / 2, foot, 0);
  all.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(marks, 3)), new THREE.LineBasicMaterial({ color: getComputedStyle(canvas).color })));
  all.position.y = -(0.05 + foot) / 2;
  const turntable = new THREE.Group();
  turntable.add(all);
  scene.add(turntable);
  // No vanishing point: two equal lengths look equal wherever they stand.
  const camera = new THREE.OrthographicCamera();
  camera.position.set(0, 0, 4);

  const draw = () => {
    // The page was built anew: the old picture gives its memory back.
    if (!canvas.isConnected) {
      watch.disconnect();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
      return;
    }
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 240;
    renderer.setSize(w, h, false);
    const half = Math.max((long / 2 + 0.05), ((0.05 - foot) / 2 + 0.04) * (w / h));
    Object.assign(camera, { left: -half, right: half, top: (half * h) / w, bottom: (-half * h) / w, near: 0.1, far: 10 });
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const turn = (yaw: number, pitch: number) => {
    turntable.rotation.y = Math.min(1.3, Math.max(-1.3, turntable.rotation.y + yaw));
    turntable.rotation.x = Math.min(1.2, Math.max(-0.6, turntable.rotation.x + pitch));
    draw();
  };
  let held: number | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    held = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId === held) turn(e.movementX * 0.008, e.movementY * 0.006);
  });
  for (const end of ["pointerup", "pointercancel"] as const) canvas.addEventListener(end, () => (held = null));
  canvas.addEventListener("dblclick", () => {
    turntable.rotation.set(0, 0, 0);
    draw();
  });
  canvas.addEventListener("keydown", (e) => {
    const step = ({ ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [-0.1, 0], ArrowDown: [0.1, 0] } as Record<string, [number, number]>)[e.key];
    if (!step) return;
    e.preventDefault();
    if (e.key === "ArrowUp" || e.key === "ArrowDown") turn(0, step[0]);
    else turn(...step);
  });
  // Also runs once when it first gets a size, and when it leaves the page.
  const watch = new ResizeObserver(draw);
  watch.observe(canvas);
}
