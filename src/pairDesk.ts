/** Two players, one computer: the card on the Together page and the bar over the range. */
import { btn, el, labeled, text } from "./dom";
import { num } from "./game/hitReport";
import { finishGroup, meanOf, over, startPair, turnOf, winner, type Pair } from "./game/pair";

type Lang = "tr" | "en";
interface Host {
  lang: () => Lang;
  go: (path: string) => void;
  render: () => void;
  /** Clears the target for the next player. */
  clear: () => void;
  groupSize: () => number;
}

let pair: Pair | null = null;
export const pairOn = (): boolean => pair !== null;
export function pairGroup(moa: number): void {
  if (pair) pair = finishGroup(pair, moa);
}

const names = (lang: Lang): [string, string] => (lang === "tr" ? ["1. oyuncu", "2. oyuncu"] : ["Player 1", "Player 2"]);

export function pairCard(host: Host): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("article", "stage-card pair-card");
  const input = (label: string, value: string) => {
    const i = Object.assign(document.createElement("input"), { value, maxLength: 20, autocomplete: "off" });
    card.append(labeled(label, i));
    return i;
  };
  card.append(
    text("h2", "", say("Aynı bilgisayarda iki kişi", "Two on one computer")),
    text("p", "", say(`Sırayla ${host.groupSize()} atışlık grup atarsınız. Ortalaması dar olan kazanır. Kâğıdı ıskalayan mermi, ortadan uzaklığı kadar sayılır.`, `You take turns with groups of ${host.groupSize()}. The smaller mean wins. A shot off the paper counts by its distance from the centre.`)),
  );
  const [first, second] = names(lang);
  const a = input(say("Birinci oyuncu", "First player"), pair?.names[0] ?? first);
  const b = input(say("İkinci oyuncu", "Second player"), pair?.names[1] ?? second);
  const rounds = document.createElement("select");
  for (const n of [1, 2, 3, 5]) rounds.add(new Option(String(n), String(n), false, n === (pair?.rounds ?? 2)));
  card.append(labeled(say("Kişi başı grup", "Groups each"), rounds), btn(say("Poligona geç", "Go to the range"), () => {
    pair = startPair(a.value, b.value, Number(rounds.value), names(lang));
    host.go("/sandbox");
    host.clear();
  }));
  if (pair) card.append(btn(say("Süren maça dön", "Back to the match"), () => host.go("/sandbox"), "quiet"));
  return card;
}

/** Whose turn it is, both scores, and the way on. */
export function pairBar(host: Host): HTMLElement | null {
  if (!pair) return null;
  const p = pair;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const bar = el("div", "scout-bar together-bar host pair-bar");
  bar.setAttribute("role", "status");
  const moa = (v: number | null | undefined) => (v === null || v === undefined ? "–" : `${num(v, 2, lang)} MOA`);
  const end = btn(say("Maçı bitir", "End the match"), () => {
    pair = null;
    host.render();
  }, "quiet");
  const scores = text("span", "", [0, 1].map((i) => `${p.names[i]} ${moa(meanOf(p, i as 0 | 1))}`).join(" · "));
  const next = turnOf(p);
  if (over(p)) {
    const w = winner(p);
    bar.append(
      text("strong", "together-said", w === "tie" ? say("Berabere.", "A tie.") : say(`${p.names[w!]} kazandı.`, `${p.names[w!]} wins.`)), scores,
      btn(say("Yeniden", "Again"), () => {
        // The loser shoots first next time.
        const order: [string, string] = w === 0 ? [p.names[1], p.names[0]] : p.names;
        pair = startPair(order[0], order[1], p.rounds, names(lang));
        host.clear();
      }), end,
    );
  } else if (p.waiting) {
    const who = p.moa[0].length === p.moa[1].length ? 1 : 0;
    bar.append(text("strong", "together-said", say(`${p.names[who]}: ${moa(p.moa[who].at(-1))}. Sıra ${p.names[next]} oyuncusunda.`, `${p.names[who]}: ${moa(p.moa[who].at(-1))}. ${p.names[next]} is next.`)), scores, btn(say("Oturdum, başla", "Seated, go"), () => {
      pair = { ...p, waiting: false };
      host.clear();
    }), end);
  } else bar.append(text("strong", "", say(`${p.names[next]} atıyor`, `${p.names[next]} is shooting`)), text("span", "", say(`grup ${p.moa[next].length + 1}/${p.rounds}`, `group ${p.moa[next].length + 1}/${p.rounds}`)), scores, end);
  return bar;
}
