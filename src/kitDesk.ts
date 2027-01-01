/** Kits by name on the gear page: save, compare, send, and parts the player describes. */
import { bulletText } from "./game/readouts";
import { AMMO_CATALOG } from "./data/defaults";
import type { GearLoadout } from "./data/gear";
import type { SavedState } from "./data/schema";
import { btn, choiceRow, el, labeled, text } from "./dom";
import { saveFile } from "./dope/picturePdf";
import { length, num } from "./game/hitReport";
import { OWN_FIELDS, PART_KEYS, freeName, kitCode, kitFigures, kitFile, makeOwn, partName, readKit, shelve, typed, type Incoming, type Kit, type OwnPart, type PartKey } from "./game/kits";

type Lang = "tr" | "en";
type Words = Record<Lang, string>;
export interface KitHost {
  state: SavedState;
  lang: () => Lang;
  persist: () => void;
  apply: (load: GearLoadout) => void;
  render: () => void;
}

export const PART: Record<PartKey, Words> = {
  rifleId: { tr: "Tüfek", en: "Rifle" }, scopeId: { tr: "Dürbün", en: "Scope" }, suppressorId: { tr: "Susturucu", en: "Suppressor" }, laserId: { tr: "Lazer", en: "Laser" }, mountId: { tr: "Montaj", en: "Mount" },
  ammoId: { tr: "Mermi", en: "Ammunition" }, bipodId: { tr: "Ön destek", en: "Front support" }, rearId: { tr: "Arka destek", en: "Rear support" }, levelId: { tr: "Su terazisi", en: "Bubble level" },
  muzzleId: { tr: "Ağız freni", en: "Muzzle brake" }, threadId: { tr: "Diş adaptörü", en: "Thread adapter" }, stockId: { tr: "Dipçik", en: "Stock" }, riserId: { tr: "Yanak yükseltici", en: "Cheek riser" }, slingId: { tr: "Kayış", en: "Sling" },
  rangefinderId: { tr: "Mesafe ölçer", en: "Rangefinder" }, weatherMeterId: { tr: "Hava ölçer", en: "Weather meter" }, chronoId: { tr: "Kronograf", en: "Chronograph" }, spotterId: { tr: "Gözlem dürbünü", en: "Spotting scope" }, cameraId: { tr: "Hedef kamerası", en: "Target camera" },
};
const FAULT: Record<string, Words> = {
  size: { tr: "Dosya bir takım için fazla büyük.", en: "The file is too big for a kit." },
  format: { tr: "Bu bir takım kodu ya da takım dosyası değil. Kodun tamamını yapıştır.", en: "This is not a kit code or a kit file. Paste the whole code." },
  version: { tr: "Bu dosya oyunun daha yeni bir sürümünden.", en: "This file comes from a newer version of the game." },
  own: { tr: "İçindeki elle girilmiş parçanın değerleri geçersiz.", en: "A hand-described part in it has impossible values." },
  loadout: { tr: "Dosyada takım yok.", en: "There is no kit in the file." },
  caliber: { tr: "Mermi bu tüfeğin kalibresinde değil.", en: "The ammunition is not of this rifle's calibre." },
};
const FIELD: Record<string, Words> = {
  name: { tr: "Ad", en: "Name" }, caliber: { tr: "Kalibre", en: "Calibre" }, barrelIn: { tr: "Namlu, inç", en: "Barrel, in" }, twistIn: { tr: "Yiv adımı, 1:… inç", en: "Twist, 1:… in" }, weightKg: { tr: "Boş ağırlık, kg", en: "Bare weight, kg" },
  sightCm: { tr: "Nişan yüksekliği, cm", en: "Sight height, cm" }, bulletWeightGr: { tr: "Mermi ağırlığı, gr", en: "Bullet weight, gr" }, bc: { tr: "BC", en: "BC" }, muzzleVelocityMps: { tr: "Çıkış hızı, m/s", en: "Muzzle velocity, m/s" },
  magMin: { tr: "En küçük büyütme", en: "Lowest power" }, magMax: { tr: "En büyük büyütme", en: "Highest power" }, clickValue: { tr: "Bir tık", en: "One click" }, travel: { tr: "Kulenin bütün yolu", en: "Whole turret travel" }, perRev: { tr: "Kulenin bir turu", en: "One turret turn" },
};

