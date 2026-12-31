import { loc } from "./i18n/locale";

/** The few page pieces every screen builds with. */
export function el(tag: string, className: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

export function btn(label: string, onClick: () => void, kind = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `btn ${kind}`.trim();
  b.textContent = loc(label);
  b.addEventListener("click", onClick);
  return b;
}

export function labeled(label: string, control: HTMLElement): HTMLElement {
  const lab = el("label", "field");
  lab.append(document.createTextNode(loc(label)), control);
  return lab;
}

export function text(tag: string, className: string, content: string): HTMLElement {
  return Object.assign(el(tag, className), { textContent: loc(content) });
}

export function choiceRow(label: string, options: [string, string][], value: string, change: (value: string) => void): HTMLElement {
  const row = el("label", "setting-row");
  const select = document.createElement("select");
  for (const [id, name] of options) select.add(new Option(loc(name), id, false, id === value));
  select.addEventListener("change", () => change(select.value));
  row.append(document.createTextNode(loc(label)), select);
  return row;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
