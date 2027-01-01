/** Ranges from a file: put one in, save one of ours as an example to change, take one out again. */
import { btn, el, text } from "./dom";
import type { MapsHost } from "./mapsDesk";
import { LANDS } from "./data/lands";
import { openMaps } from "./data/maps";
import { checkPack } from "./data/partner";
import { addPack, isPack, type MapPack, removePack } from "./data/packs";

let note = "";

export function packCard(host: MapsHost & { render: () => void }): HTMLElement {
  const say = (tr: string, en: string) => (host.lang() === "tr" ? tr : en);
  const card = el("section", "pack-card");
  const tell = (line: string) => {
    note = line;
    host.render();
  };
  const pick = Object.assign(document.createElement("input"), { type: "file", accept: ".json,application/json", hidden: true });
  pick.addEventListener("change", async () => {
    const file = pick.files?.[0];
    if (!file) return;
    if (file.size > 200_000) return tell(say("Bu dosya bir poligon için fazla büyük.", "This file is too large for a range."));
    let pack: unknown;
    try {
      pack = JSON.parse(await file.text());
    } catch {
      return tell(say("Dosya okunamadı.", "The file cannot be read."));
    }
    const wrong = checkPack(pack);
    if (wrong.length) return tell(`${say("Eklenmedi. Düzeltilecek yerler:", "Not added. To be mended:")} ${wrong.slice(0, 6).join(" · ")}`);
    try {
      addPack(pack as MapPack);
      tell(say(`Eklendi: ${(pack as MapPack).map.name.tr}`, `Added: ${(pack as MapPack).map.name.en}`));
    } catch {
      tell(say("Tarayıcıda yer kalmadı, eklenmedi.", "The browser has no room left, so it was not added."));
    }
  });
  const from = document.createElement("select");
  from.setAttribute("aria-label", say("Örnek alınacak poligon", "Range to start from"));
  for (const m of openMaps().filter((m) => LANDS[m.id])) from.append(new Option(m.name[host.lang()], m.id));
  const save = () => {
    const map = openMaps().find((m) => m.id === from.value)!;
    const pack: MapPack = { format: "zero-book-range", version: 1, map, land: LANDS[map.id] };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 1)], { type: "application/json" }));
    a.download = `${map.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const row = el("div", "row");
  row.append(btn(say("Dosyadan poligon ekle", "Add a range from a file"), () => pick.click(), "quiet"), pick, from, btn(say("Dosya olarak indir", "Save as a file"), save, "quiet"));
  card.append(
    text("h2", "", say("Kendi poligonun", "Your own range")),
    text("p", "note", say("Bir poligonu dosya olarak indir, adını, mesafelerini, havasını ve bitkilerini değiştir, geri ekle. Yalnızca bu bilgisayarda durur, maçlarda kullanılmaz.", "Save a range as a file, change its name, distances, air and plants, and add it back. It stays on this computer and is not used in matches.")),
    row,
  );
  const line = text("p", "note", note);
  line.setAttribute("role", "status");
  card.append(line);
  for (const m of openMaps().filter((m) => isPack(m.id))) {
    const r = el("div", "row");
    r.append(text("span", "", m.name[host.lang()]), btn(say(`${m.name.tr}: kaldır`, `Remove ${m.name.en}`), () => {
      removePack(m.id);
      tell(say("Kaldırıldı.", "Removed."));
    }, "quiet"));
    card.append(r);
  }
  return card;
}
