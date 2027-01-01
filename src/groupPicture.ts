import type { groupInks } from "./game/access";
import type { GroupLog } from "./game/growth";

/** The holes as they sat around the aim. The ring is 1 MOA across, or 5 where the group is wide. Open rings are the group before. */
export function picture(g: GroupLog, label: string, inks: ReturnType<typeof groupInks>, before?: GroupLog): SVGElement | null {
  if (!g.holes?.length) return null;
  const moaCm = Math.tan(Math.PI / 10800) * g.rangeM * 100;
  const old = before?.holes ?? [];
  const reach = Math.max(moaCm, ...[...g.holes, ...old].map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) * 1.25;
  const NS = "http://www.w3.org/2000/svg";
  const make = (tag: string, a: Record<string, string | number>) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(a)) n.setAttribute(k, String(v));
    return n;
  };
  const svg = make("svg", { viewBox: "-50 -50 100 100", class: "group-picture", role: "img", "aria-label": label }) as SVGElement;
  const s = 50 / reach;
  svg.append(make("line", { x1: -50, x2: 50, y1: 0, y2: 0 }), make("line", { y1: -50, y2: 50, x1: 0, x2: 0 }), make("circle", { r: (moaCm / 2) * (reach > moaCm * 4 ? 5 : 1) * s, class: "ring" }));
  for (const [x, y] of old) svg.append(make("circle", { cx: x * s, cy: -y * s, r: 2.6, fill: "none", stroke: inks.before, "stroke-width": 1.2 }));
  for (const [x, y] of g.holes) svg.append(make("circle", { cx: x * s, cy: -y * s, r: 3, fill: inks.now }));
  return svg;
}
