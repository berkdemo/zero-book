/** Putting the scope on, under the model of the rifle: rings, eye, plumb line. The model follows, and the small picture shows what the eye gets. */
import { btn, el, text } from "./dom";
import { EYE_MM, faultsOf, pictureShare, seatOf, sideways, tubeOf, type Fault, type Pose } from "./game/mounting";
import { num } from "./game/hitReport";
import { paintNamed } from "./render/reticleArt";

export interface MountHost {
  lang: "tr" | "en";
  scope: { name: string; magMax: number };
  reticle: string;
  /** Moves the scope on the model. */
  pose: (p: Pose | null) => void;
  /** The rings are tight. */
  done: () => void;
}

const RADIUS = 104;

export function mountDesk(host: MountHost): HTMLElement {
  const { lang } = host;
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const tube = tubeOf(host.scope.magMax);
  const seat = seatOf(tube);
  // It starts as a scope laid on the rail in a hurry.
  const lean = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.round(Math.random() * 6) / 2);
  const p: Pose = { front: Math.round(tube.front[1] - 4), back: Math.round(seat.back), eye: 55 + Math.round(Math.random() * 15), roll: lean };

  const card = el("section", "card mount-desk");
  card.append(text("h2", "", say("Dürbünü tak", "Mount the scope")), text("p", "muted", host.scope.name));
  const view = document.createElement("canvas");
  view.className = "mount-view";
  view.setAttribute("role", "img");
  const side = el("div", "mount-set");
  const told = el("ul", "mount-told");
  told.setAttribute("role", "status");

  const paint = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const [w, h] = [240, 264];
    Object.assign(view, { width: w * dpr, height: h * dpr });
    const g = view.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [cx, cy] = [w / 2, 112];
    g.save();
    g.beginPath();
    g.arc(cx, cy, RADIUS, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = "#c3ceca";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#8c9a6c";
    g.fillRect(0, cy + 52, w, h);
    // The string with a weight hangs a little beside the cross, so both can be seen.
    g.strokeStyle = "#b4432a";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx + 18, 0);
    g.lineTo(cx + 18, cy + 60);
    g.stroke();
    g.fillStyle = "#55524a";
    g.beginPath();
    g.moveTo(cx + 12, cy + 58);
    g.lineTo(cx + 24, cy + 58);
    g.lineTo(cx + 18, cy + 76);
    g.fill();
    paintNamed(g, cx, cy, RADIUS, host.reticle, p.roll);
    const share = pictureShare(p.eye);
    if (share < 1) {
      const open = RADIUS * share;
      const ring = g.createRadialGradient(cx, cy, open * 0.82, cx, cy, open);
      ring.addColorStop(0, "rgba(6, 6, 5, 0)");
      ring.addColorStop(1, "#060605");
      g.fillStyle = ring;
      g.fillRect(0, 0, w, h);
    }
    g.restore();
    g.strokeStyle = "#0c0c0b";
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, RADIUS + 2, 0, Math.PI * 2);
    g.stroke();
    // A bubble on the tube leans with it.
    g.fillStyle = "#b9c94a";
    g.fillRect(cx - 46, 238, 92, 16);
    g.fillStyle = "#eef3c2";
    g.beginPath();
    g.ellipse(cx - Math.max(-36, Math.min(36, p.roll * 9)), 246, 10, 6.5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#26280f";
    for (const x of [-13, 12]) g.fillRect(cx + x, 238, 1.5, 16);
    view.setAttribute("aria-label", say(`Dürbünden görünen: görüntünün %${Math.round(share * 100)} açık, artı ${num(Math.abs(p.roll), 1, lang)} derece yatık.`, `Through the scope: ${Math.round(share * 100)}% of the picture open, the cross leans ${num(Math.abs(p.roll), 1, lang)} degrees.`));
  };
  const turned = () => {
    host.pose(p);
    told.replaceChildren();
    paint();
  };
  const set = (label: string, name: keyof Pose, min: number, max: number, step: number, show: (v: number) => string) => {
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: String(min), max: String(max), step: String(step), value: String(p[name]), name });
    const read = document.createElement("output");
    const tell = () => (read.textContent = show(p[name]));
    input.addEventListener("input", () => {
      p[name] = Number(input.value);
      tell();
      turned();
    });
    tell();
    const line = el("label", "slider");
    line.append(text("span", "", label), input, read);
    side.append(line);
  };
  const mm = (v: number) => `${Math.round(v)} mm`;
  const low = Math.ceil(tube.front[0] - 6), high = Math.floor(tube.back[1] + 6);
  set(say("Ön halka", "Front ring"), "front", low, Math.round(tube.long * 0.47), 1, mm);
  set(say("Arka halka", "Rear ring"), "back", Math.round(tube.long * 0.52), high, 1, mm);
  set(say("Göz ile mercek arası", "Eye to lens"), "eye", 40, 150, 1, mm);
  set(say("Artının yatıklığı", "Lean of the cross"), "roll", -6, 6, 0.5, (v) => `${num(v, 1, lang)}°`);

  const WHAT: Record<Fault, () => string> = {
    front: () => say("Ön halka kuleye ya da merceğin genişlediği yere dayanıyor. Düz boruya al.", "The front ring touches the turrets or the widening of the lens. Move it onto the straight tube."),
    back: () => say("Arka halka kuleye ya da göz parçasına dayanıyor. Düz boruya al.", "The rear ring touches the turrets or the eyepiece. Move it onto the straight tube."),
    apart: () => say("Halkalar çok yakın. Aralarını aç, boru daha sıkı durur.", "The rings are too close. Spread them, the tube sits firmer."),
    close: () => say("Gözün merceğe çok yakın. Kenarlar kararır, geri tepmede dürbün kaşına vurur. Dürbünü ileri al.", "Your eye is too close. The edges go black, and the recoil brings the scope to your brow. Move the scope forward."),
    far: () => say("Gözün uzakta kaldı, görüntü daralıyor. Dürbünü geri al.", "Your eye is too far back and the picture shrinks. Move the scope to the rear."),
    lean: () => say(`Artı yatık. Kuleyi 10 MOA yukarı çevirirsen atış ${num(Math.abs(sideways(10, p.roll)), 1, lang)} MOA yana da kayar. Dikey çizgiyi ipe uydur.`, `The cross leans. Dial 10 MOA up and the shot also goes ${num(Math.abs(sideways(10, p.roll)), 1, lang)} MOA to the side. Line the upright up with the string.`),
  };
  const tight = btn(say("Vidaları sık", "Tighten the screws"), () => {
    const faults = faultsOf(p, tube);
    told.replaceChildren(...(faults.length ? faults.map((f) => text("li", "", WHAT[f]())) : [text("li", "good", say("Dürbün düzgün oturdu. Eski sıfırın kayıtlı duruyor ama artık doğrulanmış sayılmaz: 25 m'de bir grup at.", "The scope sits right. Your old zero is kept, but it no longer counts as confirmed: shoot a group at 25 m."))]));
    if (!faults.length) host.done();
  });
  side.append(tight, told);
  const body = el("div", "mount-body");
  body.append(view, side);
  card.append(body, text("p", "muted", say(`Göz mesafesi burada yaklaşık ${EYE_MM / 10} cm alındı. Gerçek değeri dürbününün kitapçığı söyler.`, `Eye relief is taken as about ${EYE_MM / 10} cm here. The booklet of your scope has the real figure.`)));
  turned();
  return card;
}
