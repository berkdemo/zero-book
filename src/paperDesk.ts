/** A real paper beside the simulator: photo, four marks, holes, clicks for the player's own scope. */
import { btn, choiceRow, el, text } from "./dom";
import type { SavedState } from "./data/schema";
import { AMMO_CATALOG } from "./data/defaults";
import { TARGETS } from "./data/targets";
import { extremeSpreadM, groupCentre } from "./game/dispersion";
import { clicksToCentre } from "./game/flight";
import { length, num } from "./game/hitReport";
import { findHoles, homography, project, ringPoints, sheetCorners, type Pt } from "./import/paperScan";

export interface PaperHost {
  state: SavedState;
  lang: () => "tr" | "en";
  persist: () => void;
}

const LONG_SIDE = 1600;
const moaOf = (m: number, rangeM: number) => (Math.atan2(m, rangeM) * 10800) / Math.PI;

export function paperPage(host: PaperHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const tr = lang === "tr";
  const page = el("main", "page");
  const papers = TARGETS.filter((p) => p.kind === "paper");
  let paper = papers.find((p) => p.id === "mishen4")!;
  let ring = 8;
  let rangeM = Math.round(state.zeroDistanceM ?? 100);
  let picture: HTMLCanvasElement | null = null;
  let marks: Pt[] = [];
  let holes: Pt[] = [];
  let held: number | null = null;

  const canvas = Object.assign(document.createElement("canvas"), { className: "paper-photo" });
  canvas.setAttribute("aria-label", tr ? "Hedef fotoğrafı" : "Target photo");
  const result = el("section", "card");
  const status = text("p", "note", "");
  status.setAttribute("role", "status");
  const log = el("section", "card");
  const world = () => (ring ? ringPoints(paper.rings.find((r) => r.value === ring)!.diameterM) : sheetCorners(paper.widthM, paper.heightM));
  const reach = () => (ring ? paper.rings.find((r) => r.value === ring)!.diameterM * 0.6 : Math.min(paper.widthM, paper.heightM) / 2);
  const bulletM = () => (AMMO_CATALOG.find((a) => a.id === state.profile.ammoId)?.diameterIn ?? 0.224) * 0.0254;

  const draw = () => {
    if (!picture) return;
    canvas.width = picture.width;
    canvas.height = picture.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(picture, 0, 0);
    const k = picture.width / Math.max(1, canvas.clientWidth || 700);
    const toPhoto = homography(world(), marks);
    if (toPhoto) {
      const trace = (pts: Pt[]) => {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const q = project(toPhoto, p);
          if (i) ctx.lineTo(q.x, q.y);
          else ctx.moveTo(q.x, q.y);
        });
        ctx.closePath();
        ctx.stroke();
      };
      ctx.strokeStyle = "#ffb02e";
      ctx.lineWidth = 2 * k;
      const d = ring ? paper.rings.find((r) => r.value === ring)!.diameterM / 2 : 0;
      trace(ring ? Array.from({ length: 48 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 24) * d, y: Math.sin((i * Math.PI) / 24) * d })) : world());
      ctx.font = `700 ${13 * k}px "Source Sans 3", sans-serif`;
      holes.forEach((h, i) => {
        const q = project(toPhoto, h);
        ctx.strokeStyle = "#ff3d2e";
        ctx.beginPath();
        ctx.arc(q.x, q.y, 9 * k, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#000";
        ctx.strokeText(String(i + 1), q.x + 10 * k, q.y - 6 * k);
        ctx.fillText(String(i + 1), q.x + 10 * k, q.y - 6 * k);
        ctx.lineWidth = 2 * k;
      });
      if (holes.length > 1) {
        const c = groupCentre(holes.map((h) => ({ xM: h.x, yM: h.y })));
        const q = project(toPhoto, { x: c.xM, y: c.yM });
        ctx.strokeStyle = "#ffb02e";
        ctx.beginPath();
        ctx.moveTo(q.x - 12 * k, q.y);
        ctx.lineTo(q.x + 12 * k, q.y);
        ctx.moveTo(q.x, q.y - 12 * k);
        ctx.lineTo(q.x, q.y + 12 * k);
        ctx.stroke();
      }
    }
    marks.forEach((m) => {
      ctx.fillStyle = "rgba(255, 176, 46, 0.35)";
      ctx.strokeStyle = "#ffb02e";
      ctx.beginPath();
      ctx.arc(m.x, m.y, 13 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  };

  const paintLog = () => {
    log.replaceChildren(text("h2", "", tr ? "Gerçek ve simülatör yan yana" : "Real beside simulator"));
    if (!state.realGroups.length) {
      log.append(text("p", "muted", tr ? "Kaydettiğin kâğıtlar burada birikir." : "Papers you save collect here."));
      return;
    }
    const table = document.createElement("table");
    const row = (tag: "th" | "td", cells: string[]) => {
      const line = document.createElement("tr");
      line.append(...cells.map((c) => text(tag, "", c)));
      return line;
    };
    table.append(row("th", tr ? ["Tarih", "Mesafe", "Atış", "Grup", "Merkez kayması", ""] : ["Date", "Distance", "Shots", "Group", "Centre offset", ""]));
    for (const g of [...state.realGroups].reverse()) {
      const line = row("td", [g.date, `${g.rangeM} m`, String(g.shots), `${length(g.spreadM, state.units, lang)} · ${num(moaOf(g.spreadM, g.rangeM), 1, lang)} MOA`, `${num(moaOf(Math.hypot(g.xM, g.yM), g.rangeM), 1, lang)} MOA`]);
      const cell = document.createElement("td");
      cell.append(btn(tr ? "Sil" : "Delete", () => {
        state.realGroups = state.realGroups.filter((o) => o !== g);
        host.persist();
        paintLog();
      }, "quiet"));
      line.append(cell);
      table.append(line);
    }
    const wrap = el("div", "table-wrap");
    wrap.append(table);
    log.append(wrap);
    const best = state.bestGroup;
    const real = Math.min(...state.realGroups.map((g) => moaOf(g.spreadM, g.rangeM)));
    if (best) {
      const sim = moaOf(best.spreadM, best.distanceM);
      log.append(text("p", "", tr ? `En iyi gerçek grubun ${num(real, 1, lang)} MOA, simülatördeki ${num(sim, 1, lang)} MOA.` : `Your best real group is ${num(real, 1, lang)} MOA, the one in the simulator ${num(sim, 1, lang)} MOA.`));
    }
  };

  const paintResult = () => {
    result.hidden = !picture;
    result.replaceChildren(text("h2", "", tr ? "Grup" : "Group"));
    if (holes.length < 2) {
      result.append(text("p", "muted", tr ? "En az iki delik işaretle." : "Mark at least two holes."));
      return;
    }
    const shots = holes.map((h) => ({ xM: h.x, yM: h.y }));
    const spread = extremeSpreadM(shots);
    const c = groupCentre(shots);
    const { unit, clickValue } = state.profile;
    const turn = clicksToCentre(c, unit, clickValue, rangeM);
    const side = (n: number, plus: string, minus: string) => (n ? `${Math.abs(n)} ${tr ? "tık" : "clicks"} ${n > 0 ? plus : minus}` : tr ? "0 tık" : "0 clicks");
    const way = `${length(Math.abs(c.yM), state.units, lang)} ${c.yM > 0 ? (tr ? "yukarıda" : "high") : tr ? "aşağıda" : "low"}, ${length(Math.abs(c.xM), state.units, lang)} ${c.xM > 0 ? (tr ? "sağda" : "right") : tr ? "solda" : "left"}`;
    result.append(
      text("p", "", `${holes.length} ${tr ? "delik" : "holes"} · ${length(spread, state.units, lang)} · ${num(moaOf(spread, rangeM), 1, lang)} MOA`),
      text("p", "", `${tr ? "Grubun merkezi" : "Centre of the group"}: ${way}`),
      text("p", "paper-turn", `${side(turn.up, tr ? "YUKARI" : "UP", tr ? "AŞAĞI" : "DOWN")} · ${side(turn.right, tr ? "SAĞ" : "RIGHT", tr ? "SOL" : "LEFT")}`),
      text("p", "note", `${state.profile.name} · ${num(clickValue, unit === "MRAD" ? 1 : 3, lang).replace(/([.,]\d*?)0+$/, "$1").replace(/[.,]$/, "")} ${unit} ${tr ? "tık" : "per click"} · ${rangeM} m`),
    );
    if (holes.length < 5) result.append(text("p", "note", tr ? "Az atış yanıltır. Kuleye dokunmadan önce beş atışla bakmak daha sağlam." : "Few shots mislead. Five are a safer guide before you touch the turrets."));
    result.append(btn(tr ? "Deftere kaydet" : "Save to the logbook", () => {
      state.realGroups.push({ date: new Date().toISOString().slice(0, 10), rangeM, shots: holes.length, spreadM: spread, xM: c.xM, yM: c.yM, targetId: paper.id });
      host.persist();
      paintLog();
      status.textContent = tr ? "Kaydedildi. Fotoğraf saklanmaz, yalnız ölçüler." : "Saved. The photo is not kept, only the numbers.";
    }));
  };

  const refresh = () => {
    draw();
    paintResult();
  };
  const search = () => {
    if (!picture) return;
    const toPhoto = homography(world(), marks);
    if (!toPhoto) return;
    holes = findHoles(picture.getContext("2d")!.getImageData(0, 0, picture.width, picture.height), toPhoto, reach(), bulletM());
    status.textContent = tr ? `${holes.length} koyu nokta bulundu. Yanlış olana dokun, silinir. Atlanan deliğe dokun, eklenir.` : `Found ${holes.length} dark spots. Tap a wrong one to remove it, tap a missed hole to add it.`;
    refresh();
  };
  const placeMarks = () => {
    if (!picture) return;
    const [w, h] = [picture.width, picture.height];
    const r = Math.min(w, h) * 0.3;
    marks = ring
      ? [{ x: w / 2, y: h / 2 - r }, { x: w / 2 + r, y: h / 2 }, { x: w / 2, y: h / 2 + r }, { x: w / 2 - r, y: h / 2 }]
      : [{ x: w * 0.15, y: h * 0.15 }, { x: w * 0.85, y: h * 0.15 }, { x: w * 0.85, y: h * 0.85 }, { x: w * 0.15, y: h * 0.85 }];
    holes = [];
    status.textContent = ring
      ? tr ? `Dört turuncu noktayı, ${ring} halkasının artı çizgilerini kestiği yerlere sürükle.` : `Drag the four orange points to where ring ${ring} cuts the cross lines.`
      : tr ? "Dört turuncu noktayı kâğıdın köşelerine sürükle." : "Drag the four orange points to the corners of the sheet.";
    refresh();
  };

  const pick = Object.assign(document.createElement("input"), { type: "file", accept: "image/*" });
  pick.setAttribute("aria-label", tr ? "Fotoğraf seç" : "Choose a photo");
  pick.addEventListener("change", async () => {
    const file = pick.files?.[0];
    if (!file) return;
    const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
    if (!image) {
      status.textContent = tr ? "Bu dosya açılamadı. JPEG ya da PNG dene." : "This file would not open. Try a JPEG or PNG.";
      return;
    }
    const scale = Math.min(1, LONG_SIDE / Math.max(image.width, image.height));
    picture = Object.assign(document.createElement("canvas"), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    picture.getContext("2d", { willReadFrequently: true })!.drawImage(image, 0, 0, picture.width, picture.height);
    image.close();
    placeMarks();
  });

  const at = (e: PointerEvent): Pt => {
    const box = canvas.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * canvas.width, y: ((e.clientY - box.top) / box.height) * canvas.height };
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!picture) return;
    const p = at(e);
    const near = (22 * canvas.width) / canvas.getBoundingClientRect().width;
    const k = marks.findIndex((m) => Math.hypot(m.x - p.x, m.y - p.y) < near);
    if (k >= 0) {
      held = k;
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    const toPhoto = homography(world(), marks);
    const back = homography(marks, world());
    if (!toPhoto || !back) return;
    const hit = holes.findIndex((h) => {
      const q = project(toPhoto, h);
      return Math.hypot(q.x - p.x, q.y - p.y) < near * 0.55;
    });
    if (hit >= 0) holes.splice(hit, 1);
    else holes.push(project(back, p));
    refresh();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (held === null) return;
    marks[held] = at(e);
    draw();
  });
  const drop = () => {
    if (held === null) return;
    held = null;
    paintResult();
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);

  const setup = el("section", "card");
  const paintSetup = () => {
    const metres = Object.assign(document.createElement("input"), { type: "number", min: "5", max: "1500", value: String(rangeM) });
    metres.addEventListener("change", () => {
      rangeM = Math.min(1500, Math.max(5, Math.round(Number(metres.value) || 100)));
      metres.value = String(rangeM);
      paintResult();
    });
    const far = el("label", "setting-row");
    far.append(document.createTextNode(tr ? "Atış mesafesi, m" : "Shooting distance, m"), metres);
    const by: [string, string][] = [...paper.rings.map((r): [string, string] => [String(r.value), tr ? `${r.value} halkası, ${num(r.diameterM * 100, 1, lang)} cm` : `Ring ${r.value}, ${num(r.diameterM * 100, 1, lang)} cm`]), ["0", tr ? "Kâğıdın köşeleri" : "Corners of the sheet"]];
    setup.replaceChildren(
      choiceRow(tr ? "Hedef" : "Target", papers.map((p): [string, string] => [p.id, p.name[lang]]), paper.id, (id) => {
        paper = papers.find((p) => p.id === id)!;
        ring = paper.rings.find((r) => r.value === 8)?.value ?? paper.rings[0]?.value ?? 0;
        paintSetup();
        placeMarks();
      }),
      far,
      choiceRow(tr ? "Ölçü alınacak yer" : "Measure from", by, String(ring), (v) => {
        ring = Number(v);
        placeMarks();
      }),
      pick,
    );
  };
  paintSetup();
  paintResult();
  paintLog();
  const work = el("section", "card");
  const row = el("div", "row");
  row.append(btn(tr ? "Delikleri bul" : "Find the holes", search), btn(tr ? "Delikleri sil" : "Clear the holes", () => {
    holes = [];
    refresh();
  }, "quiet"));
  work.append(status, row, canvas);
  page.append(
    text("h1", "", tr ? "Gerçek kâğıdını ölç" : "Measure your real paper"),
    text("p", "muted", tr ? "Hedefin fotoğrafını seç. Eğik çekilmiş olabilir. Fotoğraf bu cihazdan çıkmaz." : "Choose a photo of the target. It may be taken at an angle. The photo stays on this device."),
    setup,
    work,
    result,
    log,
  );
  return page;
}
