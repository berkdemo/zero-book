import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mapById, type MapId } from "../data/maps";
import { buildRange, dressRange, type EnvHandles } from "./rangeEnv";
import type { PaperKind } from "./textures";
import { paintReticle, reticleId, type ReticleOptics } from "./reticleArt";
import { paintScopeGlass, type GlassTier } from "./scopeOptics";
import { SCOPE_RADIUS, scopeFovDeg, scopePixelsPerMetre } from "./fov";

export interface RangeShot {
  xM: number;
  yM: number;
}

export type QualityPreset = "low" | "medium" | "high";

export interface RangeView {
  mapId: MapId;
  distanceM: number;
  mag: number;
  shots: RangeShot[];
  marker: { xM: number; yM: number } | null;
  cantDeg: number;
  windMps: number;
  windClock: number;
  flash: number;
  paperW: number;
  paperH: number;
  paperKind: PaperKind;
  eyeOffsetM: number;
  laneView: boolean;
  timeOfDay?: "morning" | "midday" | "evening";
  quality?: QualityPreset;
}

export class RangeWorld {
  readonly canvas: HTMLCanvasElement;
  readonly ok: boolean;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private wide = new THREE.PerspectiveCamera(50, 1, 0.2, 6000);
  private scope = new THREE.PerspectiveCamera(8, 1, 0.35, 6000);
  private holes = new THREE.Group();
  private env: EnvHandles | null = null;
  private mapId: MapId | null = null;
  private paperSize = 0.28;
  private started = performance.now();
  private rifle: THREE.Object3D | null = null;
  private hdriFor: MapId | null = null;
  private scopeTarget: THREE.WebGLRenderTarget | null = null;
  private scopeBlit = new THREE.Scene();
  private scopeBlitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private scopeDisc: THREE.Mesh | null = null;
  private view: RangeView = {
    mapId: "club",
    distanceM: 100,
    mag: 6,
    shots: [],
    marker: null,
    cantDeg: 0,
    windMps: 0,
    windClock: 3,
    flash: 0,
    paperW: 0.22,
    paperH: 0.28,
    paperKind: "grid",
    eyeOffsetM: 0,
    laneView: false,
    quality: "high",
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        logarithmicDepthBuffer: false,
      });
    } catch {
      this.ok = false;
      return;
    }
    this.ok = true;
    (window as unknown as { __zb?: RangeWorld }).__zb = this;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.applyQuality("high");
    this.loadMap("club");
    this.loadRifle();
  }

  setView(view: RangeView): void {
    const paperChanged =
      view.paperKind !== this.view.paperKind || view.paperW !== this.view.paperW || view.paperH !== this.view.paperH;
    const distChanged = view.distanceM !== this.view.distanceM || view.paperKind !== this.view.paperKind;
    const timeChanged = view.timeOfDay !== this.view.timeOfDay;
    const qualityChanged = (view.quality ?? "high") !== (this.view.quality ?? "high");
    this.view = view;
    if (qualityChanged) this.applyQuality(view.quality ?? "high");
    if (view.mapId !== this.mapId) this.loadMap(view.mapId);
    else if (timeChanged) this.applyTimeOfDay();
    if (!this.env) return;
    this.paperSize = Math.max(view.paperW, view.paperH);
    if (paperChanged) this.env.setPaper(view.paperKind, view.paperW, view.paperH);
    if (distChanged || paperChanged) this.env.setDistance(view.distanceM, view.paperKind === "steel");
    this.syncFog(view.distanceM);
    this.rebuildHoles();
  }

  noteHit(xM: number, yM: number, steel: boolean): void {
    this.env?.hit(steel, xM, yM);
  }

  resize(): void {
    if (!this.renderer) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 2 || h < 2) return;
    this.renderer.setSize(w, h, false);
    this.wide.aspect = w / h;
    this.wide.updateProjectionMatrix();
    this.scope.aspect = 1;
    this.scope.updateProjectionMatrix();
  }

  fovDeg(): number {
    if (this.view.laneView) return 48;
    return scopeFovDeg(this.view.distanceM, this.view.paperH, this.view.mag);
  }

  render(): void {
    if (!this.renderer || !this.env) return;
    const map = mapById(this.view.mapId);
    const t = (performance.now() - this.started) / 1000;
    this.env.tick(t, this.view.windMps, this.view.windClock, map.gust);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 2 || h < 2) return;

    if (this.rifle) this.rifle.visible = true;

    this.wide.fov = this.view.laneView ? 34 : 52;
    this.wide.aspect = w / h;
    this.wide.updateProjectionMatrix();
    const sun = this.scene.getObjectByName("sun") as THREE.DirectionalLight | undefined;
    if (sun) {
      // Keep the shadow map on the bench or the paper. A 240 m frustum made every shadow a smear.
      const focusZ = this.view.laneView ? -6 : -this.view.distanceM;
      const span = this.view.laneView ? 16 : 22;
      sun.target.position.set(0, 0.5, focusZ);
      sun.target.updateMatrixWorld();
      sun.shadow.camera.left = -span;
      sun.shadow.camera.right = span;
      sun.shadow.camera.top = span;
      sun.shadow.camera.bottom = -span;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = this.view.laneView ? 90 : this.view.distanceM + 160;
      sun.shadow.camera.updateProjectionMatrix();
    }
    if (this.view.laneView) {
      // Left three-quarter, close enough that the stock, bipod, scope, and suppressor all stay readable.
      this.wide.position.set(-0.92, 1.06, 1.08);
      this.wide.lookAt(0.02, 0.93, -0.28);
    } else {
      this.wide.position.set(0.12, 1.58, 2.55);
      this.wide.lookAt(0.0, 1.45, -78);
    }

    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.render(this.scene, this.wide);

    if (this.view.laneView) return;

    const radius = Math.min(w, h) * SCOPE_RADIUS;
    const size = radius * 2;
    const x = (w - size) / 2;
    const y = (h - size) / 2;
    this.scope.fov = this.fovDeg();
    this.scope.aspect = 1;
    this.scope.near = 0.08;
    this.scope.far = 6000;
    this.scope.updateProjectionMatrix();
    // Ahead of the rifle so the glass looks down the lane, not through the receiver.
    this.scope.position.set(this.view.eyeOffsetM, 1.34, -0.85);
    // Crosshair sits on the paper centre. The glass still holds the bank, grass, and sky around it.
    const paperY = this.env.active.position.y + 1.2;
    this.scope.lookAt(0, paperY, -this.view.distanceM);
    this.paintScopeCircle(x, y, size);
  }

  pointerToTarget(clientX: number, clientY: number): { xM: number; yM: number } | null {
    if (!this.env || this.view.laneView || this.view.paperKind === "steel") return null;
    const rect = this.canvas.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * SCOPE_RADIUS;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const ndc = new THREE.Vector2((clientX - cx) / radius, -((clientY - cy) / radius));
    if (ndc.length() > 1.05) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.scope);
    const hit = ray.intersectObject(this.env.paper, false)[0];
    if (!hit) return null;
    const local = this.env.paper.worldToLocal(hit.point.clone());
    return { xM: local.x * this.view.paperW, yM: local.y * this.view.paperH };
  }

  dispose(): void {
    this.scopeTarget?.dispose();
    this.renderer?.dispose();
  }

  /** Draw the magnified lane as a circle so the range stays visible around the glass. */
  private paintScopeCircle(x: number, y: number, size: number): void {
    if (!this.renderer) return;
    const pixelRatio = this.renderer.getPixelRatio();
    const rtSize = Math.max(2, Math.round(size * pixelRatio));
    if (!this.scopeTarget || this.scopeTarget.width !== rtSize) {
      this.scopeTarget?.dispose();
      this.scopeTarget = new THREE.WebGLRenderTarget(rtSize, rtSize, {
        depthBuffer: true,
        stencilBuffer: false,
      });
      this.scopeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
      this.scopeTarget.texture.minFilter = THREE.LinearFilter;
      this.scopeTarget.texture.magFilter = THREE.LinearFilter;
    }
    if (this.rifle) this.rifle.visible = false;
    // The magnified lane sees hundreds of metres of pasture. Wide-view haze would bleach that band.
    const fog = this.scene.fog;
    const fogNear = fog instanceof THREE.Fog ? fog.near : 0;
    const fogFar = fog instanceof THREE.Fog ? fog.far : 0;
    if (fog instanceof THREE.Fog) {
      fog.near = this.view.distanceM + 1500;
      fog.far = this.view.distanceM + 4200;
    }
    this.renderer.setRenderTarget(this.scopeTarget);
    this.renderer.setScissorTest(false);
    this.renderer.render(this.scene, this.scope);
    this.renderer.setRenderTarget(null);
    if (fog instanceof THREE.Fog) {
      fog.near = fogNear;
      fog.far = fogFar;
    }
    if (this.rifle) this.rifle.visible = true;

    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!this.scopeDisc) {
      const material = new THREE.MeshBasicMaterial({
        map: this.scopeTarget.texture,
        depthTest: false,
        depthWrite: false,
        toneMapped: true,
      });
      this.scopeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 80), material);
      this.scopeBlit.add(this.scopeDisc);
      this.scopeBlitCam.position.z = 1;
    }
    const discMat = this.scopeDisc.material as THREE.MeshBasicMaterial;
    discMat.map = this.scopeTarget.texture;
    discMat.needsUpdate = true;
    this.scopeDisc.scale.set(size / 2, size / 2, 1);
    this.scopeDisc.position.set(x + size / 2 - w / 2, h / 2 - (y + size / 2), 0);
    this.scopeBlitCam.left = -w / 2;
    this.scopeBlitCam.right = w / 2;
    this.scopeBlitCam.top = h / 2;
    this.scopeBlitCam.bottom = -h / 2;
    this.scopeBlitCam.updateProjectionMatrix();
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.autoClear = false;
    this.renderer.clearDepth();
    this.renderer.render(this.scopeBlit, this.scopeBlitCam);
    this.renderer.autoClear = true;
  }

  private applyQuality(quality: QualityPreset): void {
    if (!this.renderer) return;
    const cap = 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.renderer.shadowMap.enabled = quality !== "low";
    const size = 1024;
    const sun = this.scene.getObjectByName("sun") as THREE.DirectionalLight | undefined;
    if (sun) sun.shadow.mapSize.set(size, size);
  }

  private loadMap(id: MapId): void {
    const map = mapById(id);
    this.mapId = map.id;
    this.hdriFor = null;
    const keepRifle = this.rifle;
    while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
    this.scene.background = new THREE.Color(map.sky);
    this.scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);
    const hemi = new THREE.HemisphereLight(map.hemiSky, map.hemiGround, 0.5);
    const benchFill = new THREE.PointLight("#fff4dc", map.coveredLine ? 1.6 : 2.4, 16, 1.05);
    benchFill.position.set(0.35, 2.15, 1.35);
    const rifleKey = new THREE.DirectionalLight("#fff6e8", map.coveredLine ? 0.8 : 1.35);
    rifleKey.position.set(1.4, 2.6, 2.2);
    const sun = new THREE.DirectionalLight(map.sun, map.sunIntensity);
    sun.position.set(...map.sunPosition);
    sun.name = "sun";
    sun.castShadow = true;
    const shadow = 1024;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 280;
    sun.shadow.camera.left = -48;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 48;
    sun.shadow.camera.bottom = -48;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.03;
    sun.target.position.set(0, 0.4, -20);
    this.scene.add(hemi, sun, sun.target, benchFill, rifleKey);
    this.env = buildRange(map);
    this.scene.add(this.env.root);
    dressRange(this.env.root, map.ground === "dry-grass", this.view.quality ?? "high");
    this.env.paper.add(this.holes);
    this.env.setPaper(this.view.paperKind, this.view.paperW, this.view.paperH);
    this.env.setDistance(this.view.distanceM, this.view.paperKind === "steel");
    this.syncFog(this.view.distanceM);
    if (keepRifle) {
      this.rifle = keepRifle;
      this.scene.add(keepRifle);
    }
    this.applyTimeOfDay();
    // HDRI loads after the first frames so the bench is usable immediately.
    window.setTimeout(() => this.loadHdri(map.id), 50);
  }

  private loadHdri(id: MapId): void {
    if (!this.renderer || this.hdriFor === id) return;
    this.hdriFor = id;
    const url = id === "texas" ? "./__cursor/assets/range/hdri/texas_2k.hdr" : "./__cursor/assets/range/hdri/club_1k.hdr";
    new HDRLoader().load(url, (hdr) => {
      if (this.mapId !== id || !this.renderer) return;
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const env = pmrem.fromEquirectangular(hdr).texture;
      this.scene.environment = env;
      this.scene.environmentIntensity = 0.42;
      this.scene.background = hdr;
      this.scene.backgroundBlurriness = 0;
      this.scene.backgroundIntensity = 1.02;
      // Turn the noon sun off the sight line so the glass is sky, not a horizon glare.
      const yaw = id === "texas" ? 1.15 : 0.4;
      // Tip the noon sky down so the glass sees blue, not only the pale horizon band.
      const pitch = id === "texas" ? -0.22 : -0.08;
      this.scene.backgroundRotation = new THREE.Euler(pitch, yaw, 0);
      this.scene.environmentRotation = new THREE.Euler(pitch, yaw, 0);
      const fallback = this.scene.getObjectByName("fallback-sky");
      if (fallback) fallback.visible = false;
      pmrem.dispose();
    });
  }

  private loadRifle(): void {
    if (!this.renderer) return;
    const ktx = new KTX2Loader().setTranscoderPath("./range/basis/").detectSupport(this.renderer);
    const draco = new DRACOLoader().setDecoderPath("./range/draco/");
    const loader = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco);
    loader.load("./__cursor/assets/range/models/carbine.glb", (gltf) => {
      const rifle = gltf.scene;
      rifle.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.castShadow = true;
          node.receiveShadow = true;
          const material = node.material;
          const materials = Array.isArray(material) ? material : [material];
          for (const item of materials) {
            const std = item as THREE.MeshStandardMaterial;
            if (std.isMeshStandardMaterial) {
              std.envMapIntensity = 1.15;
              std.roughness = Math.min(std.roughness ?? 0.6, 0.72);
            }
          }
        }
      });
      const box = new THREE.Box3().setFromObject(rifle);
      const size = box.getSize(new THREE.Vector3());
      const longest = Math.max(size.x, size.y, size.z, 0.01);
      rifle.scale.setScalar(0.98 / longest);
      rifle.rotation.set(0, Math.PI, 0);
      rifle.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(rifle);
      const center = fitted.getCenter(new THREE.Vector3());
      rifle.position.set(-center.x, 0.84 - fitted.min.y, 0.28 - center.z);
      this.attachKit(rifle);
      rifle.updateMatrixWorld(true);
      const seated = new THREE.Box3().setFromObject(rifle);
      // Bench boards top out at 0.82 m. Sit the bipod feet on the wood.
      rifle.position.y += 0.822 - seated.min.y;
      rifle.visible = true;
      this.rifle = rifle;
      this.scene.add(rifle);
    });
  }

  private attachKit(rifle: THREE.Object3D): void {
    rifle.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rifle);
    const size = box.getSize(new THREE.Vector3());
    const kit = new THREE.Group();
    kit.name = "rifle-kit";
    // Kit is built in rifle-local units, then the parent scale turns it into metres.
    const unit = Math.max(size.x, size.y, size.z, 0.01) / Math.max(rifle.scale.x, 0.001);
    const metal = new THREE.MeshStandardMaterial({ color: "#2a2e31", metalness: 0.82, roughness: 0.28 });
    const metalDark = new THREE.MeshStandardMaterial({ color: "#1a1d1f", metalness: 0.7, roughness: 0.36 });
    const glass = new THREE.MeshStandardMaterial({ color: "#24343c", metalness: 0.15, roughness: 0.04 });
    // SIG Whiskey3 2-7x32: 32 mm objective, compact tube, capped turrets.
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * unit, 0.015 * unit, 0.24 * unit, 28), metal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.062 * unit, -0.015 * unit);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * unit, 0.016 * unit, 0.048 * unit, 28), metal);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.062 * unit, -0.168 * unit);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.0235 * unit, 0.022 * unit, 0.016 * unit, 28), metalDark);
    shade.rotation.x = Math.PI / 2;
    shade.position.set(0, 0.062 * unit, -0.198 * unit);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.016 * unit, 28), glass);
    lens.position.set(0, 0.062 * unit, -0.207 * unit);
    const ocular = new THREE.Mesh(new THREE.CylinderGeometry(0.019 * unit, 0.015 * unit, 0.046 * unit, 24), metal);
    ocular.rotation.x = Math.PI / 2;
    ocular.position.set(0, 0.062 * unit, 0.132 * unit);
    const magRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0185 * unit, 0.0185 * unit, 0.028 * unit, 24), metalDark);
    magRing.rotation.x = Math.PI / 2;
    magRing.position.set(0, 0.062 * unit, 0.072 * unit);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * unit, 0.013 * unit, 0.026 * unit, 18), metal);
    turret.position.set(0, 0.086 * unit, -0.008 * unit);
    const turretCap = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * unit, 0.014 * unit, 0.008 * unit, 18), metalDark);
    turretCap.position.set(0, 0.102 * unit, -0.008 * unit);
    const windage = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * unit, 0.012 * unit, 0.022 * unit, 18), metal);
    windage.rotation.z = Math.PI / 2;
    windage.position.set(0.024 * unit, 0.062 * unit, -0.008 * unit);
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.024 * unit, 0.018 * unit, 0.078 * unit), metalDark);
    mount.position.set(0, 0.042 * unit, -0.015 * unit);
    const canMat = new THREE.MeshStandardMaterial({ color: "#2f332e", metalness: 0.7, roughness: 0.34 });
    const canDark = new THREE.MeshStandardMaterial({ color: "#1c1e1b", metalness: 0.55, roughness: 0.42 });
    // AFTactical S44: 21.5 cm long, 4.5 cm across.
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.0225 * unit, 0.0225 * unit, 0.215 * unit, 28), canMat);
    can.rotation.x = Math.PI / 2;
    can.position.set(0, 0.014 * unit, -0.338 * unit);
    const canBand = new THREE.Mesh(new THREE.CylinderGeometry(0.0234 * unit, 0.0234 * unit, 0.014 * unit, 28), canDark);
    canBand.rotation.x = Math.PI / 2;
    canBand.position.set(0, 0.014 * unit, -0.248 * unit);
    const canCap = new THREE.Mesh(new THREE.CylinderGeometry(0.023 * unit, 0.021 * unit, 0.012 * unit, 28), canDark);
    canCap.rotation.x = Math.PI / 2;
    canCap.position.set(0, 0.014 * unit, -0.448 * unit);
    const canMount = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * unit, 0.018 * unit, 0.028 * unit, 20), canDark);
    canMount.rotation.x = Math.PI / 2;
    canMount.position.set(0, 0.014 * unit, -0.222 * unit);
    const bipod = new THREE.Group();
    const legMat = new THREE.MeshStandardMaterial({ color: "#1a1a1a", roughness: 0.48, metalness: 0.42 });
    const footMat = new THREE.MeshStandardMaterial({ color: "#2a2a28", roughness: 0.82, metalness: 0.08 });
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.07 * unit, 0.022 * unit, 0.042 * unit), legMat);
    yoke.position.set(0, -0.006 * unit, -0.155 * unit);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.01 * unit, 0.01 * unit, 0.016 * unit, 12), legMat);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.04 * unit, -0.006 * unit, -0.155 * unit);
    bipod.add(yoke, knob);
    for (const side of [-1, 1]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.009 * unit, 0.009 * unit, 0.02 * unit, 12), legMat);
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(side * 0.034 * unit, -0.016 * unit, -0.155 * unit);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.009 * unit, 0.01 * unit, 0.11 * unit, 12), legMat);
      upper.position.set(side * 0.062 * unit, -0.068 * unit, -0.148 * unit);
      upper.rotation.z = side * 0.52;
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.0075 * unit, 0.0085 * unit, 0.12 * unit, 12), legMat);
      lower.position.set(side * 0.128 * unit, -0.168 * unit, -0.142 * unit);
      lower.rotation.z = side * 0.52;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048 * unit, 0.016 * unit, 0.058 * unit), footMat);
      foot.position.set(side * 0.168 * unit, -0.236 * unit, -0.138 * unit);
      bipod.add(hinge, upper, lower, foot);
    }
    kit.add(tube, bell, shade, lens, ocular, magRing, turret, turretCap, windage, mount, can, canBand, canCap, canMount, bipod);
    // The carbine is yawed 180°, so the kit's muzzle axis has to turn with it.
    kit.rotation.y = Math.PI;
    rifle.add(kit);
  }

  /** Keep the pasture behind the paper green. Haze belongs on the far ridge, not in the glass. */
  private syncFog(distanceM: number): void {
    const fog = this.scene.fog;
    if (!(fog instanceof THREE.Fog)) return;
    // The glass magnifies the pasture behind the paper. Haze starts past that band.
    fog.near = distanceM + 280;
    fog.far = distanceM + 1400;
  }

  private applyTimeOfDay(): void {
    if (!this.renderer) return;
    const map = mapById(this.view.mapId);
    const tod = this.view.timeOfDay ?? "midday";
    const exposure = tod === "morning" ? map.exposure * 0.92 : tod === "evening" ? map.exposure * 0.78 : map.exposure;
    this.renderer.toneMappingExposure = exposure;
    const sun = this.scene.getObjectByName("sun") as THREE.DirectionalLight | undefined;
    if (!sun) return;
    if (tod === "morning") {
      sun.color.set("#ffe2c4");
      sun.intensity = map.sunIntensity * 0.85;
      sun.position.set(-70, 28, 18);
    } else if (tod === "evening") {
      sun.color.set("#ffb27a");
      sun.intensity = map.sunIntensity * 0.62;
      sun.position.set(64, 16, 10);
    } else {
      sun.color.set(map.sun);
      sun.intensity = map.sunIntensity;
      sun.position.set(...map.sunPosition);
    }
  }

  private rebuildHoles(): void {
    while (this.holes.children.length) {
      const child = this.holes.children[0];
      this.holes.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const material = child.material;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material.dispose();
      }
    }
    if (this.view.paperKind === "steel") return;
    const s = this.paperSize;
    this.view.shots.forEach((shot, i) => {
      const last = i === this.view.shots.length - 1;
      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(0.008 / s, 16),
        new THREE.MeshBasicMaterial({ color: last ? "#b4332a" : "#1c1914" }),
      );
      hole.position.set(shot.xM / this.view.paperW, shot.yM / this.view.paperH, 0.012);
      this.holes.add(hole);
      if (last) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.012 / s, 0.016 / s, 18),
          new THREE.MeshBasicMaterial({ color: "#f4efe4", side: THREE.DoubleSide }),
        );
        ring.position.copy(hole.position);
        ring.position.z = 0.013;
        this.holes.add(ring);
      }
    });
  }
}

