/** "Gelişim": the day's course, the trends, career and achievements; and the wind school. */
import { btn, choiceRow, el, text } from "./dom";
import { challengeCard, courseFacts, finishRow, monthCard } from "./challengeDesk";
import { practiceCards } from "./practiceDesk";
import { formatRangeM } from "./ballistics/units";
import { GLOSSARY } from "./data/glossary";
import type { SavedState } from "./data/schema";
import type { StageSpec } from "./data/stages";
import { WIND_LESSONS, windTest } from "./data/windSchool";
import type { ZeroedShot } from "./ballistics/solver";
import { ACHIEVEMENTS, CAREER, careerAt, dailyChallenge, dayNumber, bestWind, spreadTrend, streak, trendCuts, windTrend, type Skill, type Trend } from "./game/growth";
import { picture } from "./groupPicture";
import { groupInks } from "./game/access";
import { DIVISIONS, division, GOAL_SKILLS, weekGoals, weekMet, weekStart, type Visit } from "./game/goals";
import { HIDDEN, mapMastery, milestone, rifleMastery } from "./game/mastery";
import { RANGE_MAPS } from "./data/maps";
import { num } from "./game/hitReport";
import { STAGES } from "./data/stages";

type Lang = "tr" | "en";

export interface GrowthHost {
  state: SavedState;
  lang: () => Lang;
  go: (path: string) => void;
  persist: () => void;
  shot: () => Omit<ZeroedShot, "windMps">;
  /** The visit to the range that has just ended. */
  visit: Visit | null;
}

const SKILL: Record<Skill, { name: Record<Lang, string>; next: Record<Lang, string>; path: string }> = {
  beginner: { name: { tr: "Başlangıç", en: "Beginner" }, next: { tr: "Akademiyi baştan al. Önce nefes ve tetik.", en: "Take the Academy from the start. Breath and trigger first." }, path: "/academy" },
  mid: { name: { tr: "Orta", en: "Intermediate" }, next: { tr: "Tetiğin iyi. Sıradaki iş rüzgâr.", en: "Your trigger is good. Wind is next." }, path: "/wind" },
  senior: { name: { tr: "İleri", en: "Advanced" }, next: { tr: "Doğrudan etaplara geç.", en: "Go straight to the stages." }, path: "/stages" },
};

/** Three shots at 100 m, in a light wind. */
export const SKILL_CHECK: StageSpec = {
  ...STAGES[0],
  id: "skill-check",
  name: { tr: "Seviye ölçümü", en: "Skill check" },
  brief: { tr: "100 m, masadan üç atış. Süre yok. Sonunda nereden başlayacağın belli olur.", en: "Three shots from the bench at 100 m. No clock. It tells where to start." },
  basis: undefined,
  mapId: "club", windMps: 1, windClock: 3, gust: 0, seed: 5, parS: 0, scoring: "rings", pointsPerHit: 0, moveS: 0, calibers: [],
  parts: [{ distanceM: 100, target: "mishen4", position: "bench", shots: 3 }],
};

const NS = "http://www.w3.org/2000/svg";
const svg = (tag: string, attrs: Record<string, string | number>) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
};

