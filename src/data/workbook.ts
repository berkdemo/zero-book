/**
 * Short question lessons. Every number comes out of the solver for the rifle in hand, so a lesson never quotes a table
 * that the next shot would contradict. Plain data and arithmetic: no page, no picture.
 */
import { ICAO_SEA_LEVEL, speedOfSound } from "../ballistics/atmosphere";
import { pointBlank } from "../ballistics/fit";
import { impactFromZero, sampleAtRange, trajectoryFromZero, type ZeroedShot } from "../ballistics/solver";
import { spinDriftM, type SpinSpec } from "../ballistics/spin";
import { clickRadians, type UnitSystem } from "../ballistics/units";
import { num } from "../game/hitReport";

type Lang = "tr" | "en";
export type Tier = "basic" | "after" | "senior";

export interface Kit {
  name: string;
  load: string;
  /** Zeroed at 100 m in still air. */
  shot: ZeroedShot;
  spin: SpinSpec;
  unit: "MOA" | "MRAD";
  click: number;
  units: UnitSystem;
}

export interface Ask {
  /** Names the idea, so a wrong answer can be asked again another day. */
  id: string;
  ask: string;
  hint: string;
  answer: { kind: "number"; value: number; tol: number; unit: string } | { kind: "pick"; options: string[]; right: number };
  /** Said after the answer, right or wrong. */
  why: string;
  /** Behind "Show calculation". */
  sum: string;
}

export interface Workbook {
  id: string;
  tier: Tier;
  title: Record<Lang, string>;
  goal: Record<Lang, string>;
  asks: (kit: Kit, lang: Lang, rnd: () => number) => Ask[];
}

const MOA = Math.PI / 10800;
const MIL = 0.001;
const AT = [100, 150, 200, 250, 300];

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(list: readonly T[], rnd: () => number): T => list[Math.floor(rnd() * list.length)];

/** Clicks up (or down, below zero) that bring the hit back to the aim at this range. */
export const clicksAt = (kit: Kit, rangeM: number, shot = kit.shot): number =>
  Math.round(Math.atan2(-impactFromZero(shot, rangeM).yM, rangeM) / clickRadians(kit.unit, kit.click)) || 0;

function tools(kit: Kit, lang: Lang) {
  const tr = lang === "tr";
  const inch = kit.units === "us";
  const say = (a: string, b: string) => (tr ? a : b);
  const small = inch ? "in" : "cm";
  const inSmall = (m: number) => (inch ? m / 0.0254 : m * 100);
  const n = (v: number, d = 1) => num(v, d, lang);
  const len = (m: number, d = 1) => `${n(inSmall(m), d)} ${small}`;
  const far = (m: number) => (inch ? `${Math.round(m / 0.9144)} yd` : `${m} m`);
  const turn = (c: number) => (c === 0 ? say("kuleye dokunma", "leave the turret") : `${Math.abs(c)} ${say(`tık ${c > 0 ? "YUKARI" : "AŞAĞI"}`, `click${Math.abs(c) === 1 ? "" : "s"} ${c > 0 ? "UP" : "DOWN"}`)}`);
  const clicks = (value: number, tol = 1): Ask["answer"] => ({ kind: "number", value: Math.abs(value), tol, unit: say("tık", "clicks") });
  const size = (m: number, tol = 0.08): Ask["answer"] => ({ kind: "number", value: inSmall(Math.abs(m)), tol: Math.max(inSmall(Math.abs(m)) * tol, inch ? 0.1 : 0.2), unit: small });
  const choose = (options: string[], right = 0): Ask["answer"] => ({ kind: "pick", options, right });
  const perClick = (rangeM: number) => Math.tan(clickRadians(kit.unit, kit.click)) * rangeM;
  return { say, n, len, far, turn, clicks, size, choose, perClick, small, inSmall };
}

