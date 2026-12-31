/** The pistol range: one canvas, irons or a dot, a trigger that has to be pressed, drills with a timer, and ten lessons. */
import { bulletText } from "./game/readouts";
import { btn, choiceRow, el, text } from "./dom";
import type { SavedState } from "./data/schema";
import { ammoFor, bullseye, DRILLS, PISTOL_AMMO, PISTOL_LESSONS, PISTOL_SIGHTS, pistolById, PISTOLS, type Drill, type Face, type PistolLesson } from "./data/pistols";
import sources from "./data/gear-sources.json";
import { playClick, playDryFire, playMagInsert, playMagRelease, playShot, playSignal, unlockAudio } from "./game/audio";
import { gauss } from "./game/dispersion";
import { length, num } from "./game/hitReport";
import { betterDrill, diagnose, dotParallaxRad, drillOver, dropM, EYE_TO_REAR, flinch, flipRad, jerk, nextFear, pressS, recoilMps, resultOfDrill, scoreFace, shakeFactor, sightRadiusM, type Fault, type PistolShot, type Vec } from "./game/pistol";

export interface PistolHost {
  state: SavedState;
  lang: () => "tr" | "en";
  persist: () => void;
  render: () => void;
}

const DRAW_S = 1.1;
const RELOAD_S = 1.5;
const MOVE_S = 2.2;

const FAULTS: Record<Fault, Record<"tr" | "en", string>> = {
  few: { tr: "En az üç atış gerek.", en: "It takes at least three shots." },
  good: { tr: "Grup ortada ve dar. Aynen devam.", en: "The group is centred and tight. Carry on." },
  wide: { tr: "Grup dağınık ama ortası doğru. Arpacık her atışta başka yerde: hizayı kur, öyle ez.", en: "Spread out around the right middle. The front sight is somewhere else each time: align first, then press." },
  jerk: { tr: "Vuruşlar tetik eli tarafının tersine ve aşağı gidiyor. Tetiği çekiyorsun, ezmiyorsun. Duvarda dur, sonra düz arkaya.", en: "Hits go low and across from the firing hand. The trigger is being yanked. Stop at the wall, then straight back." },
  flinch: { tr: "Vuruşlar düz aşağıda. Patlamayı bekleyip bileği kırıyorsun. Boş fişek karıştır, kuru tetik çalış.", en: "Hits fall straight low. You expect the bang and drop the wrist. Mix in dummy rounds and dry fire." },
  heel: { tr: "Vuruşlar yukarı ve atış eli tarafına. Atış anında avuç içi itiyor. Baskıyı atıştan önce kur, atışta artırma.", en: "Hits go high towards the firing hand. The heel of the hand pushes as it fires. Set the pressure before the shot and leave it." },
  thumb: { tr: "Vuruşlar atış eli tarafına. Başparmak bastırıyor ya da tetikte parmak çok içeride.", en: "Hits go towards the firing hand. The thumb presses, or there is too much finger on the trigger." },
  side: { tr: "Vuruşlar atış elinin ters tarafına. Parmak tetiği yana itiyor, ucuyla ve düz bas.", en: "Hits go across from the firing hand. The finger pushes sideways; use the pad and press straight." },
  high: { tr: "Vuruşlar yukarıda. Arpacık gezden taşıyor ya da atıştan önce başını kaldırıyorsun.", en: "Hits go high. The front sight stands above the notch, or you look up before the shot." },
};

const sourceUrl = (id: string) => (sources as Record<string, { url: string | null }>)[id]?.url;

