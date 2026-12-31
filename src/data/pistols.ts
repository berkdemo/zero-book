/** Pistols, their ammunition and dots. A null means no published figure was found; it is shown as missing, never filled in. */
export type PistolCaliber = "9×19" | "9×18" | ".45 ACP" | ".40 S&W" | "10mm Auto" | ".22 LR";

export interface Pistol {
  id: string;
  name: string;
  caliber: PistolCaliber;
  barrelMm: number;
  weightG: number;
  /** The maker or reviewer weighed it with an empty magazine. */
  withMagazine?: boolean;
  pullN: number | null;
  sightRadiusMm: number | null;
  capacity: number;
  /** Figures that no maker page confirms. */
  unverified?: ("barrelMm" | "weightG" | "pullN" | "sightRadiusMm" | "capacity")[];
}

export const PISTOLS: Pistol[] = [
  { id: "glock-17", name: "Glock 17 Gen5", caliber: "9×19", barrelMm: 114, weightG: 630, pullN: 26, sightRadiusMm: null, capacity: 17 },
  { id: "glock-19", name: "Glock 19 Gen5", caliber: "9×19", barrelMm: 102, weightG: 610, pullN: 26, sightRadiusMm: 153, capacity: 15 },
  { id: "glock-34", name: "Glock 34 Gen5", caliber: "9×19", barrelMm: 135, weightG: 665, pullN: 24, sightRadiusMm: 191, capacity: 17 },
  { id: "glock-45", name: "Glock 45", caliber: "9×19", barrelMm: 102, weightG: 616, pullN: 26, sightRadiusMm: 153, capacity: 17 },
  { id: "sig-p320-x5", name: "SIG P320 X-Five Legion", caliber: "9×19", barrelMm: 127, weightG: 1233, withMagazine: true, pullN: null, sightRadiusMm: 173, capacity: 17, unverified: ["weightG", "sightRadiusMm", "capacity"] },
  { id: "sig-p320-xten", name: "SIG P320-XTEN", caliber: "10mm Auto", barrelMm: 127, weightG: 936, pullN: null, sightRadiusMm: null, capacity: 15, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "sig-p226", name: "SIG P226-X Legion", caliber: "9×19", barrelMm: 112, weightG: 995, withMagazine: true, pullN: null, sightRadiusMm: null, capacity: 18 },
  { id: "sig-p365", name: "SIG P365", caliber: "9×19", barrelMm: 79, weightG: 505, pullN: null, sightRadiusMm: null, capacity: 10, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "cz-75-sp01", name: "CZ 75 SP-01", caliber: "9×19", barrelMm: 117, weightG: 1165, pullN: null, sightRadiusMm: null, capacity: 19, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "cz-shadow-2", name: "CZ Shadow 2", caliber: "9×19", barrelMm: 124, weightG: 1318, pullN: null, sightRadiusMm: null, capacity: 17, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "cz-p10c", name: "CZ P-10 C", caliber: "9×19", barrelMm: 102, weightG: 737, pullN: 20, sightRadiusMm: 155, capacity: 15, unverified: ["barrelMm", "weightG", "pullN", "sightRadiusMm", "capacity"] },
  { id: "hk-vp9", name: "HK VP9", caliber: "9×19", barrelMm: 104, weightG: 753, withMagazine: true, pullN: 24, sightRadiusMm: 162, capacity: 17, unverified: ["weightG"] },
  { id: "hk-usp9", name: "HK USP 9", caliber: "9×19", barrelMm: 108, weightG: 770, withMagazine: true, pullN: 20, sightRadiusMm: 158, capacity: 15 },
  { id: "beretta-92fs", name: "Beretta 92FS / M9", caliber: "9×19", barrelMm: 125, weightG: 945, pullN: null, sightRadiusMm: 155, capacity: 15, unverified: ["weightG"] },
  { id: "sw-mp9-m2", name: "S&W M&P9 M2.0", caliber: "9×19", barrelMm: 108, weightG: 700, pullN: null, sightRadiusMm: null, capacity: 17, unverified: ["weightG"] },
  { id: "walther-pdp", name: "Walther PDP Full Size 4.5\"", caliber: "9×19", barrelMm: 114, weightG: 720, pullN: null, sightRadiusMm: null, capacity: 18, unverified: ["weightG"] },
  { id: "walther-q5-sf", name: "Walther Q5 Match SF", caliber: "9×19", barrelMm: 127, weightG: 1179, pullN: null, sightRadiusMm: null, capacity: 15, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "springfield-1911", name: "Springfield 1911 Mil-Spec", caliber: ".45 ACP", barrelMm: 127, weightG: 1106, pullN: null, sightRadiusMm: null, capacity: 7, unverified: ["weightG", "capacity"] },
  { id: "colt-competition", name: "Colt Competition Government (Series 70)", caliber: ".45 ACP", barrelMm: 127, weightG: 1021, pullN: null, sightRadiusMm: null, capacity: 8, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "canik-tp9sf", name: "Canik TP9SF", caliber: "9×19", barrelMm: 113, weightG: 807, pullN: null, sightRadiusMm: null, capacity: 18 },
  { id: "canik-mete-sft", name: "Canik METE SFT", caliber: "9×19", barrelMm: 113.5, weightG: 789, pullN: 15.8, sightRadiusMm: null, capacity: 18, unverified: ["pullN"] },
  { id: "sarsilmaz-sar9", name: "Sarsılmaz SAR9", caliber: "9×19", barrelMm: 113, weightG: 790, pullN: null, sightRadiusMm: null, capacity: 17 },
  { id: "fort-17", name: "Форт-17", caliber: "9×18", barrelMm: 95, weightG: 700, pullN: null, sightRadiusMm: null, capacity: 12, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "fort-14", name: "Форт-14ТП", caliber: "9×18", barrelMm: 135, weightG: 920, pullN: null, sightRadiusMm: null, capacity: 14, unverified: ["barrelMm", "weightG", "capacity"] },
  { id: "ruger-mark4", name: "Ruger Mark IV Target", caliber: ".22 LR", barrelMm: 140, weightG: 1213, pullN: null, sightRadiusMm: null, capacity: 10, unverified: ["barrelMm", "weightG", "capacity"] },
];

