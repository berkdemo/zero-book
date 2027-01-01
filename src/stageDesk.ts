/** Everything about stages that is read or edited on a page: the list, the panel beside the glass and the range editor. */
import { windText } from "./game/readouts";
import { btn, choiceRow, el, labeled, text } from "./dom";
import { cleanStage, layoutFaults, LOST_TURN, MAX_PARTS, STAGES, STAND_GAP_M, type StagePart, type StageSpec } from "./data/stages";
import type { OwnRange, SavedState } from "./data/schema";
import { mapById } from "./data/maps";
import { TARGETS, targetById } from "./data/targets";
import { formatRangeM } from "./ballistics/units";
import { elapsedS, packStage, readStageFile, resultOf, stageFile, unpackStage, type StageResult, type StageRun } from "./game/stageRun";
import { t } from "./i18n";

export interface StageHost {
  state: SavedState;
  go: (path: string) => void;
  persist: () => void;
  render: () => void;
}

/** On a range without posted distances the brief gives the number of the target, and finding the rest is the task. */
const numberOf = (host: StageHost, spec: StageSpec, distanceM: number): string | null => {
  const map = mapById(spec.mapId);
  return map.unposted ? say(host, `Hedef ${map.distancesM.indexOf(distanceM) + 1}`, `Target ${map.distancesM.indexOf(distanceM) + 1}`) : null;
};

const tr = (host: StageHost) => host.state.language === "tr";
const say = (host: StageHost, a: string, b: string) => (tr(host) ? a : b);
const dec = (host: StageHost, v: number, digits: number) => (tr(host) ? v.toFixed(digits).replace(".", ",") : v.toFixed(digits));

export function stageById(state: SavedState, id: string): StageSpec | null {
  if (id === LOST_TURN.id) return LOST_TURN;
  return STAGES.find((s) => s.id === id) ?? state.ranges.find((r) => r.spec.id === id)?.spec ?? null;
}

export function clock(seconds: number): string {
  const s = Math.max(0, seconds);
  return s >= 100 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : document.documentElement.lang === "tr" ? s.toFixed(1).replace(".", ",") : s.toFixed(1);
}

/** "7 / 8 · 81,2 s", "194 · 6X" or "0,62 MOA". */
export function resultLine(host: StageHost, spec: StageSpec, r: StageResult): string {
  return `${bareResult(host, spec, r)}${r.help?.length ? ` · ${say(host, "yardımla", "assisted")}: ${r.help.map((h) => (h === "clock" ? say(host, "süresiz", "no clock") : say(host, "kolay tetik", "easy trigger"))).join(", ")}` : ""}`;
}

function bareResult(host: StageHost, spec: StageSpec, r: StageResult): string {
  if (spec.scoring === "repair") return say(host, `${r.shots} mermiyle çözüldü`, `solved in ${r.shots} rounds`);
  if (spec.scoring === "group") return r.meanMoa === null ? say(host, "tamamlanmadı", "not finished") : `${dec(host, r.meanMoa, 2)} MOA`;
  if (spec.scoring === "rings") return `${r.score} / ${r.max} · ${r.xs}X`;
  return `${r.score} / ${r.max} · ${clock(r.timeS)} s`;
}

