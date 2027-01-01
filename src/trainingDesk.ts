/** The training sheet on the range: how to shoot, the same group again, cold barrels and saved lanes. */
import { btn, choiceRow, el, text } from "./dom";
import { num } from "./game/hitReport";
import type { Drill, Setup } from "./game/training";

export interface TrainingHost {
  lang: () => "tr" | "en";
  drill: () => Drill;
  setDrill: (d: Drill) => void;
  repeat: (() => void) | null;
  clear: () => void;
  toZero: () => void;
  /** The worn example scope, for the two turret tests. */
  worn: { on: boolean; set: (on: boolean) => void };
  /** How the exercise under way stands. */
  state: () => string;
  cold: { shots: number; xMoa: number; yMoa: number } | null;
  setups: () => Setup[];
  save: (name: string) => void;
  load: (s: Setup) => void;
  remove: (s: Setup) => void;
  placeName: (s: Setup) => string;
}

export function trainingSheet(host: TrainingHost): HTMLElement[] {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const about: Record<Drill, string> = {
    free: say("Mermi bitmez, süre ve puan yok.", "Endless rounds, no clock, no score."),
    dry: say("Boş tüfek. Tetik düşer, mermi çıkmaz. Artının ne kadar kıpırdadığı yazılır.", "Empty rifle. The trigger breaks, nothing leaves. You read how far the cross moved."),
    hold: say("Kule kilitli. Düşüşü ve rüzgârı artıyla karşıla.", "The turret is locked. Hold for drop and wind on the cross."),
    cold: say("Günün yalnız ilk atışı yazılır. Namlu soğuk başlar.", "Only the first shot of the day is written down. The barrel starts cold."),
    pause: say("Nefesi tutma. Verdikten sonraki doğal duraklamada ateş et, zamanlaman puanlanır.", "Do not hold your breath. Fire in the natural pause after you breathe out; the timing is scored."),
    double: say("İki atış arka arkaya. Sekmeden sonra artının dönmesini bekle, ikinciyi o zaman bırak.", "Two shots in a row. Let the cross come back from the recoil before the second."),
    box: say("Kare çiz: ateş et, söylenen kadar çevir, hep aynı yere nişan al. Son atış ilkinin yanına düşmeli.", "Draw a square: fire, dial what you are told, always aim at the same spot. The last shot belongs beside the first."),
    tall: say("Hep alta nişan al, yukarı çevirerek dört atış yap. Delikler çevirdiğin kadar yükselmeli.", "Aim low every time and fire four shots, dialling up. The holes should climb as far as you dialled."),
  };
  const note = text("p", "muted", about[host.drill()]);
  const stand = text("p", "", host.state());
  const worn = choiceRow(say("Dürbün", "Scope"), [["", say("kendi dürbünün", "your own")], ["1", say("aşınmış örnek dürbün", "a worn example")]], host.worn.on ? "1" : "", (v) => host.worn.set(Boolean(v)));
  worn.hidden = host.drill() !== "box" && host.drill() !== "tall";
  const out: HTMLElement[] = [
    choiceRow(say("Çalışma", "Exercise"), [["free", say("Serbest", "Free")], ["dry", say("Kuru tetik", "Dry fire")], ["hold", say("Artıyla tutma", "Holding")], ["cold", say("Soğuk namlu", "Cold bore")], ["pause", say("Nefes arası", "Breath pause")], ["double", say("Çift atış", "Second shot")], ["box", say("Kare testi", "Box test")], ["tall", say("Uzun hedef", "Tall target")]], host.drill(), (v) => {
      host.setDrill(v as Drill);
      note.textContent = about[v as Drill];
      worn.hidden = v !== "box" && v !== "tall";
      stand.textContent = host.state();
    }),
    note,
    stand,
    worn,
  ];
  if (host.cold) {
    const { shots, xMoa, yMoa } = host.cold;
    const side = (v: number, plus: string, minus: string) => `${num(v, 1, lang)} MOA ${v >= 0 ? plus : minus}`;
    out.push(text("p", "", say(`${shots} soğuk atışın ortası: ${side(yMoa, "üstte", "altta")}, ${side(xMoa, "sağda", "solda")}.`, `Middle of ${shots} cold shot${shots > 1 ? "s" : ""}: ${side(yMoa, "high", "low")}, ${side(xMoa, "right", "left")}.`)));
  }
  const acts = el("div", "row");
  const repeat = btn(say("Aynı koşullarda yeniden", "Same group again"), () => host.repeat?.(), "quiet");
  repeat.disabled = !host.repeat;
  acts.append(repeat, btn(say("Yalnız kâğıdı değiştir", "Fresh paper only"), host.clear, "quiet"), btn(say("Kuleyi sıfıra al", "Turrets to zero"), host.toZero, "quiet"));
  out.push(acts, text("h3", "", say("Kayıtlı düzenler", "Saved lanes")));

  const list = el("ul", "training-setups");
  const paint = () =>
    list.replaceChildren(
      ...host.setups().map((s) => {
        const row = el("li", "row");
        row.append(btn(`${s.name} · ${host.placeName(s)}`, () => host.load(s), "quiet"), btn(say("Sil", "Delete"), () => {
          host.remove(s);
          paint();
        }, "quiet"));
        return row;
      }),
    );
  paint();
  const form = el("form", "row") as HTMLFormElement;
  const name = Object.assign(document.createElement("input"), { maxLength: 40, required: true, placeholder: say("Ad, örneğin “200 yatarak”", "Name, such as “200 prone”") });
  name.setAttribute("aria-label", say("Düzenin adı", "Name of the lane"));
  const send = btn(say("Bu düzeni kaydet", "Save this lane"), () => undefined);
  send.type = "submit";
  form.append(name, send);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!name.value.trim()) return;
    host.save(name.value);
    name.value = "";
    paint();
  });
  out.push(list, form);
  return out;
}