export interface PistolAmmo {
  id: string;
  name: string;
  caliber: PistolCaliber;
  weightGr: number;
  /** From the maker's own test barrel, 4 or 5 in for the centrefire loads. */
  mps: number;
  bc: number;
  unverified?: ("mps" | "bc")[];
}

export const PISTOL_AMMO: PistolAmmo[] = [
  { id: "ae9-115", name: "Federal American Eagle 115 gr FMJ", caliber: "9×19", weightGr: 115, mps: 359.7, bc: 0.155 },
  { id: "ae9-124", name: "Federal American Eagle 124 gr FMJ", caliber: "9×19", weightGr: 124, mps: 350.5, bc: 0.15 },
  { id: "ae9-147", name: "Federal American Eagle 147 gr FMJ", caliber: "9×19", weightGr: 147, mps: 304.8, bc: 0.206, unverified: ["bc"] },
  { id: "ae45-230", name: "Federal American Eagle 230 gr FMJ", caliber: ".45 ACP", weightGr: 230, mps: 271.3, bc: 0.19 },
  { id: "ae40-180", name: "Federal American Eagle 180 gr FMJ", caliber: ".40 S&W", weightGr: 180, mps: 304.8, bc: 0.17 },
  { id: "ae10-180", name: "Federal American Eagle 180 gr FMJ", caliber: "10mm Auto", weightGr: 180, mps: 313.9, bc: 0.17 },
  { id: "sb-mak-95", name: "Sellier & Bellot 95 gr FMJ", caliber: "9×18", weightGr: 95, mps: 310, bc: 0.115 },
  { id: "cci-22-40", name: "CCI Standard Velocity 40 gr", caliber: ".22 LR", weightGr: 40, mps: 326, bc: 0.12, unverified: ["mps", "bc"] },
];

export interface PistolSight {
  id: string;
  name: string;
  /** Null for irons. */
  dotMoa: number | null;
  /** Window width and height, mm, when a source gives them. */
  windowMm: [number, number] | null;
}

export const PISTOL_SIGHTS: PistolSight[] = [
  { id: "irons", name: "Gez-arpacık / Iron sights", dotMoa: null, windowMm: null },
  { id: "rmr", name: "Trijicon RMR Type 2", dotMoa: 3.25, windowMm: null },
  { id: "sro", name: "Trijicon SRO", dotMoa: 2.5, windowMm: null },
  { id: "507c", name: "Holosun 507C X2", dotMoa: 2, windowMm: null },
  { id: "509t", name: "Holosun 509T X2", dotMoa: 2, windowMm: [22.9, 16.8] },
  { id: "acro", name: "Aimpoint ACRO P-2", dotMoa: 3.5, windowMm: [16, 16] },
];