/** One line, oldest to newest, with a readout under the pointer and the numbers in a table. */
function trendChart(title: string, unit: string, trend: Trend, lang: Lang, empty: string): HTMLElement {
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("section", "card trend");
  card.append(text("h2", "", title));
  const p = trend.points;
  if (p.length < 2) {
    card.append(text("p", "muted", empty));
    return card;
  }
  const last = p[p.length - 1];
  const f = (v: number) => `${num(v, 2, lang)} ${unit}`;
  const c = trend.change;
  card.append(
    text("p", "trend-now", f(last)),
    text("p", "muted", c === null ? say("Son grup. Kıyas için on beş grup gerekir.", "Latest group. A comparison needs fifteen.") : `${say("Son on grup öncekilere göre", "Last ten against the ten before")}: ${c > 0 ? "+" : "−"}${f(Math.abs(c))}`),
  );
  const [w, h, left, right, top, bottom] = [420, 162, 34, 10, 22, 20];
  const max = Math.max(1, Math.ceil(Math.max(...p)));
  const x = (i: number) => left + ((w - left - right) * i) / (p.length - 1);
  const y = (v: number) => h - bottom - ((h - top - bottom) * v) / max;
  const plot = svg("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": `${title}: ${say("son", "latest")} ${f(last)}` });
  for (const v of [0, max / 2, max]) {
    plot.append(svg("line", { x1: left, x2: w - right, y1: y(v), y2: y(v), class: "grid-line" }));
    const label = svg("text", { x: left - 6, y: y(v) + 4, "text-anchor": "end" });
    label.textContent = num(v, max < 3 ? 1 : 0, lang);
    plot.append(label);
  }
  const axis = svg("text", { x: left, y: top - 7, "text-anchor": "start" });
  axis.textContent = unit;
  plot.append(axis);
  const foot = (at: number, words: string, anchor: string) => {
    const n = svg("text", { x: at, y: h - 4, "text-anchor": anchor });
    n.textContent = words;
    plot.append(n);
  };
  foot(left, say(`${p.length} grup önce`, `${p.length} groups ago`), "start");
  foot(w - right, say("şimdi", "now"), "end");
  plot.append(svg("polyline", { points: p.map((v, i) => `${x(i)},${y(v)}`).join(" "), class: "trend-line" }));
  const rule = svg("line", { y1: top, y2: h - bottom, class: "grid-line", visibility: "hidden" });
  const dot = svg("circle", { r: 4.5, cx: x(p.length - 1), cy: y(last), class: "trend-dot" });
  plot.append(rule, dot);
  const tip = text("p", "trend-tip muted", " ");
  const show = (i: number) => {
    dot.setAttribute("cx", String(x(i)));
    dot.setAttribute("cy", String(y(p[i])));
    rule.setAttribute("x1", String(x(i)));
    rule.setAttribute("x2", String(x(i)));
    rule.setAttribute("visibility", "visible");
    tip.textContent = `${say("Grup", "Group")} ${i + 1}: ${f(p[i])}`;
  };
  plot.addEventListener("pointermove", (e) => {
    const r = (plot as SVGSVGElement).getBoundingClientRect();
    show(Math.max(0, Math.min(p.length - 1, Math.round((((e as PointerEvent).clientX - r.left) / r.width * w - left) / ((w - left - right) / (p.length - 1))))));
  });
  plot.addEventListener("pointerleave", () => {
    dot.setAttribute("cx", String(x(p.length - 1)));
    dot.setAttribute("cy", String(y(last)));
    rule.setAttribute("visibility", "hidden");
    tip.textContent = " ";
  });
  const table = document.createElement("details");
  table.append(text("summary", "", say("Sayılar", "Numbers")), text("p", "trend-table", p.map((v) => num(v, 2, lang)).join(" · ")));
  card.append(plot, tip, table);
  return card;
}

