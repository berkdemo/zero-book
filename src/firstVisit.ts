/** After the first shots: what the player already knows, and in a build for everybody which rifle to start with. Each can be waved away. */
import { AMMO_CATALOG } from "./data/defaults";
import { defaultLoadout, GEAR, type GearLoadout } from "./data/gear";
import { btn, el, text } from "./dom";

type Skill = "beginner" | "mid" | "senior";
type Word = (tr: string, en: string) => string;

/** Three ordinary kits with nothing on the muzzle. */
export const STARTERS: { rifleId: string; ammoId: string; tr: string; en: string }[] = [
  { rifleId: "cz-457-mtr", ammoId: "cci-22-sv", tr: ".22 LR sürgülü, hafif ve sakin", en: ".22 LR bolt, light and calm" },
  { rifleId: "ruger-ar556", ammoId: "federal-ae223", tr: ".223 yarı otomatik", en: ".223 semi-automatic" },
  { rifleId: "tikka-t3x-308", ammoId: "federal-gm308m-168", tr: ".308 sürgülü, uzak mesafe", en: ".308 bolt, for distance" },
];

export function starterKit(rifleId: string): GearLoadout {
  const s = STARTERS.find((k) => k.rifleId === rifleId) ?? STARTERS[1];
  const rifle = GEAR.rifles.find((r) => r.id === s.rifleId)!;
  const ammo = AMMO_CATALOG.find((a) => a.id === s.ammoId)!;
  if (ammo.caliber !== rifle.caliber) throw new Error(`${s.ammoId} is not for ${s.rifleId}`);
  return { ...defaultLoadout(), rifleId: s.rifleId, ammoId: s.ammoId, suppressorId: null, baffleCount: 0 };
}

/** One question over the range with its keys: the mouse may still be steering the rifle. */
function ask(question: string, answers: [string, () => void][], skip: string, then: () => void = () => {}): void {
  document.querySelector(".ask-bar")?.remove();
  const bar = el("div", "ask-bar");
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", question);
  const shut = () => {
    bar.remove();
    window.removeEventListener("keydown", key, true);
    window.removeEventListener("hashchange", shut);
  };
  const all: [string, () => void][] = [...answers, [skip, then]];
  const take = (i: number) => {
    shut();
    all[i][1]();
  };
  const key = (e: KeyboardEvent) => {
    const i = e.code === "Digit0" ? all.length - 1 : Number(/^Digit([1-9])$/.exec(e.code)?.[1] ?? 0) - 1;
    // Behind an open panel the question waits.
    if (getComputedStyle(bar).visibility === "hidden" || i < 0 || i >= all.length || (e.target as HTMLElement).matches?.("input, select, textarea")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    take(i);
  };
  const row = el("div", "row");
  all.forEach(([words], i) => row.append(btn(`${i === all.length - 1 ? 0 : i + 1} · ${words}`, () => take(i), "quiet")));
  bar.append(text("p", "", question), row);
  window.addEventListener("keydown", key, true);
  window.addEventListener("hashchange", shut);
  document.body.append(bar);
}

/** The question from a gamepad: left and right choose, A takes, B skips. True while it is up and uses these buttons. */
export function askByPad(fresh: (i: number) => boolean): boolean {
  const all = [...document.querySelectorAll<HTMLButtonElement>(".ask-bar button")];
  if (!all.length) return false;
  const at = all.indexOf(document.activeElement as HTMLButtonElement);
  const step = Number(fresh(15)) - Number(fresh(14));
  if (at < 0) all[0].focus();
  else if (step) all[(at + step + all.length) % all.length].focus();
  else if (fresh(0)) all[at].click();
  else if (fresh(1)) all[all.length - 1].click();
  return true;
}
export const ASK_BUTTONS = [0, 1, 14, 15];

export function afterFirstShots(o: { word: Word; public: boolean; level: (s: Skill) => void; take: (kit: GearLoadout) => void }): void {
  const { word } = o;
  const kit = () => {
    if (!o.public) return;
    ask(word("Hangi tüfekle başlayalım?", "Which rifle shall we start with?"), STARTERS.map((s) => [word(s.tr, s.en), () => o.take(starterKit(s.rifleId))]), word("Böyle kalsın", "Leave it"));
  };
  const say = (s: Skill) => () => {
    o.level(s);
    kit();
  };
  ask(word("Daha önce atış yaptın mı?", "Have you shot before?"), [[word("Hayır", "No"), say("beginner")], [word("Biraz", "A little"), say("mid")], [word("Çok", "A lot"), say("senior")]], word("Geç", "Skip"), kit);
}
