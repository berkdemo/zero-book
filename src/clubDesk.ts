/** The certificate at the end of the Academy, the report a student hands over, and the table an instructor makes of them. */
import { btn, el, labeled, text } from "./dom";
import type { SavedState } from "./data/schema";
import { STAGES } from "./data/stages";
import { canvasPdf, saveFile } from "./dope/picturePdf";
import { certified, CERTIFICATES } from "./game/mastery";
import { academyDone, NEEDED, readReport, reportOf, reportsCsv, type StudentReport } from "./game/report";

type Lang = "tr" | "en";

export function drawCertificate(canvas: HTMLCanvasElement, r: StudentReport, lang: Lang, about?: { title: string; lines: string[] }): void {
  const [w, h] = [1684, 1190];
  Object.assign(canvas, { width: w, height: h });
  const ctx = canvas.getContext("2d")!;
  const tr = lang === "tr";
  ctx.fillStyle = "#fbf7ec";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#3d4f38";
  ctx.lineWidth = 6;
  ctx.strokeRect(50, 50, w - 100, h - 100);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(66, 66, w - 132, h - 132);
  ctx.fillStyle = "#1c1914";
  ctx.textAlign = "center";
  const line = (y: number, font: string, words: string, maxW = w - 300) => {
    ctx.font = font;
    ctx.fillText(words, w / 2, y, maxW);
  };
  const ui = '"Source Sans 3", sans-serif';
  line(200, '600 46px "Barlow Condensed", sans-serif', "ZERO BOOK");
  line(330, '600 92px "Barlow Condensed", sans-serif', about?.title ?? (tr ? "Akademi sertifikası" : "Academy certificate"));
  line(520, `600 76px ${ui}`, r.name);
  ctx.fillRect(w / 2 - 420, 548, 840, 2);
  if (about) about.lines.forEach((words, i) => line(630 + i * 62, `400 32px ${ui}`, words));
  else line(630, `400 34px ${ui}`, tr ? `Akademinin ${NEEDED.length} dersini tamamladı.` : `Completed all ${NEEDED.length} Academy lessons.`);
  const group = r.bestGroupMoa === null ? null : r.bestGroupMoa.toFixed(2);
  if (!about) line(700, `400 34px ${ui}`, [tr ? `${r.rounds} simülatör atışı` : `${r.rounds} simulator shots`, ...(group ? [tr ? `en iyi grup ${group.replace(".", ",")} MOA` : `best group ${group} MOA`] : [])].join(" · "));
  line(960, `400 30px ${ui}`, r.date);
  line(1050, `400 26px ${ui}`, tr ? "Bir simülatörde verilmiştir. Silah ruhsatı ya da resmi eğitim belgesi yerine geçmez." : "Awarded in a simulator. It is not a firearms licence or an official training record.");
}

/** The student's side, under the lesson list. */
export function certificateCard(state: SavedState, lang: Lang): HTMLElement {
  const tr = lang === "tr";
  const box = el("section", "card");
  const done = NEEDED.filter((id) => state.lessonsDone.includes(id)).length;
  const name = Object.assign(document.createElement("input"), { maxLength: 60, autocomplete: "name" });
  const status = text("p", "note", "");
  const withName = (work: (r: StudentReport) => void) => () => {
    if (!name.value.trim()) {
      status.textContent = tr ? "Önce adını yaz." : "Write your name first.";
      name.focus();
      return;
    }
    status.textContent = "";
    work(reportOf(state, name.value, new Date()));
  };
  const cert = btn(tr ? "Sertifikayı indir (PDF)" : "Download the certificate (PDF)", withName((r) => {
    const canvas = document.createElement("canvas");
    void document.fonts.ready
      .then(() => drawCertificate(canvas, r, lang))
      .then(() => canvasPdf(canvas))
      .then((pdf) => saveFile(pdf, tr ? "zero-book-sertifika.pdf" : "zero-book-certificate.pdf"));
  }));
  cert.disabled = !academyDone(state.lessonsDone);
  const skills = el("ul", "checks");
  for (const c of CERTIFICATES) {
    const got = certified(c, state.growth.groups);
    const item = el("li", got ? "met" : "");
    item.append(text("strong", "", `${got ? "✓ " : ""}${c.name[lang]}`));
    if (got) item.append(document.createTextNode(" "), btn(tr ? "İndir (PDF)" : "Download (PDF)", withName((r) => {
      const canvas = document.createElement("canvas");
      void document.fonts.ready
        .then(() => drawCertificate(canvas, r, lang, { title: tr ? `Yeterlik: ${c.name.tr}` : `Certificate: ${c.name.en}`, lines: c.needs.map((n) => n.words[lang]) }))
        .then(() => canvasPdf(canvas))
        .then((pdf) => saveFile(pdf, `zero-book-${c.id}.pdf`));
    }), "quiet"));
    else {
      const needs = el("ul", "");
      for (const n of c.needs) needs.append(text("li", "", `${n.met(state.growth.groups) ? "✓ " : ""}${n.words[lang]}`));
      item.append(needs);
    }
    skills.append(item);
  }
  const row = el("div", "row");
  row.append(cert, btn(tr ? "Eğitmenim için rapor" : "Report for my instructor", withName((r) => saveFile(new Blob([JSON.stringify(r)], { type: "application/json" }), "zero-book-rapor.json")), "quiet"));
  box.append(
    text("h2", "", tr ? "Sertifika ve rapor" : "Certificate and report"),
    text("p", "muted", academyDone(state.lessonsDone) ? (tr ? "Bütün dersler tamam." : "Every lesson is done.") : tr ? `${NEEDED.length} dersin ${done} tanesi tamam. Hepsi bitince sertifika açılır.` : `${done} of ${NEEDED.length} lessons done. The certificate opens when all are.`),
    labeled(tr ? "Ad soyad" : "Full name", name),
    text("p", "note", tr ? "Ad yalnız indirilen dosyaya yazılır, burada saklanmaz." : "The name goes only into the file. It is not kept here."),
    row,
    status,
    text("h3", "", tr ? "Yeterlikler" : "Skills"),
    skills,
  );
  return box;
}