export function growthPage(host: GrowthHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const page = el("main", "page growth");
  page.append(text("h1", "", say("Gelişim", "Progress")));

  const today = dailyChallenge(new Date());
  const days = Object.keys(state.growth.daily).map((k) => Number(k.slice(4)));
  const run = streak(days, dayNumber(new Date()));
  const daily = el("section", "card");
  const scored = state.growth.daily[today.id];
  daily.append(
    text("h2", "", today.name[lang]),
    text("p", "", today.brief[lang]),
    courseFacts(host, today),
    text("p", "muted", [scored === undefined ? say("Bugün daha atmadın.", "Not shot yet today.") : say(`Bugünkü puanın ${scored}/50.`, `Your score today: ${scored}/50.`), run > 1 ? say(`${run} gündür ara vermedin.`, `${run} days in a row.`) : ""].join(" ")),
    btn(scored === undefined ? say("Günün görevine git", "Shoot today's course") : say("Bir daha at", "Shoot it again"), () => host.go(`/stage/${today.id}`)),
  );

  const level = el("section", "card");
  const skill = state.growth.skill;
  level.append(text("h2", "", say("Seviyen", "Your level")));
  if (skill) level.append(text("p", "trend-now", SKILL[skill].name[lang]), text("p", "", SKILL[skill].next[lang]));
  else level.append(text("p", "", SKILL_CHECK.brief[lang]));
  const row = el("div", "row");
  if (skill) row.append(btn(say("Oradan başla", "Start there"), () => host.go(SKILL[skill].path)));
  row.append(btn(skill ? say("Yeniden ölç", "Measure again") : say("Seviyemi ölç", "Check my level"), () => host.go("/stage/skill-check"), skill ? "quiet" : ""));
  level.append(row);
  const topRow = el("div", "grid cards");
  const redraw = () => page.replaceWith(growthPage(host));
  topRow.append(daily, challengeCard(host, today, redraw), monthCard(host), level);

  const charts = el("div", "grid cards");
  // One rifle at one distance at a time: a .22 at 50 m says nothing about a .308 at 300.
  const pick = { kit: "", rangeM: 0 };
  const cuts = trendCuts(state.growth.groups);
  const draw = () => {
    const log = state.growth.groups.filter((g) => (!pick.kit || g.kit === pick.kit) && (!pick.rangeM || g.rangeM === pick.rangeM));
    charts.replaceChildren(
      trendChart(say("Grup açıklığı", "Group size"), "MOA", spreadTrend(log), lang, say("Poligonda iki grup bitince çizgi burada başlar.", "The line starts here after two finished groups on the range.")),
      trendChart(say("Rüzgâr hatası", "Wind error"), "MOA", windTrend(log), lang, say("En az 1 m/s yan rüzgârda, 100 m ve ötesinde atılan gruplar sayılır.", "Counts groups shot at 100 m or further in at least 1 m/s of crosswind.")),
    );
  };
  const picks = el("div", "row trend-pick");
  if (cuts.kits.length > 1) picks.append(choiceRow(say("Tüfek", "Rifle"), [["", say("hepsi", "all")], ...cuts.kits.map((k): [string, string] => [k, k])], "", (v) => ((pick.kit = v), draw())));
  if (cuts.ranges.length > 1) picks.append(choiceRow(say("Mesafe", "Distance"), [["0", say("hepsi", "all")], ...cuts.ranges.map((m): [string, string] => [String(m), formatRangeM(m, state.units)])], "0", (v) => ((pick.rangeM = Number(v)), draw())));
  draw();
  const zero = state.growth.roundsToZero;

  const career = el("section", "card");
  career.append(text("h2", "", say("Kariyer", "Career")));
  const at = careerAt(state);
  CAREER.forEach((step, i) => {
    const box = el("div", `career-step${i < at ? " done" : ""}`);
    box.append(text("h3", "", `${i + 1}. ${step.name[lang]}${i < at ? say(" · tamam", " · done") : ""}`));
    if (i === at) {
      const list = el("ul", "checks");
      for (const need of step.needs) list.append(text("li", need.met(state) ? "met" : "", `${need.met(state) ? "✓ " : ""}${need.words[lang]}`));
      box.append(list, btn(say("Git", "Go"), () => host.go(step.path)));
    } else if (i > at) box.append(text("p", "muted", say("Öncekini bitirince açılır.", "Opens after the one before.")));
    career.append(box);
  });

  const got = ACHIEVEMENTS.filter((a) => a.got(state)).length;
  const shown = state.growth.showcase ?? [];
  const awards = el("section", "card");
  awards.append(text("h2", "", `${say("Başarımlar", "Achievements")} ${got}/${ACHIEVEMENTS.length}`));
  const list = el("ul", "awards");
  for (const a of ACHIEVEMENTS) {
    const item = el("li", a.got(state) ? "met" : "");
    item.append(text("strong", "", `${a.got(state) ? "✓ " : ""}${a.name[lang]}`), text("span", "muted", a.how[lang]));
    if (a.got(state)) {
      const on = shown.includes(a.id);
      const pick = btn(on ? say("Vitrinden al", "Take off display") : say("Vitrine koy", "Display"), () => {
        state.growth.showcase = on ? shown.filter((id) => id !== a.id) : [...shown, a.id];
        host.persist();
        page.replaceWith(growthPage(host));
      }, "quiet");
      pick.disabled = !on && shown.length >= 3;
      item.append(pick);
    }
    list.append(item);
  }
  awards.append(list, finishRow(host, redraw));
  const found = HIDDEN.filter((h) => h.got(state));
  awards.append(text("p", "muted", say(`Gizli başarımlar: ${found.length}/${HIDDEN.length}`, `Hidden achievements: ${found.length}/${HIDDEN.length}`)));
  if (found.length) {
    const secret = el("ul", "awards");
    for (const h of found) {
      const item = el("li", "met");
      item.append(text("strong", "", `✓ ${h.name[lang]}`), text("span", "muted", h.how[lang]));
      secret.append(item);
    }
    awards.append(secret);
  }
  const practice = el("div", "grid cards");
  practice.append(...practiceCards(host));
  if (host.visit) page.append(visitCard(host, host.visit));
  page.append(topRow, picks, weekCard(host), practice, showcaseCard(host), charts);
  const wind = bestWind(state.growth.groups);
  if (wind !== null) page.append(text("p", "muted", say(`En küçük rüzgâr hatan, arka arkaya beş grupta: ${num(wind, 2, lang)} MOA.`, `Your smallest wind error over five groups in a row: ${num(wind, 2, lang)} MOA.`)));
  if (zero !== null) page.append(text("p", "muted", say(`Tüfeği ilk kez ${zero} mermide sıfırladın.`, `You first zeroed the rifle after ${zero} rounds.`)));
  page.append(career, masteryCard(host), awards);
  return page;
}

