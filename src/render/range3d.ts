import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { mapById, type MapId } from "../data/maps";
import { AIM_Y, buildRange, groundHeight, isSteel, type EnvHandles } from "./rangeEnv";
import type { Position } from "../data/schema";
import { RangeLife, RIFLE_ON_BENCH_Y } from "./rangeLife";
import { STILL, type BodyState } from "./people";
import { onFace, targetById } from "../data/targets";
import { holeTexture, splashTexture, type PaperKind } from "./textures";
import { paintLearningReticle, paintReticle, reticleId, type ReticleOptics } from "./reticleArt";
import { moaToMeters } from "../game/focal";
import { paintScopeGlass, type GlassTier } from "./scopeOptics";
import { BIPOD_HEAD, loadRifleModel } from "./rifleModel";
import { SCOPE_AHEAD_M, SCOPE_RADIUS, scopeFovDeg, scopePixelsPerMetre } from "./fov";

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
  position?: Position;
  /** Second bench camera: level with the shooter, from his left. */
  sideView?: boolean;
  /** False when the player looks over the scope with the bare eye. */
  scoped?: boolean;
  /** Heat shimmer in the glass, MOA. */
  mirage?: number;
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
  private models: GLTFLoader | null = null;
  private mapId: MapId | null = null;
  private started = performance.now();
  private rifle: THREE.Object3D | null = null;
  private aimYaw = 0;
  private aimPitch = 0;
  private aimCantDeg = 0;
  private life: RangeLife | null = null;
  private lifeKey = "";
  private body: BodyState = { ...STILL };
  private reloadAt = -9;
  private lastTick = 0;
  private marks: Record<"hole" | "torn" | "splash" | "last", THREE.MeshBasicMaterial> | null = null;
  private hdriFor: MapId | null = null;
  private scopeTarget: THREE.WebGLRenderTarget | null = null;
  private scopeBlit = new THREE.Scene();
  private scopeBlitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private scopeDisc: THREE.Mesh | null = null;
  private shimmer = { uShimmer: { value: 0 }, uShimmerTime: { value: 0 }, uShimmerDrift: { value: 0 } };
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
    paperW: 0.42,
    paperH: 0.594,
    paperKind: "mishen4",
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
    const ktx = new KTX2Loader().setTranscoderPath("./range/basis/").detectSupport(this.renderer);
    this.models = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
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
    if (paperChanged) this.env.setPaper(view.paperKind, view.paperW, view.paperH);
    if (distChanged || paperChanged) this.env.setDistance(view.distanceM, isSteel(view.paperKind));
    this.syncFog(view.distanceM);
    this.rebuildHoles();
  }

  /** Where the rifle points, radians from the line to the target centre. Called every frame. */
  setAim(yaw: number, pitch: number, cantDeg: number): void {
    this.aimYaw = yaw;
    this.aimPitch = pitch;
    this.aimCantDeg = cantDeg;
  }

  /** Breath, breath hold and trigger of the player's body. Called every frame. */
  setBody(state: Pick<BodyState, "breath" | "holding" | "trigger">): void {
    Object.assign(this.body, state);
  }

  /** Recoil goes through the body, which rocks back and returns. */
  shotFired(): void {
    this.body.recoil = 1;
  }

  startReload(): void {
    this.reloadAt = performance.now() / 1000;
  }

  /** People and props need the rifle and the map, whichever arrives last. */
  private syncLife(): void {
    if (!this.models || !this.rifle || !this.env || !this.mapId) return;
    const crowd = (this.view.quality ?? "high") !== "low";
    const prone = this.view.position === "prone";
    const key = `${this.mapId}/${crowd}/${prone}`;
    if (key === this.lifeKey) return;
    this.lifeKey = key;
    this.life?.dispose();
    this.life?.group.removeFromParent();
    // Lying down, the bench goes away and the rifle stands on the mat.
    this.rifle.position.y = RIFLE_ON_BENCH_Y - (prone ? 0.77 : 0);
    this.env.ownBench.visible = !prone;
    const { x, y, z } = this.rifle.rotation;
    this.rifle.rotation.set(0, 0, 0);
    this.life = new RangeLife(this.models, this.rifle, groundHeight, crowd, prone);
    this.rifle.rotation.set(x, y, z);
    this.scene.add(this.life.group);
  }

  /** Eye to target plane. The reticle, the hole and the aim point all use this length. */
  eyeToTargetM(): number {
    return this.view.distanceM - SCOPE_AHEAD_M;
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
    if (this.view.scoped === false) return 52;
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

    if (this.rifle) {
      this.rifle.visible = true;
      this.rifle.rotation.set(this.aimPitch, -this.aimYaw, (-this.aimCantDeg * Math.PI) / 180, "YXZ");
      this.rifle.position.z = -0.14 + this.body.recoil * 0.022;
    }
    const scoped = !this.view.laneView && this.view.scoped !== false;
    this.syncLife();
    if (this.life) {
      const dt = Math.min(0.1, Math.max(0, t - this.lastTick));
      this.body.recoil *= Math.exp(-dt * 7);
      const reload = performance.now() / 1000 - this.reloadAt;
      this.body.reload = reload < 1.8 ? reload / 1.8 : 0;
      this.life.showPlayer(!scoped);
      this.life.tick(dt, t, this.body);
    }
    this.lastTick = t;

    this.wide.fov = this.view.laneView ? 40 : 52;
    this.wide.aspect = w / h;
    this.wide.updateProjectionMatrix();
    const sun = this.scene.getObjectByName("sun") as THREE.DirectionalLight | undefined;
    if (sun) {
      // Keep the shadow map on the bench or the paper. A 240 m frustum made every shadow a smear.
      const focusZ = this.view.laneView ? 1 : -this.view.distanceM;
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
      if (this.view.sideView) {
        // Level with the shooter. Recoil, breath and trigger finger read best from here.
        const drop = this.view.position === "prone" ? 0.7 : 0;
        this.wide.position.set(-2.15, 1.25 - drop, 0.2);
        this.wide.lookAt(0, 0.95 - drop, 0.3 + drop * 0.6);
      } else {
        // From ahead of the line, looking back: the shooter, the neighbours and the car park.
        this.wide.position.set(-1.75, 1.75, -2.35);
        this.wide.lookAt(0.55, 0.85, 1.1);
      }
    } else {
      this.wide.position.set(0.12, this.view.position === "prone" ? 0.95 : 1.58, 2.55);
      // The head turns with the rifle, so the view around the tube follows the aim.
      const reach = this.view.distanceM + 2.55;
      this.wide.lookAt(
        Math.tan(this.aimYaw) * reach,
        this.env.active.position.y + AIM_Y + Math.tan(this.aimPitch) * reach,
        -this.view.distanceM,
      );
    }

    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.render(this.scene, this.wide);

    if (this.view.laneView || this.view.scoped === false) return;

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
    this.scope.position.set(this.view.eyeOffsetM, 1.34, -SCOPE_AHEAD_M);
    // Zero aim is the paper centre. Everything else is where the player points the rifle.
    const paperY = this.env.active.position.y + AIM_Y;
    const reach = this.eyeToTargetM();
    this.scope.lookAt(
      Math.tan(this.aimYaw) * reach,
      paperY + Math.tan(this.aimPitch) * reach,
      -this.view.distanceM,
    );
    this.paintScopeCircle(x, y, size);
  }

  pointerToTarget(clientX: number, clientY: number): { xM: number; yM: number } | null {
    if (!this.env || this.view.laneView || this.view.scoped === false || isSteel(this.view.paperKind)) return null;
    const rect = this.canvas.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * SCOPE_RADIUS;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const ndc = new THREE.Vector2((clientX - cx) / radius, -((clientY - cy) / radius));
    if (ndc.length() > 1.05) return null;
    const ray = new THREE.Raycaster();
    // The aim may have moved since the last drawn frame.
    this.scope.updateMatrixWorld();
    ray.setFromCamera(ndc, this.scope);
    const hit = ray.intersectObject(this.env.paper, false)[0];
    if (!hit) return null;
    const local = this.env.paper.worldToLocal(hit.point.clone());
    return { xM: local.x * this.view.paperW, yM: local.y * this.view.paperH };
  }

  dispose(): void {
    this.life?.dispose();
    this.env?.dispose();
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
        // Tone mapping happens at the blit, so the picture needs its highlights until then.
        type: THREE.HalfFloatType,
        samples: 4,
      });
      this.scopeTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;
      this.scopeTarget.texture.minFilter = THREE.LinearFilter;
      this.scopeTarget.texture.magFilter = THREE.LinearFilter;
    }
    if (this.rifle) this.rifle.visible = false;
    // The glass looks downrange from ahead of the line, so nobody on it can be in the picture.
    if (this.life) this.life.group.visible = false;
    // The magnified lane sees hundreds of metres of pasture. Wide-view haze would bleach that band.
    const fog = this.scene.fog;
    const fogNear = fog instanceof THREE.Fog ? fog.near : 0;
    const fogFar = fog instanceof THREE.Fog ? fog.far : 0;
    if (fog instanceof THREE.Fog) {
      fog.near = this.view.distanceM + 260;
      fog.far = this.view.distanceM + 7000;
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
    if (this.life) this.life.group.visible = true;

    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!this.scopeDisc) {
      const material = new THREE.MeshBasicMaterial({
        map: this.scopeTarget.texture,
        depthTest: false,
        depthWrite: false,
        toneMapped: true,
      });
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, this.shimmer);
        // Boiling air bends the picture. Its waves run with the crosswind, which is how a shooter reads them.
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uShimmer;\nuniform float uShimmerTime;\nuniform float uShimmerDrift;")
          .replace(
            "#include <map_fragment>",
            `vec2 air = vMapUv * vec2(34.0, 58.0);
            air.x -= uShimmerDrift;
            float rise = uShimmerTime * 4.0;
            vec2 bend = vec2(
              sin(air.y - rise + sin(air.x * 0.6)) + 0.5 * sin(air.x * 1.7 + air.y * 0.5),
              0.7 * sin(air.x + sin(air.y * 0.7 - rise))
            );
            diffuseColor *= texture2D(map, vMapUv + bend * uShimmer);`,
          );
      };
      this.scopeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 80), material);
      this.scopeBlit.add(this.scopeDisc);
      this.scopeBlitCam.position.z = 1;
    }
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - this.shimmer.uShimmerTime.value);
    const cross = Math.sin(((this.view.windClock % 12) / 12) * Math.PI * 2) * this.view.windMps;
    this.shimmer.uShimmer.value = Math.min(0.0009, (this.view.mirage ?? 0) * 0.0036);
    this.shimmer.uShimmerTime.value = now;
    this.shimmer.uShimmerDrift.value -= cross * 1.6 * dt;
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
    if (!this.models) return;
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
    this.env?.dispose();
    this.env = buildRange(map, this.models, this.view.quality ?? "high");
    this.scene.add(this.env.root);
    this.env.paper.add(this.holes);
    this.env.setPaper(this.view.paperKind, this.view.paperW, this.view.paperH);
    this.env.setDistance(this.view.distanceM, isSteel(this.view.paperKind));
    this.syncFog(this.view.distanceM);
    this.lifeKey = "";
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
    if (!this.models) return;
    loadRifleModel(this.models)
      .then((model) => {
        // The rifle swings about the bipod head. Bench boards top out at 0.82 m.
        const pivot = new THREE.Group();
        model.position.copy(BIPOD_HEAD).negate();
        pivot.position.set(0, RIFLE_ON_BENCH_Y, -0.14);
        pivot.add(model);
        this.rifle = pivot;
        this.scene.add(pivot);
      })
      .catch((err) => console.warn("The rifle model did not load. Run npm run assets.", err));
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
    for (const child of [...this.holes.children]) {
      this.holes.remove(child);
      if (child instanceof THREE.Mesh) child.geometry.dispose();
    }
    if (!this.env) return;
    const { view } = this;
    const steel = isSteel(view.paperKind);
    (steel ? this.env.plate : this.env.paper).add(this.holes);
    // The paper mesh is stretched to its size. Undo that here so marks are placed in metres and stay round.
    this.holes.scale.set(steel ? 1 : 1 / view.paperW, steel ? 1 : 1 / view.paperH, 1);
    this.marks ??= {
      hole: mark(holeTexture(false)),
      torn: mark(holeTexture(true)),
      splash: mark(splashTexture()),
      last: new THREE.MeshBasicMaterial({ color: "#ff5a1f", side: THREE.DoubleSide, fog: false }),
    };
    // True 5.7 mm holes up close. Far lanes get a larger mark, or the glass could not show them at all.
    const r = Math.min(0.016, Math.max(0.005, view.distanceM * 0.00012));
    const target = targetById(view.paperKind);
    view.shots.forEach((shot, i) => {
      if (!onFace(target, shot.xM, shot.yM)) return;
      const overlap = view.shots.slice(0, i).some((other) => Math.hypot(other.xM - shot.xM, other.yM - shot.yM) < r * 1.3);
      const size = steel ? 0.035 : r * (overlap ? 1.5 : 1);
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(size * 2, size * 2), steel ? this.marks!.splash : overlap ? this.marks!.torn : this.marks!.hole);
      hole.position.set(shot.xM, shot.yM, 0.012 + i * 0.0004);
      hole.rotation.z = i * 2.4;
      hole.renderOrder = 2;
      this.holes.add(hole);
      if (i < view.shots.length - 1) return;
      const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.3, size * 1.75, 28), this.marks!.last);
      ring.position.set(shot.xM, shot.yM, hole.position.z + 0.0002);
      ring.renderOrder = 3;
      this.holes.add(ring);
    });
  }
}