export function stagesPage(host: StageHost): HTMLElement {
  const { state } = host;
  const lang = state.language;
  const page = el("main", "page");
  page.append(text("h1", "", say(host, "Görevler", "Stages")));
  const card = (spec: StageSpec, extra: HTMLElement[] = []) => {
    const box = el("article", "stage-card");
    const best = state.stageBest[spec.id];
    const far = Math.max(...spec.parts.map((p) => p.distanceM));
    const shots = spec.parts.reduce((sum, p) => sum + p.shots, 0);
    const facts = [mapById(spec.mapId).unposted ? say(host, "mesafe verilmez", "no distances given") : formatRangeM(far, state.units), spec.scoring === "repair" ? say(host, "mermi serbest", "free ammo") : say(host, `${shots} atış`, `${shots} shots`), spec.parS ? (spec.parS < 100 ? `${spec.parS} s` : clock(spec.parS)) : say(host, "süre yok", "no clock"), ...(spec.calibers ?? [])];
    box.append(text("h3", "", spec.name[lang]), text("p", "muted", facts.join(" · ")), text("p", "", spec.brief[lang]));
    if (spec.basis) box.append(text("p", "note", spec.basis[lang]));
    if (best) box.append(text("p", "stage-best", `${say(host, "En iyin", "Your best")}: ${resultLine(host, spec, best)}`));
    const row = el("div", "row");
    row.append(btn(say(host, "Poligona geç", "Go to the line"), () => host.go(`/stage/${spec.id}`)), ...extra);
    box.append(row);
    return box;
  };
  const section = (title: string, cards: HTMLElement[]) => {
    const box = el("section", "stage-section");
    const grid = el("div", "stage-grid");
    grid.append(...cards);
    box.append(text("h2", "", title), grid);
    return box;
  };
  page.append(section(say(host, "Hikâye", "Story"), [card(LOST_TURN)]), section(say(host, "Yarışma etapları", "Match stages"), STAGES.map((s) => card(s))));

  const own = state.ranges.map((range) => {
    const { spec, votes } = range;
    const remove = btn(say(host, "Sil", "Delete"), () => {
      if (!window.confirm(say(host, `"${spec.name.tr}" silinsin mi?`, `Delete "${spec.name.en}"?`))) return;
      state.ranges = state.ranges.filter((r) => r !== range);
      delete state.stageBest[spec.id];
      host.persist();
      host.render();
    }, "quiet");
    const box = card(spec, [btn(say(host, "Paylaş", "Share"), () => void share(host, range, box), "quiet"), btn(say(host, "JSON dosyası", "JSON file"), () => saveFile(range), "quiet"), ...(range.mine ? [btn(say(host, "Düzenle", "Edit"), () => host.go(`/stage-edit/${spec.id}`), "quiet")] : []), remove]);
    if (votes[0]) box.append(text("p", "muted", say(host, `Puan ${dec(host, votes[1] / votes[0], 1)} / 5, ${votes[0]} oy`, `Rated ${dec(host, votes[1] / votes[0], 1)} / 5 by ${votes[0]}`)));
    if (!range.mine) box.append(rater(host, range));
    return box;
  });
  const mine = section(say(host, "Poligonlar", "Ranges"), own);
  if (!own.length) mine.append(text("p", "muted", say(host, "Kendi poligonun yok. Yeni bir tane kur ya da bir arkadaşının kodunu yapıştır.", "No ranges of your own yet. Build one, or paste a friend's code.")));
  const tools = el("div", "row");
  tools.append(btn(say(host, "Yeni poligon kur", "Build a range"), () => host.go("/stage-edit/new")));
  const paste = document.createElement("input");
  paste.placeholder = say(host, "Bağlantı ya da kod", "Link or code");
  paste.setAttribute("aria-label", paste.placeholder);
  const status = text("p", "note", "");
  tools.append(paste, btn(say(host, "Ekle", "Add"), () => {
    const added = takeCode(host, paste.value);
    if (added) host.render();
    else status.textContent = say(host, "Bu kod okunamadı. Tamamını kopyaladığından emin ol.", "This code could not be read. Make sure you copied all of it.");
  }, "quiet"), fileButton(host, status));
  mine.append(tools, status);
  page.append(mine);
  return page;
}

/** Five plain buttons. The vote travels with the range the next time it is shared. */
function rater(host: StageHost, range: OwnRange): HTMLElement {
  const row = el("div", "stage-rate");
  row.append(text("span", "muted", say(host, "Puan ver", "Rate it")));
  for (const n of [1, 2, 3, 4, 5]) {
    const b = btn(String(n), () => {
      const [count, sum] = range.votes;
      range.votes = range.rated ? [count, sum - range.rated + n] : [count + 1, sum + n];
      range.rated = n;
      host.persist();
      host.render();
    }, range.rated === n ? "" : "quiet");
    b.setAttribute("aria-pressed", String(range.rated === n));
    row.append(b);
  }
  return row;
}

/** Reads a link or a bare code and keeps the range. */
export function takeCode(host: StageHost, given: string): StageSpec | null {
  return keep(host, unpackStage(given.trim().split("/stage-in/").pop()!));
}