/** What the visit brought, how it compares, and one thing to do next. */
function visitCard(host: GrowthHost, v: Visit): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const { units } = host.state;
  const card = el("section", "card visit");
  const moa = (n: number) => `${num(n, 2, lang)} MOA`;
  const change = v.before === null ? null : v.meanMoa - v.before;
  card.append(
    text("h2", "", say("Son oturum", "Last visit")),
    text("p", "trend-now", moa(v.meanMoa)),
    text("p", "", say(`${v.groups} grup, ${v.rounds} mermi. En iyisi ${formatRangeM(v.bestRangeM, units)}, ${moa(v.bestMoa)}.`, `${v.groups} group${v.groups === 1 ? "" : "s"}, ${v.rounds} rounds. Best at ${formatRangeM(v.bestRangeM, units)}: ${moa(v.bestMoa)}.`)),
  );
  if (change !== null) card.append(text("p", "muted", Math.abs(change) < 0.05 ? say("Önceki gruplarınla aynı.", "Same as your groups before it.") : change < 0 ? say(`Önceki gruplarından ${moa(change)} daha küçük.`, `${moa(change)} smaller than your groups before it.`) : say(`Önceki gruplarından ${moa(change)} daha büyük.`, `${moa(change)} larger than your groups before it.`)));
  card.append(btn(say("Sıradaki çalışma", "Next exercise"), () => document.querySelector(".practice-plan")?.scrollIntoView({ behavior: "smooth" }), "quiet"));
  return card;
}

