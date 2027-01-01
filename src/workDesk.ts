/** The question lessons of the Academy: the list, one lesson at a time, and the questions that went wrong before. */
import { btn, el, text } from "./dom";
import type { SavedState } from "./data/schema";
import { ALL_BOOKS, bookById, isRight, laidOut, placement, reviewAsks, seeded, type Ask, type Kit, type Tier } from "./data/workbook";
import { num } from "./game/hitReport";
import { typed } from "./game/kits";

export interface WorkHost {
  state: SavedState;
  lang: () => "tr" | "en";
  kit: () => Kit;
  persist: () => void;
  go: (path: string) => void;
  done: () => void;
}

type Level = SavedState["workbook"]["level"];
const TIERS: [Tier, { tr: string; en: string }][] = [
  ["basic", { tr: "Başlangıç", en: "First steps" }],
  ["after", { tr: "Sıfırdan sonra", en: "After the zero" }],
  ["senior", { tr: "İleri", en: "Advanced" }],
];

/** The card on the Academy page. */
export function workCard(host: WorkHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const { workbook, growth } = host.state;
  const box = el("section", "card workbooks");
  box.append(text("h2", "", say("Soru dersleri", "Question lessons")), text("p", "muted", say("Sorular senin tüfeğinin ve merminin sayılarıyla gelir.", "The questions come with the numbers of your own rifle and load.")));

  const last = [...growth.groups].reverse().find((g) => g.shots >= 3);
  const start = el("div", "row");
  const advised = last ? placement(last.spreadMoa) : null;
  start.append(
    text("p", "", last ? say(`Son grubun ${num(last.spreadMoa, 1, lang)} MOA. Önerilen yer: ${TIERS.find(([id]) => id === advised)![1].tr}.`, `Your last group was ${num(last.spreadMoa, 1, lang)} MOA. Suggested place to begin: ${TIERS.find(([id]) => id === advised)![1].en}.`) : say("Nereden başlayacağını bilmiyorsan 100 m'de üç atış yap.", "Not sure where to begin? Fire three shots at 100 m.")),
    btn(last ? say("Yeniden üç atış", "Three new shots") : say("Üç atış yap", "Fire three"), () => host.go("/sandbox"), "quiet"),
  );
  box.append(start, levelRow(host));
  const missed = new Set(workbook.missed).size;
  if (missed) box.append(btn(say(`Yanlışlarını tekrar et (${Math.min(5, missed)})`, `Repeat what went wrong (${Math.min(5, missed)})`), () => host.go("/workbook/review")));

  for (const [tier, name] of TIERS) {
    const books = ALL_BOOKS.filter((b) => b.tier === tier);
    const left = books.filter((b) => !workbook.done.includes(b.id));
    const head = el("div", "row workbook-tier");
    head.append(text("h3", "", name[lang]));
    if (left.length) head.append(btn(say("Bunları biliyorum", "I know these"), () => {
      workbook.done.push(...left.map((b) => b.id));
      host.persist();
      box.replaceWith(workCard(host));
    }, "quiet"));
    const list = el("div", "lesson-list");
    for (const b of books) {
      const done = workbook.done.includes(b.id);
      const item = document.createElement("button");
      item.type = "button";
      item.className = `lesson-item${done ? " done" : ""}`;
      item.dataset.book = b.id;
      const words = el("span", "");
      words.append(text("strong", "", b.title[lang]), el("br", ""), text("span", "muted", b.goal[lang]));
      item.append(words, text("span", "", done ? say("Bitti", "Done") : workbook.at[b.id] ? say("Yarım", "Begun") : say("Aç", "Open")));
      item.addEventListener("click", () => host.go(`/workbook/${b.id}`));
      list.append(item);
    }
    box.append(head, list);
  }
  return box;
}

function levelRow(host: WorkHost): HTMLElement {
  const lang = host.lang();
  const levels: [Level, string][] = lang === "tr" ? [["guided", "Yardımlı: ipucu baştan açık"], ["standard", "Normal: ipucu istersen"], ["pro", "İpucusuz"]] : [["guided", "Guided: hint shown"], ["standard", "Standard: hint on request"], ["pro", "No hints"]];
  const label = el("label", "field");
  const select = document.createElement("select");
  for (const [id, name] of levels) select.add(new Option(name, id, false, id === host.state.workbook.level));
  select.addEventListener("change", () => {
    host.state.workbook.level = select.value as Level;
    host.persist();
  });
  label.append(document.createTextNode(lang === "tr" ? "Anlatım" : "Teaching"), select);
  return label;
}