/** Lives through a repaint of the page. */
const desk: { gone: { at: number; kit: Kit } | null; against: string | null; incoming: Incoming | null; pasted: string; ownKind: OwnPart["kind"]; open: Set<string> } = { gone: null, against: null, incoming: null, pasted: "", ownKind: "rifle", open: new Set() };

const fold = (key: string, title: string, ...inside: Node[]) => {
  const d = document.createElement("details");
  d.open = desk.open.has(key);
  d.addEventListener("toggle", () => void (d.open ? desk.open.add(key) : desk.open.delete(key)));
  d.append(text("summary", "", title), ...inside);
  return d;
};

function figuresTable(cols: { name: string; load: GearLoadout }[], state: SavedState, lang: Lang): HTMLElement {
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const f = cols.map((c) => kitFigures(c.load));
  const rows: [string, string[]][] = [
    [say("Ağırlık", "Weight"), f.map((x) => `${num(x.weightKg, 2, lang)} kg`)],
    [say("Boy", "Length"), f.map((x) => (x.lengthCm === null ? say("bilinmiyor", "unknown") : `${num(x.lengthCm, 0, lang)} cm`))],
    [say("Büyütme", "Power"), f.map((x) => x.mag)],
    [say("Çıkış hızı", "Muzzle velocity"), f.map((x) => bulletText(x.velocityMps))],
    ...([100, 300, 600] as const).map((m): [string, string[]] => [say(`${m} m'de düşüş`, `Drop at ${m} m`), f.map((x) => length(Math.abs(x.dropCm[m]) < 0.05 ? 0 : x.dropCm[m] / 100, state.units, lang))]),
  ];
  const table = document.createElement("table");
  table.className = "gear-table";
  if (cols.length > 1) {
    const head = table.createTHead().insertRow();
    for (const h of ["", ...cols.map((c) => c.name)]) head.append(Object.assign(document.createElement("th"), { scope: "col", textContent: h }));
  }
  const body = table.createTBody();
  for (const [name, cells] of rows) {
    const tr = body.insertRow();
    tr.append(Object.assign(document.createElement("th"), { scope: "row", textContent: name }));
    const differ = new Set(cells).size > 1;
    for (const c of cells) tr.append(text("td", differ ? "differs" : "", c));
  }
  return table;
}