/** Five goals from Monday to Sunday, the player's division, and the weeks behind. */
function weekCard(host: GrowthHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const today = dayNumber(new Date());
  const monday = weekStart(today);
  const met = weekMet(monday, state.growth.groups, state.growth.daily);
  const left = monday + 7 - today;
  const card = el("section", "card week-goals");
  card.append(text("h2", "", `${say("Haftanın hedefleri", "Goals of the week")} ${met.filter(Boolean).length}/5`));
  const list = el("ul", "checks");
  weekGoals(monday).forEach((g, i) => list.append(text("li", met[i] ? "met" : "", `${met[i] ? "✓ " : ""}${GOAL_SKILLS[g.skill][lang]}: ${g.words[lang]}`)));
  card.append(list, text("p", "muted", left === 1 ? say("Bugün son gün.", "Last day today.") : say(`${left} gün kaldı.`, `${left} days left.`)));
  const rank = division(state.growth.groups);
  card.append(text("p", "", rank ? say(`Lig: ${DIVISIONS[rank.id].tr}. Son gruplarında tipik hata ${num(rank.moa, 2, lang)} MOA.`, `Division: ${DIVISIONS[rank.id].en}. Typical error of your last groups: ${num(rank.moa, 2, lang)} MOA.`) : say("Ligin, 100 m ve ötesinde beş gruptan sonra belli olur.", "Your division shows after five groups at 100 m or further.")));
  const past = Object.entries(state.growth.weeks ?? {}).filter(([id]) => Number(id) < monday).sort((a, b) => Number(b[0]) - Number(a[0])).slice(0, 12);
  const courses = Object.entries(state.growth.daily).sort((a, b) => Number(b[0].slice(4)) - Number(a[0].slice(4))).slice(0, 14);
  if (past.length || courses.length) {
    const day = (n: number) => new Date(n * 86400000).toLocaleDateString(lang, { day: "numeric", month: "long", timeZone: "UTC" });
    const more = document.createElement("details");
    more.append(text("summary", "", say("Geçmiş", "History")));
    const old = el("ul", "");
    for (const [id, n] of past) old.append(text("li", "", say(`${day(Number(id))} haftası: ${n}/5 hedef`, `Week of ${day(Number(id))}: ${n}/5 goals`)));
    for (const [id, n] of courses) old.append(text("li", "", say(`${day(Number(id.slice(4)))}, günün görevi: ${n}/50`, `${day(Number(id.slice(4)))}, daily course: ${n}/50`)));
    more.append(old);
    card.append(more);
  }
  return card;
}

/** How well each range and each calibre is known: five different things to do with it. */
function masteryCard(host: GrowthHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const log = host.state.growth.groups;
  const card = el("section", "card mastery");
  card.append(text("h2", "", say("Ustalık", "Mastery")));
  const table = document.createElement("table");
  for (const [name, m] of [
    ...mapMastery(log).map((m) => [RANGE_MAPS.find((r) => r.id === m.id)?.name[lang] ?? m.id, m] as const),
    ...rifleMastery(log).map((m) => [m.id, m] as const),
  ]) {
    const row = document.createElement("tr");
    row.append(text("th", "", name), text("td", "", `${m.level}/${m.of}`), text("td", "muted", m.left.length ? `${say("Kalan", "Left")}: ${m.left.map((w) => w[lang]).join(", ")}` : say("Hepsi tamam", "All done")));
    table.append(row);
  }
  card.append(table.rows.length ? table : text("p", "muted", say("Poligonda bir grup bitince burada görünür.", "Shows after your first finished group on the range.")));
  const hours = (host.state.growth.playS ?? 0) / 3600;
  if (hours >= 1) {
    const m = milestone(Math.floor(hours), host.state);
    card.append(text("p", "", say(`Hatta ${m.hours} saat: ${m.rounds} mermi, ${m.groups} grup, ${m.ranges} ayrı mesafe.`, `${m.hours} hours on the line: ${m.rounds} rounds, ${m.groups} groups, ${m.ranges} distances.`)));
  }
  return card;
}

/** Up to three achievements, the favourite kit and the best group on paper. */
function showcaseCard(host: GrowthHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("section", "card showcase");
  card.append(text("h2", "", say("Vitrin", "Display")));
  const chosen = ACHIEVEMENTS.filter((a) => state.growth.showcase?.includes(a.id) && a.got(state));
  card.append(chosen.length ? text("p", "", chosen.map((a) => a.name[lang]).join(" · ")) : text("p", "muted", say("Aşağıdaki başarımlardan üçünü buraya koyabilirsin.", "You can put three of the achievements below here.")));
  const kit = state.kits?.[0];
  card.append(text("p", "", kit ? say(`Tüfeğin: ${kit.name}`, `Your rifle: ${kit.name}`) : say(`Tüfeğin: ${state.profile.name}`, `Your rifle: ${state.profile.name}`)));
  const best = state.growth.groups.filter((g) => g.holes?.length && g.shots >= 3 && g.rangeM >= 100).reduce<(typeof state.growth.groups)[number] | null>((a, g) => (!a || g.spreadMoa < a.spreadMoa ? g : a), null);
  if (best) {
    const label = `${formatRangeM(best.rangeM, state.units)}, ${best.shots} ${say("atış", "shots")}, ${num(best.spreadMoa, 2, lang)} MOA`;
    const shape = picture(best, label, groupInks(state.access.vision));
    if (shape) card.append(shape);
    card.append(text("p", "muted", `${say("En iyi kâğıdın", "Your best paper")}: ${label}`));
  }
  return card;
}