export type FaceKind = "bullseye" | "action" | "plate" | "square";
export interface Face {
  kind: FaceKind;
  distanceM: number;
  /** Metres right of the middle and above the eye line. */
  x: number;
  y: number;
  /** Diameter, or width and height, metres. */
  w: number;
  h: number;
  /** Hits it needs. */
  need: number;
  /** Shoot this one last. */
  stop?: boolean;
}

export interface Drill {
  id: string;
  name: { tr: string; en: string };
  brief: { tr: string; en: string };
  /** Where the course comes from. */
  basis?: { tr: string; en: string };
  faces: Face[];
  /** Null: no clock. */
  parS: number | null;
  /** Rounds to fire; plates may take more. */
  rounds: number;
  /** Reload after this many rounds. */
  reloadAfter?: number;
  /** Step to a second place after this many rounds. */
  moveAfter?: number;
}

const YD = 0.9144;
const IN = 0.0254;
const plate = (yd: number, x: number, inches: number, stop = false): Face => ({ kind: "plate", distanceM: yd * YD, x, y: 0, w: inches * IN, h: inches * IN, need: 1, stop });
const action = (m: number, x: number, need: number): Face => ({ kind: "action", distanceM: m, x, y: 0, w: 0.46, h: 0.76, need });
export const bullseye = (m: number, need = 0): Face => ({ kind: "bullseye", distanceM: m, x: 0, y: 0, w: 0.5, h: 0.5, need });

export const DRILLS: Drill[] = [
  { id: "slow-10", name: { tr: "Yavaş atış, 10 mermi", en: "Slow fire, 10 rounds" }, brief: { tr: "10 metre, süre yok. Her atıştan sonra nişanı yeniden kur.", en: "10 metres, no clock. Build the sight picture again after every shot." }, faces: [bullseye(10, 10)], parS: null, rounds: 10 },
  { id: "bull-25", name: { tr: "Bullseye, 25 m", en: "Bullseye, 25 m" }, brief: { tr: "On mermi, en çok 100 puan.", en: "Ten rounds, 100 points at best." }, basis: { tr: "Halkalar ISSF 25 m hassas atış hedefi: 10 halkası 5 cm, her halka 5 cm daha geniş.", en: "Rings of the ISSF 25 m precision target: the 10 is 5 cm, each ring adds 5 cm." }, faces: [bullseye(25, 10)], parS: null, rounds: 10 },
  { id: "bill", name: { tr: "Bill Drill", en: "Bill Drill" }, brief: { tr: "7 yarda, altı mermi, tek hedef. Kabzayı ve görüşü sınar.", en: "7 yards, six rounds, one target. It tests grip and vision." }, basis: { tr: "Kaynaklar 2 ile 3,5 saniye arasında süre veriyor. Buradaki 3 saniye ortası.", en: "Sources give anything from 2 to 3.5 seconds. The 3 here is the middle." }, faces: [action(7 * YD, 0, 6)], parS: 3, rounds: 6 },
  { id: "el-pres", name: { tr: "El Presidente", en: "El Presidente" }, brief: { tr: "10 yarda, üç hedef. Her birine iki, şarjör değiştir, yine ikişer.", en: "10 yards, three targets. Two each, reload, two each again." }, basis: { tr: "USPSA CM 99-11, 12 mermi, 10 saniye. Dönüş hareketi yok.", en: "USPSA CM 99-11, 12 rounds, 10 seconds. Without the turn." }, faces: [action(10 * YD, -1.4, 4), action(10 * YD, 0, 4), action(10 * YD, 1.4, 4)], parS: 10, rounds: 12, reloadAfter: 6 },
  { id: "five-to-go", name: { tr: "Five To Go", en: "Five To Go" }, brief: { tr: "Dört 25 cm çelik gittikçe uzaklaşır. Sarı direkli çelik en son.", en: "Four 10 in plates step away from you. The stop plate comes last." }, basis: { tr: "Steel Challenge mesafeleri: 10, 12, 15, 18 ve durdurma 7 yarda. Yan aralıklar bizim.", en: "Steel Challenge distances: 10, 12, 15, 18 and the stop at 7 yards. The side spacing is ours." }, faces: [plate(10, -1.2, 10), plate(12, 0.2, 10), plate(15, 1.6, 10), plate(18, 3.2, 10), plate(7, -1.9, 12, true)], parS: 8, rounds: 5 },
  { id: "smoke-hope", name: { tr: "Smoke & Hope", en: "Smoke & Hope" }, brief: { tr: "Dört büyük yakın çelik, sonra uzaktaki yuvarlak. Hız burada.", en: "Four big close plates, then the round one behind. This is speed." }, basis: { tr: "Plakalar 18×24 inç, 7 ve 9 yarda, durdurma 14 yarda. Kaynaklar uzak plaka için 9 ve 10 yarda diyor.", en: "Plates 18×24 in at 7 and 9 yards, stop at 14. Sources differ on 9 or 10 yards for the far pair." }, faces: [[-2.4, 7], [2.4, 7], [-1.3, 9], [1.3, 9]].map(([x, yd]): Face => ({ kind: "square", distanceM: yd * YD, x, y: 0, w: 18 * IN, h: 24 * IN, need: 1 })).concat(plate(14, 0, 12, true)), parS: 6, rounds: 5 },
  { id: "short-stage", name: { tr: "Kısa etap, iki yer", en: "Short stage, two places" }, brief: { tr: "İki hedefe ikişer mermi, yer değiştir, iki çelik ve bir hedef daha.", en: "Two each on two targets, change place, two plates and one more target." }, basis: { tr: "Bizim kurduğumuz IPSC tarzı bir etap.", en: "An IPSC-style stage of our own." }, faces: [action(8, -1.2, 2), action(11, 0.4, 2), plate(13, 1.5, 8), plate(13, 2.1, 8), action(6, -2.2, 2)], parS: 14, rounds: 8, moveAfter: 4 },
];