export function pistolPage(host: PistolHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const tr = lang === "tr";
  const say = (a: string, b: string) => (tr ? a : b);
  const p = state.pistol;
  const page = el("main", "page");
  const save = () => host.persist();

  let pistol = pistolById(p.pistolId);
  let ammo = ammoFor(pistol).find((a) => a.id === p.ammoId) ?? ammoFor(pistol)[0];
  let sight = PISTOL_SIGHTS.find((s) => s.id === p.sightId) ?? PISTOL_SIGHTS[0];
  const free = (): Drill => ({ id: "free", name: { tr: "Serbest atış", en: "Free practice" }, brief: { tr: "", en: "" }, faces: [bullseye(p.distanceM, 10)], parS: null, rounds: 1e9 });
  let drill = free();
  let lesson: PistolLesson | null = null;
  let dry = false;
  let dummies = false;

  // Hands. Angles in radians from the middle of the view.
  let aim: Vec = { x: 0, y: 0 };
  let kick: Vec = { x: 0, y: 0 };
  let muzzle: Vec = { x: 0, y: 0 };
  let fear = 0.15;
  let pressing: number | null = null;
  let rounds = pistol.capacity;
  let reloadAt = 0;
  let moveUntil = 0;
  let moved = false;
  let shots: PistolShot[] = [];
  let flashAt = -1e9;
  let lastShot = -1e9;
  let run: { state: "ready" | "waiting" | "running" | "done"; signal: number; ended: number } = { state: "ready", signal: 0, ended: 0 };
  let firstShotS: number | null = null;

  const canvas = Object.assign(document.createElement("canvas"), { className: "pistol-view", tabIndex: 0 });
  canvas.setAttribute("aria-label", say("Tabanca poligonu. Fareyle nişan al, basılı tutarak tetiği ez.", "Pistol range. Aim with the mouse, hold the button to press the trigger."));
  const status = text("p", "pistol-say", "");
  status.setAttribute("role", "status");
  const bar = el("div", "row pistol-bar");
  const side = el("section", "card pistol-side");
  const now = () => performance.now() / 1000;

  /** Wide enough for the whole course, tight enough to see a ring. */
  const viewRad = () => {
    const spread = Math.max(...drill.faces.map((f) => (Math.abs(f.x) + f.w / 2) / f.distanceM));
    const tall = Math.max(...drill.faces.map((f) => f.h / f.distanceM));
    return Math.max(0.06, spread * 2.5, tall * 3.2);
  };
  const scale = () => canvas.clientWidth / viewRad();
  const drawing = (t: number) => run.state === "running" && t - run.signal < DRAW_S;
  const busy = (t: number) => reloadAt > t || moveUntil > t || drawing(t);

  const clear = () => {
    shots = [];
    rounds = pistol.capacity;
    run = { state: "ready", signal: 0, ended: 0 };
    firstShotS = null;
    moved = false;
    reloadAt = moveUntil = 0;
    aim = { x: 0, y: 0 };
    kick = { x: 0, y: 0 };
    paintSide();
    paintBar();
  };
  const pick = (d: Drill, l: PistolLesson | null = null) => {
    drill = d;
    lesson = l;
    dry = Boolean(l?.dry);
    dummies = l?.id === "flinch";
    status.textContent = d.brief[lang];
    clear();
    canvas.scrollIntoView({ block: "nearest" });
  };

  const reload = () => {
    if (reloadAt > now()) return;
    reloadAt = now() + RELOAD_S;
    playMagRelease();
    window.setTimeout(() => {
      if (!canvas.isConnected) return;
      rounds = pistol.capacity;
      playMagInsert();
      paintBar();
    }, RELOAD_S * 800);
  };

  const finish = () => {
    const t = now();
    run = { ...run, state: "done", ended: t };
    const r = resultOfDrill(drill, shots);
    if (!dry && drill.id !== "free" && betterDrill(drill, r, p.best[drill.id])) p.best[drill.id] = r;
    if (lesson && passed(lesson)) {
      if (!p.lessons.includes(lesson.id)) p.lessons.push(lesson.id);
      status.textContent = say("Ders tamam. ", "Lesson done. ") + verdict();
    } else status.textContent = (lesson ? `${say("Hedef", "Goal")}: ${lesson.goal[lang]} ` : "") + verdict();
    save();
    paintSide();
    paintBar();
  };

  const passed = (l: PistolLesson): boolean => {
    const r = resultOfDrill(drill, shots);
    const cx = shots.reduce((s, q) => s + q.x, 0) / Math.max(1, shots.length);
    const cy = shots.reduce((s, q) => s + q.y, 0) / Math.max(1, shots.length);
    switch (l.id) {
      case "stance": return r.hits === shots.length;
      case "grip": return shots.length > 0 && shots.every((s) => s.points === 5);
      case "alignment": return r.points / Math.max(1, shots.length) >= 8;
      case "picture": return shots.length > 0 && Math.hypot(cx, cy) <= 0.05;
      case "trigger": return shots.filter((s) => s.pressed > 0.95).length >= 8;
      case "flinch": return shots.length >= 10;
      case "draw": return firstShotS !== null && firstShotS < 2;
      case "speed": return r.clean && r.timeS <= 8;
      default: return r.clean;
    }
  };

  const verdict = (): string => {
    if (dry) return firstShotS === null ? "" : say(`İlk tetik ${num(firstShotS, 2, lang)} saniyede.`, `First press at ${num(firstShotS, 2, lang)} seconds.`);
    const r = resultOfDrill(drill, shots);
    const time = drill.parS ? `${num(r.timeS, 2, lang)} s (${say("hedef süre", "par")} ${num(drill.parS, 1, lang)}) · ` : "";
    const lost = r.clean ? "" : say(" Eksik isabet var.", " Some hits are missing.");
    return `${time}${r.points} ${say("puan", "points")} · ${r.hits}/${r.shots} ${say("isabet", "hits")}.${lost}`;
  };

  /** The bore's true direction at this moment. */
  const bore = (): Vec => ({ x: aim.x + kick.x + muzzle.x, y: aim.y + kick.y + muzzle.y });

  const fire = (pressed: number) => {
    const t = now();
    if (rounds <= 0) {
      playDryFire();
      status.textContent = say("Şarjör boş. R ile değiştir.", "The magazine is empty. Press R.");
      return;
    }
    const live = !dry && !(dummies && Math.random() < 0.35);
    const j = jerk(pistol, pressed, p.hand);
    const f = flinch(pistol, ammo, fear, p.hand);
    const recoil = recoilMps(pistol, ammo);
    const atS = run.state === "running" ? t - run.signal : 0;
    if (firstShotS === null) firstShotS = atS;
    fear = nextFear(fear, recoil, t - lastShot, live);
    lastShot = t;
    rounds -= 1;
    if (!live) {
      playDryFire();
      // Nothing hides the push now.
      kick = { x: kick.x + j.x + f.x, y: kick.y + j.y + f.y };
      const dip = Math.hypot(j.x + f.x, j.y + f.y) * 1000;
      status.textContent = dry ? verdict() : dip > 1.2 ? say("Boş fişek. Namlu aşağı oynadı: irkildin.", "Dummy round. The muzzle dipped: that was a flinch.") : say("Boş fişek. Namlu yerinde kaldı, iyi.", "Dummy round. The muzzle stayed put. Good.");
      if (dummies) shots.push({ face: 0, x: 0, y: 0, points: null, atS, pressed });
    } else {
      const b = bore();
      const own = 0.0006;
      const dir = { x: b.x + j.x + f.x + gauss() * own, y: b.y + j.y + f.y + gauss() * own };
      if (sight.dotMoa !== null) dir.x += dotParallaxRad(muzzle.x / 0.01) * Math.sign(muzzle.x);
      // Which face is behind it? The nearest one that it touches, else the nearest by angle.
      let best = -1;
      let gap = Infinity;
      drill.faces.forEach((face, i) => {
        const x = dir.x * face.distanceM - face.x;
        const y = dir.y * face.distanceM - face.y + dropM(ammo, face.distanceM, sight.dotMoa !== null);
        const g = scoreFace(face, x, y) !== null ? face.distanceM / 1e3 : 1 + Math.hypot(x, y) / face.distanceM;
        if (g < gap) [best, gap] = [i, g];
      });
      const face = drill.faces[best];
      const x = dir.x * face.distanceM - face.x;
      const y = dir.y * face.distanceM - face.y + dropM(ammo, face.distanceM, sight.dotMoa !== null);
      const points = scoreFace(face, x, y);
      shots.push({ face: best, x, y, points, atS, pressed });
      const steel = face.kind === "plate" || face.kind === "square";
      playShot({ suppressed: false, pistol: true, caliber: pistol.caliber, distanceM: face.distanceM, timeOfFlightS: face.distanceM / ammo.mps, speedOfSoundMps: 340, muzzleVelocityMps: ammo.mps, impact: points === null ? "dirt" : steel ? "steel" : "paper" });
      const flip = flipRad(pistol, ammo, p.grip);
      kick = { x: kick.x + flip * (0.1 + Math.random() * 0.25) * (p.hand === "right" ? 1 : -1), y: kick.y + flip };
      flashAt = t;
      if (run.state !== "running") status.textContent = explain(shots.at(-1)!, face, j, f);
    }
    if (drill.reloadAfter && shots.length === drill.reloadAfter && !dry) reload();
    if (drill.moveAfter && shots.length === drill.moveAfter && !moved) {
      moved = true;
      moveUntil = t + MOVE_S;
      status.textContent = say("İkinci yere geç. Parmak tetiğin dışında.", "Move to the second place. Finger off the trigger.");
    }
    if (drill.id !== "free" && (dry ? true : dummies ? shots.length >= 10 : drillOver(drill, shots))) finish();
    else {
      paintSide();
      paintBar();
    }
  };

  const explain = (s: PistolShot, face: Face, j: Vec, f: Vec): string => {
    const where = s.points === null ? say("Iska", "Miss") : `${s.points} ${say("puan", "points")}`;
    const at = `${length(Math.abs(s.x), state.units, lang)} ${s.x < 0 ? say("sol", "left") : say("sağ", "right")}, ${length(Math.abs(s.y), state.units, lang)} ${s.y < 0 ? say("aşağı", "low") : say("yukarı", "high")}`;
    const parts: [number, string][] = [
      [Math.hypot(j.x, j.y), say("En çok tetik kaydırdı: daha uzun ve düz ez.", "Mostly the trigger: press longer and straighter.")],
      [Math.hypot(f.x, f.y), say("En çok beklenti kaydırdı: bir süre kuru tetik iyi gelir.", "Mostly anticipation: some dry fire will help.")],
      [Math.hypot(muzzle.x, muzzle.y), sight.dotMoa === null ? say("En çok gez-arpacık hizası kaydırdı.", "Mostly the sight alignment.") : say("En çok elin titremesi kaydırdı.", "Mostly the shake of the hands.")],
    ];
    parts.sort((a, b) => b[0] - a[0]);
    return `${where} · ${at}. ${Math.hypot(s.x, s.y) < 0.03 * (face.distanceM / 10) ? say("Temiz atış.", "Clean shot.") : parts[0][1]}`;
  };

  const start = () => {
    unlockAudio();
    if (drill.parS === null && !dry) {
      clear();
      run = { state: "running", signal: now() - DRAW_S, ended: 0 };
      paintBar();
      return;
    }
    clear();
    status.textContent = say("Hazır. Sinyali bekle.", "Stand by.");
    const signal = now() + 1.6 + Math.random() * 2;
    run = { state: "waiting", signal, ended: 0 };
    paintBar();
  };

  const press = () => {
    unlockAudio();
    const t = now();
    if (pressing !== null || busy(t)) return;
    if (drill.id !== "free" && run.state !== "running") {
      if (run.state === "ready" || run.state === "done") start();
      return;
    }
    pressing = t;
  };
  const release = () => {
    if (pressing === null) return;
    const pressed = Math.min(1, (now() - pressing) / pressS(pistol));
    pressing = null;
    fire(pressed);
  };

  const point = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const k = viewRad() / box.width;
    aim = { x: (e.clientX - box.left - box.width / 2) * k, y: -(e.clientY - box.top - box.height * 0.42) * k };
  };
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType !== "mouse") point(e);
    press();
  });
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", () => (pressing = null));
  canvas.addEventListener("keydown", (e) => {
    const step = viewRad() / 220;
    const move: Record<string, Vec> = { ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 }, ArrowUp: { x: 0, y: step }, ArrowDown: { x: 0, y: -step } };
    if (move[e.key]) aim = { x: aim.x + move[e.key].x, y: aim.y + move[e.key].y };
    else if (e.code === "Space") {
      if (!e.repeat) press();
    } else if (e.code === "KeyR") reload();
    else if (e.code === "Enter") start();
    else return;
    e.preventDefault();
  });
  canvas.addEventListener("keyup", (e) => e.code === "Space" && release());

  const paintBar = () => {
    const r = resultOfDrill(drill, shots);
    bar.replaceChildren(
      ...(drill.id === "free" ? [btn(say("Kâğıdı yenile", "Fresh paper"), clear, "quiet")] : [btn(run.state === "running" || run.state === "waiting" ? say("Yeniden", "Restart") : say("Başla", "Start"), start)]),
      btn(say("Şarjör (R)", "Reload (R)"), reload, "quiet"),
      text("span", "pistol-count", `${rounds} / ${pistol.capacity} · ${drill.id === "free" ? `${r.points} ${say("puan", "points")}` : drill.name[lang]}`),
    );
  };

  const paintSide = () => {
    const mainFace = drill.faces[0];
    const ofMain = shots.filter((s) => drill.faces.length === 1 || drill.faces[s.face].distanceM === mainFace.distanceM).filter((s) => s.points !== null || drill.faces.length === 1);
    const fault = diagnose(dummies ? [] : ofMain, mainFace.distanceM, p.hand);
    const times = shots.map((s) => s.atS);
    const splits = times.slice(1).map((t, i) => t - times[i]);
    side.replaceChildren(
      text("h2", "", say("Teşhis", "Diagnosis")),
      text("p", "", FAULTS[fault][lang]),
      ...(run.state === "done" && drill.parS ? [text("p", "muted", `${say("İlk atış", "First shot")} ${num(times[0] ?? 0, 2, lang)} s · ${say("aralar", "splits")} ${splits.map((s) => num(s, 2, lang)).join(" · ")}`)] : []),
      ...(p.best[drill.id] ? [text("p", "muted", `${say("En iyin", "Your best")}: ${p.best[drill.id].points} ${say("puan", "points")}${drill.parS ? `, ${num(p.best[drill.id].timeS, 2, lang)} s` : ""}`)] : []),
    );
  };

  // ---- drawing ----
  const face = (ctx: CanvasRenderingContext2D, f: Face, i: number, k: number, cx: number, cy: number) => {
    const px = (m: number) => (m / f.distanceM) * k;
    const x = cx + px(f.x);
    const y = cy - px(f.y);
    const fallen = (f.kind === "plate" || f.kind === "square") && shots.some((s) => s.face === i && s.points !== null);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#6b5236";
    ctx.fillRect(-px(0.03), px(f.h / 2), px(0.06), px(1.4 - f.h / 2));
    if (f.kind === "bullseye") {
      ctx.fillStyle = "#f4efdf";
      ctx.fillRect(-px(0.275), -px(0.275), px(0.55), px(0.55));
      for (let ring = 1; ring <= 10; ring++) {
        ctx.beginPath();
        ctx.arc(0, 0, px((11 - ring) * 0.025), 0, Math.PI * 2);
        ctx.fillStyle = ring >= 7 ? "#1b1b1c" : "#f4efdf";
        ctx.fill();
        ctx.strokeStyle = ring >= 7 ? "#d9d4c6" : "#55524a";
        ctx.lineWidth = Math.max(0.6, px(0.001));
        ctx.stroke();
      }
    } else if (f.kind === "action") {
      const [w, h] = [px(f.w / 2), px(f.h / 2)];
      ctx.beginPath();
      for (const [a, b] of [[0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6], [-1, -0.6], [-0.6, -1]]) ctx.lineTo(a * w, b * h);
      ctx.fillStyle = "#c7a173";
      ctx.fill();
      ctx.strokeStyle = "rgba(60,40,20,0.55)";
      ctx.lineWidth = Math.max(0.7, px(0.002));
      ctx.strokeRect(-px(0.075), -px(0.14), px(0.15), px(0.28));
      ctx.strokeRect(-px(0.15), -px(0.27), px(0.3), px(0.54));
    } else {
      ctx.fillStyle = fallen ? "#8b8f90" : f.stop ? "#e5b53a" : "#eceae3";
      ctx.strokeStyle = "#3a3d3f";
      ctx.beginPath();
      if (f.kind === "plate") ctx.arc(0, 0, px(f.w / 2), 0, Math.PI * 2);
      else ctx.rect(-px(f.w / 2), -px(f.h / 2), px(f.w), px(f.h));
      ctx.fill();
      ctx.stroke();
    }
    for (const s of shots) {
      if (s.face !== i || s.points === null) continue;
      ctx.beginPath();
      ctx.arc(px(s.x), -px(s.y), Math.max(1.6, px(0.0045)), 0, Math.PI * 2);
      ctx.fillStyle = f.kind === "bullseye" && Math.hypot(s.x, s.y) < 0.1 ? "#f2e6b8" : f.kind === "bullseye" || f.kind === "action" ? "#201a14" : "#5d6163";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.restore();
  };

  const gun = (ctx: CanvasRenderingContext2D, k: number, cx: number, cy: number, lower: number, t: number) => {
    const b = { x: aim.x + kick.x, y: aim.y + kick.y };
    const sr = sightRadiusM(pistol);
    const gx = cx + b.x * k;
    const gy = cy - b.y * k + lower;
    // Millimetres at the rear sight, and at the front one, seen from the eye.
    const rear = k / EYE_TO_REAR / 1000;
    const front = k / (EYE_TO_REAR + sr) / 1000;
    const shift = { x: (muzzle.x * k * sr) / (EYE_TO_REAR + sr), y: (-muzzle.y * k * sr) / (EYE_TO_REAR + sr) };
    const dot = sight.dotMoa !== null;
    // The back of the slide.
    const top = dot ? gy + 14 * rear : gy;
    ctx.save();
    // Both hands around the grip: palms, wrists with sleeves, thumbs along the frame on the support side.
    const mm = (x: number, y: number): [number, number] => [gx + x * rear, top + y * rear];
    const shape = (fill: string, pts: number[][]) => {
      ctx.beginPath();
      ctx.moveTo(...mm(pts[0][0], pts[0][1]));
      for (const [a, b, c, d, e, f] of pts.slice(1)) ctx.bezierCurveTo(...mm(a, b), ...mm(c, d), ...mm(e, f));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const m = p.hand === "right" ? 1 : -1;
    const hand = (s: number, tone: string, line: string) => {
      shape("#3c4438", [[s * 22, 96], [s * 34, 88, s * 58, 92, s * 66, 104], [s * 96, 150, s * 120, 200, s * 150, 260], [s * 100, 260, s * 60, 260, s * 40, 260], [s * 30, 190, s * 24, 130, s * 22, 96]]);
      shape(tone, [[0, 40], [s * 8, 30, s * 22, 30, s * 31, 42], [s * 42, 56, s * 46, 78, s * 58, 100], [s * 46, 112, s * 26, 112, s * 14, 106], [s * 4, 90, 0, 66, 0, 40]]);
      ctx.strokeStyle = line;
      ctx.lineWidth = Math.max(0.8, 0.7 * rear);
      for (let q = 0; q < 3; q++) {
        ctx.beginPath();
        ctx.moveTo(...mm(s * 6, 60 + q * 13));
        ctx.quadraticCurveTo(...mm(s * 20, 55 + q * 13), ...mm(s * 33, 62 + q * 13));
        ctx.stroke();
      }
    };
    hand(m, "#b5876a", "rgba(70,40,25,0.45)");
    hand(-m, "#a97c60", "rgba(70,40,25,0.45)");
    shape("#b98c6f", [[-m * 12, 34], [-m * 15, 22, -m * 24, 20, -m * 26, 30], [-m * 28, 42, -m * 24, 52, -m * 14, 54], [-m * 10, 48, -m * 10, 40, -m * 12, 34]]);
    ctx.fillStyle = "#26282a";
    ctx.beginPath();
    ctx.roundRect(gx - 13 * rear, top + 7 * rear, 26 * rear, 32 * rear, [3 * rear, 3 * rear, 1, 1]);
    ctx.fill();
    const steelShade = ctx.createLinearGradient(gx - 13 * rear, 0, gx + 13 * rear, 0);
    steelShade.addColorStop(0, "#1b1d1f");
    steelShade.addColorStop(0.25, "#43474b");
    steelShade.addColorStop(0.75, "#393d40");
    steelShade.addColorStop(1, "#191b1c");
    ctx.fillStyle = steelShade;
    ctx.fillRect(gx - 12 * rear, top + 9 * rear, 24 * rear, 26 * rear);
    ctx.fillStyle = "#222426";
    ctx.fillRect(gx - 5 * rear, top + 15 * rear, 10 * rear, 16 * rear);
    if (!dot) {
      ctx.fillStyle = "#101112";
      const [w, h] = [1.8 * front, 6 * front];
      ctx.fillRect(gx + shift.x - w, gy + shift.y, 2 * w, h);
      ctx.fillStyle = "#e84b2a";
      ctx.beginPath();
      ctx.arc(gx + shift.x, gy + shift.y + 1.9 * front, 0.8 * front, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#17191a";
      ctx.fillRect(gx - 11 * rear, gy, 9.1 * rear, 8 * rear);
      ctx.fillRect(gx + 1.9 * rear, gy, 9.1 * rear, 8 * rear);
      ctx.fillRect(gx - 11 * rear, gy + 3.4 * rear, 22 * rear, 5 * rear);
    } else {
      const [ww, wh] = sight.windowMm ?? [22, 17];
      ctx.lineWidth = 2.4 * rear;
      ctx.strokeStyle = "#17191a";
      ctx.fillStyle = "rgba(150,190,200,0.10)";
      ctx.beginPath();
      ctx.roundRect(gx - (ww / 2) * rear, gy - (wh / 2) * rear, ww * rear, wh * rear, 4 * rear);
      ctx.fill();
      ctx.stroke();
      if (p.coWitness) {
        ctx.fillStyle = "#101112";
        ctx.fillRect(gx + shift.x - 1.8 * front, gy + (wh / 2) * rear - 5 * front + shift.y, 3.6 * front, 5 * front);
      }
      // The dot marks the bore, wherever the window is. Outside the window it is gone.
      const dx = muzzle.x * k;
      const dy = -muzzle.y * k;
      if (Math.abs(dx) < (ww / 2) * rear && Math.abs(dy) < (wh / 2) * rear) {
        const size = Math.max(1.5, ((sight.dotMoa! * Math.PI) / 10800 / 2) * k);
        ctx.fillStyle = "#ff3120";
        ctx.shadowColor = "#ff3120";
        ctx.shadowBlur = size;
        ctx.beginPath();
        ctx.arc(gx + dx, gy + dy, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    const since = t - flashAt;
    if (since < 0.05) {
      ctx.fillStyle = "rgba(255, 214, 130, 0.85)";
      ctx.beginPath();
      ctx.arc(gx + shift.x, gy + shift.y - 2 * front, 9 * front, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  let before = now();
  const frame = () => {
    if (!canvas.isConnected) return;
    const t = now();
    const dt = Math.min(0.05, t - before);
    before = t;
    if (run.state === "waiting" && t >= run.signal) {
      run = { ...run, state: "running", signal: t };
      playSignal();
      status.textContent = dry ? say("Çek!", "Draw!") : "";
    }
    // Hands: slow sway of the arms and a faster wobble that shows as sight misalignment.
    const shake = shakeFactor(p.grip) * (1 + fear * 0.4);
    const wave = (a: number, b: number, c: number) => Math.sin(t * a + c) * 0.6 + Math.sin(t * b + c * 2.3) * 0.4;
    const long = 0.16 / sightRadiusM(pistol);
    muzzle = { x: wave(2.1, 5.3, 0) * 0.0022 * shake * (sight.dotMoa === null ? long : 0.8), y: wave(1.7, 6.1, 1.4) * 0.0024 * shake * (sight.dotMoa === null ? long : 0.8) };
    if (pressing !== null && t - pressing >= pressS(pistol)) {
      pressing = null;
      fire(1);
    }
    const settle = Math.exp(-dt * (4.5 + p.grip * 5));
    kick = { x: kick.x * settle, y: kick.y * settle };
    paint(t);
    requestAnimationFrame(frame);
  };

  const paint = (t: number) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) Object.assign(canvas, { width: Math.round(w * dpr), height: Math.round(h * dpr) });
    const ctx = canvas.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = scale();
    const move = moveUntil > t ? Math.sin(((moveUntil - t) / MOVE_S) * Math.PI) * w * 0.5 : 0;
    const [cx, cy] = [w / 2 - move, h * 0.42];
    const far = Math.max(...drill.faces.map((f) => f.distanceM));
    // Sky, a bank behind the targets, ground.
    const floor = cy + (1.5 / (far + 4)) * k;
    const crest = cy - (2.6 / (far + 4)) * k;
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, crest));
    sky.addColorStop(0, "#8fa9ba");
    sky.addColorStop(1, "#cdd6d6");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const bank = ctx.createLinearGradient(0, crest, 0, floor);
    bank.addColorStop(0, "#6f7a4c");
    bank.addColorStop(0.18, "#7f7350");
    bank.addColorStop(1, "#94805c");
    ctx.fillStyle = bank;
    ctx.fillRect(0, crest, w, floor - crest);
    const ground = ctx.createLinearGradient(0, floor, 0, h);
    ground.addColorStop(0, "#8a8669");
    ground.addColorStop(1, "#6f6d55");
    ctx.fillStyle = ground;
    ctx.fillRect(0, floor, w, Math.max(0, h - floor));
    // Clods and stones. Same places every frame.
    for (let i = 0; i < 260; i++) {
      const a = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const b = Math.abs(Math.sin(i * 78.233) * 12543.123) % 1;
      const size = (0.008 + 0.018 * (Math.abs(Math.sin(i * 3.7)) ** 3)) / (far + 4) * k;
      ctx.fillStyle = i % 3 ? "rgba(52,42,26,0.22)" : "rgba(235,222,190,0.16)";
      ctx.beginPath();
      ctx.ellipse(((a * 1.6 - 0.3) * w) - move, crest + b * (h - crest), size * 1.6, size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    [...drill.faces.keys()].sort((a, b) => drill.faces[b].distanceM - drill.faces[a].distanceM).forEach((i) => face(ctx, drill.faces[i], i, k, cx, cy));
    let lower = 0;
    if (run.state === "waiting") lower = h;
    else if (drawing(t)) lower = (1 - Math.min(1, (t - run.signal) / DRAW_S) ** 0.6) * h * 0.7;
    else if (reloadAt > t) lower = Math.sin(((reloadAt - t) / RELOAD_S) * Math.PI) * h * 0.22;
    if (lower < h) gun(ctx, k, w / 2, h * 0.42, lower, t);
    // Trigger: slack, wall, break.
    const pressed = pressing === null ? 0 : Math.min(1, (t - pressing) / pressS(pistol));
    ctx.fillStyle = "rgba(15,17,19,0.7)";
    ctx.fillRect(16, h - 42, 176, 26);
    ctx.fillStyle = pressed > 0.95 ? "#8ac26a" : "#ffb02e";
    ctx.fillRect(20, h - 24, 168 * pressed, 4);
    ctx.fillStyle = "#fff";
    ctx.font = '600 12px "Source Sans 3", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(busy(t) ? say("parmak dışarıda", "finger off") : pressed < 0.4 ? say("tetik: boşluk", "trigger: slack") : say("tetik: duvar", "trigger: wall"), 20, h - 29);
    if (run.state === "running" && drill.parS) {
      ctx.textAlign = "right";
      ctx.font = '700 26px "Source Sans 3", sans-serif';
      ctx.fillStyle = t - run.signal > drill.parS ? "#ffd1c4" : "#fff";
      ctx.fillText(num(t - run.signal, 1, lang), w - 18, 34);
    }
  };

  // ---- the page around it ----
  const kit = el("section", "card");
  const facts = el("div", "table-wrap");
  const paintKit = () => {
    const loads = ammoFor(pistol);
    const mark = (key: string) => (pistol.unverified?.includes(key as never) ? say(" (doğrulanmadı)", " (unverified)") : "");
    const none = say("yayımlanmış değer bulunamadı", "no published figure found");
    const rows: [string, string][] = [
      [say("Kalibre", "Calibre"), pistol.caliber],
      [say("Namlu", "Barrel"), `${num(pistol.barrelMm, pistol.barrelMm % 1 ? 1 : 0, lang)} mm${mark("barrelMm")}`],
      [say("Ağırlık", "Weight"), `${pistol.weightG} g${pistol.withMagazine ? say(", boş şarjörle", ", empty magazine in") : ""}${mark("weightG")}`],
      [say("Tetik", "Trigger pull"), pistol.pullN === null ? none : `${num(pistol.pullN, pistol.pullN % 1 ? 1 : 0, lang)} N${mark("pullN")}`],
      [say("Nişan hattı", "Sight radius"), pistol.sightRadiusMm === null ? none : `${pistol.sightRadiusMm} mm${mark("sightRadiusMm")}`],
      [say("Şarjör", "Magazine"), `${pistol.capacity}${mark("capacity")}`],
      [say("Mermi", "Load"), `${ammo.weightGr} gr · ${bulletText(ammo.mps)} · G1 ${num(ammo.bc, 3, lang)}${ammo.unverified ? say(" (doğrulanmadı)", " (unverified)") : ""}`],
      ...(sight.dotMoa ? [[say("Nokta", "Dot"), `${num(sight.dotMoa, 2, lang)} MOA = ${num(((sight.dotMoa * Math.PI) / 10800) * 2500, 1, lang)} cm, 25 m`] as [string, string]] : []),
    ];
    const table = document.createElement("table");
    table.append(...rows.map(([a, b]) => {
      const line = document.createElement("tr");
      line.append(text("th", "", a), text("td", "", b));
      return line;
    }));
    const url = sourceUrl(pistol.id);
    const link = Object.assign(document.createElement("a"), { textContent: say("Kaynak", "Source"), target: "_blank", rel: "noreferrer", href: url ?? "#" });
    facts.replaceChildren(table, ...(url ? [link] : []));
    const grip = Object.assign(document.createElement("input"), { type: "range", min: "0", max: "100", value: String(Math.round(p.grip * 100)) });
    grip.addEventListener("input", () => {
      p.grip = Number(grip.value) / 100;
      save();
    });
    const gripRow = el("label", "setting-row");
    gripRow.append(document.createTextNode(say("Kabza sıkılığı", "Grip pressure")), grip);
    const check = (label: string, on: boolean, set: (v: boolean) => void) => {
      const box = Object.assign(document.createElement("input"), { type: "checkbox", checked: on });
      box.addEventListener("change", () => set(box.checked));
      const row = el("label", "setting-row");
      row.append(document.createTextNode(label), box);
      return row;
    };
    kit.replaceChildren(
      text("h2", "", say("Tabanca", "Pistol")),
      choiceRow(say("Model", "Model"), PISTOLS.map((q): [string, string] => [q.id, `${q.name} · ${q.caliber}`]), pistol.id, (id) => {
        pistol = pistolById(id);
        p.pistolId = id;
        ammo = ammoFor(pistol)[0];
        p.ammoId = ammo.id;
        fear = 0.15;
        save();
        paintKit();
        clear();
      }),
      choiceRow(say("Mermi", "Ammunition"), loads.map((a): [string, string] => [a.id, a.name]), ammo.id, (id) => {
        ammo = PISTOL_AMMO.find((a) => a.id === id)!;
        p.ammoId = id;
        save();
        paintKit();
      }),
      choiceRow(say("Nişangâh", "Sights"), PISTOL_SIGHTS.map((s): [string, string] => [s.id, s.dotMoa ? s.name : say("Gez, arpacık", "Iron sights")]), sight.id, (id) => {
        sight = PISTOL_SIGHTS.find((s) => s.id === id)!;
        p.sightId = id;
        playClick();
        save();
        paintKit();
      }),
      ...(sight.dotMoa ? [check(say("Arpacık camda görünsün (co-witness)", "Co-witness with the front sight"), p.coWitness, (v) => {
        p.coWitness = v;
        save();
      })] : []),
      choiceRow(say("Atış eli", "Firing hand"), [["right", say("Sağ", "Right")], ["left", say("Sol", "Left")]], p.hand, (v) => {
        p.hand = v === "left" ? "left" : "right";
        save();
        paintSide();
      }),
      gripRow,
      choiceRow(say("Serbest atış mesafesi", "Free practice distance"), [3, 5, 7, 10, 15, 20, 25, 50].map((m): [string, string] => [String(m), `${m} m`]), String(p.distanceM), (v) => {
        p.distanceM = Number(v);
        save();
        pick(free());
      }),
      check(say("Boş fişek karıştır", "Mix in dummy rounds"), dummies, (v) => (dummies = v)),
      check(say("Kuru tetik", "Dry fire"), dry, (v) => {
        dry = v;
        clear();
      }),
      facts,
    );
  };

  const grid = (items: HTMLElement[]) => {
    const g = el("div", "stage-grid");
    g.append(...items);
    return g;
  };
  const drills = DRILLS.map((d) => {
    const box = el("article", "stage-card");
    const best = p.best[d.id];
    box.append(text("h3", "", d.name[lang]), text("p", "", d.brief[lang]), ...(d.basis ? [text("p", "note", d.basis[lang])] : []), ...(best ? [text("p", "stage-best", `${say("En iyin", "Your best")}: ${best.points} ${say("puan", "points")}${d.parS ? `, ${num(best.timeS, 2, lang)} s` : ""}`)] : []));
    const row = el("div", "row");
    row.append(btn(say("Kur", "Set up"), () => pick(d)));
    box.append(row);
    return box;
  });
  const lessons = PISTOL_LESSONS.map((l, i) => {
    const box = el("article", "stage-card");
    box.append(text("h3", "", `${i + 1}. ${l.title[lang]}${p.lessons.includes(l.id) ? say(" · tamam", " · done") : ""}`), text("p", "", l.body[lang]), text("p", "note", `${say("Hedef", "Goal")}: ${l.goal[lang]}`));
    const row = el("div", "row");
    row.append(btn(say("Dersi aç", "Open lesson"), () => pick(DRILLS.find((d) => d.id === l.drill)!, l)));
    box.append(row);
    return box;
  });
  const freeBtn = btn(say("Serbest atışa dön", "Back to free practice"), () => pick(free()), "quiet");
  status.textContent = say("Nişan al, düğmeyi basılı tut, tetik çubuğu dolsun. Kısa dokunuş tetiği tokatlamaktır.", "Aim, hold the button and let the trigger bar fill. A quick tap is a slapped trigger.");
  const desk = el("div", "pistol-desk");
  const left = el("div", "pistol-line");
  left.append(canvas, bar, status);
  desk.append(left, side);
  page.append(text("h1", "", say("Tabanca", "Pistol")), desk, kit, text("h2", "", say("On ders", "Ten lessons")), grid(lessons), text("h2", "", say("Talimler", "Drills")), grid(drills), freeBtn);
  paintKit();
  clear();
  requestAnimationFrame(frame);
  return page;
}