/** Lessons first, then ten questions about the player's own load. */
export function windPage(host: GrowthHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const page = el("main", "page wind-school");
  page.append(text("h1", "", say("Rüzgâr okulu", "Wind school")));
  const lessons = el("ol", "wind-lessons");
  for (const l of WIND_LESSONS) {
    const item = el("li", "");
    item.append(text("h3", "", l.title[lang]), text("p", "", l.text[lang]));
    lessons.append(item);
  }
  const exam = el("section", "card");
  const best = host.state.growth.windBest;
  const intro = () => {
    exam.replaceChildren(
      text("h2", "", say("Sınav", "Test")),
      text("p", "", say("On soru, kendi mermin için. Artıyı ne kadar ve hangi yana kaydıracağını seç.", "Ten questions about your own load. Choose how far and which way to hold.")),
      ...(best !== null ? [text("p", "muted", say(`En iyin ${best}/10.`, `Your best: ${best}/10.`))] : []),
      btn(say("Başla", "Start"), () => ask(windTest(1 + Math.random() * 1e6, host.shot()), 0, 0)),
    );
  };
  const ask = (test: ReturnType<typeof windTest>, i: number, right: number) => {
    if (i >= test.length) {
      host.state.growth.windBest = Math.max(host.state.growth.windBest ?? 0, right);
      host.persist();
      exam.replaceChildren(text("h2", "", `${right}/10`), text("p", "", right >= 8 ? say("Geçtin.", "Passed.") : say("Geçmek için sekiz gerekir. Saat yönü ve mesafe derslerine bak.", "Eight to pass. Look at the lessons on the clock and distance.")), btn(say("Yeni sınav", "New test"), intro));
      return;
    }
    const q = test[i];
    const said = text("p", "", "");
    said.setAttribute("role", "status");
    const row = el("div", "row");
    q.answers.forEach((a, k) => {
      const words = a === 0 ? say("Kaydırma", "No hold") : `${num(Math.abs(a), 1, lang)} MOA ${a > 0 ? say("sağa", "right") : say("sola", "left")}`;
      const b = btn(words, () => {
        for (const other of row.querySelectorAll("button")) other.disabled = true;
        const ok = k === q.right;
        b.classList.add(ok ? "right" : "wrong");
        row.children[q.right].classList.add("right");
        said.textContent = ok ? say("Doğru.", "Right.") : say("Yanlış. Doğrusu işaretli. Artı rüzgârın geldiği yöne kayar.", "Wrong. The right one is marked. The cross goes toward the wind.");
        const next = btn(say("Sonraki", "Next"), () => ask(test, i + 1, right + (ok ? 1 : 0)));
        exam.append(next);
        next.focus();
      }, "quiet");
      row.append(b);
    });
    exam.replaceChildren(text("h2", "", say(`Soru ${i + 1}/10`, `Question ${i + 1}/10`)), text("p", "wind-q", say(`${q.rangeM} m. Rüzgâr saat ${q.clock} yönünden, ${q.speedMps} m/s.`, `${q.rangeM} m. Wind from ${q.clock} o'clock, ${q.speedMps} m/s.`)), row, said);
  };
  intro();
  page.append(lessons, exam);
  return page;
}

export function glossaryCard(lang: Lang): HTMLElement {
  const box = document.createElement("details");
  box.className = "card glossary";
  box.append(text("summary", "", lang === "tr" ? "Sözlük" : "Glossary"));
  const list = el("dl", "");
  for (const g of GLOSSARY) list.append(text("dt", "", g.term), text("dd", "", g[lang]));
  box.append(list);
  return box;
}

