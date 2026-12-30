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
  private wide = new THREE.PerspectiveCamera(50, 1, 0.05, 2800);
  private scope = new THREE.PerspectiveCamera(8, 1, 0.05, 2800);
  private holes = new THREE.Group();
  private env: EnvHandles | null = null;
  private mapId: MapId | null = null;
  private paperSize = 0.28;
  private started = performance.now();
  private rifle: THREE.Object3D | null = null;
  private hdriFor: MapId | null = null;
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
        logarithmicDepthBuffer: true,
      });
    } catch {
      this.ok = false;
      return;
    }
    this.ok = true;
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

    this.wide.fov = this.view.laneView ? 42 : 48;
    this.wide.aspect = w / h;
    this.wide.updateProjectionMatrix();
    if (this.view.laneView) {
      this.wide.position.set(0.62, 1.48, 1.55);
      this.wide.lookAt(0.02, 1.02, -16);
    } else {
      this.wide.position.set(0.15, 1.85, 4.4);
      this.wide.lookAt(0, 1.05, -40);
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
    // A 0.05–2800 m depth range loses the paper against its backing past a few hundred metres.
    this.scope.near = Math.max(0.2, this.view.distanceM - 12);
    this.scope.far = this.view.distanceM + 24;
    this.scope.updateProjectionMatrix();
    this.scope.position.set(this.view.eyeOffsetM, 1.28, 0.35);
    this.scope.lookAt(0, 1.2, -this.view.distanceM);
    this.renderer.setScissorTest(true);
    this.renderer.setViewport(x, y, size, size);
    this.renderer.setScissor(x, y, size, size);
    this.renderer.render(this.scene, this.scope);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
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
    this.renderer?.dispose();
  }

  private applyQuality(quality: QualityPreset): void {
    if (!this.renderer) return;
    const cap = quality === "low" ? 1 : quality === "medium" ? 1.35 : 1.75;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.renderer.shadowMap.enabled = quality !== "low";
    const size = quality === "high" ? 2048 : 1024;
    const sun = this.scene.children.find((c) => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight | undefined;
    if (sun) sun.shadow.mapSize.set(size, size);
  }

  private loadMap(id: MapId): void {
    const map = mapById(id);
    this.mapId = map.id;
    const keepRifle = this.rifle;
    while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
    this.scene.background = new THREE.Color(map.sky);
    this.scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);
    const hemi = new THREE.HemisphereLight(map.hemiSky, map.hemiGround, 0.55);
    const benchFill = new THREE.PointLight("#fff4dc", map.coveredLine ? 1.6 : 0.6, 16, 1.2);
    benchFill.position.set(0, 2.3, 1.2);
    const sun = new THREE.DirectionalLight(map.sun, map.sunIntensity);
    sun.position.set(...map.sunPosition);
    sun.castShadow = true;
    const shadow = (this.view.quality ?? "high") === "high" ? 2048 : 1024;
    sun.shadow.mapSize.set(shadow, shadow);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 220;
    sun.shadow.camera.left = -40;
    sun.shadow.camera.right = 40;
    sun.shadow.camera.top = 40;
    sun.shadow.camera.bottom = -40;
    sun.shadow.bias = -0.0004;
    this.scene.add(hemi, sun, benchFill);
    this.env = buildRange(map);
    this.scene.add(this.env.root);
    dressRange(this.env.root, map.ground === "dry-grass");
    this.env.paper.add(this.holes);
    this.env.setPaper(this.view.paperKind, this.view.paperW, this.view.paperH);
    this.env.setDistance(this.view.distanceM, this.view.paperKind === "steel");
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
    const url = id === "texas" ? "./range/hdri/texas_1k.hdr" : "./range/hdri/club_1k.hdr";
    new HDRLoader().load(url, (hdr) => {
      if (this.mapId !== id || !this.renderer) return;
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const env = pmrem.fromEquirectangular(hdr).texture;
      this.scene.environment = env;
      this.scene.environmentIntensity = 0.85;
      this.scene.background = hdr;
      this.scene.backgroundIntensity = 1;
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
    loader.load("./range/models/carbine.glb", (gltf) => {
      const rifle = gltf.scene;
      rifle.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.castShadow = true;
          node.receiveShadow = true;
        }
      });
      const box = new THREE.Box3().setFromObject(rifle);
      const size = box.getSize(new THREE.Vector3());
      const longest = Math.max(size.x, size.y, size.z, 0.01);
      rifle.scale.setScalar(0.92 / longest);
      rifle.rotation.set(0, Math.PI, 0);
      rifle.position.set(0.02, 0.86, 0.15);
      this.attachKit(rifle);
      rifle.visible = true;
      this.rifle = rifle;
      this.scene.add(rifle);
    });
  }

  private attachKit(rifle: THREE.Object3D): void {
    const metal = new THREE.MeshStandardMaterial({ color: "#1a1c1e", metalness: 0.72, roughness: 0.32 });
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.28, 16), metal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.07, -0.02);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.05, 16), metal);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.07, -0.16);
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: "#2a2c28", metalness: 0.55, roughness: 0.4 }),
    );
    can.rotation.x = Math.PI / 2;
    can.position.set(0, 0.02, -0.42);
    const bipod = new THREE.Group();
    const legMat = new THREE.MeshStandardMaterial({ color: "#1c1c1c", roughness: 0.5, metalness: 0.4 });
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.22, 8), legMat);
      leg.position.set(side * 0.07, -0.08, -0.28);
      leg.rotation.z = side * 0.35;
      bipod.add(leg);
    }
    rifle.add(scope, bell, can, bipod);
  }

  private applyTimeOfDay(): void {
    if (!this.renderer) return;
    const map = mapById(this.view.mapId);
    const tod = this.view.timeOfDay ?? "midday";
    const exposure = tod === "morning" ? map.exposure * 0.92 : tod === "evening" ? map.exposure * 0.78 : map.exposure;
    this.renderer.toneMappingExposure = exposure;
    const sun = this.scene.children.find((c) => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight | undefined;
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

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(6, 7, 8, 0.28)";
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
