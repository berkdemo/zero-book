/** The practice cards of the progress page: today's plan, the week, the calendar, and days on a real range. */
import { btn, el, text } from "./dom";
import type { GrowthHost } from "./growthDesk";
import { dayNumber } from "./game/growth";
import { length, num } from "./game/hitReport";
import { bests, dayOf, gentleStreak, monthGrid, planFor, readSkills, realFault, realMoa, realTotals, weeks, type PracticeSkill, type RealSession } from "./game/practice";

type Words = { tr: string; en: string };
const EXERCISE: Record<PracticeSkill, { name: Words; does: Words; path: string }> = {
  zero: { name: { tr: "Sıfır", en: "Zero" }, does: { tr: "100 m'de üç atış, ortasını bul, düzelt, üç atışla doğrula. 3 dakika.", en: "Three shots at 100 m, find the centre, correct, confirm with three more. 3 minutes." }, path: "/sandbox" },
  trigger: { name: { tr: "Tetik", en: "Trigger" }, does: { tr: "100 m'de iki beşli grup. Her atışta yalnız tetiği düşün. 4 dakika.", en: "Two five-shot groups at 100 m. Think only of the trigger. 4 minutes." }, path: "/sandbox" },
  distance: { name: { tr: "Mesafe geçişi", en: "Changing distance" }, does: { tr: "200, 300, sonra yine 200 m. Her birinde kuleyi kur ve bir atış yap. 3 dakika.", en: "200, 300, then 200 m again. Dial and fire one shot at each. 3 minutes." }, path: "/sandbox" },
  wind: { name: { tr: "Rüzgâr", en: "Wind" }, does: { tr: "200 m'de beş atış. Kuleye dokunma, rüzgârı artıyla karşıla. 3 dakika.", en: "Five shots at 200 m. Leave the turret, hold for the wind. 3 minutes." }, path: "/sandbox" },
  position: { name: { tr: "Duruş", en: "Position" }, does: { tr: "Tezgâhtan kalk. 100 m'de yatarak beş, diz çökerek beş atış. 4 dakika.", en: "Leave the bench. Five shots prone and five kneeling at 100 m. 4 minutes." }, path: "/sandbox" },
};

const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function practiceCards(host: GrowthHost): HTMLElement[] {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const { growth } = state;
  const today = dayNumber(new Date());
  const moa = (v: number) => `${num(v, 2, lang)} MOA`;

  // Today's plan. What the player waves away stays away until tomorrow.
  const plan = el("section", "card practice-plan");
  const paintPlan = () => {
    const skipped = growth.skipped?.day === today ? growth.skipped.skills : [];
    const read = new Map(readSkills(growth.groups).map((r) => [r.skill, r]));
    const list = el("ol", "");
    for (const skill of planFor(growth.groups, skipped)) {
      const { name, does, path } = EXERCISE[skill];
      const r = read.get(skill)!;
      const item = el("li", "");
      const row = el("div", "row");
      row.append(btn(say("Başla", "Start"), () => host.go(path), "quiet"), btn(say("Bugün olmasın", "Not today"), () => {
        growth.skipped = { day: today, skills: [...skipped, skill] };
        host.persist();
        paintPlan();
      }, "quiet"));
      item.append(
        text("strong", "", name[lang]),
        text("p", "", does[lang]),
        text("p", "muted", r.moa === null ? say("Bunu gösteren grubun daha yok.", "No group shows this yet.") : say(`Son ${r.groups} grupta ortalama hata ${moa(r.moa)}.`, `Mean error over the last ${r.groups} groups: ${moa(r.moa)}.`)),
        row,
      );
      list.append(item);
    }
    plan.replaceChildren(text("h2", "", say("Bugün on dakikan varsa", "If you have ten minutes today")), list.children.length ? list : text("p", "muted", say("Bugünlük bu kadar.", "That is all for today.")));
  };
  paintPlan();

  const week = el("section", "card");
  const { now, before } = weeks(growth.groups, today);
  const practised = [...growth.groups.map((g) => dayOf(g.date)), ...Object.keys(growth.daily).map((k) => Number(k.slice(4)))];
  const run = gentleStreak(practised, today);
  week.append(text("h2", "", say("Son yedi gün", "The last seven days")));
  if (now.moa === null) week.append(text("p", "muted", say("Bu hafta grup atmadın.", "No groups this week.")));
  else {
    week.append(text("p", "trend-now", moa(now.moa)), text("p", "", say(`${now.groups} grubun ortalama açıklığı.`, `Mean size of ${now.groups} groups.`)));
    if (before.moa !== null) {
      const d = now.moa - before.moa;
      week.append(text("p", "muted", Math.abs(d) < 0.05 ? say("Önceki haftayla aynı.", "The same as the week before.") : say(`Önceki haftadan ${moa(Math.abs(d))} ${d < 0 ? "daha dar" : "daha geniş"}.`, `${moa(Math.abs(d))} ${d < 0 ? "tighter" : "wider"} than the week before.`)));
    }
  }
  if (run > 1) week.append(text("p", "muted", say(`${run} gün düzenli çalıştın. Haftada bir gün ara sayılmaz.`, `${run} days of steady practice. One day off a week does not break it.`)));
  const records = bests(growth.groups);
  if (records.length) {
    const table = el("table", "sheet-table");
    table.innerHTML = `<tr><th>${say("Mesafe", "Distance")}</th><th>${say("En iyi grup", "Best group")}</th><th>${say("Atış", "Shots")}</th></tr>${records.map((r) => `<tr><td>${r.rangeM} m</td><td>${moa(r.spreadMoa)}</td><td>${r.shots}</td></tr>`).join("")}`;
    week.append(table);
  }

  return [plan, week, calendarCard(host), realCard(host)];
}