export const WORKBOOKS: Workbook[] = [
  {
    id: "angle",
    tier: "basic",
    title: { tr: "MOA bir açıdır", en: "MOA is an angle" },
    goal: { tr: "Aynı açı, uzakta daha çok santim eder.", en: "The same angle covers more of the target farther away." },
    asks: (kit, lang, rnd) => {
      const { say, len, far, size, clicks, perClick, n, turn } = tools(kit, lang);
      const near = pick([50, 100], rnd);
      const away = near * pick([2, 3], rnd);
      const moa = pick([2, 3, 4], rnd);
      const m = (r: number) => Math.tan(moa * MOA) * r;
      const off = pick([0.03, 0.045, 0.06], rnd);
      const c = Math.round(off / perClick(100));
      return [
        {
          id: "angle-grows",
          ask: say(`${moa} MOA, ${far(near)}'de ${len(m(near))} eder. ${far(away)}'de ne eder?`, `${moa} MOA covers ${len(m(near))} at ${far(near)}. What does it cover at ${far(away)}?`),
          hint: say("Mesafe kaç katına çıktıysa santim de o kadar katına çıkar.", "However many times the distance grew, the size grew as many times."),
          answer: size(m(away)),
          why: say(`${far(away)}, ${far(near)}'nin ${away / near} katı. Açı aynı, yer ${away / near} kat büyük: ${len(m(away))}.`, `${far(away)} is ${away / near} times ${far(near)}. Same angle, ${away / near} times the size: ${len(m(away))}.`),
          sum: `tan(${moa} / 60°) × ${away} m = ${len(m(away), 2)}`,
        },
        {
          id: "angle-click",
          ask: say(`Grubun 100 m'de ${len(off)} altta. Dürbününde bir tık ${len(perClick(100), 2)}. Kaç tık yukarı?`, `Your group is ${len(off)} low at 100 m. One click of your scope is ${len(perClick(100), 2)}. How many clicks up?`),
          hint: say("Sapmayı bir tığın boyuna böl.", "Divide the offset by the size of one click."),
          answer: clicks(c, 0.5),
          why: say(`${len(off)} ÷ ${len(perClick(100), 2)} ≈ ${n(off / perClick(100), 1)}. Yani ${turn(c)}.`, `${len(off)} ÷ ${len(perClick(100), 2)} ≈ ${n(off / perClick(100), 1)}. So ${turn(c)}.`),
          sum: `${n(off * 100, 1)} cm / ${n(perClick(100) * 100, 3)} cm`,
        },
      ];
    },
  },
  {
    id: "moa-mrad",
    tier: "basic",
    title: { tr: "MOA ve MRAD", en: "MOA and MRAD" },
    goal: { tr: "İkisi de açı. Dürbünün hangisiyle yazılıysa onunla düşün.", en: "Both are angles. Think in the one your scope is marked in." },
    asks: (kit, lang, rnd) => {
      const { say, n, len, far, size, choose } = tools(kit, lang);
      const mil = pick([1, 2, 3], rnd);
      const at = pick([100, 200, 300], rnd);
      return [
        {
          id: "mil-size",
          ask: say(`${mil} MRAD ${far(at)}'de ne eder?`, `What does ${mil} MRAD cover at ${far(at)}?`),
          hint: say("1 MRAD, mesafenin binde biridir: 100 m'de 10 cm.", "1 MRAD is a thousandth of the distance: 10 cm at 100 m."),
          answer: size(mil * MIL * at),
          why: say(`Mesafenin binde biri, ${mil} kere: ${len(mil * MIL * at)}.`, `A thousandth of the distance, ${mil} times: ${len(mil * MIL * at)}.`),
          sum: `${mil} × ${n(0.001, 3)} × ${at} m`,
        },
        {
          id: "mil-to-moa",
          ask: say("Arkadaşın “1 MRAD yukarı” dedi. Senin dürbünün MOA. Kaç MOA çevirirsin?", "A friend says “one MRAD up”. Your scope is in MOA. How many MOA do you turn?"),
          hint: say("1 MRAD, 3 MOA'dan biraz fazladır.", "1 MRAD is a little more than 3 MOA."),
          answer: { kind: "number", value: MIL / MOA, tol: 0.12, unit: "MOA" },
          why: say("1 MRAD = 3,44 MOA. Sayıyı çevirmeden kuleye yazarsan üçte birini düzeltirsin.", "1 MRAD = 3.44 MOA. Dial the bare number and you correct less than a third."),
          sum: `${n(0.001, 3)} / (π / 10800) = ${n(MIL / MOA, 3)}`,
        },
        {
          id: "mil-match",
          ask: say("Artı MRAD, kule MOA olan bir dürbünde 0,5 MRAD sapma gördün. Ne yaparsın?", "The cross is in MRAD, the turret in MOA. You see an error of 0.5 MRAD. What do you do?"),
          hint: say("Gördüğün sayı kulenin dilinde değil.", "What you read is not in the turret's language."),
          answer: choose([say("Önce MOA'ya çevirir, yaklaşık 1,7 MOA çeviririm", "Convert first, then turn about 1.7 MOA"), say("0,5 MOA çeviririm", "Turn 0.5 MOA"), say("Artı yanlış, atışa devam", "The cross is wrong, keep shooting")]),
          why: say("0,5 MRAD 1,7 MOA'dır. Artısı ve kulesi aynı birimde olan dürbün bu çeviriyi gerektirmez.", "0.5 MRAD is 1.7 MOA. A scope with cross and turret in the same unit spares you this step."),
          sum: `${n(0.5)} × ${n(3.44, 2)} = ${n(1.72, 2)} MOA`,
        },
      ];
    },
  },
  {
    id: "one-shot",
    tier: "basic",
    title: { tr: "Tek atış neden yalan söyler", en: "Why one shot lies" },
    goal: { tr: "Grubun ortası sıfırındır, tek delik değil.", en: "The middle of the group is your zero, not one hole." },
    asks: (kit, lang, rnd) => {
      const { say, len, size, choose } = tools(kit, lang);
      const xs = [pick([-0.02, -0.01], rnd), pick([0.01, 0.02], rnd), pick([0.03, 0.04], rnd)];
      const mean = (xs[0] + xs[1] + xs[2]) / 3;
      return [
        {
          id: "chase",
          ask: say("Her zaman 3 cm'ye grup atan tüfeğin ilk deliği 2 cm sağda. Ne yaparsın?", "Your rifle groups into 3 cm. The first hole is 2 cm right. What do you do?"),
          hint: say("Bu delik grubun kenarı da olabilir.", "This hole may simply be the edge of the group."),
          answer: choose([say("Kuleye dokunmam, aynı yere iki atış daha yaparım", "Leave the turret and fire two more at the same place"), say("2 cm sola çeviririm", "Dial 2 cm left"), say("2 cm sola nişan alırım", "Aim 2 cm left")]),
          why: say("2 cm, tüfeğin kendi dağılımının içinde. Çevirirsen doğru olan sıfırı da bozarsın.", "2 cm is within what the rifle scatters anyway. Dial it and you spoil a zero that was right."),
          sum: say("Dağılım 3 cm ise tek atış ortadan 1,5 cm ve biraz fazlasına kadar düşebilir.", "With a 3 cm spread a single shot can sit 1.5 cm and a little more from the middle."),
        },
        {
          id: "mean",
          ask: say(`Üç deliğin yatay yerleri: ${xs.map((x) => `${len(Math.abs(x))} ${x < 0 ? "sol" : "sağ"}`).join(", ")}. Grubun ortası kaç ${kit.units === "us" ? "inç" : "santim"} sağda?`, `Three holes sit ${xs.map((x) => `${len(Math.abs(x))} ${x < 0 ? "left" : "right"}`).join(", ")}. How far right is the middle of the group?`),
          hint: say("Solu eksi say, topla, üçe böl.", "Count left as minus, add up, divide by three."),
          answer: size(mean, 0.15),
          why: say(`Ortası ${len(mean)} sağda. Kuleye bu yazılır, en uzaktaki delik değil.`, `The middle is ${len(mean)} right. That goes on the turret, not the farthest hole.`),
          sum: `(${xs.map((x) => (x * 100).toFixed(0)).join(" + ").replace("+ -", "− ")}) / 3 cm`,
        },
      ];
    },
  },
  {
    id: "zero-choice",
    tier: "after",
    title: { tr: "100 mü, 200 mü, hep ortadan mı", en: "100, 200, or hold dead on" },
    goal: { tr: "Sıfır mesafesi, mermiyi nerede yüksek nerede alçak göreceğini seçer.", en: "The zero distance decides where the bullet runs high and where low." },
    asks: (kit, lang) => {
      const { say, len, far, size, choose } = tools(kit, lang);
      const z200 = { ...kit.shot, zeroRangeM: 200 };
      const high = impactFromZero(z200, 100).yM;
      const low = -impactFromZero(kit.shot, 200).yM;
      const best = pointBlank(kit.shot, 0.05, 500);
      return [
        {
          id: "zero-200-high",
          ask: say(`${kit.load} ile 200 m'ye sıfırladın. 100 m'de ne kadar yüksek vurur?`, `You zeroed ${kit.load} at 200 m. How high does it hit at 100 m?`),
          hint: say(`100 m sıfırıyla 200 m'de ${len(low)} düşüyor. Yarı yolda bunun yaklaşık yarısı.`, `With a 100 m zero it drops ${len(low)} at 200 m. Halfway out it is about half of that.`),
          answer: size(high, 0.2),
          why: say(`${len(high)} yüksek. 200 m sıfırında yakın hedefte biraz alta nişan alırsın.`, `${len(high)} high. With a 200 m zero you aim a little low on near targets.`),
          sum: say(`200 m'deki ${len(low)} düşüşün açısı 100 m'de yarısı kadar eder.`, `The angle of ${len(low)} at 200 m covers half as much at 100 m.`),
        },
        {
          id: "point-blank",
          ask: say("10 cm'lik bir dairenin ortasına, hiç çevirmeden. Hangisi daha uzağa vurur?", "A 10 cm circle, always aimed at the middle, never dialled. What reaches farther?"),
          hint: say("Merminin önce biraz yükselmesine izin ver.", "Let the bullet rise a little first."),
          answer: choose([say(`Yaklaşık ${far(Math.round(best.zeroM / 5) * 5)} sıfırı`, `A zero near ${far(Math.round(best.zeroM / 5) * 5)}`), say("100 m sıfırı", "A 100 m zero"), say("50 m sıfırı", "A 50 m zero")]),
          why: say(`Mermi ortanın 5 cm üstünü hiç geçmez ve ${far(Math.round(best.reachM / 5) * 5)}'ye kadar 5 cm'den fazla düşmez.`, `The bullet never rises more than 5 cm and does not fall more than 5 cm before ${far(Math.round(best.reachM / 5) * 5)}.`),
          sum: say("Yolun tepesi 5 cm olan en uzak sıfır aranır, sonra 5 cm altına indiği mesafe okunur.", "Take the farthest zero whose path tops out at 5 cm, then read where it falls 5 cm low."),
        },
      ];
    },
  },
  {
    id: "new-ammo",
    tier: "after",
    title: { tr: "Mermi değişti", en: "A different load" },
    goal: { tr: "Yeni kutu, yeni sıfır. Eskisini silme, yanına yaz.", en: "New box, new zero. Keep the old one and write the new beside it." },
    asks: (kit, lang) => {
      const { say, len, n, size, choose } = tools(kit, lang);
      const slow = { ...kit.shot, load: { ...kit.shot.load, muzzleVelocityMps: kit.shot.load.muzzleVelocityMps - 60 } };
      const more = impactFromZero(kit.shot, 300).yM - impactFromZero(slow, 300).yM;
      return [
        {
          id: "ammo-first",
          ask: say("Aynı tüfek, başka marka mermi. İlk iş ne?", "Same rifle, another brand. What comes first?"),
          hint: say("Namlu her mermiyi başka sallar.", "A barrel moves differently with every load."),
          answer: choose([say("100 m'de üç ya da beş atışla yeniden sıfıra bakarım", "Check the zero at 100 m with three or five shots"), say("Kutudaki hız aynıysa bir şey yapmam", "Nothing, if the speed on the box is the same"), say("Kuleyi sıfıra çeker, öyle atarım", "Turn the turret back to zero and go")]),
          why: say("Hızı aynı olsa bile grup başka yere düşebilir: namlunun titreşimi, merminin boyu ve ağırlığı değişir.", "Even at the same speed the group may land elsewhere: barrel vibration, bullet length and weight change."),
          sum: say("Yeni sıfır, eskisinin yanına yazılır: “mermi A: 0, mermi B: 2 tık yukarı, 1 sol”.", "Write the new zero beside the old: “load A: 0, load B: 2 up, 1 left”."),
        },
        {
          id: "ammo-slow",
          ask: say("Yeni mermi 60 m/s yavaş. 100 m'de yeniden sıfırladın. 300 m'de eskisinden ne kadar alta düşer?", "The new load is 60 m/s slower. You zeroed it at 100 m. How much lower does it land at 300 m?"),
          hint: say(`Eski mermi 300 m'de ${len(-impactFromZero(kit.shot, 300).yM)} düşüyor. Fark bunun altıda biri kadar.`, `The old load drops ${len(-impactFromZero(kit.shot, 300).yM)} at 300 m. The difference is about a sixth of it.`),
          answer: size(more, 0.3),
          why: say(`${len(more)}. Sıfır aynı görünür, uzak mesafenin tablosu yine de değişir.`, `${len(more)}. The zero looks the same, yet the table for long range has changed.`),
          sum: `${n(-impactFromZero(slow, 300).yM * 100)} − ${n(-impactFromZero(kit.shot, 300).yM * 100)} cm`,
        },
      ];
    },
  },
  {
    id: "air",
    tier: "after",
    title: { tr: "Sıcak, soğuk, yüksek", en: "Hot, cold, high" },
    goal: { tr: "İnce havada mermi daha az düşer.", en: "In thin air the bullet drops less." },
    asks: (kit, lang) => {
      const { say, len, size, choose } = tools(kit, lang);
      const at = (temperatureC: number) => -impactFromZero({ ...kit.shot, atmosphere: { ...ICAO_SEA_LEVEL, temperatureC } }, 400).yM;
      const cold = at(-10);
      const warm = at(30);
      return [
        {
          id: "air-warm",
          ask: say("Aynı mermi, aynı sıfır. Hangi gün 400 m'de daha alta düşer?", "Same load, same zero. On which day does it land lower at 400 m?"),
          hint: say("Soğuk hava sıkıdır.", "Cold air is dense."),
          answer: choose([say("−10 °C", "−10 °C"), say("+30 °C", "+30 °C"), say("Fark etmez", "No difference")]),
          why: say("Soğuk hava yoğundur, mermiyi daha çok yavaşlatır. Soğuk barut da çoğu zaman biraz yavaş iter.", "Cold air is dense and slows the bullet more. Cold powder usually pushes a little slower too."),
          sum: say(`Yalnız havanın payı: −10 °C'de ${len(cold)}, +30 °C'de ${len(warm)} düşüş.`, `Air alone: ${len(cold)} of drop at −10 °C, ${len(warm)} at +30 °C.`),
        },
        {
          id: "air-size",
          ask: say("Bu 40 derecelik farkın yalnız havadan gelen payı 400 m'de ne kadar?", "How much is that 40 degree difference worth at 400 m, air alone?"),
          hint: say("Birkaç santim ile on beş santim arasında bir şey.", "Somewhere between a few and fifteen centimetres."),
          answer: size(cold - warm, 0.35),
          why: say(`${len(cold - warm)}. 100 m'de görmezsin, 400 m'de bir halka eder.`, `${len(cold - warm)}. Invisible at 100 m, a ring at 400 m.`),
          sum: `${len(cold)} − ${len(warm)}`,
        },
      ];
    },
  },
  {
    id: "card",
    tier: "after",
    title: { tr: "Menzil kartını okumak", en: "Reading the range card" },
    goal: { tr: "Karttaki sayı, sıfırdan kaç tık yukarı gideceğini söyler.", en: "The card says how many clicks above zero to go." },
    asks: (kit, lang) => {
      const { say, far, clicks, choose, n, turn } = tools(kit, lang);
      const [a, b] = [clicksAt(kit, 200), clicksAt(kit, 300)];
      return [
        {
          id: "card-go",
          ask: say(`Kartta ${far(200)}: ${a} tık, ${far(300)}: ${b} tık. Kule sıfırda. 300'e kaç tık?`, `The card says ${far(200)}: ${a} clicks, ${far(300)}: ${b} clicks. The turret is at zero. How many clicks for 300?`),
          hint: say("Karttaki sayı hep sıfırdan sayılır.", "The card always counts from zero."),
          answer: clicks(b, 0.5),
          why: say(`Sıfırdan ${turn(b)}.`, `From zero, ${turn(b)}.`),
          sum: `${n(b * kit.click, 1)} ${kit.unit} / ${n(kit.click, 2)} ${kit.unit}`,
        },
        {
          id: "card-between",
          ask: say(`Kule ${far(200)}'de duruyor. Şimdi 300'e. Kaç tık daha?`, `The turret stands at ${far(200)}. Now 300. How many more?`),
          hint: say("İki sayının farkı.", "The difference of the two numbers."),
          answer: clicks(b - a, 0.5),
          why: say(`${b} − ${a} = ${b - a}. En sık hata, ikinci sayıyı birincinin üstüne eklemektir.`, `${b} − ${a} = ${b - a}. The usual mistake is to add the second number on top of the first.`),
          sum: `${b} − ${a}`,
        },
        {
          id: "card-back",
          ask: say("300'de işin bitti. Tüfeği kaldırmadan önce?", "You are done at 300. Before you put the rifle away?"),
          hint: say("Bir sonraki ilk atışın 100'de olacak.", "Your next first shot will be at 100."),
          answer: choose([say(`${b} tık aşağı çevirip kapağın 0'da olduğuna bakarım`, `Turn ${b} clicks down and see the cap read 0`), say("Öyle bırakırım, kart bende", "Leave it, I have the card"), say("Kapağı söküp 0'a çekerim", "Slip the cap to 0")]),
          why: say("Sıfırda bırakılan kule soru bırakmaz. Kapağı kaydırmak ise sıfırı siler.", "A turret left at zero leaves no question. Slipping the cap wipes the zero out."),
          sum: say(`${b} yukarı gittin, ${b} aşağı dönersin. Tur atladıysan dipten say.`, `You went ${b} up, you come ${b} down. If you lost a turn, count from the bottom.`),
        },
      ];
    },
  },
  {
    id: "ranging",
    tier: "after",
    title: { tr: "Boyundan mesafe bulmak", en: "Distance from size" },
    goal: { tr: "Hedefin gerçek boyunu biliyorsan artı sana mesafeyi verir.", en: "Know how big the target is and the cross gives you the distance." },
    asks: (kit, lang, rnd) => {
      const { say, n, len, choose } = tools(kit, lang);
      const size = 0.5;
      const at = pick(AT.slice(2), rnd);
      const moa = Math.atan2(size, at) / MOA;
      return [
        {
          id: "range-size",
          ask: say(`${len(size, 0)}'lik hedef artıda ${n(moa, 1)} MOA yer kaplıyor. Kaç metre?`, `A ${len(size, 0)} target fills ${n(moa, 1)} MOA of the cross. How many metres?`),
          hint: say("Boyu santim olarak al, MOA'ya böl, 34,4 ile çarp.", "Take the size in centimetres, divide by the MOA, multiply by 34.4."),
          answer: { kind: "number", value: at, tol: at * 0.05, unit: "m" },
          why: say(`${at} m. Yarım MOA yanlış okusan sonuç yaklaşık ${Math.round((at * 0.5) / moa)} m kayardı.`, `${at} m. Misread it by half a MOA and you would be about ${Math.round((at * 0.5) / moa)} m off.`),
          sum: `50 cm / ${n(moa, 1)} × ${n(0.01 / MOA, 1)} = ${at} m`,
        },
        {
          id: "range-sfp",
          ask: say("Dürbünün ikinci düzlem (SFP). Bu okumayı hangi büyütmede yaparsın?", "Your scope is second focal plane. At which magnification do you read this?"),
          hint: say("SFP'de artı büyümez, hedef büyür.", "In SFP the cross stays and the target grows."),
          answer: choose([say("Üreticinin yazdığında, çoğu zaman en yükseğinde", "The one the maker names, usually the highest"), say("En düşüğünde", "The lowest"), say("Fark etmez", "Any")]),
          why: say("Çizgilerin değeri yalnız o büyütmede doğrudur. Yarısında aynı çizgi iki kat yer kaplar.", "The marks are true only there. At half of it the same mark covers twice as much."),
          sum: say("7×'te 2 MOA olan aralık 3,5×'te 4 MOA okunur.", "A gap worth 2 MOA at 7× is worth 4 MOA at 3.5×."),
        },
      ];
    },
  },
  {
    id: "chrono",
    tier: "after",
    title: { tr: "Kronograf ne işe yarar", en: "What the chronograph is for" },
    goal: { tr: "Kutudaki hız senin namlunun hızı değil.", en: "The speed on the box is not the speed of your barrel." },
    asks: (kit, lang, rnd) => {
      const { say, len, size, choose } = tools(kit, lang);
      const less = pick([20, 25, 30], rnd);
      const real = { ...kit.shot, load: { ...kit.shot.load, muzzleVelocityMps: kit.shot.load.muzzleVelocityMps - less } };
      const miss = impactFromZero(kit.shot, 400).yM - impactFromZero(real, 400).yM;
      return [
        {
          id: "chrono-miss",
          ask: say(`Hesap makinen ${kit.shot.load.muzzleVelocityMps.toFixed(0)} m/s sanıyor, namludan ${(kit.shot.load.muzzleVelocityMps - less).toFixed(0)} çıkıyor. 400 m'de ne kadar alta düşersin?`, `The calculator thinks ${kit.shot.load.muzzleVelocityMps.toFixed(0)} m/s, the barrel gives ${(kit.shot.load.muzzleVelocityMps - less).toFixed(0)}. How low do you land at 400 m?`),
          hint: say("Beş ile on beş santim arasında.", "Between five and fifteen centimetres."),
          answer: size(miss, 0.35),
          why: say(`${len(miss)} alta. Ölçtüğün hızı yazınca tablo düzelir.`, `${len(miss)} low. Enter the speed you measured and the table is right again.`),
          sum: `${len(-impactFromZero(real, 400).yM)} − ${len(-impactFromZero(kit.shot, 400).yM)}`,
        },
        {
          id: "chrono-number",
          ask: say("Beş atışta 918, 921, 915, 944, 919 okudun. Tabloya ne yazarsın?", "Five shots read 918, 921, 915, 944, 919. What goes into the table?"),
          hint: say("Bir okuma ötekilere benzemiyor.", "One reading is unlike the others."),
          answer: choose([say("944'e bakar, birkaç atış daha yaparım", "Doubt the 944 and fire a few more"), say("944, en yükseği", "944, the highest"), say("Kutudaki sayıyı", "The number on the box")]),
          why: say("Tek aykırı okuma çoğu zaman ışık ya da kötü hizadır. Ortalamaya sokarsan herkesin hızını 5 m/s şişirir.", "One odd reading is usually light or poor alignment. Averaged in, it lifts the figure by 5 m/s."),
          sum: say("944 ile ortalama 923, onsuz 918.", "Average 923 with the 944, 918 without."),
        },
      ];
    },
  },
  {
    id: "tools",
    tier: "after",
    title: { tr: "Lazer, mesafe ölçer, gözlem dürbünü", en: "Laser, rangefinder, spotter" },
    goal: { tr: "Alet seni kâğıda sokar, sıfırı atış bitirir.", en: "Tools get you on paper. Shots finish the zero." },
    asks: (kit, lang, rnd) => {
      const { say, len, far, turn, clicks, choose, perClick, size } = tools(kit, lang);
      const low = pick([0.08, 0.12, 0.16], rnd);
      const c = Math.round(low / perClick(200));
      const wrong = -(impactFromZero({ ...kit.shot, dialElevationRad: clicksAt(kit, 300) * clickRadians(kit.unit, kit.click) }, 330).yM);
      return [
        {
          id: "tool-laser",
          ask: say("Lazerle 25 m'de namluyu ve artıyı birleştirdin. Tüfek sıfırlandı mı?", "You lined up bore and cross with a laser at 25 m. Is the rifle zeroed?"),
          hint: say("Lazer düz gider, mermi düşer.", "The laser goes straight, the bullet falls."),
          answer: choose([say("Hayır. Kâğıda girecek kadar yakın, gerisini grup söyler", "No. Close enough to hit paper, the group says the rest"), say("Evet, 25 m'de", "Yes, at 25 m"), say("Evet, her mesafede", "Yes, at every distance")]),
          why: say("Lazer yalnız namlunun baktığı yeri gösterir. Merminin gittiği yeri atış gösterir.", "A laser shows where the barrel looks. Only a shot shows where the bullet goes."),
          sum: say("Sıra: lazer, 25 m'de bir atış, 100 m'de üç, düzelt, üç daha.", "Order: laser, one shot at 25 m, three at 100 m, correct, three more."),
        },
        {
          id: "spotter-cm",
          ask: say(`${far(200)}'de gözcün “${len(low, 0)} alta” dedi. Kaç tık yukarı?`, `At ${far(200)} your spotter calls “${len(low, 0)} low”. How many clicks up?`),
          hint: say(`Bir tık ${far(200)}'de ${len(perClick(200), 2)}.`, `One click is ${len(perClick(200), 2)} at ${far(200)}.`),
          answer: clicks(c, 1),
          why: say(`${len(low, 0)} ÷ ${len(perClick(200), 2)} ≈ ${turn(c)}. Gözcü MOA söylerse mesafe hiç sorulmaz.`, `${len(low, 0)} ÷ ${len(perClick(200), 2)} ≈ ${turn(c)}. Called in MOA, the distance never enters.`),
          sum: `${(low * 100).toFixed(0)} / ${(perClick(200) * 100).toFixed(2)}`,
        },
        {
          id: "tool-range",
          ask: say("Gözünle 300 dedin, 300 kurdun. Mesafe ölçer 330 diyor. Ne kadar alta vururdun?", "You guessed 300 and dialled 300. The rangefinder says 330. How low would you have hit?"),
          hint: say("Bu mesafede mermi artık hızla iniyor.", "By now the bullet is coming down fast."),
          answer: size(wrong, 0.35),
          why: say(`${len(wrong)}. 100 m'de 30 metre hata görünmez, 300'de bir halkadan fazlası eder.`, `${len(wrong)}. Thirty metres of error is invisible at 100 m and more than a ring at 300.`),
          sum: say("300 m ayarıyla 330 m'deki düşüş.", "Drop at 330 m with the 300 m setting."),
        },
      ];
    },
  },
  {
    id: "scores",
    tier: "after",
    title: { tr: "Halka sayısı ve defter", en: "Ring scores and the book" },
    goal: { tr: "Puan o günü, grup tüfeği anlatır. İkisini de yaz.", en: "The score tells the day, the group tells the rifle. Write both." },
    asks: (kit, lang, rnd) => {
      const { say, choose } = tools(kit, lang);
      const rings = [10, 9, 9, pick([8, 7], rnd), pick([10, 8], rnd)];
      const total = rings.reduce((a, b) => a + b, 0);
      return [
        {
          id: "score-sum",
          ask: say(`Halkalar: ${rings.join(", ")}. Toplam kaç?`, `Rings: ${rings.join(", ")}. What is the total?`),
          hint: say("50 üzerinden.", "Out of 50."),
          answer: { kind: "number", value: total, tol: 0.1, unit: say("puan", "points") },
          why: say(`${total} / 50.`, `${total} / 50.`),
          sum: `${rings.join(" + ")} = ${total}`,
        },
        {
          id: "score-low-tight",
          ask: say("Beş delik iki santime sığmış ama hepsi 7. halkada. Ne yazarsın?", "Five holes inside two centimetres, all in the 7 ring. What do you write down?"),
          hint: say("Puan kötü, grup çok iyi.", "A poor score and a very good group."),
          answer: choose([say("Grup iyi, sıfır kaymış: yönünü ve tıkını yazarım", "Good group, zero is off: I write the direction and the clicks"), say("35 / 50, kötü gün", "35 / 50, a bad day"), say("Hiçbir şey, sayılmaz", "Nothing, it does not count")]),
          why: say("Dar grup atıcının ve tüfeğin iyi olduğunu söyler. Kalan iş birkaç tıktır.", "A tight group says shooter and rifle are fine. What is left is a few clicks."),
          sum: say("Deftere: tarih, mesafe, mermi, hava, kule, grup boyu, puan.", "In the book: date, distance, load, weather, turret, group size, score."),
        },
      ];
    },
  },
  {
    id: "mean-radius",
    tier: "after",
    title: { tr: "İki grubu karşılaştırmak", en: "Comparing two groups" },
    goal: { tr: "En uzak iki delik şansı, ortalama yarıçap tüfeği ölçer.", en: "The two farthest holes measure luck. The mean radius measures the rifle." },
    asks: (kit, lang, rnd) => {
      const { say, len, size, choose } = tools(kit, lang);
      const r = [0.008, 0.01, 0.012, 0.01, pick([0.03, 0.035], rnd)];
      const mean = r.reduce((a, b) => a + b, 0) / r.length;
      return [
        {
          id: "mean-radius-sum",
          ask: say(`Deliklerin ortaya uzaklığı: ${r.map((v) => len(v)).join(", ")}. Ortalama yarıçap ne?`, `Distances from the middle: ${r.map((v) => len(v)).join(", ")}. What is the mean radius?`),
          hint: say("Topla, beşe böl.", "Add up, divide by five."),
          answer: size(mean, 0.12),
          why: say(`${len(mean)}. Tek uzak delik grubun boyunu ikiye katlar, ortalamayı yalnız biraz büyütür.`, `${len(mean)}. One far hole doubles the group size but moves the mean only a little.`),
          sum: `(${r.map((v) => (v * 100).toFixed(1)).join(" + ")}) / 5 cm`,
        },
        {
          id: "mean-radius-pick",
          ask: say("A: beş delik, ortalama yarıçap 1,2 cm. B: üç delik, 0,9 cm. Hangi mermi daha iyi?", "A: five holes, mean radius 1.2 cm. B: three holes, 0.9 cm. Which load is better?"),
          hint: say("Üç atış çok az şey söyler.", "Three shots say very little."),
          answer: choose([say("Bununla seçilmez, ikisinden de onar atış gerekir", "This cannot tell. Fire ten of each"), say("B, daha küçük", "B, it is smaller"), say("A, daha çok delik", "A, it has more holes")]),
          why: say("Az atışlı grup hep küçük görünür. Aynı sayıda atışı karşılaştır.", "Groups with few shots always look small. Compare equal counts."),
          sum: say("Aynı tüfekten üçlü gruplar birbirinin iki katı çıkabilir, hepsi normaldir.", "From one rifle, three-shot groups may differ by a factor of two, all of them normal."),
        },
      ];
    },
  },
  {
    id: "me-or-rifle",
    tier: "after",
    title: { tr: "Tüfek mi, ben mi", en: "The rifle or me" },
    goal: { tr: "Dağılımın iki payı var: tüfeğinki sabit, seninki çalışınca küçülür.", en: "Spread has two parts. The rifle's stays, yours shrinks with work." },
    asks: (kit, lang) => {
      const { say, choose, n } = tools(kit, lang);
      const both = Math.hypot(1, 1.5);
      return [
        {
          id: "spread-add",
          ask: say("Tüfek 1 MOA, sen 1,5 MOA dağıtıyorsun. Birlikte kaç MOA?", "The rifle spreads 1 MOA, you spread 1.5 MOA. Together?"),
          hint: say("Toplanmaz: 2,5 değil. Karelerini topla, kökünü al.", "They do not simply add to 2.5. Add the squares, take the root."),
          answer: { kind: "number", value: both, tol: 0.12, unit: "MOA" },
          why: say(`${n(both, 1)} MOA. Yarım MOA'lık tüfek alsan ancak ${n(Math.hypot(0.5, 1.5), 1)} olur. Büyük pay senin.`, `${n(both, 1)} MOA. A half MOA rifle would only bring it to ${n(Math.hypot(0.5, 1.5), 1)}. The big share is yours.`),
          sum: `√(1² + ${n(1.5)}²) = ${n(both, 2)}`,
        },
        {
          id: "spread-who",
          ask: say("Hangisi payın kimde olduğunu gösterir?", "What shows whose share it is?"),
          hint: say("Senin elini devreden çıkaran neyse o.", "Whatever takes your hands out of it."),
          answer: choose([say("Aynı mermiyle sağlam destekten bir grup daha", "Another group with the same load from a solid rest"), say("Daha pahalı dürbün", "A dearer scope"), say("Daha uzak hedef", "A farther target")]),
          why: say("Destekte grup küçülüyorsa pay sendeydi. Küçülmüyorsa mermi, namlu ya da montaj.", "If the group shrinks on the rest, the share was yours. If not, it is load, barrel or mount."),
          sum: say("Bir defada yalnız bir şeyi değiştir.", "Change one thing at a time."),
        },
      ];
    },
  },
  {
    id: "right-distance",
    tier: "after",
    title: { tr: "Bana göre mesafe", en: "The right distance for me" },
    goal: { tr: "On atışın dokuzunu tutturduğun mesafede çalış, sonra bir adım uzaklaş.", en: "Work where nine of ten hit, then step back one." },
    asks: (kit, lang, rnd) => {
      const { say, len, far, choose } = tools(kit, lang);
      const moa = pick([2, 3], rnd);
      const plate = 0.15;
      const max = Math.floor(plate / (moa * MOA) / 50) * 50;
      return [
        {
          id: "distance-max",
          ask: say(`Grupların ${moa} MOA. ${len(plate, 0)}'lik plakaya en uzak hangi mesafede güvenle atarsın?`, `You shoot ${moa} MOA groups. How far out is a ${len(plate, 0)} plate still a sure hit?`),
          hint: say("Grubun plakadan büyük olmaya başladığı yer sınırdır.", "The limit is where the group outgrows the plate."),
          answer: choose([far(max), far(max + 150), far(max + 300)]),
          why: say(`${far(max)}'de grubun ${len(moa * MOA * max)}, plakaya sığar. Daha uzakta iyi atış da dışarı düşebilir.`, `At ${far(max)} your group is ${len(moa * MOA * max)} and fits. Farther out even a good shot may miss.`),
          sum: `${(plate * 100).toFixed(0)} cm / ${(moa * MOA * 10000).toFixed(1)} cm × 100 m = ${Math.round(plate / (moa * MOA))} m`,
        },
      ];
    },
  },
  {
    id: "slope",
    tier: "senior",
    title: { tr: "Yokuş yukarı, yokuş aşağı", en: "Uphill and downhill" },
    goal: { tr: "Eğimde mermi, yatay mesafe kadar düşer.", en: "On a slope the bullet falls as if over the flat distance." },
    asks: (kit, lang, rnd) => {
      const { say, far, turn, clicks, choose, n } = tools(kit, lang);
      const deg = pick([25, 30, 35], rnd);
      const slopeRad = (deg * Math.PI) / 180;
      const level = clicksAt(kit, 300);
      const c = clicksAt(kit, 300, { ...kit.shot, slopeRad });
      return [
        {
          id: "slope-way",
          ask: say("Aynı mesafe. Yokuş yukarı atarken düz atışa göre ne olur?", "Same distance. Shooting uphill instead of level, what happens?"),
          hint: say("Yer çekimi aşağı çeker, yolun yönü artık aşağıya dik değil.", "Gravity pulls down, and the path is no longer square to it."),
          answer: choose([say("Daha yükseğe vurur, aşağıda da öyle", "It hits higher, and downhill too"), say("Yukarıda alta, aşağıda üste", "Low uphill, high downhill"), say("Değişmez", "Nothing changes")]),
          why: say("Eğim hangi yöne olursa olsun düşüş azalır. İki durumda da az çevirirsin.", "Whichever way it slopes the drop shrinks. Dial less both ways."),
          sum: say("Düşüş yaklaşık yatay mesafeye göredir: mesafe × cos(eğim).", "Drop goes roughly by the flat distance: range × cos(slope)."),
        },
        {
          id: "slope-clicks",
          ask: say(`Düz yerde ${far(300)} için ${level} tık. ${deg}° eğimde kaç tık?`, `On the flat ${far(300)} takes ${level} clicks. How many on a ${deg}° slope?`),
          hint: say(`${deg}° eğimde yatay mesafe ${Math.round(300 * Math.cos(slopeRad))} m.`, `At ${deg}° the flat distance is ${Math.round(300 * Math.cos(slopeRad))} m.`),
          answer: clicks(c, 2),
          why: say(`${turn(c)}. Düz atış ayarı ${level - c} tık yüksek vururdu.`, `${turn(c)}. The level setting would hit ${level - c} clicks high.`),
          sum: `300 × cos ${deg}° = ${n(300 * Math.cos(slopeRad), 0)} m`,
        },
      ];
    },
  },
  {
    id: "spin",
    tier: "senior",
    title: { tr: "Dönüş kayması ve Dünya", en: "Spin drift and the Earth" },
    goal: { tr: "Küçük etkiler: 300 m'de unut, 800 m'de yaz.", en: "Small effects. Forget them at 300 m, write them down at 800 m." },
    asks: (kit, lang) => {
      const { say, len, size, choose } = tools(kit, lang);
      const drift = (r: number) => spinDriftM(kit.spin, impactFromZero(kit.shot, r).timeS);
      const earth = (headingDeg: number) => impactFromZero({ ...kit.shot, earth: { latitudeDeg: 50, headingDeg } }, 600);
      const side = Math.abs(earth(0).zM);
      return [
        {
          id: "spin-size",
          ask: say(`Sağa yivli namlu mermiyi sağa kaydırır. 300 m'de ${len(drift(300))}. 600 m'de yaklaşık ne kadar?`, `A right-hand twist walks the bullet right. ${len(drift(300))} at 300 m. About how much at 600 m?`),
          hint: say("Mesafeyle değil, uçuş süresiyle büyür. İki kattan çok fazla.", "It grows with flight time, not distance. Much more than double."),
          answer: size(drift(600), 0.35),
          why: say(`${len(drift(600))}. Mermi yavaşladıkça havada daha uzun kalır.`, `${len(drift(600))}. As the bullet slows it stays in the air longer.`),
          sum: say("Litz'in yaklaşık formülü: 1,25 × (kararlılık + 1,2) × süre^1,83 inç.", "Litz's approximation: 1.25 × (stability + 1.2) × time^1.83 inches."),
        },
        {
          id: "earth-when",
          ask: say(`50° kuzeyde kuzeye atışta Dünya'nın dönüşü 600 m'de ${len(side)} eder. Ne yaparsın?`, `At 50° north, firing north, the Earth's turn is worth ${len(side)} at 600 m. What do you do?`),
          hint: say("Bunu tüfeğinin grubuyla karşılaştır.", "Compare it with your group."),
          answer: choose([say("Grubumdan çok küçük, çevirmem", "Far smaller than my group, leave it"), say("Her mesafede çeviririm", "Dial it at every distance"), say("100 m'de sıfırlarken katarım", "Add it while zeroing at 100 m")]),
          why: say("Bu etki uzun uçuşta anlam kazanır. Çoğu atıcının rüzgâr hatası ondan kat kat büyüktür.", "It starts to matter in long flights. Most shooters misread the wind by many times as much."),
          sum: say("“Dünya” ayarı açıkken oyun bunu kendisi katar.", "The solver adds it by itself when the Earth setting is on."),
        },
      ];
    },
  },
  {
    id: "transonic",
    tier: "senior",
    title: { tr: "Ses hızına düşmek", en: "Falling to the speed of sound" },
    goal: { tr: "Mermi ses hızına yaklaşınca sallanır, grup açılır.", en: "Near the speed of sound the bullet wobbles and groups open." },
    asks: (kit, lang) => {
      const { say, far, choose, n } = tools(kit, lang);
      const c = speedOfSound(kit.shot.atmosphere ?? ICAO_SEA_LEVEL);
      const { samples } = trajectoryFromZero(kit.shot, 1600);
      const mach = (m: number) => samples.find((s) => s.speed < m * c)?.x ?? 1600;
      const begin = Math.round(mach(1.2) / 10) * 10;
      const at = 500;
      const v = sampleAtRange(samples, at).speed;
      return [
        {
          id: "sonic-where",
          ask: say(`${kit.load} hangi mesafede ses hızının 1,2 katına iner?`, `At what distance does ${kit.load} slow to 1.2 times the speed of sound?`),
          hint: say(`${far(at)}'de hâlâ ${n(v, 0)} m/s. Ses ${n(c, 0)} m/s.`, `At ${far(at)} it still does ${n(v, 0)} m/s. Sound does ${n(c, 0)} m/s.`),
          answer: { kind: "number", value: begin, tol: begin * 0.15, unit: "m" },
          why: say(`Yaklaşık ${begin} m. Bundan sonrası geçiş bölgesi: tablo yaklaşıktır, grup açılır.`, `About ${begin} m. Past it lies the transition: tables turn approximate and groups open.`),
          sum: say(`1,2 × ${n(c, 0)} = ${n(1.2 * c, 0)} m/s, yoldan okunur.`, `1.2 × ${n(c, 0)} = ${n(1.2 * c, 0)} m/s, read off the path.`),
        },
        {
          id: "sonic-what",
          ask: say("Bu mesafenin ötesine atacaksın. Ne işe yarar?", "You want to shoot past that distance. What helps?"),
          hint: say("Mermi hızını daha uzun süre korumalı.", "The bullet has to keep its speed longer."),
          answer: choose([say("Daha yüksek BC'li, ağır mermi", "A heavier bullet with a higher BC"), say("Daha yüksek büyütme", "More magnification"), say("Daha sık yivli namlu, aynı mermi", "A faster twist with the same bullet")]),
          why: say("BC, merminin havayı ne kadar az hissettiğidir. Yüksek BC geçiş bölgesini uzağa iter.", "BC is how little the bullet feels the air. A high one pushes the transition farther out."),
          sum: say("55 gr'den 77 gr'e geçmek .223'te bu sınırı belirgin uzaklaştırır.", "In .223, going from 55 to 77 grains moves the limit well out."),
        },
      ];
    },
  },
  {
    id: "stage-plan",
    tier: "senior",
    title: { tr: "Etap planı", en: "Planning a stage" },
    goal: { tr: "Başlamadan önce her hedefin tıkını yaz, sıranı seç.", en: "Before the start, write the clicks for every target and choose the order." },
    asks: (kit, lang, rnd) => {
      const { say, far, clicks, choose } = tools(kit, lang);
      const spots = [200, pick([250, 300], rnd), pick([350, 400], rnd)];
      const c = spots.map((r) => clicksAt(kit, r));
      const mid = Math.round((c[0] + c[1]) / 2);
      return [
        {
          id: "plan-spread",
          ask: say(`Hedefler: ${spots.map((r, i) => `${far(r)} ${c[i]} tık`).join(", ")}. Sıfırdan başlayıp yakından uzağa gidersen toplam kaç tık çevirirsin?`, `Targets: ${spots.map((r, i) => `${far(r)} ${c[i]} clicks`).join(", ")}. From zero, near to far, how many clicks do you turn in all?`),
          hint: say("Her geçişte yalnız farkı çevirirsin.", "At each step you turn only the difference."),
          answer: clicks(c[2], 0.5),
          why: say(`${c[2]}. Yakından uzağa giderken hiçbir tık boşa gitmez. Karışık sırada bunun iki katına çıkabilirsin.`, `${c[2]}. Near to far wastes no click. In a mixed order you may turn twice as many.`),
          sum: `${c[0]} + ${c[1] - c[0]} + ${c[2] - c[1]} = ${c[2]}`,
        },
        {
          id: "plan-hold",
          ask: say(`Süre dar. ${far(spots[0])} ve ${far(spots[1])} için ne yaparsın?`, `Time is short. What do you do for ${far(spots[0])} and ${far(spots[1])}?`),
          hint: say("Kuleye hiç dokunmadan ikisine de yakın bir yer var.", "There is a setting close to both, with no dialling between."),
          answer: choose([say(`${mid} tık kurar, birinde biraz alta, ötekinde biraz üste tutarım`, `Set ${mid} clicks, then hold a little low on one and high on the other`), say("İkisinde de sıfırla atarım", "Shoot both at zero"), say("Uzağı atlarım", "Skip the far one")]),
          why: say("Ortası kurulur, kalan fark artıyla karşılanır. Kuleyi çevirmek, tutmaktan uzun sürer.", "Dial the middle and hold the rest on the cross. Turning a turret takes longer than holding."),
          sum: `(${c[0]} + ${c[1]}) / 2 ≈ ${mid}`,
        },
      ];
    },
  },
];

