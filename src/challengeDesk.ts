/** The cards for shooting against others: today's course, a friend's code, the month with one rifle, and the colours earned on the way. */
import { btn, el, text } from "./dom";
import { formatRangeM } from "./ballistics/units";
import { FINISHES, finishOf, nextFinish } from "./data/finishes";
import type { StageSpec } from "./data/stages";
import { challengeCode, compare, keepRival, monthlyCourse, OPEN_DAYS, readChallenge, scoreOf, untilTomorrow, type Attempt, type Rival } from "./game/challenge";
import { targetById } from "./data/targets";
import { ACHIEVEMENTS, dayNumber } from "./game/growth";
import { num } from "./game/hitReport";
import { windText } from "./game/readouts";
import type { GrowthHost } from "./growthDesk";
import { RANGE_MAPS } from "./data/maps";

const sayer = (host: GrowthHost) => (tr: string, en: string) => (host.lang() === "tr" ? tr : en);

/** Rifle, range, distance and wind of a course, and how long it stays. */
export function courseFacts(host: GrowthHost, spec: StageSpec): HTMLElement {
  const say = sayer(host);
  const lang = host.lang();
  const { h, m } = untilTomorrow(new Date());
  const list = el("dl", "facts");
  for (const [k, v] of [
    [say("Tüfek", "Rifle"), host.state.profile.name],
    [say("Poligon", "Range"), RANGE_MAPS.find((r) => r.id === spec.mapId)?.name[lang] ?? spec.mapId],
    [say("Mesafe", "Distance"), formatRangeM(spec.parts[0].distanceM, host.state.units)],
    [say("Rüzgâr", "Wind"), `${windText(spec.windMps, lang)}, ${say("saat", "from")} ${Math.round(spec.windClock)}${say(" yönünden", " o'clock")}`],
    [say("Yenisine", "Next one in"), h ? say(`${h} saat ${m} dakika`, `${h} h ${m} min`) : say(`${m} dakika`, `${m} min`)],
  ]) list.append(text("dt", "", k), text("dd", "", v));
  return list;
}

const NS = "http://www.w3.org/2000/svg";
/** The sheet itself with the five holes in it, to scale. */
function paper(a: Attempt, label: string): SVGElement {
  const face = targetById("mishen4");
  const [w, h] = [face.widthM * 100, face.heightM * 100];
  const make = (tag: string, at: Record<string, string | number>) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(at)) n.setAttribute(k, String(v));
    return n;
  };
  const svg = make("svg", { viewBox: `${-w / 2} ${-h / 2} ${w} ${h}`, class: "rival-sheet", role: "img", "aria-label": label }) as SVGElement;
  for (const ring of [...face.rings].sort((x, y) => y.diameterM - x.diameterM)) svg.append(make("circle", { r: ring.diameterM * 50 }));
  // A real hole of 5.7 mm would vanish at this size.
  for (const [x, y] of a.holes) if (Math.abs(x) <= w / 2 && Math.abs(y) <= h / 2) svg.append(make("circle", { cx: x, cy: -y, r: w / 45, class: "hole" }));
  return svg;
}

function duel(host: GrowthHost, r: Rival): HTMLElement {
  const say = sayer(host);
  const box = el("article", "rival");
  if (!r.mine) {
    const left = r.day + OPEN_DAYS - dayNumber(new Date());
    box.append(
      text("strong", "", r.name),
      text("p", "", left < 0 ? say("Süresi geçti.", "It is over.") : say(`Kâğıdı, sen atınca açılır. ${left ? `${left} gün kaldı.` : "Bugün son gün."}`, `Their paper opens once you have shot. ${left ? `${left} days left.` : "Last day today."}`)),
    );
    if (left >= 0) box.append(btn(say("Karşılık ver", "Answer it"), () => host.go(`/stage/vs-${r.id}`)));
    return box;
  }
  const won = compare(r.mine, r);
  box.append(text("strong", "", won > 0 ? say(`${r.name} karşısında kazandın`, `You beat ${r.name}`) : won < 0 ? say(`${r.name} kazandı`, `${r.name} won`) : say(`${r.name} ile berabere`, `Even with ${r.name}`)));
  const row = el("div", "rival-papers");
  for (const [who, a] of [[say("Sen", "You"), r.mine], [r.name, r]] as const) {
    const s = scoreOf(a);
    const words = `${who}: ${s.score}/50, ${s.xs}X`;
    const side = el("figure", "");
    const off = a.holes.length - s.hits;
    side.append(paper(a, words), text("figcaption", "", words), text("small", "muted", `${a.kit}${off ? say(`, ${off} atış kâğıtta yok`, `, ${off} off the paper`) : ""}`));
    row.append(side);
  }
  box.append(row);
  return box;
}