function calendarCard(host: GrowthHost): HTMLElement {
  const { growth } = host.state;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("section", "card practice-calendar");
  const start = new Date();
  let [year, month] = [start.getFullYear(), start.getMonth()];
  const games = new Map<string, number>();
  for (const g of growth.groups) games.set(g.date, (games.get(g.date) ?? 0) + 1);
  const paint = () => {
    const real = new Set((growth.real ?? []).map((r) => r.date));
    const title = new Date(Date.UTC(year, month, 1)).toLocaleDateString(lang, { month: "long", year: "numeric", timeZone: "UTC" });
    const move = (by: number) => {
      [year, month] = [year + Math.floor((month + by) / 12), (month + by + 12) % 12];
      paint();
    };
    const head = el("div", "row");
    const back = btn("‹", () => move(-1), "quiet");
    back.setAttribute("aria-label", say("Önceki ay", "Month before"));
    const next = btn("›", () => move(1), "quiet");
    next.setAttribute("aria-label", say("Sonraki ay", "Next month"));
    head.append(back, text("strong", "", title), next);
    const table = el("table", "");
    const names = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(lang, { weekday: "short", timeZone: "UTC" }));
    table.innerHTML = `<tr>${names.map((n) => `<th>${n}</th>`).join("")}</tr>`;
    for (const days of monthGrid(year, month)) {
      const tr = el("tr", "");
      for (const day of days) {
        const cell = text("td", "", day === null ? "" : String(day));
        const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const n = games.get(key);
        const notes = [n ? say(`${n} grup`, `${n} groups`) : "", real.has(key) ? say("gerçek poligon", "real range") : ""].filter(Boolean);
        if (n) cell.classList.add("game");
        if (real.has(key)) cell.classList.add("real");
        if (key === localDay()) cell.setAttribute("aria-current", "date");
        if (notes.length) {
          cell.title = notes.join(", ");
          cell.append(text("span", "sr-only", ` ${cell.title}`));
        }
        tr.append(cell);
      }
      table.append(tr);
    }
    card.replaceChildren(text("h2", "", say("Takvim", "Calendar")), head, table, text("p", "muted", say("Dolu gün: oyunda grup. Çerçeveli gün: gerçek poligon.", "Filled day: groups in the game. Framed day: a real range.")));
  };
  paint();
  card.addEventListener("real-changed", paint);
  return card;
}

