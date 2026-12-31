/** Ten short lessons on wind, and a test whose answers the solver works out. */
import { impactFromZero, type ZeroedShot } from "../ballistics/solver";
import { windComponents } from "../game/wind";

type Words = { tr: string; en: string };

export const WIND_LESSONS: { title: Words; text: Words }[] = [
  { title: { tr: "Rüzgârın iki parçası", en: "Two parts of a wind" }, text: { tr: "Her rüzgârın bir hızı, bir de yönü var. Mermiyi yana iten yalnızca yan parçasıdır. Karşıdan ve arkadan gelen rüzgâr 300 m'ye kadar neredeyse hissedilmez.", en: "Every wind has a speed and a direction. Only the sideways part pushes the bullet sideways. Head and tail winds hardly matter out to 300 m." } },
  { title: { tr: "Saat yönü", en: "The clock" }, text: { tr: "Hedef saat 12'de. 3 ve 9'dan gelen rüzgâr tam değerdir. 1, 5, 7 ve 11'den gelen hızının yarısı kadar iter. 2, 4, 8 ve 10'dan gelen tamına yakın, yaklaşık yüzde 87 iter. 12 ve 6 yana itmez.", en: "The target is at 12. Wind from 3 or 9 has full value. From 1, 5, 7 and 11 it pushes with half its speed. From 2, 4, 8 and 10 it is close to full, about 87 percent. 12 and 6 do not push sideways." } },
  { title: { tr: "Bayrak", en: "Flags" }, text: { tr: "Bayrağın direkle yaptığı açı hızı kabaca söyler: her 15 derece için yaklaşık 1 m/s. Bayrak düz uçuyorsa rüzgâr 6 m/s ya da üstündedir. Kumaşın ağırlığı değişirse kural da değişir.", en: "The angle between flag and pole gives a rough speed: about 1 m/s for every 15 degrees. A flag that flies straight means 6 m/s or more. Heavier cloth changes the rule." } },
  { title: { tr: "Serap", en: "Mirage" }, text: { tr: "Isınan hava dürbünde dalgalanır. Dümdüz yukarı kaynıyorsa rüzgâr yok ya da tam karşıdan geliyor. Yana yatık akıyorsa hafif rüzgâr var. Yassılaşıp hızla akıyorsa rüzgâr güçlüdür. Hızlı rüzgârda serap silinir.", en: "Warm air shimmers in the glass. Straight up means no wind, or wind along the line. Leaning means a light wind. Flat and quick means a stronger one. In a fast wind the mirage is wiped out." } },
  { title: { tr: "Ot ve ağaç", en: "Grass and trees" }, text: { tr: "Yüzünde zor hissediyorsan yaklaşık 1–2 m/s. Yapraklar durmadan oynuyorsa 3–5 m/s. Küçük dallar sallanıyorsa 5–8 m/s. Bunlar Beaufort ölçeğinden gelir.", en: "If you barely feel it on your face, it is about 1–2 m/s. Leaves in constant motion mean 3–5 m/s. Small branches moving mean 5–8 m/s. These come from the Beaufort scale." } },
  { title: { tr: "Nerede eserse", en: "Where it blows" }, text: { tr: "Namluya yakın rüzgâr daha çok iter. Mermi orada aldığı yan hızı yol boyunca taşır. Hedefteki bayrak doğruyu söyler ama tek başına yetmez.", en: "Wind near the muzzle moves the hit more: the bullet keeps the sideways speed it gets there all the way. The flag at the target is honest, but not enough by itself." } },
  { title: { tr: "Mesafe", en: "Distance" }, text: { tr: "Mesafe iki katına çıkınca sapma iki kattan fazla artar. Mermi yavaşladıkça rüzgârın elinde daha uzun kalır.", en: "At twice the distance the drift is more than twice. The slower the bullet, the longer the wind has hold of it." } },
  { title: { tr: "Kuleyi çevir ya da kaydır", en: "Dial or hold" }, text: { tr: "Rüzgâr sabitse kuleyi çevir. Sık değişiyorsa kuleye dokunma, artıyı rüzgârın geldiği yöne kaydır. İki yolu aynı atışta karıştırma.", en: "Dial if the wind is steady. If it keeps changing, leave the turret and hold the cross into the wind. Never mix the two in one shot." } },
  { title: { tr: "Bekle ve aynısında at", en: "Wait for the same wind" }, text: { tr: "En sık esen rüzgârı seç, ona göre ayarla ve o geri gelince at. Hamle ya da sessizlik gelince bekle.", en: "Pick the wind that blows most, set up for it, and shoot when it returns. Wait through gusts and lulls." } },
  { title: { tr: "Iskadan öğren", en: "Learn from the miss" }, text: { tr: "Iskanın yerini gördüysen elinde rüzgârın gerçek ölçüsü var. Aynı rüzgârda, vuruşun kaydığı kadar ters yöne düzelt ve hemen at.", en: "If you saw where the miss went, you have the true wind. In the same wind, correct by exactly that much the other way and shoot at once." } },
];

export interface WindQuestion {
  speedMps: number;
  clock: number;
  rangeM: number;
  /** MOA to hold, + is right. */
  answers: number[];
  right: number;
}

/** Questions from a seed, so a test can be repeated. The right hold comes from the player's own load. */
export function windTest(seed: number, shot: Omit<ZeroedShot, "windMps">, count = 10): WindQuestion[] {
  let s = Math.max(1, Math.floor(seed) % 2147483646);
  const rnd = (n: number) => Math.floor(((s = (s * 16807) % 2147483647) / 2147483647) * n);
  return Array.from({ length: count }, (_, i) => {
    const [speedMps, clock, rangeM] = [2 + rnd(7), 1 + rnd(12), [100, 200, 300, 400][Math.min(3, Math.floor(i / 3) + rnd(2))]];
    const { crossMps } = windComponents({ speedMps, clock });
    const at = impactFromZero({ ...shot, windMps: { x: 0, y: 0, z: crossMps } }, rangeM);
    const hold = Math.round(((-Math.atan2(at.zM, rangeM) * 10800) / Math.PI) * 2) / 2 || 0;
    const step = Math.max(1, Math.round(Math.abs(hold)));
    const pool = [hold, -hold, hold + step, hold - step, hold + 2 * step].filter((v, k, all) => all.indexOf(v) === k).slice(0, 4);
    const answers = pool.sort((a, b) => a - b);
    return { speedMps, clock, rangeM, answers, right: answers.indexOf(hold) };
  });
}
