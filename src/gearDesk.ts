/** The working half of the gear page: filters, fit checks, the facts of each part and the side-by-side table. */
import { shopsFor } from "./data/shops";
import { account, note } from "./net/api";
import { bulletText } from "./game/readouts";
import { AMMO_CATALOG } from "./data/defaults";
import { fits } from "./data/compat";
import { GEAR, GEAR_SOURCES, laserOffsetMoa, mountedSuppressor, profileFromLoadout, reachM, type GearLoadout, type GearRifle, type GearScope, type GearSuppressor } from "./data/gear";
import type { AmmoSpec, RifleProfile } from "./data/schema";
import type { GearMark } from "./game/kits";
import { blastDb } from "./game/handling";
import { stability } from "./ballistics/spin";
import { clickSizeM } from "./ballistics/units";

type Lang = "tr" | "en";
type Part = "rifle" | "scope" | "can" | "ammo";

export interface GearFilter {
  category: string;
  caliber: string;
  brand: string;
  /** Highest known price, USD. 0: no limit, and parts without a price stay in the list. */
  maxUsd: number;
  fitsOnly: boolean;
  /** Maker, model or calibre. Every word must be found. */
  query: string;
  plane: "all" | "FFP" | "SFP";
  unit: "all" | "MOA" | "MRAD";
  sort: "none" | "name" | "weight" | "price" | "size";
  marked: "all" | "fav" | "have";
}

const plain = (s: string) => s.toLowerCase().replace(/ı/g, "i").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Typed words against a name, without regard to case or accents. */
export const matches = (query: string, ...where: string[]): boolean => {
  const hay = plain(where.join(" "));
  return plain(query).split(/\s+/).every((word) => hay.includes(word));
};
type Sortable = { brand: string; name: string; priceUsd?: number; weightLb?: number; weightOz?: number; weightG?: number; barrelIn?: number; magMax?: number; lengthCm?: number };
/** Rows without the figure go last. */
function sorted<T extends object>(rows: T[], by: GearFilter["sort"]): T[] {
  if (by === "none") return rows;
  const value = (row: T): number => {
    const r = row as Sortable;
    return (by === "price" ? r.priceUsd : by === "weight" ? (r.weightLb ?? r.weightOz ?? r.weightG) : (r.barrelIn ?? r.magMax ?? r.lengthCm)) ?? Infinity;
  };
  const name = (row: T) => `${(row as Sortable).brand} ${(row as Sortable).name}`;
  return [...rows].sort((a, b) => (by === "name" ? 0 : value(a) === value(b) ? 0 : value(a) - value(b)) || name(a).localeCompare(name(b)));
}

export const freshFilter = (): GearFilter => ({ category: "all", caliber: "all", brand: "all", maxUsd: 0, fitsOnly: false, query: "", plane: "all", unit: "all", sort: "none", marked: "all" });

const affordable = (usd: number | undefined, max: number) => !max || (usd !== undefined && usd <= max);
/** A brand that makes no scopes must not empty the scope list. */
const byBrand = <T extends { brand: string }>(rows: T[], brand: string) => (brand !== "all" && rows.some((r) => r.brand === brand) ? rows.filter((r) => r.brand === brand) : rows);

/** What the lists show. The part in use always stays, so a filter never changes the kit. */
export function filterGear(f: GearFilter, load: GearLoadout, marks: Record<string, GearMark> = {}): { rifles: GearRifle[]; scopes: GearScope[]; cans: GearSuppressor[] } {
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId);
  const keep = <T extends { id: string }>(all: T[], left: T[], id: string | null) => {
    const fits = left.filter((row) => f.marked === "all" || marks[row.id]?.[f.marked]);
    return sorted(all.filter((row) => row.id === id || fits.includes(row)), f.sort);
  };
  const rifles = byBrand(
    GEAR.rifles.filter((r) => (f.category === "all" || (r.category ?? "carbine") === f.category) && (f.caliber === "all" || r.caliber === f.caliber) && affordable(r.priceUsd, f.maxUsd) && matches(f.query, r.brand, r.name, r.caliber)),
    f.brand,
  );
  const scopes = byBrand(GEAR.scopes.filter((s) => affordable(s.priceUsd, f.maxUsd) && (f.plane === "all" || s.focalPlane === f.plane) && (f.unit === "all" || s.unit === f.unit) && matches(f.query, s.brand, s.name)), f.brand);
  const cans = byBrand(GEAR.suppressors.filter((s) => affordable(s.priceUsd, f.maxUsd) && (!f.fitsOnly || !rifle || s.calibers?.includes(rifle.caliber)) && matches(f.query, s.brand, s.name, ...(s.calibers ?? []))), f.brand);
  return { rifles: keep(GEAR.rifles, rifles, load.rifleId), scopes: keep(GEAR.scopes, scopes, load.scopeId), cans: keep(GEAR.suppressors, cans, load.suppressorId) };
}

