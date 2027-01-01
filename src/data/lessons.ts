import { demoLessons } from "./demo";

export interface LessonDef {
  id: string;
  number: number;
  title: { tr: string; en: string };
  summary: { tr: string; en: string };
  distanceM: number;
}

export const LESSONS: LessonDef[] = demoLessons([
  {
    id: "safety",
    number: 0,
    title: { tr: "Güvenlik ve poligon komutları", en: "Safety and range commands" },
    summary: {
      tr: "Dört temel kural ve ateş kes komutu.",
      en: "The four rules and the cease-fire command.",
    },
    distanceM: 25,
  },
  {
    id: "scope",
    number: 1,
    title: { tr: "Dürbününü tanı", en: "Know your scope" },
    summary: {
      tr: "Bir tık 100 m’de yaklaşık 1,5 cm. Düğmeler, büyütme ve göz yeri.",
      en: "One click is about 1.5 cm at 100 m. Knobs, zoom, and eye place.",
    },
    distanceM: 100,
  },
  {
    id: "mount",
    number: 2,
    title: { tr: "Montaj ve terazi", en: "Mounting and leveling" },
    summary: {
      tr: "Artı yatıksa grup, uzaklaştıkça nişan yerinden kayar.",
      en: "If the cross is tilted, the group walks off the aim point as distance grows.",
    },
    distanceM: 100,
  },
  {
    id: "bore",
    number: 3,
    title: { tr: "Namlu hattı", en: "Bore sighting" },
    summary: {
      tr: "Kutu mermi yakmadan önce kâğıda gir.",
      en: "Get on paper before you spend a box of ammo.",
    },
    distanceM: 25,
  },
  {
    id: "groups",
    number: 4,
    title: { tr: "25 m’de ilk grup", en: "First groups at 25 m" },
    summary: {
      tr: "Grup at. Tek atışın peşinden koşma.",
      en: "Shoot a group. Never chase a single shot.",
    },
    distanceM: 25,
  },
  {
    id: "measure",
    number: 5,
    title: { tr: "Grup merkezini ölç", en: "Measure the group centre" },
    summary: {
      tr: "İşaretçiyi sürükle. Tahmin değil, santimetre oku.",
      en: "Drag the marker. Read centimetres, not a guess.",
    },
    distanceM: 25,
  },
  {
    id: "clicks",
    number: 6,
    title: { tr: "Klik hesabı", en: "Click math" },
    summary: {
      tr: "Bir tık 50 m’de yaklaşık 0,7 cm, 100 m’de yaklaşık 1,5 cm yürür.",
      en: "One click moves about 0.7 cm at 50 m and about 1.5 cm at 100 m.",
    },
    distanceM: 50,
  },
  {
    id: "fifty-hundred",
    number: 7,
    title: { tr: "50 m’den 100 m’ye", en: "From 50 m to 100 m" },
    summary: {
      tr: "STS kutusunda 100 m sıfırda mermi 50 m’de 1,9 cm alçak. 50 m sıfır, 100 m’de yaklaşık 3,8 cm yüksek: yarım MOA ile 3 tık aşağı.",
      en: "On the STS box, a 100 m zero is 1.9 cm low at 50 m. A 50 m zero is about 3.8 cm high at 100 m: 3 clicks down at half MOA.",
    },
    distanceM: 50,
  },
  {
    id: "confirm",
    number: 8,
    title: { tr: "Doğrula ve sıfırla", en: "Confirm and reset" },
    summary: {
      tr: "Grubu doğrula, kapakları sıfıra getir, deftere yaz.",
      en: "Confirm the group, set the caps to zero, write the book.",
    },
    distanceM: 100,
  },
  {
    id: "wind",
    number: 9,
    title: { tr: "Rüzgârı okumak", en: "Reading the wind" },
    summary: {
      tr: "STS kutusu, 2 m/s yan rüzgâr: 100 m’de 1,6 cm, 200 m’de 7,1 cm, 300 m’de 17,2 cm.",
      en: "STS box, 2 m/s crosswind: 1.6 cm at 100 m, 7.1 cm at 200 m, 17.2 cm at 300 m.",
    },
    distanceM: 200,
  },
  {
    id: "suppressor",
    number: 10,
    title: { tr: "Susturucunu tak", en: "Mount your suppressor" },
    summary: {
      tr: "S44’ü tak, grubu gör, vuruş kaymasını oku, sıfırı yeniden kontrol et.",
      en: "Mount the S44, shoot a group, read the POI shift, and re-check zero.",
    },
    distanceM: 50,
  },
  {
    id: "bipod",
    number: 11,
    title: { tr: "Bipod yükü ve aynı vuruş", en: "Bipod loading and the same hit" },
    summary: {
      tr: "Tüfeği her atışta aynı yükle. Eğri zeminde düzelt. Ayak boyu pozisyona uysun.",
      en: "Load the rifle the same way each shot. Level uneven ground. Match leg height to the position.",
    },
    distanceM: 50,
  },
  {
    id: "turret-turns",
    number: 12,
    title: { tr: "Hocamın sıfırı", en: "The instructor’s zero" },
    summary: {
      tr: "Kule sona kadar çevrilip ilk 0’a dönülünce 50 m’de atışlar kâğıda girmez. Sebep yanlış turdur.",
      en: "Turn the turret to the stop and back to the first 0, and the shots miss the paper at 50 m. The cause is the wrong turn.",
    },
    distanceM: 50,
  },
  {
    id: "reindex",
    number: 13,
    title: { tr: "Kapağı sıfıra getir", en: "Slip the cap to zero" },
    summary: {
      tr: "Sıfırladıktan sonra kapağı gevşet, 0 yazısını çizgiye getir, kapağı kapat.",
      en: "After zeroing, loosen the cap, put the 0 on the index line, and close the cap.",
    },
    distanceM: 100,
  },
  {
    id: "loose-mount",
    number: 14,
    title: { tr: "Gevşek halka", en: "Loose rings" },
    summary: {
      tr: "Dağınık grup her zaman nişan hatası değildir. Önce vidaları kontrol et.",
      en: "A scattered group is not always an aim error. Check the screws first.",
    },
    distanceM: 50,
  },
  {
    id: "fouling",
    number: 15,
    title: { tr: "Temizlikten sonraki ilk atışlar", en: "First shots after cleaning" },
    summary: {
      tr: "Namlu yeni temizlendiyse ilk bir iki atış başka yere gidebilir. Kuleye dokunma.",
      en: "If the bore was just cleaned, the first shot or two may print elsewhere. Do not touch the turrets.",
    },
    distanceM: 50,
  },
  {
    id: "powder-temp",
    number: 16,
    title: { tr: "Barut sıcaklığı", en: "Powder temperature" },
    summary: {
      tr: "STS tablosu 20 °C içindir. Kışın ve yazın çıkış hızı değişir.",
      en: "The STS table is for 20 °C. Muzzle speed changes in winter and in summer.",
    },
    distanceM: 100,
  },
  {
    id: "ammo-lot",
    number: 17,
    title: { tr: "Yeni kutu, yeni hız", en: "New box, new speed" },
    summary: {
      tr: "Yeni parti hızı biraz değiştirir. Üç atışla kontrol et.",
      en: "A new lot changes speed a little. Check it with three shots.",
    },
    distanceM: 100,
  },
  {
    id: "npa",
    number: 18,
    title: { tr: "Doğal nişan noktası", en: "Natural point of aim" },
    summary: {
      tr: "Gözünü kapat, aç. Artı kaydıysa vücudun hedefte değildir.",
      en: "Close your eyes, then open them. If the cross moved, your body is not on the target.",
    },
    distanceM: 50,
  },
  {
    id: "mirage",
    number: 19,
    title: { tr: "7× ile serap", en: "Mirage at 7×" },
    summary: {
      tr: "Sıcak havada hedef titrer. Titreme yönü rüzgârı anlatır.",
      en: "In warm air the target shimmers. The direction of the shimmer tells the wind.",
    },
    distanceM: 100,
  },
  {
    id: "turret-dir",
    number: 20,
    title: { tr: "UP ve R işaretleri ne yapar", en: "What UP and R do" },
    summary: {
      tr: "Ok, vuruşu o yöne taşır. UP yukarı, R sağ demektir. Alçak vuruşta yukarı, sağ vuruşta sola çevir.",
      en: "The arrow moves the hit that way. Low hit, dial UP. Hit on the right, dial left.",
    },
    distanceM: 50,
  },
  {
    id: "zero-stop",
    number: 21,
    title: { tr: "Ev yapımı sıfır durağı", en: "Homemade zero stop" },
    summary: {
      tr: "Kapak altına O-ring, sıfırdan bir tam tur geçmeyi zorlaştırır. Fabrika durağı değildir.",
      en: "An O-ring under the cap makes a full turn past zero harder. It is not a factory stop.",
    },
    distanceM: 50,
  },
  {
    id: "witness",
    number: 22,
    title: { tr: "Tanık çizgisi", en: "Witness marks" },
    summary: {
      tr: "Halka ile boruya bir boya çizgisi çek. Çizgi kayarsa dürbün kaymıştır.",
      en: "Draw one paint line across the ring and the tube. If the line breaks, the scope has slipped.",
    },
    distanceM: 50,
  },
  {
    id: "cold-confirm",
    number: 23,
    title: { tr: "Ertesi gün soğuk namlu", en: "Next-day cold bore" },
    summary: {
      tr: "Ertesi gün ilk atış başka yere gidebilir. Onu kovalama. Grupla doğrula.",
      en: "The next day the first shot may land elsewhere. Do not chase it. Confirm with a group.",
    },
    distanceM: 50,
  },
  {
    id: "travel",
    number: 24,
    title: { tr: "Yükseklik yolu bitince", en: "When elevation travel runs out" },
    summary: {
      tr: "Uzak mesafede kule yukarı yetmeyebilir. 20 MOA eğik taban bu yüzden vardır.",
      en: "At long range the turret may run out of up travel. That is why 20 MOA bases exist.",
    },
    distanceM: 100,
  },
  {
    id: "focal-plane",
    number: 25,
    title: { tr: "SFP ve FFP yan yana", en: "SFP and FFP side by side" },
    summary: {
      tr: "Whiskey3 ikinci düzlem: artı aynı kalır. Birinci düzlemde artı büyütmeyle büyür.",
      en: "The Whiskey3 is second focal plane: the cross stays the same size. In first focal plane the cross grows with the zoom.",
    },
    distanceM: 100,
  },
]);

export function lessonById(id: string): LessonDef | undefined {
  return LESSONS.find((l) => l.id === id);
}
