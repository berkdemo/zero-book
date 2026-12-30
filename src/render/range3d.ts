import * as THREE from "three";
import { mapById, type MapId } from "../data/maps";
import { buildRange, type EnvHandles } from "./rangeEnv";
import type { PaperKind } from "./textures";
import { paintReticle, reticleId, type ReticleOptics } from "./reticleArt";
import { paintScopeGlass, type GlassTier } from "./scopeOptics";

export interface RangeShot {
  xM: number;
  yM: number;
}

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
}

export class RangeWorld {
  readonly canvas: HTMLCanvasElement;
  readonly ok: boolean;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.05, 2800);
  private holes = new THREE.Group();
  private env: EnvHandles | null = null;
  private mapId: MapId | null = null;
  private paperSize = 0.28;
  private started = performance.now();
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
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    } catch {
      this.ok = false;
      return;
    }
    this.ok = true;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.loadMap("club");
  }

  setView(view: RangeView): void {
    const paperChanged =
      view.paperKind !== this.view.paperKind || view.paperW !== this.view.paperW || view.paperH !== this.view.paperH;
    const distChanged = view.distanceM !== this.view.distanceM || view.paperKind !== this.view.paperKind;
    const timeChanged = view.timeOfDay !== this.view.timeOfDay;
    this.view = view;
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
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Vertical field of view, degrees. Paper stays large; the frame and berm stay in view. */
  fovDeg(): number {
    if (this.view.laneView) return 52;
    const mag = Math.max(1, this.view.mag);
    const fill = Math.min(0.42, 0.12 * mag);
    const span = this.view.paperH / fill;
    return THREE.MathUtils.radToDeg(2 * Math.atan(span / (2 * Math.max(this.view.distanceM, 1))));
  }

  render(): void {
    if (!this.renderer || !this.env) return;
    const map = mapById(this.view.mapId);
    const t = (performance.now() - this.started) / 1000;
    this.env.tick(t, this.view.windMps, this.view.windClock, map.gust);
    this.camera.fov = this.fovDeg();
    this.camera.updateProjectionMatrix();
    if (this.view.laneView) {
      this.camera.position.set(0, 1.62, 2.15);
      this.camera.lookAt(0, 1.25, -28);
    } else {
      this.camera.position.set(this.view.eyeOffsetM, 1.28, 0.35);
      this.camera.lookAt(0, 1.2, -this.view.distanceM);
    }
    this.renderer.render(this.scene, this.camera);
  }

  pointerToTarget(clientX: number, clientY: number): { xM: number; yM: number } | null {
    if (!this.env || this.view.laneView || this.view.paperKind === "steel") return null;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -(((clientY - rect.top) / rect.height) * 2 - 1),
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObject(this.env.paper, false)[0];
    if (!hit) return null;
    const local = this.env.paper.worldToLocal(hit.point.clone());
    return { xM: local.x * this.view.paperW, yM: local.y * this.view.paperH };
  }

  dispose(): void {
    this.renderer?.dispose();
  }

  private loadMap(id: MapId): void {
    const map = mapById(id);
    this.mapId = map.id;
    while (this.scene.children.length) this.scene.remove(this.scene.children[0]);
    this.scene.background = new THREE.Color(map.sky);
    this.scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);
    const hemi = new THREE.HemisphereLight(map.hemiSky, map.hemiGround, 1.15);
    const benchFill = new THREE.PointLight("#fff4dc", map.coveredLine ? 3.2 : 1.1, 16, 1.2);
    benchFill.position.set(0, 2.3, 1.2);
    const sun = new THREE.DirectionalLight(map.sun, map.sunIntensity);
    sun.position.set(...map.sunPosition);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 180;
    sun.shadow.camera.left = -30;
    sun.shadow.camera.right = 30;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    sun.shadow.bias = -0.0004;
    this.scene.add(hemi, sun, benchFill);
    this.env = buildRange(map);
    this.scene.add(this.env.root);
    this.env.paper.add(this.holes);
    this.env.setPaper(this.view.paperKind, this.view.paperW, this.view.paperH);
    this.env.setDistance(this.view.distanceM, this.view.paperKind === "steel");
    this.applyTimeOfDay();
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
  _distanceM: number,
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
  const radius = Math.min(w, h) * 0.46;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.arc(cx, cy, radius, 0, Math.PI * 2, true);
  ctx.fillStyle = "rgba(28, 22, 16, 0.92)";
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#1a1612";
  ctx.lineWidth = Math.max(10, radius * 0.07);
  ctx.stroke();

  const fill = Math.min(0.42, 0.12 * Math.max(mag, 1));
  const visibleM = paperSizeM / fill;
  const pxPerM = h / Math.max(visibleM, 0.05);

  if (marker) {
    const mx = cx + marker.xM * pxPerM;
    const my = cy - marker.yM * pxPerM;
    ctx.strokeStyle = "#1f4e79";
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
        distanceM: _distanceM,
        illuminated: optics.illuminated,
        illum: optics.illum,
      }
    : undefined;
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
}