function mark(map: THREE.Texture): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -24, fog: false });
}

export function drawReticle(
  canvas: HTMLCanvasElement,
  _unit: "MOA" | "MRAD",
  distanceM: number,
  mag: number,
  cantDeg: number,
  marker: { xM: number; yM: number } | null,
  paperSizeM: number,
  aimM: { xM: number; yM: number },
  view: "scope" | "eye" | "lane" = "scope",
  reticle = "Quadplex",
  magTrue?: number,
  optics?: {
    focalPlane: "SFP" | "FFP";
    magMax: number;
    eyeOffsetM: number;
    eyeRelief: number;
    glass: GlassTier;
    illuminated: boolean;
    illum: number;
    learning: boolean;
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
  if (view === "lane") return;

  const cx = w / 2;
  const cy = h / 2;
  if (view === "eye") {
    // Bare eye over the tube: a faint mark for where the rifle points.
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(6, 7, 8, 0.55)";
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy + 9);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + 9, cy + 9);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(243, 234, 215, 0.9)";
    }
    return;
  }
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
    const mx = cx + (marker.xM - aimM.xM) * pxPerM;
    const my = cy - (marker.yM - aimM.yM) * pxPerM;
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
  if (optics?.learning) paintLearningReticle(ctx, cx, cy, radius, moaToMeters(1, distanceM) * pxPerM, cantDeg);
  else paintReticle(ctx, cx, cy, radius, reticleId(reticle), cantDeg, optic);
  if (optics) {
    paintScopeGlass(ctx, w, h, {
      eyeOffsetM: optics.eyeOffsetM,
      eyeRelief: optics.eyeRelief,
      glass: optics.glass,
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
