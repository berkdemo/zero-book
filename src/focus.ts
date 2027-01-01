/** Who has the keyboard: panels keep it while they are open and give it back, and a gamepad walks the same buttons. */
const REACH = "a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])";

const reachable = (box: ParentNode): HTMLElement[] =>
  [...box.querySelectorAll<HTMLElement>(REACH)].filter((n) => !(n as HTMLButtonElement).disabled && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== "hidden");

const openPanel = (): HTMLElement | null => [...document.querySelectorAll<HTMLElement>("[aria-modal=true]")].at(-1) ?? null;

/** Tab goes round inside an open panel. */
export function keepTabInside(): void {
  document.addEventListener("keydown", (e) => {
    const box = openPanel();
    if (e.key !== "Tab" || !box) return;
    const all = reachable(box);
    if (!all.length) return;
    const at = all.indexOf(document.activeElement as HTMLElement);
    const next = at < 0 ? (e.shiftKey ? all.length - 1 : 0) : e.shiftKey && at === 0 ? all.length - 1 : !e.shiftKey && at === all.length - 1 ? 0 : -1;
    if (next < 0) return;
    e.preventDefault();
    all[next].focus();
  });
}

/** A way to find the same control again after the page has been drawn anew. */
export function nameOf(node: Element | null): string | null {
  if (!(node instanceof HTMLElement) || node === document.body) return null;
  return node.id ? `#${node.id}` : node.dataset.act ? `act:${node.dataset.act}` : `${node.tagName}:${(node.getAttribute("aria-label") ?? node.closest("label")?.firstChild?.textContent ?? node.textContent ?? "").trim().slice(0, 60)}`;
}

export function focusNamed(name: string | null, box: ParentNode = document): boolean {
  const found = name && reachable(box).find((n) => nameOf(n) === name);
  if (found) found.focus({ preventScroll: true });
  return Boolean(found);
}

export function focusFirst(box: ParentNode | null): void {
  if (!box) return;
  const all = reachable(box);
  (all.find((n) => !n.classList.contains("sheet-close")) ?? all[0])?.focus({ preventScroll: true });
}

/** One step with the cross of a gamepad: to the nearest control that way. Sliders and lists take left and right themselves. */
export function stepFocus(dx: -1 | 0 | 1, dy: -1 | 0 | 1): void {
  const all = reachable(openPanel() ?? document.querySelector("#app") ?? document);
  const now = document.activeElement as HTMLElement | null;
  if (!now || !all.includes(now)) return all[0]?.focus();
  if (dx && now instanceof HTMLInputElement && now.type === "range") {
    if (dx > 0) now.stepUp();
    else now.stepDown();
    now.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  if (dx && now instanceof HTMLSelectElement) {
    const next = Math.min(now.length - 1, Math.max(0, now.selectedIndex + dx));
    if (next === now.selectedIndex) return;
    now.selectedIndex = next;
    now.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  const mid = (n: HTMLElement) => {
    const r = n.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
  };
  const a = mid(now);
  let best: HTMLElement | null = null;
  let least = Infinity;
  for (const n of all) {
    if (n === now) continue;
    const b = mid(n);
    const along = dx ? (b.x - a.x) * dx : (b.y - a.y) * dy;
    if (along < 4 || (dy && (dy > 0 ? b.r.top < a.r.bottom - 6 : b.r.bottom > a.r.top + 6))) continue;
    // Straight ahead counts from edge to edge, so a wide button above a narrow one is still "above".
    const across = dx ? Math.max(0, b.r.top - a.r.bottom, a.r.top - b.r.bottom) : Math.max(0, b.r.left - a.r.right, a.r.left - b.r.right);
    const far = along + across * 3;
    if (far < least) [least, best] = [far, n];
  }
  best?.focus();
  best?.scrollIntoView({ block: "nearest" });
}

/** What the player has in hand, for the names on the buttons. */
export type PadKind = "xbox" | "playstation";
export const padKind = (id: string): PadKind => (!/xbox|xinput/i.test(id) && /054c|dualsense|dualshock|playstation|wireless controller/i.test(id) ? "playstation" : "xbox");
const PAD: Partial<Record<string, [string, string]>> = {
  fire: ["RT", "R2"], scope: ["LT", "L2"], breath: ["X", "□"], reload: ["B", "○"], newGroup: ["View", "Create"],
  elevUp: ["↑", "↑"], elevDown: ["↓", "↓"], windLeft: ["←", "←"], windRight: ["→", "→"], cantLeft: ["LB", "L1"], cantRight: ["RB", "R1"],
};
export const PAD_EXTRA: [tr: string, en: string, xbox: string, ps: string][] = [
  ["Nişan", "Aim", "LS / RS", "L / R"],
  ["Yakınlaştır, uzaklaştır", "Zoom in, out", "Y / A", "△ / ✕"],
  ["Duraklat", "Pause", "Menu", "Options"],
  ["Menüde seç, geri dön", "In menus: pick, go back", "A / B", "✕ / ○"],
];
export const padName = (action: string, kind: PadKind): string | null => PAD[action]?.[kind === "xbox" ? 0 : 1] ?? null;

const told = Object.assign(document.createElement("div"), { className: "spoken" });
told.setAttribute("aria-live", "polite");
told.setAttribute("aria-atomic", "true");
/** One sentence for a screen reader. The same words twice are still read twice. */
export function speak(words: string): void {
  if (!told.isConnected) document.body.append(told);
  told.textContent = "";
  requestAnimationFrame(() => (told.textContent = words));
}