export interface PistolLesson {
  id: string;
  title: { tr: string; en: string };
  body: { tr: string; en: string };
  /** What to shoot, and what counts as learnt. */
  drill: string;
  goal: { tr: string; en: string };
  dry?: boolean;
}

export const PISTOL_LESSONS: PistolLesson[] = [
  { id: "stance", title: { tr: "Duruş", en: "Stance" }, body: { tr: "Ayaklar omuz genişliğinde, dizler yumuşak, ağırlık hafif önde. Tabanca göze gelir, baş tabancaya inmez. Geri tepme seni değil, yalnız ellerini oynatmalı.", en: "Feet shoulder wide, knees soft, weight a little forward. The pistol comes to the eye, the head does not go down to it. Recoil should move your hands, not you." }, drill: "slow-10", goal: { tr: "10 metrede on mermiyi kâğıtta tut.", en: "Keep ten rounds on the paper at 10 metres." } },
  { id: "grip", title: { tr: "Kabza", en: "Grip" }, body: { tr: "El kabzada olabildiğince yukarıda. Destek eli boşluğu doldurur ve sıkmanın çoğunu yapar. Atış eli gevşek kalırsa tetik parmağı serbest çalışır. Çok gevşek kabza namluyu zıplatır, çok sıkı kabza eli titretir.", en: "High on the grip. The support hand fills the gap and does most of the squeezing. A relaxed firing hand lets the trigger finger move alone. Too loose and the muzzle jumps, too tight and the hands shake." }, drill: "bill", goal: { tr: "Altı mermi, hepsi iç bölgede. Kabza ayarını değiştirip namlunun zıplamasını karşılaştır.", en: "Six rounds, all in the inner zone. Change the grip setting and compare the muzzle flip." } },
  { id: "alignment", title: { tr: "Gez, arpacık", en: "Sight alignment" }, body: { tr: "Arpacık gezin ortasında, üstleri aynı hizada. Arpacıktaki 1 mm kayma, 155 mm nişan hattında 25 metrede vuruşu 16 cm oynatır. Hedefteki hafif gezinme bunun yanında önemsizdir.", en: "Front sight centred in the notch, tops level. With a 155 mm sight radius, 1 mm of error at the front sight moves the hit 16 cm at 25 metres. A little wander on the target matters far less." }, drill: "slow-10", goal: { tr: "Ortalama 8 ve üstü.", en: "Average 8 or better." } },
  { id: "picture", title: { tr: "Nişan görüntüsü", en: "Sight picture" }, body: { tr: "Gözün arpacıkta net olsun, hedef hafif bulanık kalsın. Kırmızı nokta kullanıyorsan tersini yap: gözün hedefte, nokta onun üstünde.", en: "Focus on the front sight and let the target blur a little. With a red dot do the opposite: look at the target and let the dot lie over it." }, drill: "slow-10", goal: { tr: "Grubun merkezi 10 halkasının 5 cm yakınında.", en: "Group centre within 5 cm of the middle." } },
  { id: "trigger", title: { tr: "Tetik ezme", en: "Trigger press" }, body: { tr: "Boşluğu al, duvarda dur, düz arkaya ez. Atış seni biraz şaşırtmalı. Burada düğmeyi basılı tut: çubuk dolunca atış temiz çıkar. Kısa dokunuş tetiği tokatlamaktır.", en: "Take up the slack, stop at the wall, press straight back. The shot should surprise you a little. Here, hold the button: when the bar fills the shot breaks clean. A quick tap is a slapped trigger." }, drill: "slow-10", goal: { tr: "On atışın en az sekizi temiz tetikle.", en: "At least eight of ten with a clean press." } },
  { id: "flinch", title: { tr: "Beklenti ve irkilme", en: "Anticipation" }, body: { tr: "Beyin patlamayı bekler ve bilek atıştan hemen önce aşağı iter. Sağ elini kullananda vuruşlar aşağı sola gider. Çaresi kuru tetik ve araya boş fişek karıştırmaktır: boşta namlu oynuyorsa irkiliyorsun.", en: "The brain waits for the bang and the wrist pushes down just before it. For a right-handed shooter hits go low and left. Dry fire and hidden dummy rounds cure it: if the muzzle dips on a dummy, you are flinching." }, drill: "slow-10", goal: { tr: "Boş fişek karıştır açıkken on tetik çek.", en: "Press ten times with dummy rounds mixed in." } },
  { id: "follow", title: { tr: "Atış sonrası", en: "Follow-through" }, body: { tr: "Atıştan sonra tetiği bırakma. Nişan geri gelsin, sonra kurulma tıkına kadar bırak. Her atışın iki görüntüsü vardır: atıştan önceki ve sonraki.", en: "Do not let go of the trigger as it fires. Let the sights settle, then release only to the reset. Every shot has two sight pictures, one before and one after." }, drill: "bill", goal: { tr: "Altı isabet, süre önemli değil.", en: "Six hits, whatever the time." } },
  { id: "draw", title: { tr: "Çekiş", en: "The draw" }, body: { tr: "Kabza kılıfta tam kavranır, tabanca düz yukarı çıkar, eller göğüste birleşir, ileri uzanır. Parmak, nişan hedefe gelene kadar gövdede düz durur. Hız kaybedilen hareketi atmaktan gelir, acele etmekten değil.", en: "Take the full grip in the holster, lift straight up, join the hands at the chest, push out. The finger lies along the frame until the sights are on the target. Speed comes from leaving out wasted motion, not from hurry." }, drill: "bill", goal: { tr: "Kuru tetikle, sinyalden ilk atışa 2 saniyenin altı.", en: "Dry, under 2 seconds from the signal to the first press." }, dry: true },
  { id: "reload", title: { tr: "Şarjör değiştirme", en: "Reloading" }, body: { tr: "Tabanca göz hizasında kalır, destek eli yeni şarjörü işaret parmağı önde getirir. Göz bir an şarjör yuvasına, sonra hemen hedefe.", en: "The pistol stays near eye level and the support hand brings the new magazine with the index finger along its front. The eye goes to the magazine well for a moment, then back to the target." }, drill: "el-pres", goal: { tr: "On iki isabetle bitir.", en: "Finish with twelve hits." } },
  { id: "speed", title: { tr: "Hızlı ve isabetli", en: "Fast and accurate" }, body: { tr: "Yakında kaba bir nişan yeter, uzakta tam nişan ister. Hızını hedefin büyüklüğü belirler. Iskalayacak kadar hızlıysan yavaşsın: ek atış, beklemekten uzun sürer.", en: "Close up a rough sight picture will do; far away it must be exact. The size of the target sets your speed. If you miss, you were slow: the extra shot costs more than the wait." }, drill: "five-to-go", goal: { tr: "Beş çeliği sekiz saniyede bitir.", en: "Clear five plates in eight seconds." } },
];

export const pistolById = (id: string): Pistol => PISTOLS.find((p) => p.id === id) ?? PISTOLS[0];
export const ammoFor = (p: Pistol): PistolAmmo[] => PISTOL_AMMO.filter((a) => a.caliber === p.caliber);