export function filterChoices(lang: Lang): { calibers: [string, string][]; brands: [string, string][]; prices: [string, string][] } {
  const all = lang === "tr" ? "Hepsi" : "All";
  const brands = [...new Set([...GEAR.rifles, ...GEAR.scopes, ...GEAR.suppressors].map((r) => r.brand))].filter(Boolean).sort((a, b) => a.localeCompare(b));
  return {
    calibers: [["all", all], ...[...new Set(GEAR.rifles.map((r) => r.caliber))].map((c): [string, string] => [c, c])],
    brands: [["all", all], ...brands.map((b): [string, string] => [b, b])],
    prices: [["0", lang === "tr" ? "Sınır yok" : "No limit"], ...[500, 1000, 1500, 2000, 3000, 5000].map((n): [string, string] => [String(n), `${n} $`])],
  };
}

const STOCK: Record<string, string> = {
  collapsible: "ayarlı dipçik", "folding chassis": "katlanır şasi", chassis: "şasi", synthetic: "sentetik kundak", wood: "ahşap kundak", laminate: "lamine kundak", bullpup: "bullpup", fixed: "sabit dipçik",
};
const ACTION: Record<string, [string, string]> = { semi: ["yarı otomatik", "semi-automatic"], bolt: ["sürgülü", "bolt action"], "straight-pull": ["düz çekişli sürgü", "straight-pull bolt"] };
const FIELD: Record<string, [string, string]> = {
  barrelIn: ["namlu", "barrel"], twistIn: ["yiv adımı", "twist"], weightLb: ["ağırlık", "weight"], weightOz: ["ağırlık", "weight"], clickValue: ["tık değeri", "click value"], travelMoa: ["kule yolu", "travel"],
  moaPerRev: ["bir tur", "one turn"], parallaxYd: ["netlik mesafesi", "parallax"], tubeMm: ["boru çapı", "tube"], magMin: ["büyütme", "magnification"], magMax: ["büyütme", "magnification"], calibers: ["kalibre listesi", "calibre list"],
  bc: ["BC", "BC"], muzzleVelocityMps: ["çıkış hızı", "muzzle velocity"], clickMoa: ["tık değeri", "click value"],
  minHeightIn: ["yükseklik", "height"], maxHeightIn: ["yükseklik", "height"], cantMoa: ["eğim", "cant"],
};
/** Shown elsewhere as the game's own estimates, so they are not repeated in every row. */
const MODEL = ["sightHeightIn", "trackingError", "velocityDeltaMps", "poiShiftMoa", "heightIn"];

function unverifiedText(fields: string[] | undefined, lang: Lang): string {
  const names = [...new Set((fields ?? []).filter((f) => !MODEL.includes(f)).map((f) => FIELD[f]?.[lang === "tr" ? 0 : 1] ?? f))];
  if (!names.length) return "";
  return lang === "tr" ? `Doğrulanmadı: ${names.join(", ")}.` : `Unverified: ${names.join(", ")}.`;
}

function n(v: number, digits: number, lang: Lang): string {
  const s = String(Math.round(v * 10 ** digits) / 10 ** digits);
  return lang === "tr" ? s.replace(".", ",") : s;
}

type Row = [label: string, value: string];
const missing = (lang: Lang) => (lang === "tr" ? "yayımlanmamış" : "not published");