/** One range as a file that reads well in any editor: metres, m/s, clock hours. */
function saveFile(range: OwnRange): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([stageFile(range.spec, range.votes)], { type: "application/json" }));
  a.download = `zero-book-${range.spec.name.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "range"}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function fileButton(host: StageHost, status: HTMLElement): HTMLElement {
  const input = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json", hidden: true });
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    // A range is a few kilobytes. Anything large is another file.
    const added = file.size < 100_000 ? keep(host, readStageFile(await file.text())) : null;
    input.value = "";
    if (added) host.render();
    else status.textContent = say(host, "Bu dosyada poligon yok.", "There is no range in this file.");
  });
  const box = el("span", "");
  box.append(btn(say(host, "Dosyadan ekle", "Add from a file"), () => input.click(), "quiet"), input);
  return box;
}

function keep(host: StageHost, read: ReturnType<typeof unpackStage>): StageSpec | null {
  const spec = read && cleanStage(read.raw);
  if (!read || !spec) return null;
  const known = host.state.ranges.find((r) => r.spec.id === spec.id);
  // Someone else's copy never replaces a range the player made here.
  if (known?.mine) return known.spec;
  if (known) Object.assign(known, { spec, votes: known.rated ? known.votes : read.votes });
  else host.state.ranges.unshift({ spec, votes: read.votes, mine: false });
  host.persist();
  return spec;
}

async function share(host: StageHost, range: OwnRange, box: HTMLElement): Promise<void> {
  const code = packStage(range.spec, range.votes);
  // Inside the app or an embedded page the address means nothing to others, so only the code goes out.
  const linkable = /^https?:$/.test(location.protocol) && window.top === window;
  const out = linkable ? `${location.origin}${location.pathname}#/stage-in/${code}` : code;
  let note = say(host, linkable ? "Bağlantı kopyalandı." : "Kod kopyalandı. Alan kişi Görevler sayfasına yapıştırır.", linkable ? "Link copied." : "Code copied. The other player pastes it on the Stages page.");
  try {
    await navigator.clipboard.writeText(out);
  } catch {
    note = say(host, "Aşağıdaki satırı kopyala.", "Copy the line below.");
  }
  box.querySelector(".stage-share")?.remove();
  const wrap = el("div", "stage-share");
  const field = Object.assign(document.createElement("input"), { value: out, readOnly: true });
  field.setAttribute("aria-label", say(host, "Paylaşım satırı", "Text to share"));
  field.addEventListener("focus", () => field.select());
  wrap.append(text("p", "note", note), field);
  box.append(wrap);
}