/** Days on a real range. They are never mixed with the game's numbers. */
function realCard(host: GrowthHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("section", "card real-log");
  let gone: { at: number; item: RealSession } | null = null;
  const keep = () => {
    host.persist();
    document.querySelector(".practice-calendar")?.dispatchEvent(new Event("real-changed"));
    paint();
  };
  const paint = () => {
    const list = (state.growth.real ??= []);
    const sum = realTotals(list);
    const body = el("ul", "real-list");
    [...list].sort((a, b) => b.date.localeCompare(a.date)).forEach((r) => {
      const item = el("li", "");
      const size = realMoa(r);
      const line = [new Date(`${r.date}T00:00:00Z`).toLocaleDateString(lang, { timeZone: "UTC" }), r.rifle, r.ammo, `${r.rangeM} m`, say(`${r.rounds} mermi`, `${r.rounds} rounds`), size === null ? "" : `${length(r.spreadCm! / 100, state.units, lang)} (${num(size, 1, lang)} MOA, ${r.groupShots})`, r.weather].filter(Boolean).join(" · ");
      item.append(text("span", "", line), btn(say("Sil", "Delete"), () => {
        const at = list.indexOf(r);
        gone = { at, item: r };
        list.splice(at, 1);
        keep();
      }, "quiet"));
      body.append(item);
    });
    const undo = gone && btn(say("Silineni geri al", "Undo delete"), () => {
      list.splice(gone!.at, 0, gone!.item);
      gone = null;
      keep();
    }, "quiet");
    card.replaceChildren(
      text("h2", "", say("Gerçek poligon defteri", "Real range log")),
      text("p", "muted", say("Gerçekte attıklarını buraya yaz. Oyundaki sayılara karışmaz.", "Write down what you shoot for real. It never mixes with the game's numbers.")),
      ...(sum.visits ? [text("p", "", [say(`${sum.visits} gün, ${sum.rounds} mermi`, `${sum.visits} days, ${sum.rounds} rounds`), sum.cost ? say(`toplam ${num(sum.cost, 0, lang)}`, `total cost ${num(sum.cost, 0, lang)}`) : "", sum.moa === null ? "" : say(`ortalama grup ${num(sum.moa, 2, lang)} MOA`, `mean group ${num(sum.moa, 2, lang)} MOA`)].filter(Boolean).join(" · "))] : []),
      body,
      ...(undo ? [undo] : []),
      form(list),
    );
  };
  const form = (list: RealSession[]) => {
    const fold = document.createElement("details");
    fold.append(text("summary", "", say("Gün ekle", "Add a day")));
    const box = document.createElement("form");
    box.noValidate = true;
    box.className = "real-form";
    const last = list.at(-1);
    const field = (name: string, label: string, type: string, value: string) => {
      const row = el("label", "setting-row");
      const input = document.createElement("input");
      Object.assign(input, { name, type, value, autocomplete: "off" });
      if (type === "text" && !["rifle", "ammo", "weather"].includes(name)) input.inputMode = "decimal";
      row.append(document.createTextNode(label), input);
      box.append(row);
      return input;
    };
    const inputs: Record<string, HTMLInputElement> = {
      date: field("date", say("Gün", "Day"), "date", localDay()),
      rifle: field("rifle", say("Tüfek", "Rifle"), "text", last?.rifle ?? state.profile.name),
      ammo: field("ammo", say("Mermi", "Ammunition"), "text", last?.ammo ?? ""),
      rangeM: field("rangeM", say("Mesafe, m", "Distance, m"), "text", String(last?.rangeM ?? 100)),
      rounds: field("rounds", say("Atılan mermi", "Rounds fired"), "text", ""),
      groupShots: field("groupShots", say("Ölçtüğün gruptaki atış", "Shots in the measured group"), "text", "5"),
      spreadCm: field("spreadCm", say("O grubun açıklığı, cm (boş olabilir)", "Size of that group, cm (may be empty)"), "text", ""),
      price: field("price", say("Bir merminin fiyatı (boş olabilir)", "Price of one round (may be empty)"), "text", last?.price ? String(last.price) : ""),
      weather: field("weather", say("Hava", "Weather"), "text", ""),
    };
    const fault = text("p", "fault", "");
    fault.setAttribute("role", "alert");
    const RIGHT: Partial<Record<keyof RealSession, string>> = {
      date: say("Gün geçerli ve bugünden ileri olmamalı.", "The day must be real and not in the future."),
      rifle: say("Tüfeğin adını yaz.", "Name the rifle."),
      rangeM: say("Mesafe 5 ile 3000 m arasında olmalı.", "Distance must be 5 to 3000 m."),
      rounds: say("Mermi sayısı 1 ile 5000 arasında olmalı.", "Rounds must be 1 to 5000."),
      spreadCm: say("Grup 0,1 ile 500 cm arasında olmalı.", "The group must be 0.1 to 500 cm."),
      price: say("Fiyat sıfır ya da üstü bir sayı olmalı.", "The price must be zero or more."),
    };
    const n = (name: string) => Number(inputs[name].value.trim().replace(",", "."));
    box.append(fault, Object.assign(btn(say("Kaydet", "Save"), () => {}), { type: "submit" }), btn(say("Hedefin fotoğrafını ölç", "Measure a photo of the target"), () => host.go("/paper"), "quiet"));
    box.addEventListener("submit", (e) => {
      e.preventDefault();
      const entry: RealSession = {
        id: `${Date.now()}`, date: inputs.date.value, rifle: inputs.rifle.value.trim(), ammo: inputs.ammo.value.trim(), rangeM: n("rangeM"), rounds: Math.round(n("rounds")),
        spreadCm: inputs.spreadCm.value.trim() ? n("spreadCm") : null, groupShots: Math.max(2, Math.round(n("groupShots")) || 5), weather: inputs.weather.value.trim(), price: n("price"),
      };
      const wrong = realFault(entry, localDay());
      for (const [name, input] of Object.entries(inputs)) input.setAttribute("aria-invalid", String(name === wrong));
      if (wrong) {
        fault.textContent = RIGHT[wrong] ?? "";
        inputs[wrong].focus();
        return;
      }
      list.push(entry);
      keep();
    });
    fold.append(box);
    return fold;
  };
  paint();
  return card;
}