export function rifleRows(r: GearRifle, lang: Lang): Row[] {
  const tr = lang === "tr";
  return [
    [tr ? "Kalibre" : "Calibre", r.caliber],
    [tr ? "Namlu" : "Barrel", `${n(r.barrelIn * 2.54, 1, lang)} cm (${n(r.barrelIn, 1, lang)} in)`],
    [tr ? "Yiv adımı" : "Twist", `1:${n(r.twistIn, 2, lang)}`],
    [tr ? "Ağırlık" : "Weight", `${n(r.weightLb * 0.45359, 2, lang)} kg`],
    [tr ? "Boy" : "Length", r.oalIn ? `${n(r.oalIn * 2.54, 0, lang)} cm` : missing(lang)],
    [tr ? "Mekanizma" : "Action", r.action ? ACTION[r.action][tr ? 0 : 1] : missing(lang)],
    [tr ? "Kundak" : "Stock", r.stock ? (tr ? STOCK[r.stock] ?? r.stock : r.stock) : missing(lang)],
    [tr ? "Namlu dişi" : "Thread", r.thread ?? missing(lang)],
    [tr ? "Fiyat" : "Price", r.priceUsd ? `${n(r.priceUsd, 2, lang)} $` : missing(lang)],
  ];
}

export function scopeRows(s: GearScope, lang: Lang): Row[] {
  const tr = lang === "tr";
  const unit = s.unit === "MRAD" ? "MIL" : "MOA";
  return [
    [tr ? "Büyütme" : "Power", `${n(s.magMin, 1, lang)}–${n(s.magMax, 1, lang)}x`],
    [tr ? "Artının düzlemi" : "Focal plane", s.focalPlane === "FFP" ? (tr ? "FFP, ölçü her büyütmede doğru" : "FFP, true at every power") : tr ? `SFP, ölçü ${n(s.magMax, 1, lang)}x'te doğru` : `SFP, true at ${s.magMax}x`],
    [tr ? "Bir tık" : "One click", `${n(s.clickValue, 2, lang)} ${unit}, ${tr ? "100 m'de" : "at 100 m"} ${n(clickSizeM(s.unit, s.clickValue, 100) * 100, 2, lang)} cm`],
    [tr ? "Bir tur" : "One turn", s.moaPerRev ? `${n(s.moaPerRev, 1, lang)} ${unit}` : missing(lang)],
    [tr ? "Dikey yol" : "Elevation travel", s.travelMoa ? `${n(s.travelMoa, 1, lang)} ${unit}` : missing(lang)],
    [tr ? "Netlik" : "Parallax", s.parallaxFixed ? `${tr ? "sabit" : "fixed"}, ${Math.round(s.parallaxYd * 0.9144)} m` : `${Math.round(s.parallaxYd * 0.9144)} m – ∞`],
    [tr ? "Boru" : "Tube", s.tubeMm ? `${n(s.tubeMm, 1, lang)} mm` : missing(lang)],
    [tr ? "Ağırlık" : "Weight", s.weightOz ? `${Math.round(s.weightOz * 28.35)} g` : missing(lang)],
    [tr ? "Fiyat" : "Price", s.priceUsd ? `${n(s.priceUsd, 2, lang)} $` : missing(lang)],
  ];
}

export function canRows(s: GearSuppressor, lang: Lang): Row[] {
  const tr = lang === "tr";
  const db = s.db ? Object.entries(s.db).map(([c, v]) => `${c} ${n(v, 1, lang)} dB`).join(", ") : s.reductionDb ? `−${n(s.reductionDb, 1, lang)} dB` : missing(lang);
  return [
    [tr ? "Boy" : "Length", `${n(s.lengthCm ?? s.lengthIn * 2.54, 1, lang)} cm`],
    [tr ? "Ağırlık" : "Weight", `${Math.round(s.weightG ?? s.weightOz * 28.35)} g`],
    [tr ? "Çap" : "Diameter", s.diameterCm ? `${n(s.diameterCm, 1, lang)} cm` : missing(lang)],
    [tr ? "Diş" : "Thread", s.thread ?? missing(lang)],
    [tr ? "Kalibreler" : "Calibres", s.calibers?.join(", ") ?? missing(lang)],
    [tr ? "Ses" : "Sound", db],
    [tr ? "İlk atış farkı" : "First-round pop", missing(lang)],
    [tr ? "Vuruş kayması" : "Impact shift", tr ? `yaklaşık ${n(s.poiShiftMoa, 2, lang)} MOA, üretici yayımlamıyor` : `about ${s.poiShiftMoa} MOA, not published`],
    [tr ? "Fiyat" : "Price", s.priceUsd ? `${n(s.priceUsd, 2, lang)} $` : s.priceUah ? `${s.priceUah} UAH` : missing(lang)],
  ];
}