export function kitCard(host: KitHost): HTMLElement {
  const { state } = host;
  const card = el("article", "card kit-card");
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const said = el("div", "");
  said.setAttribute("role", "status");
  const paint = () => {
    const change = () => {
      host.persist();
      paint();
    };
    const list = el("ul", "kit-list");
    state.kits.forEach((kit, i) => {
      const item = el("li", "");
      const name = document.createElement("input");
      Object.assign(name, { value: kit.name, maxLength: 40, autocomplete: "off" });
      name.setAttribute("aria-label", say("Takımın adı", "Name of the kit"));
      name.addEventListener("change", () => {
        kit.name = freeName(name.value || kit.name, state.kits.filter((k) => k !== kit));
        change();
      });
      const row = el("div", "row");
      row.append(
        btn(say("Kullan", "Use"), () => host.apply(structuredClone(kit.load))),
        btn(say("Yanına koy", "Compare"), () => {
          desk.against = desk.against === kit.id ? null : kit.id;
          paint();
        }, desk.against === kit.id ? "" : "quiet"),
        btn(say("Kopyala", "Duplicate"), () => {
          state.kits.splice(i + 1, 0, { id: `kit-${Date.now()}`, name: freeName(kit.name, state.kits), load: structuredClone(kit.load) });
          change();
        }, "quiet"),
        btn(say("Kod", "Code"), async () => {
          const code = kitCode(kit, state.ownParts);
          // The code stands on the page whether or not the clipboard takes it.
          const copied = await navigator.clipboard.writeText(code).then(() => true, () => false);
          said.replaceChildren(text("p", "muted", copied ? say("Kod panoya kopyalandı.", "The code is on the clipboard.") : say("Kodu seçip kopyala.", "Select the code and copy it.")), text("p", "kit-code", code));
        }, "quiet"),
        btn(say("Dosya", "File"), () => saveFile(new Blob([kitFile(kit, state.ownParts)], { type: "application/json" }), "zero-book-kit.json"), "quiet"),
        btn(say("Sil", "Delete"), () => {
          desk.gone = { at: i, kit };
          state.kits.splice(i, 1);
          if (desk.against === kit.id) desk.against = null;
          change();
        }, "quiet"),
      );
      item.append(name, text("p", "muted", [partName("rifleId", kit.load.rifleId), partName("scopeId", kit.load.scopeId), partName("ammoId", kit.load.ammoId)].join(" · ")), row);
      list.append(item);
    });
    const top = el("div", "row");
    top.append(btn(say("Bu takımı kaydet", "Save this kit"), () => {
      state.kits.push({ id: `kit-${Date.now()}`, name: freeName(partName("rifleId", state.loadout.rifleId), state.kits), load: structuredClone(state.loadout) });
      change();
    }));
    if (desk.gone) top.append(btn(say(`${desk.gone.kit.name}: geri al`, `Bring back ${desk.gone.kit.name}`), () => {
      state.kits.splice(desk.gone!.at, 0, desk.gone!.kit);
      desk.gone = null;
      change();
    }, "quiet"));
    const other = state.kits.find((k) => k.id === desk.against);
    const now = { name: say("Şimdiki", "Now"), load: state.loadout };
    said.replaceChildren();
    card.replaceChildren(
      text("h2", "", say("Takımların", "Your kits")),
      text("p", "muted", say("Düşüş 100 m sıfıra göre, standart havada.", "Drop is for a 100 m zero in standard air.")),
      figuresTable(other ? [now, { name: other.name, load: other.load }] : [now], state, lang),
      top,
      ...(state.kits.length ? [list] : [text("p", "muted", say("Kayıtlı takımın yok. Şu an taktığın parçaları adıyla saklamak için \"Bu takımı kaydet\" düğmesine bas.", "No kits kept yet. Press \"Save this kit\" to keep what is fitted now under a name."))]),
      said,
      fold("bring", say("Kod ya da dosyadan takım al", "Bring in a kit from a code or a file"), ...bring(host, paint)),
      ...(state.gearLog.length ? [fold("log", say("Ne zaman ne taktın", "What was fitted when"), logTable(state, lang))] : []),
    );
  };
  paint();
  return card;
}

function logTable(state: SavedState, lang: Lang): HTMLElement {
  const none = lang === "tr" ? "yok" : "none";
  const list = el("ul", "kit-log");
  for (const c of [...state.gearLog].reverse().slice(0, 40)) {
    list.append(text("li", "", `${new Date(`${c.date}T00:00:00Z`).toLocaleDateString(lang, { timeZone: "UTC" })} · ${PART[c.part][lang]}: ${c.from ? partName(c.part, c.from) : none} → ${c.to ? partName(c.part, c.to) : none}`));
  }
  return list;
}