export function editorPage(host: StageHost, id: string): HTMLElement {
  const { state } = host;
  const old = state.ranges.find((r) => r.spec.id === id && r.mine);
  const spec: StageSpec = structuredClone(
    old?.spec ??
      cleanStage({ id: crypto.randomUUID(), name: say(host, "Poligonum", "My range"), seed: Math.floor(Math.random() * 10000), parts: [{ distanceM: 100, target: "mishen4", position: "bench", shots: 5 }] })!,
  );
  const page = el("main", "page stage-editor");
  const name = Object.assign(document.createElement("input"), { value: spec.name.tr, maxLength: 40 });
  name.addEventListener("input", () => (spec.name = { tr: name.value, en: name.value }));
  const range = (label: string, min: number, max: number, step: number, value: number, show: (v: number) => string, set: (v: number) => void) => {
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min: String(min), max: String(max), step: String(step), value: String(value) });
    const out = text("output", "", show(value));
    input.addEventListener("input", () => {
      set(Number(input.value));
      out.textContent = show(Number(input.value));
    });
    const row = el("label", "setting-row");
    row.append(document.createTextNode(label), input, out);
    return row;
  };
  const list = el("div", "stage-parts");
  const number = (value: number, min: number, max: number, label: string, set: (v: number) => void) => {
    const input = Object.assign(document.createElement("input"), { type: "number", min: String(min), max: String(max), value: String(value) });
    input.addEventListener("change", () => {
      const v = Math.min(max, Math.max(min, Math.round(Number(input.value) || min)));
      input.value = String(v);
      set(v);
    });
    return labeled(label, input);
  };
  const pick = (options: [string, string][], value: string, label: string, set: (v: string) => void) => {
    const select = document.createElement("select");
    for (const [v, n] of options) select.add(new Option(n, v, false, v === value));
    select.addEventListener("change", () => set(select.value));
    return labeled(label, select);
  };
  const warn = el("ul", "stage-faults");
  warn.setAttribute("role", "status");
  const check = () => {
    const faults = layoutFaults(spec);
    warn.replaceChildren(...faults.map((f) => text("li", "", f.kind === "behind"
      ? say(host, `${f.part + 1}. hedef toprak setin arkasında kalıyor. Bu arazide en fazla ${f.maxM} m.`, `Target ${f.part + 1} is behind the earth wall. This ground ends at ${f.maxM} m.`)
      : say(host, `${f.with + 1}. ve ${f.part + 1}. hedefler iç içe. Araya en az ${STAND_GAP_M} m koy ya da ikisine aynı mesafeyi ver.`, `Targets ${f.with + 1} and ${f.part + 1} stand in each other. Leave at least ${STAND_GAP_M} m or give both the same distance.`))));
    save.disabled = faults.length > 0;
    add.disabled = spec.parts.length >= MAX_PARTS;
  };
  const paint = () => {
    list.replaceChildren(
      ...spec.parts.map((part, i) => {
        const row = el("div", "stage-part");
        const drop = btn("×", () => {
          spec.parts.splice(i, 1);
          paint();
        }, "quiet");
        drop.setAttribute("aria-label", say(host, `${i + 1}. hedefi sil`, `Remove target ${i + 1}`));
        drop.disabled = spec.parts.length < 2;
        row.append(
          number(part.distanceM, 10, 2000, say(host, "Mesafe, m", "Distance, m"), (v) => {
            part.distanceM = v;
            check();
          }),
          pick(TARGETS.map((face) => [face.id, face.name[state.language]]), part.target, say(host, "Hedef", "Target"), (v) => (part.target = v as StagePart["target"])),
          pick((["bench", "prone", "sitting", "kneeling", "standing", "barricade"] as const).map((p) => [p, t(p)]), part.position, say(host, "Duruş", "Position"), (v) => (part.position = v as StagePart["position"])),
          number(part.shots, 1, 20, say(host, "Atış", "Shots"), (v) => (part.shots = v)),
          drop,
        );
        return row;
      }),
    );
    check();
  };
  const add = btn(say(host, "Hedef ekle", "Add a target"), () => {
    if (spec.parts.length >= MAX_PARTS) return;
    spec.parts.push({ ...spec.parts[spec.parts.length - 1] });
    paint();
  }, "quiet");
  const save = btn(say(host, "Kaydet", "Save"), () => {
    const done = cleanStage(spec);
    if (!done) return;
    if (old) old.spec = done;
    else state.ranges.unshift({ spec: done, votes: [0, 0], mine: true });
    host.persist();
    host.go("/stages");
  });
  paint();
  const row = el("div", "row");
  row.append(save, btn(say(host, "Vazgeç", "Cancel"), () => host.go("/stages"), "quiet"));
  page.append(
    text("h1", "", old ? say(host, "Poligonu düzenle", "Edit the range") : say(host, "Yeni poligon", "New range")),
    labeled(say(host, "Ad", "Name"), name),
    text("h2", "", say(host, "Hedefler, atış sırasıyla", "Targets, in firing order")),
    list,
    warn,
    add,
    text("h2", "", say(host, "Arazi ve hava", "Ground and weather")),
    choiceRow(say(host, "Arazi", "Ground"), [["club", say(host, "Kulüp, 300 m'ye kadar", "Club, up to 300 m")], ["texas", say(host, "Açık arazi, uzun hat", "Open country, long lane")]], spec.mapId, (v) => {
      spec.mapId = v as StageSpec["mapId"];
      check();
    }),
    choiceRow(say(host, "Saat", "Time"), [["morning", say(host, "Sabah", "Morning")], ["midday", say(host, "Öğle", "Midday")], ["evening", say(host, "Akşam", "Evening")]], spec.timeOfDay, (v) => (spec.timeOfDay = v as StageSpec["timeOfDay"])),
    choiceRow(say(host, "Hava", "Weather"), [["clear", say(host, "Açık", "Clear")], ["overcast", say(host, "Kapalı", "Overcast")], ["fog", say(host, "Sis", "Fog")], ["rain", say(host, "Yağmur", "Rain")], ["snow", say(host, "Kar", "Snow")]], spec.weather, (v) => (spec.weather = v as StageSpec["weather"])),
    range(say(host, "Rüzgâr", "Wind"), 0, 12, 0.5, spec.windMps, (v) => windText(v, host.state.language), (v) => (spec.windMps = v)),
    range(say(host, "Geldiği yön", "Comes from"), 1, 12, 1, Math.round(spec.windClock) || 12, (v) => say(host, `saat ${v}`, `${v} o'clock`), (v) => (spec.windClock = v)),
    range(say(host, "Rüzgârın değişkenliği", "Gusts"), 0, 1, 0.1, spec.gust, (v) => `%${Math.round(v * 100)}`, (v) => (spec.gust = v)),
    text("h2", "", say(host, "Kurallar", "Rules")),
    range(say(host, "Süre", "Clock"), 0, 600, 15, spec.parS, (v) => (v ? `${v} s` : say(host, "yok", "none")), (v) => (spec.parS = v)),
    choiceRow(say(host, "Puan", "Scoring"), [["hits", say(host, "Vuruş sayısı", "Hits")], ["rings", say(host, "Halka puanı", "Rings")], ["group", say(host, "Grup ortalaması", "Group average")]], spec.scoring, (v) => (spec.scoring = v as StageSpec["scoring"])),
    row,
  );
  return page;
}

