/** Words of the trade inside running text: point, focus or click and the meaning opens. Escape closes it. */
import { GLOSSARY } from "./data/glossary";
import { el, text } from "./dom";

type Lang = "tr" | "en";
const CUT = /[.*+?^${}()|[\]\\]/g;

/** Every way a term is written in the text, with its entry. The longer one is tried first. */
export function termPattern(lang: Lang): { find: RegExp; entry: (word: string) => (typeof GLOSSARY)[number] } {
  const all = GLOSSARY.flatMap((g) => (g.spelled?.[lang] ?? []).map((s): [string, (typeof GLOSSARY)[number]] => [s, g]));
  const byWord = new Map(all.map(([s, g]) => [s.toLocaleLowerCase(lang), g]));
  const words = all.map(([s]) => s).sort((a, b) => b.length - a.length).map((s) => s.replace(CUT, "\\$&"));
  return { find: new RegExp(`(?<![\\p{L}\\d])(${words.join("|")})(?![\\p{L}\\d])`, "giu"), entry: (w) => byWord.get(w.toLocaleLowerCase(lang))! };
}

let open: { tip: HTMLElement; from: HTMLElement } | null = null;
function shut(): void {
  if (!open) return;
  open.from.setAttribute("aria-expanded", "false");
  open.from.removeAttribute("aria-describedby");
  open.tip.remove();
  open = null;
}

function show(from: HTMLElement, meaning: string): void {
  if (open?.from === from) return;
  shut();
  const tip = text("span", "term-tip", meaning);
  tip.id = "term-tip";
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);
  const at = from.getBoundingClientRect();
  const wide = tip.offsetWidth;
  tip.style.left = `${Math.max(8, Math.min(innerWidth - wide - 8, at.left))}px`;
  const above = at.top - tip.offsetHeight - 8;
  tip.style.top = `${above > 8 ? above : at.bottom + 8}px`;
  from.setAttribute("aria-expanded", "true");
  from.setAttribute("aria-describedby", tip.id);
  open = { tip, from };
}

if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !open) return;
    const { from } = open;
    shut();
    from.focus();
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);
  window.addEventListener("hashchange", shut);
  document.addEventListener("scroll", shut, { capture: true, passive: true });
}

/** Marks the first mention of each term in the text and tables under `root`. */
export function markTerms(root: HTMLElement, lang: Lang): void {
  const { find, entry } = termPattern(lang);
  const had = new Set<string>();
  for (const p of root.querySelectorAll("p, li, th, td, dt, h3")) {
    if (p.closest(".glossary, button, a, summary, label, .awards")) continue;
    for (const node of [...p.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const words = node.textContent ?? "";
      const parts: (string | Node)[] = [];
      let last = 0;
      for (const m of words.matchAll(find)) {
        const g = entry(m[0]);
        if (!g || had.has(g.term)) continue;
        had.add(g.term);
        const b = el("button", "term");
        b.setAttribute("type", "button");
        b.setAttribute("aria-expanded", "false");
        b.textContent = m[0];
        b.addEventListener("focus", () => show(b, g[lang]));
        b.addEventListener("click", () => show(b, g[lang]));
        b.addEventListener("pointerenter", () => show(b, g[lang]));
        b.addEventListener("pointerleave", () => document.activeElement !== b && shut());
        b.addEventListener("blur", shut);
        parts.push(words.slice(last, m.index), b);
        last = m.index! + m[0].length;
      }
      if (parts.length) (node as ChildNode).replaceWith(...parts, words.slice(last));
    }
  }
}
