/** Plain meanings, each with a number to hold on to. `spelled` lists the ways the word stands in our own texts. */
export interface Term {
  term: string;
  tr: string;
  en: string;
  spelled?: { tr: string[]; en: string[] };
}

const same = (...words: string[]) => ({ tr: words, en: words });

export const GLOSSARY: Term[] = [
  { term: "MOA", tr: "Açı dakikası. 100 m'de 2,9 cm, 200 m'de 5,8 cm eder.", en: "Minute of angle: 2.9 cm at 100 m, 5.8 cm at 200 m.", spelled: same("MOA") },
  { term: "MIL (MRAD)", tr: "Binde bir radyan. 100 m'de 10 cm, 1 km'de 1 m eder. 1 MIL yaklaşık 3,44 MOA'dır.", en: "A thousandth of a radian: 10 cm at 100 m, 1 m at 1 km. About 3.44 MOA.", spelled: same("MRAD", "MIL") },
  { term: "SFP", tr: "İkinci düzlem. Büyütme değişse de artı aynı boyda kalır. Üzerindeki ölçüler tek bir büyütmede doğrudur. 7×'te 2 MOA gösteren çizgi, 3,5×'te 4 MOA eder.", en: "Second focal plane. The cross keeps its size at any power, so its marks are true at one power only. A line worth 2 MOA at 7× is worth 4 MOA at 3.5×.", spelled: { tr: ["SFP", "ikinci düzlem"], en: ["SFP", "second focal plane"] } },
  { term: "FFP", tr: "Birinci düzlem. Artı hedefle birlikte büyür. 2 MOA'lık çizgi her büyütmede 2 MOA'dır.", en: "First focal plane. The cross grows with the target. A 2 MOA line is 2 MOA at every power.", spelled: { tr: ["FFP", "birinci düzlem"], en: ["FFP", "first focal plane"] } },
  { term: "BC", tr: "Balistik katsayı. Merminin havayı ne kadar iyi yardığını söyler. STS 55 gr için G1 0,243. Uzun ve ağır mermilerde 0,5'i geçer ve hız daha yavaş düşer.", en: "Ballistic coefficient: how well a bullet cuts the air. The STS 55 gr has G1 0.243. Long, heavy bullets pass 0.5 and lose speed more slowly.", spelled: { tr: ["BC", "balistik katsayı"], en: ["BC", "ballistic coefficient"] } },
  { term: "G1, G7", tr: "BC'nin ölçüldüğü örnek mermi biçimi. G7 uzun, arkası daralan mermilere daha iyi uyar. Aynı mermi için G7 sayısı G1'in yaklaşık yarısıdır, biri diğerinin yerine yazılamaz.", en: "The model bullet a BC is measured against. G7 fits long boat-tails better. For one bullet the G7 number is about half the G1, so the two cannot be swapped.", spelled: same("G1", "G7") },
  { term: "Paralaks / Parallax", tr: "Gözün kayınca artının hedefte yürümesi. Ayarı 91 m'de sabit bir dürbünde, 300 m'de göz kenara kayarsa vuruş santimlerce oynar. Yan düğme varsa mesafeye ayarla, yoksa gözünü ortada tut.", en: "The cross walking on the target when your eye moves. With a scope fixed at 100 yards, an eye at the edge moves the hit by centimetres at 300 m. Set the side knob to the distance, or keep the eye centred.", spelled: { tr: ["paralaks"], en: ["parallax"] } },
  { term: "Yatıklık / Cant", tr: "Tüfeğin sağa ya da sola yatması. 300 m için kule kuruluyken 5 derece yatıklık, vuruşu yatılan yana birkaç santim kaydırır.", en: "The rifle leaning to one side. With the turret set for 300 m, 5 degrees of cant moves the hit a few centimetres toward the lean.", spelled: { tr: ["yatıklık"], en: ["cant"] } },
  { term: "Sıfır / Zero", tr: "Artının ve vuruşun buluştuğu mesafe. 100 m sıfırla 100 m'de artının ortasına vurursun, 200 m'de altına.", en: "The distance at which cross and hit meet. With a 100 m zero you hit the centre of the cross at 100 m and below it at 200 m." },
  { term: "Sıfır durağı / Zero stop", tr: "Kulenin sıfırın altına dönmesini durduran dayanak. Whiskey3'te yoktur, bu yüzden 12 MOA'lık turu yanlış saymak vuruşu 100 m'de 35 cm kaydırır.", en: "A stop that keeps the turret from turning below zero. The Whiskey3 has none, so losing count of one 12 MOA turn moves the hit 35 cm at 100 m.", spelled: { tr: ["sıfır durağı"], en: ["zero stop"] } },
  { term: "Soğuk namlu / Cold bore", tr: "Günün ilk atışı. Soğuk ve temiz namluda vuruş, ısınmış namlunun grubundan ayrı düşebilir. Kaç santim kaydığını kendi tüfeğinde not et.", en: "The first shot of the day. From a cold, clean barrel it can land apart from the warm group. Write down by how many centimetres yours moves.", spelled: { tr: ["soğuk namlu"], en: ["cold bore"] } },
  { term: "ES", tr: "Birbirine en uzak iki deliğin merkezleri arası. 100 m'de 2,9 cm ES, 1 MOA'lık gruptur.", en: "Extreme spread: centre to centre between the two holes furthest apart. 2.9 cm at 100 m is a 1 MOA group.", spelled: same("ES") },
  { term: "Ortalama yarıçap / Mean radius", tr: "Deliklerin grup ortasına ortalama uzaklığı. Beş atışta çoğu zaman ES'nin üçte biri kadardır. Tek kötü atış onu ES kadar bozmaz.", en: "Mean distance of the holes from the centre of the group. For five shots it is often about a third of the ES. One bad shot spoils it less.", spelled: { tr: ["ortalama yarıçap"], en: ["mean radius"] } },
  { term: "Twist", tr: "Yivlerin tam bir tur döndüğü uzunluk. 1:8, sekiz inçte (20 cm) bir tur demek.", en: "The length in which the rifling turns once. 1:8 is one turn in eight inches.", spelled: same("twist") },
  { term: "DOPE", tr: "Kendi tüfeğinle denenmiş mesafe ve tık notların. \"200 m, 6 tık yukarı\" gibi.", en: "Your own tested distances and clicks, such as \"200 m, 6 clicks up\".", spelled: same("DOPE") },
];
