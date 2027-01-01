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
  };
  const note = text("p", "muted", about[host.drill()]);
  const out: HTMLElement[] = [
    choiceRow(say("Çalışma", "Exercise"), [["free", say("Serbest", "Free")], ["dry", say("Kuru tetik", "Dry fire")], ["hold", say("Artıyla tutma", "Holding")], ["cold", say("Soğuk namlu", "Cold bore")]], host.drill(), (v) => {
      host.setDrill(v as Drill);
      note.textContent = about[v as Drill];
    }),
    note,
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