/** The load on its own: a level zero with the sights at the owner's height. */
function bareLoad(a: AmmoSpec): RifleProfile {
  const rifle = GEAR.rifles.find((r) => r.caliber === a.caliber) ?? GEAR.rifles[0];
  return { ...profileFromLoadout({ ...EMPTY, rifleId: rifle.id, ammoId: a.id }), muzzleVelocityMps: a.muzzleVelocityMps };
}
const EMPTY: GearLoadout = {
  rifleId: "", scopeId: "", suppressorId: null, laserId: null, mountId: "mount-ar", ammoId: "", chronoVelocityMps: null, baffleCount: 6, bipodId: null, rearId: null,
  legHeightIn: 8, bipodCantDeg: 0, groundCantDeg: 0, bipodLoaded: true, feet: "rubber", surface: "bench", clickMoa: 0.25, reticle: "", levelId: null,
};

export function ammoRows(a: AmmoSpec, lang: Lang): Row[] {
  const tr = lang === "tr";
  const p = bareLoad(a);
  const joules = 0.5 * a.bulletWeightGr * 0.0000647989 * a.muzzleVelocityMps ** 2;
  const { transonicM, subsonicM } = reachM(p);
  const m = (v: number | null) => (v === null ? "3200 m+" : v <= 10 ? (tr ? "namludan itibaren" : "the muzzle") : `${v} m`);
  return [
    [tr ? "Kalibre" : "Calibre", a.caliber],
    [tr ? "Mermi" : "Bullet", `${n(a.bulletWeightGr * 0.0648, 2, lang)} g (${a.bulletWeightGr} gr)`],
    [tr ? "Çıkış hızı" : "Muzzle velocity", bulletText(a.muzzleVelocityMps)],
    ["BC", `${n(a.bc, 3, lang)} ${a.dragModel}`],
    [tr ? "Enerji" : "Energy", `${Math.round(joules)} J`],
    [tr ? "Ses hızının üstünde" : "Supersonic to", subsonicM !== null && subsonicM <= 10 ? (tr ? "hayır" : "no") : m(subsonicM)],
    [tr ? "Sarsıntı bölgesi" : "Transonic from", m(transonicM)],
  ];
}

function reachText(profile: RifleProfile, lang: Lang): string {
  const { transonicM, subsonicM } = reachM(profile);
  const tr = lang === "tr";
  if (subsonicM === null) return tr ? "Mermi 3 km boyunca ses hızının üstünde kalır." : "The bullet stays above the speed of sound for 3 km.";
  if (subsonicM <= 10) return tr ? "Bu fişek ses hızının altında çıkar." : "This load leaves the muzzle below the speed of sound.";
  return tr
    ? `Mermi ${transonicM} m'den sonra ses hızına yaklaşır ve grup açılmaya başlar. ${subsonicM} m'de ses hızının altına iner, daha uzağı güvenilir değildir.`
    : `Past ${transonicM} m the bullet nears the speed of sound and groups start to open. It drops below it at ${subsonicM} m, and farther than that is not reliable.`;
}

