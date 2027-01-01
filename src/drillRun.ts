/** The exercises that talk back after every shot. Keeps where a turret test stands; the rules are in `game/drills.ts`. */
import { dialWords } from "./ballistics/clicks";
import { examPlan, pairRead, pauseScore, readExam, type ExamShot } from "./game/drills";
import { num } from "./game/hitReport";
import { BREATH_S } from "./game/shooter";
import type { Drill } from "./game/training";

type Lang = "tr" | "en";

export interface DrillShot {
  shots: { xM: number; yM: number }[];
  aimM?: { xM: number; yM: number };
  rangeM: number;
  splitS: number;
  /** Phase of the breath when it broke, and whether it was held. */
  breath: number;
  held: boolean;
  up: number;
  right: number;
  scope: { unit: "MOA" | "MRAD"; clickValue: number };
}

export class DrillRun {
  kind: Drill = "free";
  /** The worn example scope is fitted. */
  worn = false;
  says = "";
  private exam: ExamShot[] = [];
  private from = { up: 0, right: 0 };

  start(kind: Drill): void {
    Object.assign(this, { kind, worn: false, says: "", exam: [] });
  }

  opening(lang: Lang): string {
    const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
    switch (this.kind) {
      case "hold": return say("Kule kilitli. Artıyla tut.", "The turret is locked. Hold on the cross.");
      case "dry": return say("Kuru tetik. Artıyı hedefte tut, tetiği yavaş ez.", "Dry fire. Keep the cross on the target and press slowly.");
      case "cold": return say("Soğuk namlu. İlk atış yazılacak, acele etme.", "Cold bore. The first shot is written down, take your time.");
      case "pause": return say("Nefesini ver, duraklamada ateş et.", "Breathe out and fire in the pause.");
      case "double": return say("İki atış. Arada artının dönmesini bekle.", "Two shots. Wait for the cross in between.");
      case "box":
      case "tall": return say("İlk atışı şimdiki ayarla yap.", "Fire the first shot with the turrets as they are.");
      default: return "";
    }
  }

  /** What the coach says about the shot, or null when the exercise has nothing to add. */
  landed(s: DrillShot, lang: Lang): string | null {
    const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
    const shot = s.shots[s.shots.length - 1];
    if (this.kind === "pause") {
      if (s.held) return say("Nefes tutuluydu. Burada tutma, verdikten sonra bekle.", "The breath was held. Do not hold it here; breathe out and wait.");
      const score = pauseScore(s.breath, BREATH_S);
      const when = score >= 70 ? say("Tam duraklamada.", "Right in the pause.") : s.breath > 0.3 && s.breath < 0.82 ? say("Nefes daha bitmemişti.", "You were still breathing out.") : say("Yeni nefes başlamıştı.", "The next breath had begun.");
      return `${say("Zamanlama", "Timing")} ${score}/100. ${when}`;
    }
    if (this.kind === "double") {
      if (s.shots.length % 2) return say("İkinciyi artı geri gelince at.", "Fire the second when the cross is back.");
      const r = pairRead(s.shots[s.shots.length - 2], shot, s.splitS, s.rangeM);
      return say(
        `İki atış arası ${num(r.splitS, 2, lang)} s, delikler ${num(r.apartMoa, 1, lang)} MOA ayrı. ${r.steady ? "Tüfek aynı yere döndü." : "Artı dönmeden ateş ettin, biraz bekle."}`,
        `${num(r.splitS, 2, lang)} s between the shots, holes ${num(r.apartMoa, 1, lang)} MOA apart. ${r.steady ? "The rifle came back to the same place." : "You fired before the cross was back. Wait a little."}`,
      );
    }
    if (this.kind !== "box" && this.kind !== "tall") return null;
    const plan = examPlan(this.kind, s.scope);
    if (!this.exam.length) this.from = { up: s.up, right: s.right };
    const at = { up: s.up - this.from.up, right: s.right - this.from.right };
    const turn = (to: { up: number; right: number }) => dialWords(to.up - at.up, to.right - at.right, lang) ?? say("kuleye dokunma", "leave the turrets");
    const due = plan[this.exam.length];
    if (at.up !== due.up || at.right !== due.right) return (this.says = say(`Bu atış sayılmadı. Önce: ${turn(due)}.`, `That shot does not count. First: ${turn(due)}.`));
    this.exam.push({ xM: shot.xM, yM: shot.yM, aimM: s.aimM, ...at });
    const n = `${this.exam.length}/${plan.length}`;
    if (this.exam.length < plan.length) return (this.says = say(`${n}. Şimdi: ${turn(plan[this.exam.length])}. Aynı yere nişan al.`, `${n}. Now: ${turn(plan[this.exam.length])}. Aim at the same spot.`));
    const r = readExam(this.kind, this.exam, s.scope, s.rangeM);
    this.exam = [];
    const back = r.returnMoa === null ? "" : say(` Son delik ilkinden ${num(r.returnMoa, 1, lang)} MOA uzakta.`, ` The last hole is ${num(r.returnMoa, 1, lang)} MOA from the first.`);
    const share = Math.round(r.track * 100);
    return (this.says = say(
      `Delikler çevirdiğinin yüzde ${share} kadarı yürüdü.${back} ${r.faulty ? "Kule gösterdiği kadar gitmiyor, dürbün bakım ister." : "Fark tüfeğin kendi dağılımı içinde, kule doğru."}`,
      `The holes moved ${share}% of what you dialled.${back} ${r.faulty ? "The turret does not move as far as it says. The scope needs service." : "The difference is within the rifle's own scatter. The turret is true."}`,
    ));
  }
}
