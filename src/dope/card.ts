import { impactFromZero } from "../ballistics/solver";
import { clickSizeM } from "../ballistics/units";
import type { RifleProfile } from "../data/schema";
import { loadFromProfile } from "../game/rifle";

export interface DopeRow {
  rangeM: number;
  dropM: number;
  elevClicks: number;
  wind10Clicks: number;
}

/** Corrections from the saved zero, for a card taped to the cap or the wrist. */
export function buildDopeCard(profile: RifleProfile, zeroM: number): DopeRow[] {
  const load = loadFromProfile(profile);
  const sight = profile.sightHeightIn * 0.0254;
  return [50, 100, 200, 300].map((rangeM) => {
    const hit = impactFromZero({ load, sightHeightM: sight, zeroRangeM: zeroM }, rangeM);
    const wind = impactFromZero(
      { load, sightHeightM: sight, zeroRangeM: zeroM, windMps: { x: 0, y: 0, z: -4.5 } },
      rangeM,
    );
    const size = clickSizeM(profile.unit, profile.clickValue, rangeM);
    return {
      rangeM,
      dropM: hit.yM,
      elevClicks: size > 0 ? Math.round(-hit.yM / size) : 0,
      wind10Clicks: size > 0 ? Math.round(-wind.zM / size) : 0,
    };
  });
}

/** Minimal one-page PDF, so the card can be saved and printed. */
export function dopeCardPdf(title: string, lines: string[]): Blob {
  const content = ["BT", "/F1 12 Tf", "50 780 Td", `(${escapePdf(title)}) Tj`, "0 -22 Td"];
  for (const line of lines) {
    content.push(`(${escapePdf(line)}) Tj`, "0 -16 Td");
  }
  content.push("ET");
  const stream = content.join("\n");
  const objs = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let offset = 9;
  const offsets = [0];
  let body = "%PDF-1.4\n";
  for (const obj of objs) {
    offsets.push(offset);
    body += obj;
    offset += obj.length;
  }
  const xref = offsets
    .slice(1)
    .map((n) => `${String(n).padStart(10, "0")} 00000 n \n`)
    .join("");
  body += `xref\n0 6\n0000000000 65535 f \n${xref}trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF`;
  return new Blob([body], { type: "application/pdf" });
}

function escapePdf(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}
