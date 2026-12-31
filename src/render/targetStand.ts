/** The target in use: paper on a wooden stand, or a steel plate that swings on two chains. */

import * as THREE from "three";
import { IPSC_OUTLINE, targetById } from "../data/targets";
import { joinStill } from "./batch";
import { cardboardTexture, paperTexture, type PaperKind } from "./textures";

/** Height of every aim point above the ground at the target. */
export const AIM_Y = 1.2;

/** Two posts and two rails as [width, height, x, y], metres from the foot of the stand. */
export function standParts(w: number, h: number): [number, number, number, number][] {
  const half = w / 2 + 0.075;
  const top = AIM_Y + h / 2 + 0.09;
  const foot = -0.2;
  return [
    [0.05, top - foot, -half, (top + foot) / 2],
    [0.05, top - foot, half, (top + foot) / 2],
    [half * 2 + 0.12, 0.05, 0, AIM_Y + h / 2 + 0.03],
    [half * 2, 0.05, 0, AIM_Y - h / 2 - 0.03],
  ];
}

export function isSteel(kind: PaperKind): boolean {
  return targetById(kind).kind === "steel";
}

export function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  shadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** White paint on a plate that has seen some use: chipped at the rim, grey where bullets broke before. */
function wornPaint(): THREE.CanvasTexture {
  const size = 512;
  const c = Object.assign(document.createElement("canvas"), { width: size, height: size });
  const g = c.getContext("2d")!;
  g.fillStyle = "#eceae4";
  g.fillRect(0, 0, size, size);
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [next() * size, next() * size, 5 + next() * 9];
    const spot = g.createRadialGradient(x, y, 1, x, y, r * 2.4);
    spot.addColorStop(0, "rgba(96, 94, 90, 0.5)");
    spot.addColorStop(0.35, "rgba(140, 137, 130, 0.35)");
    spot.addColorStop(1, "rgba(200, 197, 190, 0)");
    g.fillStyle = spot;
    g.fillRect(x - 40, y - 40, 80, 80);
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = next() > 0.6 ? "rgba(112, 88, 66, 0.55)" : "rgba(118, 116, 112, 0.5)";
    g.beginPath();
    g.ellipse(next() * size, next() * size, 1 + next() * 3.5, 1 + next() * 2, next() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // Rain draws a little rust down from where the bolts sit.
  for (const x of [0.22, 0.78]) {
    const run = g.createLinearGradient(0, size * 0.1, 0, size * 0.42);
    run.addColorStop(0, "rgba(134, 92, 58, 0.4)");
    run.addColorStop(1, "rgba(134, 92, 58, 0)");
    g.fillStyle = run;
    g.fillRect(size * x - 4, size * 0.1, 8, size * 0.32);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export interface TargetHandles {
  active: THREE.Group;
  paper: THREE.Mesh;
  steel: THREE.Group;
  /** Swinging part of the gong. Splash marks hang on it. */
  plate: THREE.Group;
  setPaper: (kind: PaperKind, w: number, h: number) => void;
  /** Ground height and distance in front of the shooter. */
  place: (y: number, z: number, steelOn: boolean) => void;
  tick: (time: number, windMps: number) => void;
  swing: (xM: number, yM: number) => void;
  swinging: () => boolean;
  /** The paper is drawn unlit, so the night has to be told to it. 1 is day. */
  setLight: (level: number) => void;
  /** For a thermal picture: the paper is cool with a heat pad in the middle, the plate is warm all over. */
  setHeat: (on: boolean) => void;
}

export function buildTarget(look: { steel: THREE.Material; wood: THREE.Material; woodDark: THREE.Material }): TargetHandles {
  const { steel: steelMat, wood: timber, woodDark: timberDark } = look;
  const active = new THREE.Group();
  const paperMat = new THREE.MeshBasicMaterial({
    map: paperTexture("mishen4"),
    fog: false,
    alphaTest: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  // Wind bellies the sheet between its staples. Only the light on it moves: the holes stay where they were shot.
  const air = { uAir: { value: 0 }, uClock: { value: 0 } };
  paperMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uAir, uClock;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        {
          vec2 q = vMapUv;
          float held = 16.0 * q.x * (1.0 - q.x) * q.y * (1.0 - q.y);
          float wave = sin(q.x * 7.0 - uClock * 9.0 + sin(q.y * 4.0 + uClock * 2.3)) + 0.5 * sin(q.y * 9.0 + uClock * 6.1);
          diffuseColor.rgb *= 1.0 + uAir * wave * (0.25 + 0.75 * held);
        }`);
  };
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMat);
  paper.position.set(0, AIM_Y, 0.04);
  const boardMat = new THREE.MeshBasicMaterial({ map: cardboardTexture(), color: "#cfcabf", fog: false });
  const backing = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BoxGeometry(1, 1, 0.006), boardMat);
  backing.position.set(0, AIM_Y, 0.027);
  const stand = new THREE.Group();
  const stapleMat = new THREE.MeshBasicMaterial({ color: "#c9ccd0", fog: false });
  active.add(stand, backing, paper);

  // Painted plate on two chains under a steel cross bar. The whole hanger swings about the bar.
  const steel = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ map: wornPaint(), roughness: 0.5, metalness: 0.15, side: THREE.DoubleSide, fog: false });
  const hanger = new THREE.Group();
  const plate = new THREE.Group();
  const chains = new THREE.Group();
  const frame = new THREE.Group();
  hanger.add(chains, plate);
  steel.add(frame, hanger);
  steel.visible = false;
  let hangY = 1.78;
  let slab: THREE.Mesh | null = null;
  const buildPlate = (kind: PaperKind) => {
    const face = targetById(kind);
    const half = face.widthM / 2;
    for (const old of [slab, ...chains.children, ...frame.children]) {
      if (!(old instanceof THREE.Mesh)) continue;
      old.removeFromParent();
      old.geometry.dispose();
    }
    // The bar sits a hand's width over the plate, and the posts stand clear of its edges.
    hangY = Math.max(1.78, AIM_Y + face.heightM / 2 + 0.2);
    hanger.position.set(0, hangY, 0);
    plate.position.set(0, AIM_Y - hangY, 0.02);
    const barHalf = Math.max(0.42, half + 0.14);
    const thick = face.widthM > 0.8 ? 0.08 : 0.05;
    frame.add(
      box(barHalf * 2, thick, thick, steelMat, 0, hangY, 0),
      box(thick, hangY + 0.5, thick, steelMat, -barHalf, hangY / 2 - 0.25, 0),
      box(thick, hangY + 0.5, thick, steelMat, barHalf, hangY / 2 - 0.25, 0),
    );
    joinStill(frame);

    const shape = new THREE.Shape();
    if (kind === "ipscSteel") IPSC_OUTLINE.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    else if (kind === "plate100" || kind === "plate200") shape.moveTo(-half, -half).lineTo(half, -half).lineTo(half, half).lineTo(-half, half);
    else shape.absarc(0, 0, half, 0, Math.PI * 2);
    slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.01, bevelEnabled: false, curveSegments: 32 }), paintMat);
    slab.castShadow = true;
    // The shape gives its corners in metres. The paint runs once over the whole face.
    const uv = slab.geometry.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / face.widthM + 0.5, uv.getY(i) / face.heightM + 0.5);
    plate.add(slab);
    const [cx, top] = kind === "ipscSteel" ? [0.1, AIM_Y + 0.19] : [half * 0.56, AIM_Y + face.heightM * 0.375];
    const link = new THREE.TorusGeometry(0.012, 0.0035, 5, 10);
    link.scale(0.75, 1.35, 1);
    const count = Math.ceil((hangY - top) / 0.026);
    for (const side of [-1, 1]) {
      const row = new THREE.InstancedMesh(link, steelMat, count);
      const turn = new THREE.Matrix4();
      for (let i = 0; i < count; i++) {
        turn.makeRotationY((i % 2) * (Math.PI / 2)).setPosition(side * cx, -(i + 0.5) * 0.026, 0.032);
        row.setMatrixAt(i, turn);
      }
      chains.add(row);
      // An eye under the bar, and a bolt through the plate with the last link behind its head.
      const eye = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 14), steelMat);
      eye.position.set(side * cx, -0.012, 0.032);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6), steelMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(side * cx, top - hangY, 0.038);
      chains.add(eye, bolt);
    }
  };
  buildPlate("steel");
  const pad = () => {
    const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
    const g = c.getContext("2d")!;
    g.fillStyle = "#0b0b0b";
    g.fillRect(0, 0, 128, 128);
    const glow = g.createRadialGradient(64, 64, 6, 64, 64, 22);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(0.6, "#ddd");
    glow.addColorStop(1, "#0b0b0b");
    g.fillStyle = glow;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  };
  let hotPaper: THREE.MeshBasicMaterial | null = null;
  const hotPlate = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide });
  hotPlate.color.setScalar(4);
  let clock = 0;
  let swungAt = -1;
  let swingSize = 0;
  let twist = 0;

  return {
    active,
    paper,
    steel,
    plate,
    swinging: () => swungAt >= 0,
    setLight(level) {
      paperMat.color.setScalar(level);
      boardMat.color.set("#cfcabf").multiplyScalar(level);
      stapleMat.color.set("#c9ccd0").multiplyScalar(level);
    },
    setHeat(on) {
      if (on && !hotPaper) {
        hotPaper = new THREE.MeshBasicMaterial({ map: pad(), fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        hotPaper.color.setScalar(8);
      }
      paper.material = on ? hotPaper! : paperMat;
      for (const hole of paper.children) hole.visible = !on;
      if (slab) slab.material = on ? hotPlate : paintMat;
    },
    setPaper(kind, w, h) {
      if (isSteel(kind)) {
        buildPlate(kind);
        return;
      }
      paperMat.map?.dispose();
      paperMat.map = paperTexture(kind);
      paperMat.needsUpdate = true;
      paper.scale.set(w, h, 1);
      backing.scale.set(w + 0.1, h + 0.1, 1);
      boardMat.map?.dispose();
      boardMat.map = cardboardTexture([w / (w + 0.1), h / (h + 0.1)]);
      // A round face hangs on boards. A sheet is stapled to cardboard.
      backing.material = kind === "bull" ? timber : boardMat;
      for (const child of [...stand.children]) {
        stand.remove(child);
        (child as THREE.Mesh).geometry.dispose();
      }
      for (const [pw, ph, px, py] of standParts(w, h)) stand.add(box(pw, ph, 0.045, timberDark, px, py, 0));
      if (kind !== "bull") {
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            const staple = box(0.012, 0.0018, 0.002, stapleMat, sx * (w / 2 - 0.014), AIM_Y + sy * (h / 2 - 0.007), 0.042, false);
            staple.rotation.z = sx * sy * 0.5;
            stand.add(staple);
          }
        }
      }
      joinStill(stand);
    },
    place(y, z, steelOn) {
      active.position.set(0, y, z);
      steel.position.set(0, y, z);
      active.visible = !steelOn;
      steel.visible = steelOn;
    },
    tick(time, windMps) {
      clock = time;
      air.uClock.value = time % 1000;
      // Nothing below a light breeze, five parts in a hundred in a strong one.
      air.uAir.value = Math.min(0.05, Math.max(0, windMps - 2.5) * 0.009);
      if (swungAt < 0) return;
      const t = time - swungAt;
      // Pendulum of the chain length. It is pushed away from the shooter first and settles in a few seconds.
      hanger.rotation.x = t < 7 ? swingSize * Math.exp(-t * 0.6) * Math.sin(t * 4.1) : 0;
      plate.rotation.y = t < 7 ? twist * Math.exp(-t * 0.5) * Math.sin(t * 7) : 0;
      if (t >= 7) swungAt = -1;
    },
    swing(xM, yM) {
      swungAt = clock;
      // Hits low on the plate have more leverage about the bar.
      swingSize = 0.16 + Math.max(0, hangY - AIM_Y - yM) * 0.22;
      twist = xM * 2.4;
    },
  };
}
