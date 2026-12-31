import * as THREE from "three";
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
  scene.add(new THREE.HemisphereLight("#f4f0e4", "#3a342c", 1.1));
  const key = new THREE.DirectionalLight("#fff4dc", 2.1);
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

  const resize = () => {
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 280;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const ktx = new KTX2Loader().setTranscoderPath("./range/basis/").detectSupport(renderer);
  const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  loader.load("./__cursor/assets/range/models/carbine.glb", (gltf) => {
    if (!alive) return;
    const rifle = gltf.scene;
    const box = new THREE.Box3().setFromObject(rifle);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    rifle.position.sub(center);
    const longest = Math.max(size.x, size.y, size.z, 0.01);
    rifle.scale.setScalar(1.15 / longest);
    rifle.rotation.y = Math.PI * 0.15;
    root.add(rifle);
    const metal = new THREE.MeshStandardMaterial({ color: "#1a1c1e", metalness: 0.72, roughness: 0.32 });
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.34, 18), metal);
    scope.rotation.z = Math.PI / 2;
    scope.position.set(0.02, 0.12, 0);
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.16, 16),
      new THREE.MeshStandardMaterial({ color: "#2a2c28", metalness: 0.55, roughness: 0.4 }),
    );
    can.rotation.z = Math.PI / 2;
    can.position.set(-0.52, 0.02, 0);
    root.add(scope, can);
  });

  const tick = () => {
    if (!alive) return;
    resize();
    root.rotation.y += 0.004;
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
