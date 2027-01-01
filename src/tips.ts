/** Small words beside a control: after 400 ms under the mouse, at once under the keyboard. They never cover the control itself. */
import { el } from "./dom";

export const TIP_MS = 400;

/** Above the control when there is room, else below it, and always inside the window. */
export function tipSpot(at: { left: number; right: number; top: number; bottom: number }, tip: { w: number; h: number }, win: { w: number; h: number }): { left: number; top: number } {
  const left = Math.max(8, Math.min(win.w - tip.w - 8, (at.left + at.right) / 2 - tip.w / 2));
  const above = at.top - tip.h - 8;
  return { left, top: above >= 8 ? above : Math.min(win.h - tip.h - 8, at.bottom + 8) };
}

let box: HTMLElement | null = null;
let over: Element | null = null;
let timer = 0;

/** The browser's own tip would come later and on top of ours, so the words move to `data-tip`. */
function wordsOf(node: Element): string {
  const own = node.getAttribute("title");
  if (own) {
    node.setAttribute("data-tip", own);
    node.removeAttribute("title");
    if (!node.textContent?.trim() && !node.hasAttribute("aria-label")) node.setAttribute("aria-label", own);
  }
  return node.getAttribute("data-tip") ?? "";
}

function hide(): void {
  window.clearTimeout(timer);
  over = null;
  box?.remove();
}

function show(node: Element): void {
  const words = wordsOf(node);
  if (!words || !node.isConnected) return;
  box ??= el("div", "tip");
  box.setAttribute("role", "tooltip");
  box.textContent = words;
  document.body.append(box);
  const at = tipSpot(node.getBoundingClientRect(), { w: box.offsetWidth, h: box.offsetHeight }, { w: innerWidth, h: innerHeight });
  box.style.left = `${at.left}px`;
  box.style.top = `${at.top}px`;
}

export function watchTips(): void {
  const find = (e: Event) => (e.target instanceof Element ? e.target.closest("[title], [data-tip]") : null);
  document.addEventListener("pointerover", (e) => {
    const node = find(e);
    if (node === over) return;
    hide();
    if (!node || e.pointerType === "touch") return;
    wordsOf(node);
    over = node;
    timer = window.setTimeout(() => over === node && show(node), TIP_MS);
  });
  document.addEventListener("focusin", (e) => {
    const node = find(e);
    hide();
    if (node?.matches(":focus-visible")) show((over = node));
  });
  for (const name of ["focusout", "pointerdown", "keydown", "scroll", "hashchange"]) window.addEventListener(name, hide, true);
}
