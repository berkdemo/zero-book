/** The gear page's card for what sits around the rifle: muzzle, stock, sling and instruments. */
import { cheekGapIn, type GearInstrument, type InstrumentKind } from "./data/accessories";
import { GEAR, type GearLoadout, type GearRifle } from "./data/gear";
import { btn, el, labeled, text } from "./dom";
import type { PartKey } from "./game/kits";
import { PART } from "./kitDesk";
import { lazyThumb } from "./render/studio";

type Lang = "tr" | "en";
interface Choice {
  id: string;
  brand: string;
  name: string;
}

const named = (rows: Choice[]): [string, string][] => rows.map((r) => [r.id, `${r.brand} ${r.name}`.trim()]);
const tools = (kind: InstrumentKind) => GEAR.instruments.filter((i) => i.kind === kind);

/** What an instrument does here, in one line. */
function use(i: GearInstrument, lang: Lang): string {
  const tr = lang === "tr";
  if (i.kind === "range") return tr ? `${i.brand} ${i.name}: 100 yardada ±${i.errorYd} yarda, parlak hedefte ${i.reachYd} yardaya kadar. Daha uzaktaki hata tahminîdir.` : `${i.brand} ${i.name}: ±${i.errorYd} yd at 100 yd, to ${i.reachYd} yd on a bright target. The error further out is an estimate.`;
  if (i.kind === "chrono") return tr ? "Kronograf her atışın çıkış hızını vuruş kartına yazar." : "The chronograph writes the muzzle speed of each shot on the hit card.";
  if (i.kind === "spotter") return tr ? "Gözlem dürbünüyle hedefe yakın bakış atıştan sonra 6 saniye açık kalır." : "With the spotting scope the close look at the target stays open for 6 seconds after a shot.";
  if (i.kind === "camera") return tr ? `Hedef kamerası yakın bakışı bir sonraki atışa kadar açık tutar. Bağlantısı ${i.linkYd} yardaya kadar çeker.` : `The target camera keeps the close look open until the next shot. Its link reaches ${i.linkYd} yd.`;
  return tr ? "Hava ölçer atış noktasındaki havayı okur. Oyunda o değerler zaten ekranda, bu yüzden bir şey değiştirmez." : "The weather meter reads the air where you stand. The game already shows those figures, so it changes nothing.";
}

/** Kit effects the range needs to know about. */
export function kitTools(load: GearLoadout, distanceM: number): { chrono: boolean; lookMs: number | null } {
  const camera = GEAR.instruments.find((i) => i.id === load.cameraId);
  const reaches = camera?.linkYd !== undefined && distanceM <= camera.linkYd * 0.9144;
  return { chrono: Boolean(load.chronoId), lookMs: reaches ? 600_000 : load.spotterId ? 6000 : null };
}