/** The kit is read and shown. Only the button under it saves anything. */
function bring(host: KitHost, repaint: () => void): Node[] {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const box = document.createElement("textarea");
  Object.assign(box, { value: desk.pasted, rows: 3, spellcheck: false });
  const look = (words: string) => {
    desk.pasted = words;
    desk.incoming = readKit(words, state.ownParts);
    repaint();
  };
  const file = document.createElement("input");
  Object.assign(file, { type: "file", accept: ".json,application/json" });
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (f) look(f.size > 50000 ? "x".repeat(50001) : await f.text());
  });
  const out: Node[] = [labeled(say("Kod", "Code"), box), labeled(say("ya da dosya", "or a file"), file), btn(say("Bak", "Look at it"), () => look(box.value), "quiet")];
  const got = desk.incoming;
  if (!got) return out;
  if (!got.load) {
    const list = el("ul", "fault");
    list.setAttribute("role", "alert");
    for (const f of got.faults) list.append(text("li", "", FAULT[f]?.[lang] ?? (f in PART ? say(`${PART[f as PartKey].tr} bu sürümde yok.`, `${PART[f as PartKey].en}: not in this version.`) : say(`Geçersiz değer: ${f}.`, `Impossible value: ${f}.`))));
    return [...out, list];
  }
  const load = got.load;
  const parts = el("ul", "kit-log");
  for (const k of PART_KEYS) if (load[k]) {
    const own = got.own.find((p) => p.item.id === load[k]);
    parts.append(text("li", "", `${PART[k][lang]}: ${own ? own.item.name : partName(k, load[k]!)}`));
  }
  return [...out, text("h3", "", got.name || say("Adsız takım", "Unnamed kit")), parts, ...(got.own.length ? [text("p", "muted", say("Elle girilmiş parçalar da kaydedilir.", "Its hand-described parts are saved too."))] : []), btn(say("Takımlarıma ekle", "Add to my kits"), () => {
    state.ownParts.push(...got.own);
    shelve(state.ownParts);
    state.kits.push({ id: `kit-${Date.now()}`, name: freeName(got.name, state.kits), load });
    desk.incoming = null;
    desk.pasted = "";
    host.persist();
    host.render();
  })];
}

/** Rifles, loads and scopes that are not in the catalogue. */
export function ownCard(host: KitHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("article", "card own-card");
  const KIND: Record<OwnPart["kind"], Words> = { rifle: PART.rifleId, ammo: PART.ammoId, scope: PART.scopeId };
  const paint = (fault = "") => {
    const list = el("ul", "kit-list");
    for (const part of state.ownParts) {
      const id = part.item.id;
      const item = el("li", "own-row");
      const user = [state.loadout, ...state.kits.map((k) => k.load)].some((l) => [l.rifleId, l.scopeId, l.ammoId].includes(id));
      const drop = btn(say("Sil", "Delete"), () => {
        state.ownParts = state.ownParts.filter((p) => p !== part);
        shelve(state.ownParts);
        host.persist();
        host.render();
      }, "quiet");
      drop.disabled = user;
      item.append(text("span", "", `${KIND[part.kind][lang]}: ${part.item.name}${user ? say(" (kullanımda)", " (in use)") : ""}`), drop);
      list.append(item);
    }
    const kind = desk.ownKind;
    const form = document.createElement("form");
    form.noValidate = true;
    form.className = "own-form";
    const field = (name: string, control: HTMLInputElement | HTMLSelectElement, label = FIELD[name]?.[lang] ?? name) => {
      control.name = name;
      const [low, high] = (OWN_FIELDS[kind] as Record<string, readonly [number, number]>)[name] ?? [];
      form.append(labeled(low === undefined ? label : `${label} (${num(low, low % 1 ? 2 : 0, lang)}–${num(high, high % 1 ? 1 : 0, lang)})`, control));
    };
    const input = () => Object.assign(document.createElement("input"), { autocomplete: "off" });
    const select = (rows: [string, string][]) => {
      const s = document.createElement("select");
      for (const [id, words] of rows) s.add(new Option(words, id));
      return s;
    };
    field("name", input());
    if (kind !== "scope") field("caliber", select([...new Set(AMMO_CATALOG.filter((a) => !a.own).map((a) => a.caliber))].map((c) => [c, c])));
    if (kind === "rifle") field("choice", select([["bolt", say("Sürgülü", "Bolt action")], ["semi", say("Yarı otomatik", "Semi-automatic")]]), say("Mekanizma", "Action"));
    if (kind === "ammo") field("choice", select([["G1", "G1"], ["G7", "G7"]]), say("BC'nin türü", "BC type"));
    if (kind === "scope") {
      field("choice", select([["SFP", say("SFP, artı hep aynı boyda", "SFP, the cross stays the same size")], ["FFP", say("FFP, artı görüntüyle büyür", "FFP, the cross grows with the picture")]]), say("Artı düzlemi", "Focal plane"));
      field("unit", select([["MOA", "MOA"], ["MRAD", "MRAD"]]), say("Tıkın birimi", "Click unit"));
    }
    for (const name of Object.keys(OWN_FIELDS[kind])) field(name, Object.assign(input(), { inputMode: "decimal" }));
    const wrong = text("p", "fault", fault);
    wrong.setAttribute("role", "alert");
    form.append(wrong, Object.assign(btn(say("Rafa ekle", "Put it on the shelf"), () => {}), { type: "submit" }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const get = (k: string) => String(data.get(k) ?? "");
      const values = Object.fromEntries(Object.keys(OWN_FIELDS[kind]).map((k) => [k, typed(get(k))]));
      const { part, faults } = makeOwn(kind, { name: get("name"), caliber: get("caliber"), choice: get("choice"), unit: get("unit"), values }, `own-${Date.now().toString(36)}`);
      for (const c of form.querySelectorAll<HTMLInputElement>("input")) c.setAttribute("aria-invalid", String(faults.some((f) => f.field === c.name)));
      if (!part) {
        const f = faults[0];
        wrong.textContent = f.low === undefined ? say("Bir ad yaz.", "Give it a name.") : say(`${FIELD[f.field].tr}: ${num(f.low, 2, lang)} ile ${num(f.high!, 1, lang)} arasında olmalı.`, `${FIELD[f.field].en}: must be ${num(f.low, 2, lang)} to ${num(f.high!, 1, lang)}.`);
        form.querySelector<HTMLInputElement>(`[name="${f.field}"]`)?.focus();
        return;
      }
      state.ownParts.push(part);
      shelve(state.ownParts);
      host.persist();
      host.render();
    });
    card.replaceChildren(
      text("h2", "", say("Kendi parçaların", "Your own parts")),
      text("p", "muted", say("Katalogda olmayan tüfeği, mermiyi ya da dürbünü elle gir. Sonra yukarıdaki listelerde görünür.", "Describe a rifle, load or scope the catalogue lacks. It then shows in the lists above.")),
      list,
      fold("own", say("Parça ekle", "Add a part"), choiceRow(say("Ne ekliyorsun?", "What is it?"), (Object.keys(KIND) as OwnPart["kind"][]).map((k) => [k, KIND[k][lang]]), kind, (k) => {
        desk.ownKind = k as OwnPart["kind"];
        paint();
      }), form),
    );
  };
  paint();
  return card;
}