/** The instructor's side. The files stay on this computer. */
export function clubCard(lang: Lang): HTMLElement {
  const tr = lang === "tr";
  const box = el("section", "card");
  const heads = tr
    ? ["Öğrenci", "Tarih", "Ders", "Ders sayısı", "Atış", "En iyi grup (MOA)", "Sıfır (m)", "Tüfek", "Etaplar"]
    : ["Student", "Date", "Lessons", "Of", "Shots", "Best group (MOA)", "Zero (m)", "Rifle", "Stages"];
  let rows: StudentReport[] = [];
  const pick = Object.assign(document.createElement("input"), { type: "file", accept: "application/json,.json", multiple: true });
  const wrap = el("div", "table-wrap");
  const status = text("p", "note", "");
  const csv = btn(tr ? "Tabloyu indir (CSV)" : "Download the table (CSV)", () => saveFile(new Blob([reportsCsv(rows, heads)], { type: "text/csv" }), "zero-book-kulup.csv"), "quiet");
  csv.disabled = true;
  pick.addEventListener("change", async () => {
    const files = [...(pick.files ?? [])].filter((f) => f.size < 200_000);
    const read = (await Promise.all(files.map(async (f) => readReport(await f.text())))).filter((r) => r !== null);
    rows = [...rows.filter((r) => !read.some((n) => n.name === r.name)), ...read].sort((a, b) => a.name.localeCompare(b.name, lang));
    const bad = (pick.files?.length ?? 0) - read.length;
    status.textContent = bad ? (tr ? `${bad} dosya okunamadı.` : `${bad} files could not be read.`) : "";
    csv.disabled = !rows.length;
    const table = document.createElement("table");
    const shown = [heads[0], heads[1], heads[2], heads[4], heads[5], heads[8]];
    const fill = (tag: "th" | "td", cells: string[]) => {
      const line = document.createElement("tr");
      line.append(...cells.map((c) => text(tag, "", c)));
      return line;
    };
    table.append(
      fill("th", shown),
      ...rows.map((r) => fill("td", [r.name, r.date, `${r.lessonsDone.length} / ${NEEDED.length}`, String(r.rounds), r.bestGroupMoa?.toFixed(2) ?? "–", r.stages.map((s) => `${STAGES.find((k) => k.id === s.id)!.name[lang]}: ${s.meanMoa === null ? `${s.score}/${s.max}` : `${s.meanMoa.toFixed(2)} MOA`}`).join(", ") || "–"])),
    );
    wrap.replaceChildren(...(rows.length ? [table] : []));
    pick.value = "";
  });
  box.append(
    text("h2", "", tr ? "Kulüp ve eğitmen" : "Clubs and instructors"),
    text("p", "muted", tr ? "Öğrencilerin gönderdiği rapor dosyalarını seç. Dosyalar bu bilgisayardan çıkmaz." : "Choose the report files your students sent. They do not leave this computer."),
    labeled(tr ? "Rapor dosyaları" : "Report files", pick),
    status,
    wrap,
    csv,
  );
  return box;
}