export interface PanelHost extends StageHost {
  rifleName: string;
  lent: boolean | null;
  /** Clicks for a distance, in the scope's own words. */
  solution: (distanceM: number) => string;
  setLent: (lent: boolean) => void;
  start: () => void;
  repair: RepairView | null;
}

/** What the player knows about the turret in the lost-turn mission. */
export interface RepairView {
  mark: number;
  perRev: number;
  counted: number;
  book: { turns: number; clicks: number };
  verdict: "none" | "wrong" | "right";
  solved: boolean;
  atStop: boolean;
  turn: (clicks: number) => void;
  toStop: () => void;
  zeroCount: () => void;
  judge: (right: boolean) => void;
}

/** The panel beside the glass. The clock is repainted by paintStageClock. */
export function stagePanel(host: PanelHost, run: StageRun): HTMLElement[] {
  const { spec } = run;
  const { state } = host;
  const lang = state.language;
  const out: HTMLElement[] = [text("h2", "", spec.name[lang])];
  if (run.state === "done") {
    const r = resultOf(run);
    out.push(text("p", "stage-score", resultLine(host, spec, r)));
    const best = state.stageBest[spec.id];
    if (best) out.push(text("p", "note", `${say(host, "En iyin", "Your best")}: ${resultLine(host, spec, best)}`));
    if (spec.scoring === "hits") out.push(text("p", "note", say(host, `${r.shots} atışta ${r.hits} vuruş.`, `${r.hits} hits from ${r.shots} shots.`)));
    const row = el("div", "row");
    row.append(btn(say(host, "Yeniden", "Again"), host.start), btn(say(host, "Görevlere dön", "Back to stages"), () => host.go("/stages"), "quiet"));
    out.push(row);
  }
  if (run.state === "ready") {
    out.push(text("p", "", spec.brief[lang]));
    if (host.lent !== null) out.push(choiceRow(say(host, "Tüfek", "Rifle"), [["own", say(host, "Kendi tüfeğim", "My rifle")], ["lent", say(host, "Ödünç yarışma tüfeği", "Lent match rifle")]], host.lent ? "lent" : "own", (v) => host.setLent(v === "lent")));
    out.push(text("p", "muted", host.rifleName));
    const start = btn(say(host, "Başla", "Start"), host.start);
    start.id = "stage-start";
    out.push(start);
  }
  if (host.repair && run.state === "running") out.push(...repairPanel(host, host.repair));
  if (run.state === "running" && spec.parS) {
    const big = text("p", "stage-clock", clock(spec.parS));
    big.setAttribute("role", "timer");
    out.push(big);
  }
  if (spec.scoring !== "repair") {
    const list = el("ol", "stage-list");
    spec.parts.forEach((part, i) => {
      const fired = run.shots.filter((s) => s.part === i);
      const done = i < run.part || run.state === "done";
      const item = el("li", i === run.part && run.state !== "done" ? "now" : done ? "done" : "");
      const got = spec.scoring === "rings" ? fired.reduce((n, s) => n + s.points, 0) : fired.filter((s) => s.hit).length;
      item.innerHTML = `<strong>${numberOf(host, spec, part.distanceM) ?? formatRangeM(part.distanceM, state.units)}</strong> <span></span><em>${fired.length ? `${got} · ` : ""}${fired.length}/${part.shots}</em>`;
      item.querySelector("span")!.textContent = `${targetById(part.target).name[lang].split(" (")[0]} · ${t(part.position)}`;
      if (i === run.part && run.state !== "done" && !mapById(spec.mapId).unposted) item.append(text("small", "", `${say(host, "Kule", "Dial")}: ${host.solution(part.distanceM)}`));
      list.append(item);
    });
    out.push(list);
  }
  return out;
}