/** Star, "I have it" and a note on the four parts in use. */
export function marksCard(host: KitHost): HTMLElement {
  const { state } = host;
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const card = el("article", "card marks-card");
  card.append(text("h2", "", say("Bu parçalar için işaretlerin", "Your marks on these parts")));
  for (const key of ["rifleId", "scopeId", "suppressorId", "ammoId"] as const) {
    const id = state.loadout[key];
    if (!id) continue;
    const row = el("div", "marks-row");
    const mark = () => (state.gearMarks[id] ??= {});
    const box = (field: "fav" | "have", label: string) => {
      const c = document.createElement("input");
      c.type = "checkbox";
      c.checked = Boolean(state.gearMarks[id]?.[field]);
      c.addEventListener("change", () => {
        mark()[field] = c.checked;
        host.persist();
      });
      return labeled(label, c);
    };
    const note = document.createElement("input");
    Object.assign(note, { value: state.gearMarks[id]?.note ?? "", maxLength: 300, autocomplete: "off", placeholder: say("Not: alındığı gün, bakım…", "Note: day bought, upkeep…") });
    note.setAttribute("aria-label", say(`${partName(key, id)} için not`, `Note on ${partName(key, id)}`));
    note.addEventListener("change", () => {
      mark().note = note.value.trim();
      host.persist();
    });
    row.append(text("strong", "", partName(key, id)), box("fav", say("Sık kullandığım", "Favourite")), box("have", say("Bende var", "I own it")), note);
    card.append(row);
  }
  return card;
}