export function extrasCard(load: GearLoadout, lang: Lang, apply: (next: GearLoadout, clearZero: boolean) => void): HTMLElement {
  const tr = lang === "tr";
  const card = el("article", "card gear-extras");
  const pick = (key: PartKey, rows: Choice[]) => {
    const select = document.createElement("select");
    select.name = key;
    select.append(new Option(tr ? "Yok" : "None", ""), ...named(rows).map(([id, name]) => new Option(name, id, false, load[key] === id)));
    // A brake is a weight on the muzzle, so the rifle has to be zeroed again.
    select.addEventListener("change", () => apply({ ...load, [key]: select.value || null }, key === "muzzleId"));
    return labeled(PART[key][lang], select);
  };
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const mount = GEAR.mounts.find((m) => m.id === load.mountId) ?? GEAR.mounts[0];
  const gapCm = cheekGapIn(load, rifle, rifle.own ? rifle.sightHeightIn : mount.sightHeightIn) * 2.54;
  const grid = el("div", "grid");
  grid.append(
    pick("muzzleId", GEAR.muzzles),
    pick("threadId", GEAR.threads),
    pick("stockId", GEAR.stocks.filter((s) => s.kind !== "riser")),
    pick("riserId", GEAR.stocks.filter((s) => s.kind === "riser")),
    pick("slingId", GEAR.slings),
    pick("rangefinderId", tools("range")),
    pick("weatherMeterId", tools("weather")),
    pick("chronoId", tools("chrono")),
    pick("spotterId", tools("spotter")),
    pick("cameraId", tools("camera")),
  );
  const notes = el("ul", "extras-notes");
  const say = (line: string) => notes.append(text("li", "", line));
  say(Math.abs(gapCm) <= 0.3 ? (tr ? "Yanak ve cam aynı hizada." : "Cheek and glass line up.") : tr ? `Göz camdan yaklaşık ${Math.abs(gapCm).toFixed(1).replace(".", ",")} cm ${gapCm > 0 ? "aşağıda" : "yukarıda"}: tutuş biraz bozulur.` : `The eye is about ${Math.abs(gapCm).toFixed(1)} cm too ${gapCm > 0 ? "low" : "high"}: the hold suffers a little.`);
  const brake = GEAR.muzzles.find((m) => m.id === load.muzzleId);
  if (brake) {
    const cut = Math.round(brake.recoilCut * 100);
    say(brake.unverified?.includes("recoilCut") ? (tr ? `Fren: tepme payı için üretici değeri yok, %${cut} alındı. Ses yandakiler için artar.` : `Brake: the maker prints no recoil figure, ${cut} % is used. It is louder for people beside you.`) : tr ? `Fren: üretici %${cut} daha az tepme yazıyor. Ses yandakiler için artar.` : `Brake: the maker states ${cut} % less recoil. It is louder for people beside you.`);
  }
  for (const id of [load.rangefinderId, load.weatherMeterId, load.chronoId, load.spotterId, load.cameraId]) {
    const row = GEAR.instruments.find((i) => i.id === id);
    if (row) say(use(row, lang));
  }
  card.append(text("h2", "", tr ? "Namlu ağzı, dipçik ve aletler" : "Muzzle, stock and instruments"), grid, notes);
  return card;
}

let wallOpen = false;
/** The rifles in the list as pictures. Each picture is drawn when it is scrolled to. */
export function catalogueCard(rifles: GearRifle[], load: GearLoadout, lang: Lang, pick: (id: string) => void): HTMLElement {
  const card = document.createElement("details");
  card.className = "card gear-wall";
  const title = lang === "tr" ? `Resimli liste: ${rifles.length} tüfek` : `Picture list: ${rifles.length} rifles`;
  const wall = el("div", "gear-wall-grid");
  const fill = () => {
    if (wall.childElementCount) return;
    for (const r of rifles) {
      const b = btn("", () => pick(r.id), "gear-tile");
      b.setAttribute("aria-pressed", String(r.id === load.rifleId));
      // Bare rifle with the scope in use, so the pictures can be compared.
      b.append(lazyThumb({ ...load, rifleId: r.id, suppressorId: null, muzzleId: null, stockId: null, riserId: null, bipodId: null, laserId: null }, ""), text("span", "", `${r.brand} ${r.name}`.trim()), text("small", "muted", `${r.caliber} · ${r.barrelIn}" · ${(r.weightLb * 0.45359).toFixed(1).replace(".", lang === "tr" ? "," : ".")} kg`));
      wall.append(b);
    }
  };
  card.addEventListener("toggle", () => {
    wallOpen = card.open;
    if (card.open) fill();
  });
  card.append(text("summary", "", title), text("p", "muted", lang === "tr" ? "Resimler oyunun kendi modelleridir. Namlu ve boy üreticinin ölçüsüdür, dış hat yaklaşıktır." : "The pictures are the game's own models. Barrel and length follow the maker's figures; the outline is approximate."), wall);
  if (wallOpen) {
    card.open = true;
    fill();
  }
  return card;
}