function repairPanel(host: PanelHost, view: RepairView): HTMLElement[] {
  const { perRev, counted, book } = view;
  const turns = Math.floor(Math.abs(counted) / perRev);
  const rest = Math.abs(counted) % perRev;
  const way = counted === 0 ? "" : counted > 0 ? say(host, " yukarı", " up") : say(host, " aşağı", " down");
  const out = [
    text("p", "stage-clock", `${say(host, "Kapak", "Cap")}: ${view.mark}`),
    text("p", "note", say(host, `Hocanın defteri: "50 m sıfırı, alt dayanaktan ${book.turns} tur + ${book.clicks} tık yukarıda. Bir tur ${perRev} tık."`, `Your instructor's notebook: "The 50 m zero is ${book.turns} turns + ${book.clicks} clicks up from the bottom stop. One turn is ${perRev} clicks."`)),
    text("p", "", say(host, `Saydığın: ${turns} tur + ${rest} tık${way}`, `Counted: ${turns} turns + ${rest} clicks${way}`)),
  ];
  if (view.atStop) out.push(text("p", "note", say(host, "Dayanak. Kule bu yöne artık dönmüyor.", "The stop. The turret turns no further this way.")));
  const hand = el("div", "stage-turns");
  hand.append(
    btn(say(host, "1 tur aşağı", "1 turn down"), () => view.turn(-perRev), "quiet"),
    btn(say(host, "1 tur yukarı", "1 turn up"), () => view.turn(perRev), "quiet"),
    btn(say(host, "Dayanağa kadar aşağı", "Down to the stop"), view.toStop, "quiet"),
    btn(say(host, "Saymayı sıfırla", "Restart the count"), view.zeroCount, "quiet"),
  );
  out.push(hand);
  if (view.verdict !== "right") {
    const ask = el("div", "quiz");
    ask.append(text("p", "", say(host, "Sorun ne?", "What is wrong?")));
    const answers: [string, string, boolean][] = [
      ["Dürbün bozulmuş", "The scope is broken", false],
      ["Mermi değişmiş", "The ammunition changed", false],
      ["Kule sıfırdan bir tam tur uzakta", "The turret is one full turn from zero", true],
      ["Paralaks hatası", "Parallax error", false],
    ];
    for (const [a, b, right] of answers) ask.append(btn(say(host, a, b), () => view.judge(right), "quiet"));
    if (view.verdict === "wrong") ask.append(text("p", "note", say(host, "Bu, 50 m'de yarım karış sapmayı açıklamaz. Kapaktaki 0 her turda bir kez gelir. Kaç turda olduğunu nereden bilirsin?", "That does not explain missing by this much at 50 m. The 0 on the cap comes round once every turn. How would you know which turn you are on?")));
    out.push(ask);
  } else out.push(text("p", "note", say(host, "Doğru. Şimdi kaybolan turu geri al. Sonra kuleye dokunmadan üç atış yap; ortası merkeze 1,5 MOA'dan yakın olsun.", "Right. Now take the lost turn back. Then fire three shots without touching the turret; their centre must be within 1.5 MOA of the middle.")));
  return out;
}

/** Called every frame. Cheap: one text node. */
export function paintStageClock(run: StageRun, now: number): void {
  const big = run.spec.parS && run.state === "running" ? document.querySelector<HTMLElement>(".stage-clock") : null;
  if (!big) return;
  const moving = Math.ceil((run.movingTo - now) / 1000);
  const left = clock(run.spec.parS - elapsedS(run, now));
  const label = moving > 0 ? `${left} · ${document.documentElement.lang === "tr" ? "yer değiştiriyorsun" : "moving"} ${moving}` : left;
  if (big.textContent !== label) big.textContent = label;
  big.classList.toggle("low", run.spec.parS - elapsedS(run, now) < 10);
}

