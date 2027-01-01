/** Hunting on the open valley: walks the player, draws the animal and the blood, and asks stalk.ts what happens. */
import * as THREE from "three";
import { riverX, VALLEY, valleyHeight, woodAt } from "../data/valley";
import { btn, el, text } from "../dom";
import { num } from "../game/hitReport";
import { glassSide, SCOPE_RADIUS } from "../render/fov";
import type { RangeWorld } from "../render/range3d";
import { paintReticle } from "../render/reticleArt";
import { BUILDS, type P, type Species } from "./anatomy";
import { Animal } from "./body";
import { BLOOD, type Stance } from "./senses";
import { Hunt, type Drop, type Land } from "./stalk";

export interface HuntHost {
  lang: "tr" | "en";
  species: Species;
  start: { x: number; z: number };
  /** Where the air goes, m/s. */
  wind: { x: number; z: number };
  mag: { min: number; max: number };
  night: boolean;
  /** Point of impact against the line of sight, metres. */
  impact: (rangeM: number, crossMps: number, headMps: number) => { upM: number; rightM: number; timeS: number };
  shot: (rangeM: number, timeS: number, hit: boolean) => void;
  rounds: number;
  empty: () => void;
  again: () => void;
  /** The animal is down. */
  down: (clean: boolean) => void;
  done: () => void;
}

const EYE: Record<Stance, number> = { stand: 1.62, kneel: 1.05, prone: 0.42 };
/** Wobble of the cross, radians. */
const SWAY: Record<Stance, number> = { stand: 0.0022, kneel: 0.0009, prone: 0.00025 };
const NEXT: Record<Stance, Stance> = { stand: "kneel", kneel: "prone", prone: "stand" };
const MAX_DROPS = 3000;

const land: Land = {
  height: valleyHeight,
  wood: woodAt,
  blocked: (x, z) => Math.abs(x - riverX(z)) < 17 || x < VALLEY.west + 40 || x > VALLEY.east - 40 || z < VALLEY.north + 40 || z > VALLEY.south - 40,
};

const open = (a: { x: number; z: number }, b: { x: number; z: number }) => {
  for (let i = 1; i < 30; i++) {
    const t = i / 30;
    const [x, z] = [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t];
    const y = valleyHeight(a.x, a.z) + 1.6 + (valleyHeight(b.x, b.z) + 0.6 - valleyHeight(a.x, a.z) - 1.6) * t;
    if (valleyHeight(x, z) > y) return false;
  }
  return true;
};

/** A meadow the animal could stand in, on the player's side of the river. */
function meadow(from: { x: number; z: number }, wind: { x: number; z: number }): { x: number; z: number } {
  let best = { x: from.x, z: from.z - 220 };
  let top = -Infinity;
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 190 + Math.random() * 170;
    const p = { x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d };
    if (land.blocked(p.x, p.z) || Math.sign(p.x - riverX(p.z)) !== Math.sign(from.x - riverX(from.z))) continue;
    // Not straight downwind, or the hunt is over before it starts.
    const down = (Math.sin(a) * wind.x + Math.cos(a) * wind.z) / (Math.hypot(wind.x, wind.z) || 1);
    const score = -woodAt(p.x, p.z) * 3 - Math.max(0, down) * 2 + (open(from, p) ? 0.6 : 0) + Math.random();
    if (score > top) [top, best] = [score, p];
  }
  return best;
}

function splatter(): THREE.CanvasTexture {
  const c = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r = 21 + Math.sin(i * 2.1) * 4 + Math.sin(i * 5.3) * 5;
    g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  g.fill();
  return new THREE.CanvasTexture(c);
}