/** Five faults drawn from eight. The player says what is broken from what the paper shows. */
const FAULTS: { id: string; tr: [string, string, string]; en: [string, string, string] }[] = [
  { id: "loose", tr: ["Her grup dar, ama her biri başka yerde.", "Montaj ya da halka vidası gevşek", "Dar grup namlunun iyi olduğunu söyler. Yeri kendiliğinden değişiyorsa dürbün yerinden oynuyordur: vidaları tork değerine sık, yeniden sıfırla."], en: ["Every group is tight, yet each sits somewhere else.", "A loose mount or ring screw", "Tight groups say the barrel is fine. If the place changes by itself the scope is moving: torque the screws and zero again."] },
  { id: "turn", tr: ["Dünkü sıfır 100 m'de 35 cm aşağıda. Kapak 0 gösteriyor.", "Kule tam bir tur kaçmış", "Bir tur 12 MOA, 100 m'de 35 cm. Kapak her turda yine 0 gösterir. Dipten say, doğru tura dön."], en: ["Yesterday's zero hits 35 cm low at 100 m. The cap reads 0.", "The turret is a full turn off", "One turn is 12 MOA, 35 cm at 100 m, and the cap reads 0 on each. Count from the bottom and go back to the right turn."] },
  { id: "parallax", tr: ["Destek sağlam, nefes iyi, grup yine de her yöne açık. Baş her atışta başka yerde.", "Paralaks ve yanak yeri", "Göz ortadan kayınca artı hedefin üstünde gezer. Yanağını hep aynı yere koy, paralaks ayarın varsa mesafeye getir."], en: ["Solid rest, good breathing, yet the group opens every way. The head sits elsewhere for each shot.", "Parallax and cheek position", "When the eye leaves the middle the cross wanders over the target. Same cheek weld every time, and set the parallax if you have it."] },
  { id: "cant", tr: ["100 m'de tam ortada. Uzaklaştıkça grup hep aynı yana kayıyor, rüzgâr yok.", "Tüfek ya da dürbün yatık", "Yatık tüfekte yukarı çevirdiğin açının bir kısmı yana gider. Teraziyi kontrol et."], en: ["Dead centre at 100 m. Farther out the group always slides to the same side, with no wind.", "Rifle or scope canted", "On a leaning rifle part of the elevation goes sideways. Check the level."] },
  { id: "cold", tr: ["İlk atış hep aynı yerde, grubun 2 cm üstünde. Ötekiler dar.", "Soğuk namlu", "Soğuk ve temiz namlu ilk mermiyi başka yere koyabilir. Yazarsan sürpriz olmaz. Kuleye dokunma."], en: ["The first shot is always in the same place, 2 cm above the rest. The rest are tight.", "A cold bore", "A cold clean barrel may put the first round elsewhere. Written down it is no surprise. Leave the turret."] },
  { id: "jerk", tr: ["Kötü atışların hepsi sağ elli atıcıda sol altta.", "Tetiği sertçe çekmek", "Parmak tetiği ezince tüfek patlamadan önce kıpırdar. Basıncı yavaş artır, kopuş seni şaşırtsın."], en: ["A right-handed shooter's bad shots all go low left.", "Jerking the trigger", "A snatched trigger moves the rifle before the shot. Build the pressure slowly and let the break surprise you."] },
  { id: "can", tr: ["Susturucuyu taktın. Grup aynı darlıkta ama 4 cm aşağıda.", "Susturucu sıfırı kaydırdı", "Namlunun ucuna ağırlık eklendi, titreşim değişti. Susturuculu sıfırı ayrı yaz."], en: ["You fitted the suppressor. The group is as tight but 4 cm lower.", "The suppressor moved the zero", "Weight on the muzzle changes how the barrel moves. Write a separate zero for it."] },
  { id: "speed", tr: ["100 m tam, 400 m hep alta. Yan sapma yok.", "Tablodaki hız yanlış", "Yakında doğru, uzakta hep alta: mermi sandığından yavaş. Kronografla ölç, tabloya yaz."], en: ["Perfect at 100 m, always low at 400 m, nothing sideways.", "The speed in the table is wrong", "Right near, low far: the bullet is slower than you think. Measure it and correct the table."] },
];