export function drawReticle(
  canvas: HTMLCanvasElement,
  _unit: "MOA" | "MRAD",
  distanceM: number,
  mag: number,
  cantDeg: number,
  marker: { xM: number; yM: number } | null,
  paperSizeM: number,
  scoped = true,
  reticle = "Quadplex",
  magTrue?: number,
  optics?: {
    focalPlane: "SFP" | "FFP";
    magMax: number;
    eyeOffsetM: number;
    eyeRelief: number;
    glass: GlassTier;
    mirage: number;
    illuminated: boolean;
    illum: number;
  },
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!scoped) return;

  const cx = w / 2;
  const cy = h / 2;
  const radius = Math.min(w, h) * SCOPE_RADIUS;
  if (radius < 8) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(6, 7, 8, 0.08)";
  ctx.fill();
  ctx.restore();

  const housing = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius + Math.max(18, radius * 0.16));
  housing.addColorStop(0, "rgba(8, 8, 8, 0)");
  housing.addColorStop(0.55, "#141414");
  housing.addColorStop(1, "#050505");
  ctx.beginPath();
  ctx.arc(cx, cy, radius + Math.max(16, radius * 0.12), 0, Math.PI * 2);
  ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2, true);
  ctx.fillStyle = housing;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineWidth = Math.max(10, radius * 0.038);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - ctx.lineWidth * 0.35, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(210, 210, 210, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawTurret(ctx, cx, cy - radius - 8, Math.max(28, radius * 0.16), "EL");
  drawTurret(ctx, cx + radius + 8, cy, Math.max(26, radius * 0.14), "W");

  const pxPerM = scopePixelsPerMetre(Math.min(w, h), distanceM, paperSizeM, mag);

  if (marker) {
    const mx = cx + marker.xM * pxPerM;
    const my = cy - marker.yM * pxPerM;
    ctx.strokeStyle = "#7ec8ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(mx - 10, my);
    ctx.lineTo(mx + 10, my);
    ctx.moveTo(mx, my - 10);
    ctx.lineTo(mx, my + 10);
    ctx.stroke();
  }

  const optic: ReticleOptics | undefined = optics
    ? {
        focalPlane: optics.focalPlane,
        mag,
        magMax: optics.magMax,
        magTrue: magTrue ?? optics.magMax,
        pxPerM,
        distanceM,
        illuminated: optics.illuminated,
        illum: optics.illum,
      }
    : undefined;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
  ctx.clip();
  paintReticle(ctx, cx, cy, radius, reticleId(reticle), cantDeg, optic);
  if (optics) {
    paintScopeGlass(ctx, w, h, {
      eyeOffsetM: optics.eyeOffsetM,
      eyeRelief: optics.eyeRelief,
      glass: optics.glass,
      mirage: optics.mirage,
      now: performance.now(),
    });
  }
  ctx.restore();
}

function drawTurret(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, label: string): void {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, "#3a3a3a");
  g.addColorStop(0.7, "#161616");
  g.addColorStop(1, "#050505");
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = "rgba(230,230,230,0.35)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(230,230,230,0.82)";
  ctx.font = `600 ${Math.max(10, r * 0.34)}px Barlow Condensed, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, y);
}