function p(text: string, cls = ""): HTMLElement {
  const node = document.createElement("p");
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

/** Paid links, named as such. Counted only with the player's yes, and apart from anything bought in the game. */
function shopLine(id: string, lang: Lang): HTMLElement[] {
  return shopsFor(id, account()?.country ?? null).map((s) => {
    const line = p(lang === "tr" ? "Reklam bağlantısı, alırsan bize pay düşer: " : "Paid link, we earn from a purchase: ", "gear-source");
    const a = Object.assign(document.createElement("a"), { href: s.url, target: "_blank", rel: "sponsored noreferrer", textContent: s.shop });
    a.addEventListener("click", () => note("shop", id));
    line.append(a);
    return line;
  });
}

function sourceLine(id: string, unverified: string[] | undefined, lang: Lang): HTMLElement {
  const line = p("", "gear-source");
  const src = GEAR_SOURCES[id];
  const tr = lang === "tr";
  if (id.startsWith("own-")) {
    line.textContent = tr ? "Senin girdiğin değerler" : "Figures you entered";
    return line;
  }
  const what = {
    maker: tr ? "Kaynak: üretici sayfası" : "Source: maker's page",
    site: tr ? "Kaynak: üreticinin sitesi" : "Source: maker's site",
    press: tr ? "Kaynak: basın veya inceleme" : "Source: press or review",
    retailer: tr ? "Kaynak: satıcı sayfası" : "Source: dealer page",
    owner: tr ? "Kaynak: fişek kutusunun etiketi" : "Source: label on the ammunition box",
    none: tr ? "Kaynağı yok, yaklaşık değer" : "No source, approximate",
  }[src?.kind ?? "none"];
  if (src?.url) {
    const a = document.createElement("a");
    a.href = src.url;
    a.target = "_blank";
    a.rel = "noreferrer";
    a.textContent = what;
    line.append(a);
  } else line.append(what);
  const note = unverifiedText(unverified, lang);
  if (note) line.append(`. ${note}`);
  return line;
}

function table(rows: Row[][], heads: string[], lang: Lang): HTMLElement {
  const t = document.createElement("table");
  t.className = "gear-table";
  if (heads.length > 1) {
    const head = t.createTHead().insertRow();
    for (const h of ["", ...heads]) {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = h;
      head.append(th);
    }
  }
  const body = t.createTBody();
  rows[0].forEach(([label], i) => {
    const row = body.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    row.append(th);
    const values = rows.map((r) => r[i][1]);
    for (const value of values) {
      const cell = row.insertCell();
      cell.textContent = value;
      if (value === missing(lang)) cell.className = "none";
      else if (rows.length > 1 && new Set(values).size > 1) cell.className = "differs";
    }
  });
  return t;
}

/** Said only when the barrel turns the bullet too slowly. The bullet's length is worked out from its weight, so the figure is approximate. */
function spinText(profile: RifleProfile, lang: Lang): string {
  const sg = stability({ weightGr: profile.bulletWeightGr, diameterIn: profile.diameterIn, twistIn: profile.twistIn, muzzleMps: profile.muzzleVelocityMps });
  if (!Number.isFinite(sg) || sg >= 1.3) return "";
  return lang === "tr" ? `Bu namlu bu mermiyi zayıf döndürüyor: kararlılık yaklaşık ${n(sg, 2, lang)}, istenen en az 1,3. Uzakta dağılabilir.` : `This barrel spins this bullet slowly: stability about ${n(sg, 2, lang)}, and 1.3 is the least wanted. It may scatter at distance.`;
}

/** Everything known about the kit in hand, one card per part. */
export function kitFacts(load: GearLoadout, lang: Lang): HTMLElement {
  const tr = lang === "tr";
  const card = document.createElement("article");
  card.className = "card gear-facts";
  const rifle = GEAR.rifles.find((r) => r.id === load.rifleId) ?? GEAR.rifles[0];
  const scope = GEAR.scopes.find((s) => s.id === load.scopeId) ?? GEAR.scopes[0];
  const can = mountedSuppressor(load);
  const profile = profileFromLoadout(load);
  const ammo = AMMO_CATALOG.find((a) => a.id === profile.ammoId) ?? AMMO_CATALOG[0];
  const add = (title: string, rows: Row[], id: string, unverified?: string[]) => {
    const box = document.createElement("section");
    const h = document.createElement("h3");
    h.textContent = title;
    box.append(h, table([rows], [title], lang), sourceLine(id, unverified, lang), ...shopLine(id, lang));
    card.append(box);
  };
  add(`${rifle.brand} ${rifle.name}`, rifleRows(rifle, lang), rifle.id, rifle.unverified);
  add(`${scope.brand} ${scope.name}`, scopeRows(scope, lang), scope.id, scope.unverified);
  if (can) add(`${can.brand} ${can.name}`, canRows(can, lang), can.id, can.unverified);
  add(ammo.name, ammoRows(ammo, lang), ammo.id, ammo.unverified);
  const laser = GEAR.lasers.find((l) => l.id === load.laserId);
  if (laser) {
    const rows: Row[] = [
      [tr ? "Bir tık" : "One click", `${n(laser.clickMoa, 2, lang)} MOA`],
      [tr ? "Ağırlık" : "Weight", `${Math.round(laser.weightOz * 28.35)} g`],
      [tr ? "Namludan fark, 50 m" : "Offset from the bore, 50 m", `${tr ? "yaklaşık" : "about"} ${n(laserOffsetMoa(laser.heightIn, 50), 1, lang)} MOA`],
    ];
    add(`${laser.brand} ${laser.name}`, rows, laser.id, laser.unverified);
  }
  const bare = blastDb(rifle.caliber, null);
  const total = document.createElement("div");
  total.className = "gear-total";
  total.append(
    p(
      tr
        ? `Hepsi birlikte ${n(profile.weightKg ?? 0, 2, lang)} kg. Atış sesi yaklaşık ${n(profile.blastDb ?? bare, 0, lang)} dB${can ? `, susturucusuz ${bare} dB` : ""}.`
        : `All together ${n(profile.weightKg ?? 0, 2, lang)} kg. The shot is about ${Math.round(profile.blastDb ?? bare)} dB${can ? `, ${bare} dB without the can` : ""}.`,
    ),
    p(reachText(profile, lang)),
    p(spinText(profile, lang)),
    p(
      profile.chronoVelocityMps
        ? tr
          ? `Kutu hızı ${bulletText(profile.boxVelocityMps ?? 0)}, kronograf ${bulletText(profile.chronoVelocityMps)}.`
          : `Box velocity ${bulletText(profile.boxVelocityMps ?? 0)}, chronograph ${bulletText(profile.chronoVelocityMps)}.`
        : tr
          ? "Kronograf ölçümü yok, hesap kutudaki hızı kullanır."
          : "No chronograph reading, the solver uses the box velocity.",
    ),
    p(can ? (tr ? "Susturucuyu takınca veya çıkarınca sıfırı yeniden kontrol et." : "Check the zero again after fitting or removing the suppressor.") : ""),
  );
  for (const empty of total.querySelectorAll("p:empty")) empty.remove();
  card.append(total);
  return card;
}

/** Thread, calibre, ring size and lens clearance of the kit in hand. */
export function fitCard(load: GearLoadout, lang: Lang): HTMLElement {
  const card = document.createElement("article");
  card.className = "card gear-fit";
  const h = document.createElement("h2");
  h.textContent = lang === "tr" ? "Parçalar birbirine uyuyor mu?" : "Do the parts fit?";
  const list = document.createElement("ul");
  for (const fit of fits(load)) {
    const item = document.createElement("li");
    item.className = fit.state;
    const mark = document.createElement("strong");
    mark.textContent = { ok: lang === "tr" ? "Uyar" : "Fits", no: lang === "tr" ? "Uymaz" : "No fit", unknown: lang === "tr" ? "Belirsiz" : "Unknown" }[fit.state];
    item.append(mark, ` ${fit[lang]}`);
    list.append(item);
  }
  card.append(h, list);
  return card;
}

/** `own` is the part that was in use when the first column was filled, so a new choice above replaces it. */
const compare: { part: Part; ids: string[]; own: string | null } = { part: "rifle", ids: [], own: null };

/** The chosen rifles drawn to one scale above their table. */
function scaleFigure(ids: string[], lang: Lang): HTMLElement {
  const tr = lang === "tr";
  const rifles = ids.map((id) => GEAR.rifles.find((r) => r.id === id)!);
  const figure = document.createElement("figure");
  figure.className = "gear-scale";
  const canvas = document.createElement("canvas");
  canvas.tabIndex = 0;
  const cm = (inch: number) => Math.round(inch * 2.54);
  const size = (r: (typeof rifles)[number]) => `${r.brand} ${r.name}: ${r.oalIn ? `${cm(r.oalIn)} cm` : tr ? "tüm boyu açıklanmamış" : "overall length not published"}, ${tr ? "namlu" : "barrel"} ${cm(r.barrelIn)} cm`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", rifles.map(size).join(". "));
  canvas.style.height = `${100 + rifles.length * 95}px`;
  const note = document.createElement("figcaption");
  note.className = "note";
  note.textContent = `${rifles.map(size).join(" · ")}. ${tr ? "Boylar üreticinin verdiği ölçüde, gövde biçimi şematik. Çizgiler 10 cm." : "Lengths are the maker's figures, the shape between them is schematic. Marks are 10 cm apart."}`;
  figure.append(canvas, note);
  import("./render/scaleView").then(({ mountScaleView }) => canvas.isConnected && mountScaleView(canvas, rifles)).catch(() => canvas.remove());
  return figure;
}

/** Up to three parts of one kind next to each other. Cells that differ are set in bold. */
export function compareCard(load: GearLoadout, lang: Lang): HTMLElement {
  const tr = lang === "tr";
  const card = document.createElement("article");
  card.className = "card gear-compare";
  const paint = () => {
    const kinds: Record<Part, { title: string; own: string | null; all: { id: string; label: string; rows: () => Row[] }[] }> = {
      rifle: { title: tr ? "Tüfek" : "Rifle", own: load.rifleId, all: GEAR.rifles.map((r) => ({ id: r.id, label: `${r.brand} ${r.name}`, rows: () => rifleRows(r, lang) })) },
      scope: { title: tr ? "Dürbün" : "Scope", own: load.scopeId, all: GEAR.scopes.map((s) => ({ id: s.id, label: `${s.brand} ${s.name}`, rows: () => scopeRows(s, lang) })) },
      can: { title: tr ? "Susturucu" : "Suppressor", own: load.suppressorId, all: GEAR.suppressors.map((s) => ({ id: s.id, label: `${s.brand} ${s.name}`, rows: () => canRows(s, lang) })) },
      ammo: { title: tr ? "Fişek" : "Ammunition", own: load.ammoId, all: AMMO_CATALOG.map((a) => ({ id: a.id, label: a.name, rows: () => ammoRows(a, lang) })) },
    };
    const kind = kinds[compare.part];
    if (compare.own !== kind.own && compare.ids[0] === compare.own && kind.own) compare.ids[0] = kind.own;
    compare.own = kind.own;
    if (!compare.ids.length || compare.ids.some((id) => !kind.all.some((row) => row.id === id))) {
      const first = kind.own ?? kind.all[0].id;
      compare.ids = [first, kind.all.find((row) => row.id !== first)?.id ?? first];
    }
    const h = document.createElement("h2");
    h.textContent = tr ? "Yan yana karşılaştır" : "Compare side by side";
    const bar = document.createElement("div");
    bar.className = "gear-compare-bar";
    const select = (label: string, options: [string, string][], value: string, pick: (v: string) => void) => {
      const s = document.createElement("select");
      s.setAttribute("aria-label", label);
      for (const [id, text] of options) s.add(new Option(text, id, false, id === value));
      s.addEventListener("change", (e) => {
        e.stopPropagation();
        pick(s.value);
        paint();
      });
      bar.append(s);
    };
    select(tr ? "Parça" : "Part", (Object.keys(kinds) as Part[]).map((k) => [k, kinds[k].title]), compare.part, (v) => {
      compare.part = v as Part;
      compare.ids = [];
    });
    const names = kind.all.map((row): [string, string] => [row.id, row.label]);
    for (let i = 0; i < 3; i++) {
      const none: [string, string][] = i === 2 ? [["", tr ? "Üçüncüyü ekle" : "Add a third"]] : [];
      select(`${kind.title} ${i + 1}`, [...none, ...names], compare.ids[i] ?? "", (v) => {
        compare.ids[i] = v;
        compare.ids = compare.ids.filter(Boolean);
      });
    }
    const chosen = compare.ids.map((id) => kind.all.find((row) => row.id === id)!);
    const scroll = document.createElement("div");
    scroll.className = "gear-scroll";
    scroll.append(table(chosen.map((row) => row.rows()), chosen.map((row) => row.label), lang));
    card.replaceChildren(h, bar, ...(compare.part === "rifle" ? [scaleFigure(compare.ids, lang)] : []), scroll);
  };
  paint();
  return card;
}