export function workPage(host: WorkHost, id: string): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const { workbook } = host.state;
  const page = el("main", "page workbook");
  const book = bookById(id);
  const review = id === "review";
  const back = btn(say("← Akademi", "← Academy"), () => host.go("/academy"), "quiet");
  if (!book && !review) {
    page.append(back, text("h1", "", say("Böyle bir ders yok", "There is no such lesson")));
    return page;
  }
  // Leaving halfway keeps the same questions and the same place.
  const place = (book && workbook.at[book.id]) || { step: 0, seed: Math.floor(Math.random() * 1e9) };
  const asks = (book ? book.asks(host.kit(), lang, seeded(place.seed)) : reviewAsks(workbook.missed, host.kit(), lang, seeded(place.seed))).map((a, i) => laidOut(a, seeded(place.seed + i + 1)));
  const card = el("section", "card workbook-ask");
  page.append(back, text("h1", "", book ? book.title[lang] : say("Yanlışların tekrarı", "What went wrong, again")), text("p", "", book ? book.goal[lang] : say("Doğru bildiğin soru listeden çıkar.", "A question you get right leaves the list.")), card);
  let right = 0;

  const finish = () => {
    if (book) {
      delete workbook.at[book.id];
      if (!workbook.done.includes(book.id)) workbook.done.push(book.id);
      host.done();
    }
    host.persist();
    const next = ALL_BOOKS.find((b) => !workbook.done.includes(b.id));
    const row = el("div", "row");
    if (next) row.append(btn(say(`Sıradaki: ${next.title.tr}`, `Next: ${next.title.en}`), () => host.go(`/workbook/${next.id}`), "primary"));
    row.append(btn(say("Poligonda dene", "Try it on the range"), () => host.go("/sandbox"), "quiet"), btn(say("Akademi", "Academy"), () => host.go("/academy"), "quiet"));
    card.replaceChildren(
      text("h2", "", asks.length ? say("Ders bitti", "Lesson done") : say("Tekrar edilecek yanlışın yok", "Nothing to repeat")),
      ...(asks.length && right + place.step >= asks.length ? [text("p", "", say("Hepsini ilk seferde bildin.", "All right at the first try."))] : []),
      row,
    );
    row.querySelector("button")?.focus();
  };

  const paint = (i: number) => {
    const a = asks[i];
    if (!a) return finish();
    card.replaceChildren(text("p", "muted", `${i + 1} / ${asks.length}`), text("h2", "workbook-question", a.ask));
    const hint = text("p", "note", a.hint);
    if (workbook.level === "guided") card.append(hint);
    const settle = (given: number, mark: () => void) => {
      const ok = isRight(a, given);
      mark();
      if (ok) {
        right += 1;
        if (review) workbook.missed = workbook.missed.filter((m) => m !== a.id);
      } else if (!review) workbook.missed = [...workbook.missed, a.id].slice(-40);
      if (book) workbook.at[book.id] = { ...place, step: i + 1 };
      host.persist();
      card.querySelector(".workbook-hint")?.remove();
      card.append(verdict(a, ok), next(i));
      card.querySelector<HTMLButtonElement>(".workbook-next")!.focus();
    };
    if (a.answer.kind === "pick") {
      const choice = a.answer;
      const list = el("div", "workbook-options");
      const buttons = choice.options.map((option, n) =>
        btn(option, () =>
          settle(n, () =>
            buttons.forEach((b, k) => {
              b.disabled = true;
              if (k === choice.right) b.classList.add("right");
              else if (k === n) b.classList.add("wrong");
            }),
          ),
        ),
      );
      list.append(...buttons);
      card.append(list);
    } else {
      const form = el("form", "row workbook-number") as HTMLFormElement;
      const input = Object.assign(document.createElement("input"), { type: "text", inputMode: "decimal", autocomplete: "off" });
      input.setAttribute("aria-label", a.ask);
      const send = btn(say("Cevapla", "Answer"), () => undefined, "primary");
      send.type = "submit";
      form.append(input, text("span", "", a.answer.unit), send);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const given = typed(input.value);
        if (!Number.isFinite(given)) {
          input.setAttribute("aria-invalid", "true");
          input.focus();
          return;
        }
        settle(given, () => (input.disabled = send.disabled = true));
      });
      card.append(form);
    }
    if (workbook.level === "standard") {
      const ask = btn(say("İpucu", "Hint"), () => ask.replaceWith(hint), "quiet");
      ask.classList.add("workbook-hint");
      card.append(ask);
    }
  };

  const verdict = (a: Ask, ok: boolean) => {
    const box = el("div", `workbook-verdict${ok ? " ok" : ""}`);
    box.setAttribute("role", "status");
    const was = a.answer.kind === "number" && !ok ? say(` Cevap: ${num(a.answer.value, a.answer.value % 1 ? 1 : 0, lang)} ${a.answer.unit}.`, ` Answer: ${num(a.answer.value, a.answer.value % 1 ? 1 : 0, lang)} ${a.answer.unit}.`) : "";
    box.append(text("strong", "", ok ? say("Doğru.", "Right.") : say("Yanlış.", "Not quite.") + was), text("p", "", a.why));
    if (a.sum) {
      const more = document.createElement("details");
      more.append(text("summary", "", say("Hesabı göster", "Show calculation")), text("p", "", a.sum));
      box.append(more);
    }
    return box;
  };
  const next = (i: number) => {
    const b = btn(i + 1 < asks.length ? say("Sonraki soru", "Next question") : say("Bitir", "Finish"), () => paint(i + 1), "primary");
    b.classList.add("workbook-next");
    return b;
  };
  paint(Math.min(place.step, asks.length));
  return page;
}