export function startHunt(world: RangeWorld, host: HuntHost): void {
  const tr = host.lang === "tr";
  const say = (a: string, b: string) => (tr ? a : b);
  const animal = new Animal(host.species);
  const hunt = new Hunt({ species: host.species, land, me: host.start, it: meadow(host.start, host.wind), wind: host.wind, seed: 1 + Math.random() * 1e9 });
  const live = new THREE.Group();
  live.add(animal.mesh);

  // Blood and hoof prints lie on the ground.
  const drops = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ alphaMap: splatter(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }),
    MAX_DROPS,
  );
  drops.frustumCulled = false;
  drops.count = 0;
  live.add(drops);

  // Spray at the moment of the hit.
  const SPRAY = 240;
  const spray = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: host.night ? "#1b0203" : "#8e0b0e", size: 0.035, transparent: true, depthWrite: false }));
  const sprayAt = new Float32Array(SPRAY * 3);
  const sprayV = new Float32Array(SPRAY * 3);
  spray.geometry.setAttribute("position", new THREE.BufferAttribute(sprayAt, 3));
  spray.frustumCulled = false;
  spray.visible = false;
  let sprayAge = 9;
  live.add(spray);
  world.enterLive(live, (hot) => animal.setHeat(hot));

  const me = { x: host.start.x, z: host.start.z, y: EYE.stand, speed: 0, stance: "stand" as Stance };
  let yaw = Math.atan2(-(hunt.it.x - me.x), -(hunt.it.z - me.z)) + (Math.random() - 0.5) * 0.7;
  let pitch = -0.02;
  let scoped = false;
  let mag = host.mag.max;
  let breath = 1;
  let rounds = host.rounds;
  let shots = 0;
  let kick = 0;
  let firstShotM = 0;
  let note = say("İzleri bul ve rüzgârı karşına alarak yaklaş.", "Find the tracks and close in with the wind in your face.");
  let on = true;
  let over = false;
  const down = new Set<string>();

  const ink = Object.assign(document.createElement("canvas"), { className: "hunt-ink" });
  const bar = el("div", "scout-bar hunt-bar");
  const line = text("span", "", "");
  line.setAttribute("role", "status");
  const back = btn(say("Avı bitir", "End the hunt"), () => stop(), "quiet");
  const rest = btn(say("30 dakika bekle (T)", "Wait 30 minutes (T)"), () => wait(), "quiet");
  bar.append(line, rest, back);
  document.body.append(ink, bar);
  document.body.classList.add("scouting", "hunting");

  const wait = () => {
    if (hunt.state !== "bedded" && hunt.state !== "wounded") return;
    hunt.pass(1800);
    note = say("Yarım saat geçti. Ot kıpırdamıyor.", "Half an hour has gone. The grass is still.");
  };

  const forward = new THREE.Vector3();
  const look = (sx = 0, sy = 0) => forward.set(0, 0, -1).applyEuler(new THREE.Euler(pitch + sy + kick, yaw + sx, 0, "YXZ"));
  const eye = new THREE.Vector3();
  let sway = { x: 0, y: 0 };

  /** Distance to whatever the middle of the view rests on. */
  const ranged = (): number => {
    const own = animal.mesh.position;
    const to = new THREE.Vector3(own.x, own.y + animal.build.tall * 0.7, own.z).sub(eye);
    const along = to.dot(forward);
    if (along > 0 && to.addScaledVector(forward, -along).length() < animal.build.tall) return along;
    for (let d = 5; d < 1500; d += d < 200 ? 1 : 5) if (valleyHeight(eye.x + forward.x * d, eye.z + forward.z * d) > eye.y + forward.y * d) return d;
    return 1500;
  };

  const fire = () => {
    if (over) return;
    if (rounds <= 0) {
      host.empty();
      note = say("Şarjör boş. R ile değiştir.", "The magazine is empty. Press R.");
      return;
    }
    rounds--;
    shots++;
    const dir = forward.clone();
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    const own = animal.mesh.position;
    const range = Math.max(3, new THREE.Vector3(own.x, own.y + animal.build.tall * 0.7, own.z).sub(eye).dot(dir));
    const flat = Math.hypot(dir.x, dir.z) || 1;
    const cross = (hunt.wind.x * -dir.z + hunt.wind.z * dir.x) / flat;
    const head = -(hunt.wind.x * dir.x + hunt.wind.z * dir.z) / flat;
    const at = host.impact(range, cross, head);
    const end = eye.clone().addScaledVector(dir, range).addScaledVector(right, at.rightM);
    end.y += at.upM;
    // A bank in between stops the bullet.
    let blocked = false;
    for (let t = 0.02; t < 0.99; t += 0.01) if (valleyHeight(eye.x + (end.x - eye.x) * t, eye.z + (end.z - eye.z) * t) > eye.y + (end.y - eye.y) * t) blocked = true;
    if (blocked) end.y += 60;
    const from = eye.clone();
    kick += scoped ? 0.006 : 0.02;
    host.shot(range, at.timeS, false);
    window.setTimeout(() => {
      if (!on) return;
      const was = hunt.hits.length;
      const hit = hunt.fire([from.x, from.y, from.z], [end.x, end.y, end.z]);
      if (!hit) {
        note = was ? say("Iska.", "A miss.") : say("Iska. Hayvan kaçtı, ileride yeniden bul.", "A miss. It has run; find it again further on.");
        return;
      }
      if (!was) firstShotM = range;
      const tone = new THREE.Color(BLOOD[hunt.worst!.blood]);
      const size = animal.build.tall * 0.1;
      animal.stain(hit.enter, size * 0.7, tone);
      animal.stain(hit.exit, size * 1.5, tone);
      burst(hit.exit, dir);
      host.shot(range, at.timeS, true);
      note = hunt.state === "dead" ? say("Olduğu yere yığıldı.", "It dropped where it stood.") : say("İsabet. Vurduğun yere git ve kan izini oku.", "A hit. Go to where it stood and read the blood.");
    }, at.timeS * 1000);
  };

  const burst = (exit: P, dir: THREE.Vector3) => {
    const at = animal.mesh.localToWorld(new THREE.Vector3(...exit));
    for (let i = 0; i < SPRAY; i++) {
      at.toArray(sprayAt, i * 3);
      const go = Math.random() ** 2 * 9;
      sprayV.set([dir.x * go + (Math.random() - 0.5) * 2.6, dir.y * go + Math.random() * 1.9, dir.z * go + (Math.random() - 0.5) * 2.6], i * 3);
    }
    sprayAge = 0;
  };

  const layDrops = () => {
    const from = Math.max(0, hunt.trail.length - MAX_DROPS);
    if (drops.count + from >= hunt.trail.length) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const n = new THREE.Vector3();
    const spin = new THREE.Quaternion();
    const tone = new THREE.Color();
    for (let i = drops.count; i < hunt.trail.length - from; i++) {
      const d: Drop = hunt.trail[from + i];
      const y = valleyHeight(d.x, d.z);
      n.set(y - valleyHeight(d.x + 0.5, d.z), 0.5, y - valleyHeight(d.x, d.z + 0.5)).normalize();
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n).multiply(spin.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.turn));
      const long = d.kind === "track" ? 1.7 : 1;
      m.compose(new THREE.Vector3(d.x, y + 0.03, d.z), q, new THREE.Vector3(d.size, 1, d.size * long));
      drops.setMatrixAt(i, m);
      drops.setColorAt(i, tone.set(d.kind === "track" ? "#2b2117" : BLOOD[d.kind]));
    }
    drops.count = hunt.trail.length - from;
    drops.instanceMatrix.needsUpdate = true;
    drops.instanceColor!.needsUpdate = true;
  };

  const readTrail = (): string => {
    let near: Drop | null = null;
    let gap = 5;
    for (const d of hunt.trail) {
      const g = Math.hypot(d.x - me.x, d.z - me.z);
      if (g < gap && (d.kind !== "track" || !hunt.hits.length)) [near, gap] = [d, g];
    }
    if (!near) return "";
    return {
      track: say("Taze toynak izi. Ucu gittiği yönü gösterir.", "Fresh hoof prints. They point the way it went."),
      bright: say("Parlak kırmızı, köpüklü kan. Kalp ya da akciğer: uzağa gidemez.", "Bright, frothy blood. Heart or lungs: it cannot go far."),
      dark: say("Koyu kan. Karaciğer. Hemen üstüne gitme, bekle.", "Dark blood. Liver. Do not push it, wait."),
      gut: say("Kahverengi, kokulu iz. Karın. Uzun süre beklemen gerek.", "Brown, foul trail. Gut. You need to wait a long time."),
      thin: say("Seyrek kan. Bacak ya da et yarası, hâlâ ayakta.", "Thin blood. Leg or muscle, it is still on its feet."),
    }[near.kind];
  };

  const finish = () => {
    over = true;
    if (document.pointerLockElement) document.exitPointerLock();
    const zones: Record<string, [string, string]> = {
      brain: ["Beyin", "Brain"], spine: ["Omurga", "Spine"], neck: ["Boyun", "Neck"], heart: ["Kalp", "Heart"], lungs: ["Akciğer", "Lungs"],
      liver: ["Karaciğer", "Liver"], gut: ["Karın", "Gut"], shoulder: ["Omuz", "Shoulder"], leg: ["Bacak", "Leg"], muscle: ["Et", "Muscle"],
    };
    const first = hunt.hits[0];
    const card = el("div", "card hunt-card");
    const clean = hunt.hits.length === 1 && hunt.worst!.clean;
    host.down(clean);
    card.append(
      text("h2", "", BUILDS[host.species].name[host.lang]),
      text("p", "", `${say("İlk isabet", "First hit")}: ${say(...zones[first.zone])}, ${Math.round(firstShotM)} m`),
      text("p", "", say(`İsabetten sonra ${Math.round(hunt.ranM)} m koştu. ${shots} atış, ${hunt.hits.length} isabet.`, `Ran ${Math.round(hunt.ranM)} m after the hit. ${shots} shots, ${hunt.hits.length} hits.`)),
      text("p", "", clean ? say("Tek mermi, doğru yere. Böyle olmalı.", "One bullet in the right place. That is how it should be.") : say("Ön bacağın hemen arkasına, gövdenin alt üçte birine nişan al. Kalp ve akciğer orada, pay en geniş.", "Aim just behind the front leg, a third of the way up the body. Heart and lungs are there, with the most room for error.")),
    );
    const row = el("div", "row");
    row.append(btn(say("Yeni av", "Hunt again"), () => {
      stop(false);
      host.again();
    }), btn(say("Bitir", "Finish"), () => stop(), "quiet"));
    card.append(row);
    document.body.append(card);
    endCard = card;
  };
  let endCard: HTMLElement | null = null;

  const paintInk = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const box = world.canvas.getBoundingClientRect();
    const [w, h] = [window.innerWidth, window.innerHeight];
    if (ink.width !== Math.round(w * dpr) || ink.height !== Math.round(h * dpr)) Object.assign(ink, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
    const ctx = ink.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
    if (scoped) {
      const r = glassSide(box.width, box.height) * SCOPE_RADIUS;
      ctx.fillStyle = "#050505";
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      paintReticle(ctx, cx, cy, r, host.night ? "Hellfire Quadplex" : "Quadplex", 0, { focalPlane: "SFP", mag, magMax: host.mag.max, magTrue: host.mag.max, pxPerM: 100, distanceM: 100, illuminated: host.night, illum: 0.7 });
      const edge = ctx.createRadialGradient(cx, cy, r * 0.86, cx, cy, r);
      edge.addColorStop(0, "rgba(0,0,0,0)");
      edge.addColorStop(1, "rgba(0,0,0,0.85)");
      ctx.fillStyle = edge;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    }
    // Wind against the way the player looks: the arrow points where the air, and the scent, goes.
    const [ox, oy] = [70, h - 86];
    ctx.fillStyle = "rgba(18,18,16,0.72)";
    ctx.beginPath();
    ctx.arc(ox, oy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(Math.atan2(hunt.wind.x, -hunt.wind.z) + yaw);
    ctx.fillStyle = "#f2b33d";
    ctx.beginPath();
    for (const [x, y] of [[0, -28], [11, -8], [4, -8], [4, 24], [-4, 24], [-4, -8], [-11, -8]]) ctx.lineTo(x, y);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#f6eed8";
    ctx.textAlign = "center";
    ctx.font = '600 13px "Source Sans 3", sans-serif';
    ctx.fillText(`${num(Math.hypot(hunt.wind.x, hunt.wind.z), 1, host.lang)} m/s`, ox, oy + 60);
    ctx.textAlign = "left";
    const stance = { stand: say("ayakta", "standing"), kneel: say("diz üstü", "kneeling"), prone: say("yerde", "prone") }[me.stance];
    const facts = [`${stance} · ${rounds}/${host.rounds}`, ...(scoped ? [`${num(mag, 1, host.lang)}× · ${Math.round(ranged())} m`, `${say("nefes", "breath")} %${Math.round(breath * 100)}`] : [])];
    facts.forEach((f, i) => {
      ctx.fillStyle = "rgba(18,18,16,0.72)";
      const width = ctx.measureText(f).width + 16;
      ctx.fillRect(126, h - 122 + i * 26, width, 22);
      ctx.fillStyle = "#f6eed8";
      ctx.fillText(f, 134, h - 106 + i * 26);
    });
  };

  const GAVE = { scent: say("Kokunu aldı ve kaçtı. Rüzgâr ondan sana esmeli.", "It caught your scent. The wind must blow from it to you."), sight: say("Seni gördü ve kaçtı. Yatarak, örtünün arkasından yaklaş.", "It saw you. Go low and keep behind cover."), sound: say("Seni duydu ve kaçtı. Yaklaşırken yavaşla.", "It heard you. Slow down as you close in."), shot: "" };
  let shown = hunt.state;
  let last = performance.now();
  const step = (t: number) => {
    if (!on) return;
    requestAnimationFrame(step);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    const axis = (a: string, b: string) => Number(down.has(b)) - Number(down.has(a));
    const [sx, sz] = [axis("KeyA", "KeyD"), axis("KeyW", "KeyS")];
    const moving = (sx || sz) && !over;
    const hold = down.has("ShiftLeft") || down.has("ShiftRight");
    const pace = me.stance === "prone" ? 0.6 : me.stance === "kneel" ? 1.1 : scoped ? 0.7 : hold ? 5 : 1.9;
    me.speed += ((moving ? pace : 0) - me.speed) * Math.min(1, dt * 7);
    if (moving) {
      const long = Math.hypot(sx, sz);
      const nx = me.x + ((sx * Math.cos(yaw) + sz * Math.sin(yaw)) / long) * me.speed * dt;
      const nz = me.z + ((sz * Math.cos(yaw) - sx * Math.sin(yaw)) / long) * me.speed * dt;
      if (!land.blocked(nx, nz)) [me.x, me.z] = [nx, nz];
    }
    me.y += (EYE[me.stance] - me.y) * Math.min(1, dt * 5);
    const holding = scoped && hold && breath > 0.02;
    breath = Math.max(0, Math.min(1, breath + (holding ? -dt / 6 : dt / 5)));
    const rough = scoped ? SWAY[me.stance] * (holding ? 0.3 : 1) * (1 + me.speed * 2.5) : 0;
    const s = t / 1000;
    sway = { x: rough * (Math.sin(s * 1.1) * 0.7 + Math.sin(s * 2.7) * 0.3), y: rough * (Math.sin(s * 0.9 + 1) * 0.8 + Math.sin(s * 3.1) * 0.2) };
    kick *= Math.exp(-dt * 6);
    hunt.tick(dt, me, host.night ? 0.75 : 0);
    if (hunt.state !== shown) {
      if (hunt.state === "fled" && hunt.gave && hunt.gave !== "shot") note = GAVE[hunt.gave];
      if (hunt.state === "watching") note = say("Başını kaldırdı. Kıpırdama.", "Its head is up. Do not move.");
      if (shown === "bedded" && hunt.state === "wounded") note = say("Erken gittin, kalkıp yine koştu.", "Too soon. It got up and ran again.");
      shown = hunt.state;
    }
    const { it } = hunt;
    const lift = Math.sin(it.gait * Math.PI * 4) * 0.02 * Math.min(1, it.speed / 3);
    animal.pose = { graze: it.graze, gait: it.gait, stride: it.speed < 0.05 ? 0 : it.speed > 4 ? 0.75 : 0.32, fall: it.fall };
    animal.bend();
    animal.mesh.rotation.y = it.heading;
    animal.mesh.position.set(it.x, valleyHeight(it.x, it.z) + lift + it.fall * animal.build.tall * 0.17, it.z);
    layDrops();
    if (sprayAge < 1.2) {
      sprayAge += dt;
      for (let i = 0; i < SPRAY * 3; i += 3) {
        sprayV[i + 1] -= 9.8 * dt;
        for (let a = 0; a < 3; a++) sprayAt[i + a] += sprayV[i + a] * dt;
      }
      spray.geometry.attributes.position.needsUpdate = true;
      (spray.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - sprayAge / 1.2);
    }
    spray.visible = sprayAge < 1.2;
    eye.set(me.x, valleyHeight(me.x, me.z) + me.y, me.z);
    look(sway.x, sway.y);
    world.scouting = { at: eye, yaw: yaw + sway.x, pitch: pitch + sway.y + kick, scoped, mag, focusM: Math.hypot(it.x - me.x, it.z - me.z) };
    if (!over && hunt.hits.length && hunt.state === "dead" && it.fall > 0.95 && Math.hypot(it.x - me.x, it.z - me.z) < 5) finish();
    paintInk();
    const trail = readTrail();
    const words = trail || note;
    if (line.textContent !== words) line.textContent = words;
    rest.hidden = hunt.state !== "bedded" && hunt.state !== "wounded";
  };

  const key = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest?.(".hunt-card, .hunt-bar") && (e.code === "Enter" || e.code === "Space" || e.code === "Tab")) return;
    e.stopImmediatePropagation();
    if (e.type === "keyup") {
      down.delete(e.code);
      return;
    }
    if (e.code !== "Tab") e.preventDefault();
    down.add(e.code);
    if (e.repeat) return;
    if (e.code === "Escape") stop();
    else if (e.code === "KeyC") me.stance = NEXT[me.stance];
    else if (e.code === "KeyZ") scoped = !scoped;
    else if (e.code === "Space") fire();
    else if (e.code === "KeyT") wait();
    else if (e.code === "KeyR") {
      host.empty();
      rounds = host.rounds;
    }
  };
  const turn = (dx: number, dy: number) => {
    const slow = scoped ? 0.0022 / mag : 0.0022;
    yaw -= dx * slow;
    pitch = Math.max(-1.3, Math.min(1.2, pitch - dy * slow));
  };
  const inPage = (e: Event) => Boolean((e.target as HTMLElement).closest?.(".hunt-bar, .hunt-card"));
  const move = (e: PointerEvent) => {
    if (inPage(e)) return;
    e.stopImmediatePropagation();
    if (document.pointerLockElement === ink || (e.pointerType !== "mouse" && e.buttons)) turn(e.movementX, e.movementY);
  };
  const press = (e: PointerEvent) => {
    if (inPage(e)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (over) return;
    if (e.pointerType === "mouse" && document.pointerLockElement !== ink) {
      void Promise.resolve(ink.requestPointerLock?.()).catch(() => undefined);
      return;
    }
    if (e.button === 2) scoped = !scoped;
    else if (e.button === 0) fire();
  };
  const wheel = (e: WheelEvent) => {
    if (inPage(e)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    mag = Math.max(host.mag.min, Math.min(host.mag.max, mag * Math.exp(-e.deltaY * 0.0015)));
  };
  const menu = (e: Event) => e.preventDefault();
  const leave = () => stop(false);
  const bind = (set: "addEventListener" | "removeEventListener") => {
    window[set]("keydown", key as EventListener, true);
    window[set]("keyup", key as EventListener, true);
    window[set]("pointermove", move as EventListener, true);
    window[set]("pointerdown", press as EventListener, true);
    window[set]("wheel", wheel as EventListener, { capture: true, passive: false } as AddEventListenerOptions);
    window[set]("contextmenu", menu, true);
    window[set]("hashchange", leave);
  };
  bind("addEventListener");

  function stop(tell = true): void {
    if (!on) return;
    on = false;
    bind("removeEventListener");
    if (document.pointerLockElement) document.exitPointerLock();
    for (const node of [ink, bar, endCard]) node?.remove();
    document.body.classList.remove("scouting", "hunting");
    world.leaveLive(live);
    animal.dispose();
    drops.geometry.dispose();
    (drops.material as THREE.MeshLambertMaterial).alphaMap?.dispose();
    (drops.material as THREE.Material).dispose();
    drops.dispose();
    spray.geometry.dispose();
    (spray.material as THREE.Material).dispose();
    world.stopScout();
    if (tell) host.done();
  }

  if (import.meta.env.DEV) Object.assign(window, { __hunt: { hunt, me, aim: (y: number, p: number) => ([yaw, pitch] = [y, p]), scope: (v: boolean) => (scoped = v), fire } });
  requestAnimationFrame(step);
}