function shuffled<T>(list: readonly T[], rnd: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const EXAM: Workbook = {
  id: "exam",
  tier: "senior",
  title: { tr: "Arıza sınavı", en: "Fault-finding exam" },
  goal: { tr: "Beş kâğıt, beş arıza. Ne bozuk?", en: "Five papers, five faults. What is wrong?" },
  asks: (_kit, lang, rnd) =>
    shuffled(FAULTS, rnd).slice(0, 5).map((f) => {
      const [ask, name, why] = f[lang];
      const others = shuffled(FAULTS.filter((o) => o !== f), rnd).slice(0, 2).map((o) => o[lang][1]);
      const options = [name, ...others];
      return { id: `fault-${f.id}`, ask, hint: lang === "tr" ? "Grubun boyuna ayrı, yerine ayrı bak." : "Look at the size of the group and at its place separately.", answer: { kind: "pick", options, right: 0 }, why, sum: "" };
    }),
};

export const ALL_BOOKS: Workbook[] = [...WORKBOOKS, EXAM];
export const bookById = (id: string): Workbook | undefined => ALL_BOOKS.find((b) => b.id === id);

/** Answers stand in a new order each time, the right one is never found by its place. */
export function laidOut(a: Ask, rnd: () => number): Ask {
  if (a.answer.kind !== "pick") return a;
  const { options, right } = a.answer;
  const order = shuffled(options.map((_, i) => i), rnd);
  return { ...a, answer: { kind: "pick", options: order.map((i) => options[i]), right: order.indexOf(right) } };
}

export function isRight(a: Ask, given: number): boolean {
  return a.answer.kind === "pick" ? given === a.answer.right : Number.isFinite(given) && Math.abs(Math.abs(given) - a.answer.value) <= a.answer.tol + 1e-9;
}

/** Up to five questions the player got wrong before, newest first. */
export function reviewAsks(missed: string[], kit: Kit, lang: Lang, rnd: () => number): Ask[] {
  const wanted = [...new Set([...missed].reverse())].slice(0, 5);
  const all = ALL_BOOKS.flatMap((b) => b.asks(kit, lang, rnd));
  // The exam draws five faults of eight, a missed one may need another draw.
  for (let i = 0; i < 20 && wanted.some((id) => !all.some((a) => a.id === id)); i++) all.push(...EXAM.asks(kit, lang, rnd));
  return wanted.flatMap((id) => all.find((a) => a.id === id) ?? []);
}

/** What three shots at 100 m say about where to begin. */
export function placement(spreadMoa: number): Tier {
  return spreadMoa > 4 ? "basic" : spreadMoa > 1.5 ? "after" : "senior";
}