export function challengeCard(host: GrowthHost, today: StageSpec, redraw: () => void): HTMLElement {
  const { growth } = host.state;
  const say = sayer(host);
  const card = el("section", "card challenge");
  card.append(text("h2", "", say("Arkadaşınla yarış", "Shoot against a friend")));
  const mine = growth.first?.find((a) => `day-${a.day}` === today.id);
  if (mine) {
    const name = Object.assign(document.createElement("input"), { maxLength: 24, value: mine.name });
    name.setAttribute("aria-label", say("Adın", "Your name"));
    name.placeholder = say("Adın", "Your name");
    const out = Object.assign(document.createElement("input"), { readOnly: true, hidden: true });
    out.setAttribute("aria-label", say("Gönderilecek kod", "Code to send"));
    out.addEventListener("focus", () => out.select());
    const said = text("p", "note", say("Kod, günün görevindeki ilk denemeni taşır.", "The code carries your first attempt at today's course."));
    const row = el("div", "row");
    row.append(name, btn(say("Kodu kopyala", "Copy the code"), async () => {
      mine.name = name.value.trim();
      host.persist();
      out.value = challengeCode({ ...mine, name: mine.name || say("Arkadaşın", "Your friend") });
      out.hidden = false;
      said.textContent = await navigator.clipboard.writeText(out.value).then(() => say("Kopyalandı. Arkadaşın bu sayfaya yapıştırır.", "Copied. Your friend pastes it on this page."), () => say("Aşağıdaki satırı kopyala.", "Copy the line below."));
    }));
    card.append(row, said, out);
  } else card.append(text("p", "", say("Önce günün görevini at. İlk denemen koda girer.", "Shoot today's course first. Your first attempt goes into the code.")));
  const code = document.createElement("input");
  code.placeholder = say("Gelen kod", "Code you were sent");
  code.setAttribute("aria-label", code.placeholder);
  const answer = text("p", "note", "");
  answer.setAttribute("role", "status");
  const take = el("div", "row");
  take.append(code, btn(say("Aç", "Open"), () => {
    const got = readChallenge(code.value, dayNumber(new Date()));
    if (got === "broken") answer.textContent = say("Bu kod okunamadı. Tamamını kopyaladığından emin ol.", "This code could not be read. Make sure you copied all of it.");
    else if (got === "late") answer.textContent = say(`Bu meydan okumanın ${OPEN_DAYS} günü dolmuş.`, `The ${OPEN_DAYS} days of this challenge are over.`);
    else {
      const own = growth.first?.find((a) => a.day === got.day);
      growth.rivals = keepRival(growth.rivals ?? [], { ...got, ...(own ? { mine: own } : {}) });
      host.persist();
      redraw();
    }
  }, "quiet"));
  card.append(take, answer, ...(growth.rivals ?? []).slice(0, 5).map((r) => duel(host, r)));
  return card;
}

export function monthCard(host: GrowthHost): HTMLElement {
  const lang = host.lang();
  const say = sayer(host);
  const spec = monthlyCourse(new Date());
  const best = host.state.stageBest[spec.id]?.meanMoa;
  const card = el("section", "card");
  card.append(
    text("h2", "", spec.name[lang]),
    text("p", "", spec.brief[lang]),
    text("p", "muted", best == null ? say("Bu ay daha bitirmedin.", "Not finished yet this month.") : say(`Bu ayki en iyin ${num(best, 2, lang)} MOA.`, `Your best this month: ${num(best, 2, lang)} MOA.`)),
    btn(say("Poligona geç", "Go to the line"), () => host.go(`/stage/${spec.id}`)),
  );
  const old = Object.entries(host.state.stageBest).filter(([id, r]) => id.startsWith("month-") && id !== spec.id && r?.meanMoa != null).sort((a, b) => b[0].localeCompare(a[0]));
  if (old.length) {
    const more = document.createElement("details");
    const list = el("ul", "");
    for (const [id, r] of old.slice(0, 12)) list.append(text("li", "", `${new Date(`${id.slice(6)}-01T00:00:00Z`).toLocaleDateString(lang, { month: "long", year: "numeric", timeZone: "UTC" })}: ${num(r!.meanMoa!, 2, lang)} MOA`));
    more.append(text("summary", "", say("Geçmiş aylar", "Earlier months")), list);
    card.append(more);
  }
  return card;
}

/** What is open, what comes next and what it takes. */
export function finishRow(host: GrowthHost, redraw: () => void): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = sayer(host);
  const got = ACHIEVEMENTS.filter((a) => a.got(state)).length;
  const on = finishOf(state.growth.finish, got);
  const box = el("div", "finishes");
  box.append(text("h3", "", say("Tüfeğin rengi", "Colour of the rifle")));
  const row = el("div", "row");
  row.setAttribute("role", "group");
  for (const f of FINISHES) {
    const b = btn(f.name[lang], () => {
      state.growth.finish = f.id;
      host.persist();
      redraw();
    }, f === on ? "" : "quiet");
    const tone = (f.rgb ?? [0.012, 0.012, 0.012]).map((v) => Math.round(255 * Math.min(1, v * 2) ** (1 / 2.2)));
    const dot = el("i", "swatch");
    dot.style.background = `rgb(${tone.join()})`;
    b.prepend(dot);
    b.disabled = f.from > got;
    b.setAttribute("aria-pressed", String(f === on));
    if (b.disabled) b.title = say(`${f.from} başarımla açılır.`, `Opens at ${f.from} achievements.`);
    row.append(b);
  }
  const next = nextFinish(got);
  box.append(row, text("p", "muted", next ? say(`Sıradaki renk ${next.name.tr.toLocaleLowerCase("tr")}. ${next.from - got} başarım daha gerekiyor.`, `Next colour: ${next.name.en.toLowerCase()}. ${next.from - got} more achievements needed.`) : say("Bütün renkler açık.", "All colours are open.")));
  return box;
}
