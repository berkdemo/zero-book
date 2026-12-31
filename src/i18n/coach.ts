import type { Language } from "../data/schema";

type Lines = { tr: string[]; en: string[] };

const COACH: Record<string, Lines> = {
  safety: {
    tr: [
      "Dört kural: namluyu güvenli yöne tut. Parmağın tetikte değil, tetik korkuluğunun dışında. Tetik sadece nişan aldığında. Her silah dolu kabul edilir.",
      "Poligon komutları: ateş serbest, ateş kes, silahları boşalt, hattı aç. Ateş kes dendiğinde parmak tetikten çıkar, namlu güvenli yöne döner.",
      "Şimdi ateş kes. Ateş düğmesi kilitli. Devam etmeden önce komutu uygula.",
    ],
    en: [
      "Four rules: keep the muzzle in a safe direction. Finger off the trigger until you are on target. Pull the trigger only when the sights are on the target. Every firearm is loaded.",
      "Range commands: the line is hot, cease fire, unload, the line is clear. On cease fire the finger comes off and the muzzle goes safe.",
      "Cease fire now. The fire control is locked. Acknowledge the command before you continue.",
    ],
  },
  scope: {
    tr: [
      "Bu senin dürbünün. İçindeki artı, nişan aldığın yerdir. Üstteki ve yandaki düğmeler bir tık dönünce vuruş biraz kayar. Bu dürbünde bir tık, 100 m’de yaklaşık 1,5 cm, 50 m’de yaklaşık 0,7 cm’dir.",
      "Üstteki düğmede UP yazar. UP çevirmek bir sonraki vuruşu yukarı taşır. Yandaki düğmede R, vuruşu sağa taşır. Düğmelerin kapağı vardır. Kapak açıkken bir tur 24 tık eder, sonra sayı başa döner. Sıfırda duran bir kilit yoktur.",
      "Büyütme kolunu çevir. Hedef büyür, artı aynı kalır. Alttaki tutuş çizgileri varsa, bunlar yalnız en yüksek büyütmede, 7×, doğru mesafeyi gösterir. Sıfırlarken büyütmeyi değiştirme.",
      "Bu dürbünde netlik ayar düğmesi yoktur. Fabrika netliği yaklaşık 100 m’dir. 50 m’de gözünü sağa sola kaydır: artı hedefte yürüyorsa gözün ortada değildir. Gözü camın ortasına getir.",
      "Şimdi 200 m. Aynı şey burada da olur. Göz kayınca vuruş da kayar. Yanak yerini her atışta aynı tut.",
      "Vuruş aşağıdaysa üstteki düğmeyi hangi yöne çevirirsin?",
    ],
    en: [
      "This is your scope. The cross inside is where you aim. The top and side knobs move the hit a little with each click. On this scope one click is about 1.5 cm at 100 m, and about 0.7 cm at 50 m.",
      "The top knob is marked UP. Turning UP moves the next shot up. R on the side knob moves the shot right. The knobs have caps. With the cap off, one full turn is 24 clicks, then the numbers start again. There is no stop at zero.",
      "Turn the magnification ring. The target grows and the cross stays the same size. If there are hold marks under the centre, they show the right distance only at the highest power, 7×. Do not change power while you zero.",
      "This scope has no sharpness knob for distance. The factory sharp distance is about 100 m. At 50 m, move your eye left and right: if the cross walks on the target, your eye is not centred. Bring the eye to the middle of the glass.",
      "Now 200 m. The same thing happens here. If the eye walks, the hit walks. Keep the same cheek place on every shot.",
      "If a shot lands low, which way do you turn the top knob?",
    ],
  },
  mount: {
    tr: [
      "Halkalar dürbünü tutar. Vidaları eşit sık. Sonra artıyı tüfeğe göre düz tut: dikey çizgi namluyla aynı yönde olsun.",
      "Artıyı 8° yatırdım. Üç atış at ve grubun nişan yerinden nasıl kaydığına bak.",
      "Artıyı düzelt — yatıklığı 0 yap — ve bir grup daha at.",
    ],
    en: [
      "Rings hold the scope. Tighten the screws evenly. Then keep the cross level with the rifle: the upright line should follow the barrel.",
      "I tilted the cross 8°. Fire three shots and watch the group walk off the aim point.",
      "Straighten the cross — set the tilt back to 0 — and fire another group.",
    ],
  },
  bore: {
    tr: [
      "Önce kaba nişan: namludan bak, hedefi ortala, sonra artıyı aynı noktaya getir. Böylece ilk atış kâğıda gelir.",
      "Bir atış at. Kâğıttaysa gruba geçebiliriz. Bu tek deliğin peşinden koşma.",
    ],
    en: [
      "First a rough aim: look through the bore, centre the target, then bring the cross to the same point. That gets the first shot on paper.",
      "Fire one shot. If it is on the paper, we can start groups. Do not chase this single hole.",
    ],
  },
  groups: {
    tr: [
      "25 m’ye kâğıt as. Yanağını her seferinde aynı yere koy ve beş atış at. Grup gerçektir. Tek atış söylentidir.",
      "İyi. Grup ortasını ölçene kadar düğmelere dokunma.",
    ],
    en: [
      "Hang a target at 25 m. Put your cheek in the same place each time and fire five shots. A group is the truth. One shot is a rumour.",
      "Good. Leave the knobs alone until you have measured the middle of the group.",
    ],
  },
  measure: {
    tr: [
      "Mavi artıyı grubun ortasına sürükle — deliklerin ortası, son atış değil.",
      "Sapmayı santimetre olarak oku. Kaç tık çevireceğini bu sayıdan bulursun.",
    ],
    en: [
      "Drag the blue cross to the centre of the group — the middle of the holes, not the last shot.",
      "Read the miss in centimetres. That number tells you how many clicks to turn.",
    ],
  },
  clicks: {
    tr: [
      "Kaç tık = sapma ÷ bu mesafedeki bir tık. Bir tık 100 m’de yaklaşık 1,5 cm, 50 m’de yaklaşık 0,7 cm’dir. 50 m’deki tık boyunu 100 m’de kullanma.",
      "Tıkları yaz, uygula, sonra doğrulama grubu at.",
    ],
    en: [
      "Clicks = miss ÷ the size of one click at this distance. One click is about 1.5 cm at 100 m, and about 0.7 cm at 50 m. Do not use the 50 m click size at 100 m.",
      "Type the clicks, apply them, then fire a confirming group.",
    ],
  },
  "fifty-hundred": {
    tr: [
      "STS kutusuna bak. 100 m sıfırda mermi 50 m’de nişan çizgisinin 1,9 cm altındadır. Dürbün namludan 7 cm yukarıdadır.",
      "Şimdi tüfek 50 m’de sıfırlı. 100 m’desin. Vuruş yaklaşık 3,8 cm yüksek olur. Yarım MOA tık 100 m’de yaklaşık 1,5 cm’dir. 3,8 cm yaklaşık 2,6 tık eder; 3 tık aşağı yuvarla. Grup at, ilk delikten sonra düğmeye dokunma.",
      "Grup ortasını ölç. 50 m’deki 0,7 cm’lik tık boyunu burada kullanma.",
      "3 tık aşağı çevir ve 100 m’de doğrulama grubu at. 50 m sıfırda mermi çizgiyi 200 m civarında yeniden keser.",
    ],
    en: [
      "Look at the STS box. With a 100 m zero the bullet is 1.9 cm below the aim line at 50 m. The scope sits 7 cm above the barrel.",
      "The rifle is now zeroed at 50 m, and you are at 100 m. The hit is about 3.8 cm high. One half-MOA click is about 1.5 cm at 100 m. 3.8 cm is about 2.6 clicks; round to 3 clicks down. Fire a group, and do not touch the knobs after the first hole.",
      "Measure the middle of the group. Do not use the 0.7 cm click size from 50 m here.",
      "Turn 3 clicks down and fire a confirmation group at 100 m. With a 50 m zero the bullet crosses the line again near 200 m.",
    ],
  },
  confirm: {
    tr: [
      "Ayarladığın mesafede doğrulama grubu at. Orta yakınsa ayar gerçektir.",
      "Kapakları, sayılar sıfırı gösterecek şekilde kaydır. Yazacağın başlangıç budur. Kapak kapanınca düğme yanlışlıkla dönmez.",
      "Deftere bir satır yaz: tüfek, mermi, mesafe, dürbünün namludan yüksekliği.",
    ],
    en: [
      "Fire a confirmation group at the distance you set. If the middle is close, the setting is real.",
      "Slip the caps so the numbers read zero. That is the start you write down. With the cap on, the knob does not turn by accident.",
      "Write a line in the book: rifle, ammo, distance, and how high the scope sits above the barrel.",
    ],
  },
  wind: {
    tr: [
      "Rüzgârı bayrak, ot ve sıcak havadaki titremeden oku. Saat 3 ve 9 tam iter. 12 ve 6 neredeyse hiç itmez. Aradaki saatler yarım iter.",
      "STS kutusu 2 m/s yan rüzgâr için yazar: 100 m’de 1,6 cm, 200 m’de 7,1 cm, 300 m’de 17,2 cm. Bayrağa bak, hızı tahmin et, bu satırdan yana tut.",
      "Rüzgâr açıkken bir grup at. Ya nişanı yana kaydır, ya da yan düğmeyi çevir, sonra nereye gittiğini oku.",
    ],
    en: [
      "Read wind from the flag, the grass, and the shimmer in warm air. 3 and 9 o’clock push fully. 12 and 6 push almost nothing. The hours between push half.",
      "The STS box lists a 2 m/s crosswind: 1.6 cm at 100 m, 7.1 cm at 200 m, 17.2 cm at 300 m. Read the flag, estimate the speed, and hold from that row.",
      "Fire a group with the wind on. Hold to the side or turn the side knob, then read where it went.",
    ],
  },
  suppressor: {
    tr: [
      "Tüfek susturucusuz ayarlı. AFTactical S44’ü tak. Üretici vuruşun ne kadar kayacağını yazmaz; buradaki kayma yaklaşık bir değerdir.",
      "Bir grup at. Kayma küçük olabilir. Tek deliğe bakma.",
      "Grup kaydıysa ayarı yeniden kontrol et. Susturucuyu çıkarınca da aynı işi yap.",
    ],
    en: [
      "The rifle is set without the can. Mount the AFTactical S44. The maker does not say how far the hit moves; the shift here is an approximation.",
      "Fire a group. The shift can be small. Do not judge it from one hole.",
      "If the group moved, check the setting again. Do the same check after you take the can off.",
    ],
  },
  bipod: {
    tr: [
      "Bipod ayaklarını yere koy. Tüfeği her atışta aynı şekilde öne yasla. Buna yüklemek denir. Yüklemezsen her atış başka yere oturur.",
      "Zemin eğriyse tüfek de yatar. Artı yatınca uzak mesafede vuruş yana kayar. Bipodun yatırma düğmesiyle tüfeği düzelt.",
      "Ayak boyu pozisyona uysun. Kauçuk ayak tezgahta tutar; toprakta sivri ayak daha iyi saplanır. Bir grup at.",
    ],
    en: [
      "Put the bipod feet on the ground. Lean the rifle forward the same way on every shot. That is loading. If you do not load it, each shot sits in a different place.",
      "If the ground is uneven, the rifle leans too. When the cross is tilted, the hit walks sideways at distance. Use the bipod lean knob to level the rifle.",
      "Leg height should match the position. Rubber feet hold on a bench; spikes bite better in dirt. Fire a group.",
    ],
  },
  "turret-turns": {
    tr: [
      "Hoca Saint’i 50 m’de sıfırladı. İki kulenin kapağını da kaydırdı. İkisi de 0 gösteriyor. Bu, 50 m sıfırıdır.",
      "Sonra yalnız kaldın. Yükseklik kulesini bir yöne, sonuna kadar çevirdin.",
      "Sonra geri döndün ve gördüğün ilk 0’da durdun. Kapak yine 0 diyor.",
      "50 m’de at. Atışlar kâğıda girmiyor.",
      "Hoca kuleyi ters yöne, yine 0’a çevirdi. Sıfır yine tam oturdu. Kesite bak: kapaktaki 0 her turda tekrar eder. Bir tur 12 MOA’dır. Bir tur sapma 50 m’de yaklaşık 17 cm, iki tur yaklaşık 35 cm eder. Bu, kâğıdın dışıdır.",
      "Şimdi gerçek sıfırı kendin bul. Duraktan, deftere yazdığın tur ve tık kadar geri say.",
      "50 m’de bir grup at. Kâğıda giriyorsa gerçek sıfırdasın.",
      "Kural: kuleyi saymadan çevirme. Kaybolursan son durağa dön ve bildiğin tur sayısını geri say. Sıfırdan sonra bir kez yaz: duraktan X tur + Y tık.",
    ],
    en: [
      "The instructor zeroed the Saint at 50 m. He slipped both turret caps. Both read 0. That is the 50 m zero.",
      "Later you were alone. You turned the elevation turret one way, all the way to the stop.",
      "Then you turned back and stopped at the first 0 you saw. The cap says 0 again.",
      "Fire at 50 m. The shots are not hitting the paper.",
      "The instructor turned the turret the other way, back to 0, and the zero was perfect again. Look at the cutaway: the 0 on the cap repeats every turn. One turn is 12 MOA. One turn off is about 17 cm at 50 m, and two turns about 35 cm. That is off the paper.",
      "Now find the true zero yourself. From the stop, count back the turns and clicks written in the notebook.",
      "Fire a group at 50 m. If it lands on the paper, you are on the true zero.",
      "Rule: never spin the turrets without counting. If you are lost, return to the end stop and count back the known number of turns. After zeroing, write it once: X turns + Y clicks from the stop.",
    ],
  },
  reindex: {
    tr: [
      "Grup ortaya geldi. Kapağı gevşet. Kuleyi çevirmeden kapağı kaydır, 0 yazısı çizginin üstüne gelsin.",
      "Kapağı kapat. Bundan sonra 0 bu sıfırdır. Sonra duraktan kaç tur ve kaç tık olduğunu say ve kule defterine yaz.",
    ],
    en: [
      "The group is in the middle. Loosen the cap. Do not turn the turret. Slip the cap until the 0 sits on the index line.",
      "Close the cap. From now on, 0 is this zero. Then count the turns and clicks from the stop and write them in the turret notebook.",
    ],
  },
  "loose-mount": {
    tr: [
      "Halka vidaları gevşek. Dürbün her atışta biraz oynar, grup dağılır.",
      "Bir grup at. Delikler geniş yayılırsa önce vidalara bak, kuleyi çevirme.",
      "Vidaları sıktım. Bir grup daha at. Grup toplandıysa sorun montajdaydı.",
    ],
    en: [
      "The ring screws are loose. The scope moves a little on each shot, and the group opens up.",
      "Fire a group. If the holes spread wide, look at the screws first. Do not turn the turrets.",
      "I tightened the screws. Fire another group. If the group closes up, the mount was the problem.",
    ],
  },
  fouling: {
    tr: [
      "Namlu yeni temizlendi. İlk bir iki atış başka yere oturabilir.",
      "Bu atışlara bakıp kuleyi çevirme. Bir iki atış daha at, sonra gruba bak.",
    ],
    en: [
      "The bore was just cleaned. The first shot or two may sit somewhere else.",
      "Do not turn the turrets because of those shots. Fire one or two more, then look at the group.",
    ],
  },
  "powder-temp": {
    tr: [
      "STS kutu tablosu 20 °C içindir. Barut soğuksa mermi yavaşlar, sıcaksa hızlanır. Bu fark yaklaşık bir değerdir.",
      "Sıcaklığı değiştir ve 100 m’de vuruşun nasıl kaydığına bak. Sıfırı her mevsim yeniden kontrol et.",
    ],
    en: [
      "The STS box table is for 20 °C. Cold powder slows the bullet; hot powder speeds it up. That change is an approximation.",
      "Change the temperature and watch the hit move at 100 m. Check zero again when the season changes.",
    ],
  },
  "ammo-lot": {
    tr: [
      "Yeni kutu, aynı yazı, biraz farklı hız. Fark küçük olabilir.",
      "Üç atış at. Grup eski yerinden kaydıysa sıfırı yeniden kontrol et.",
    ],
    en: [
      "A new box can have the same label and a slightly different speed. The change can be small.",
      "Fire three shots. If the group moved off the old place, check the zero again.",
    ],
  },
  npa: {
    tr: [
      "Hedefe nişan al. Gözünü kapat, nefes ver, gözünü aç. Artı hâlâ ortadaysa vücudun doğru yerdedir.",
      "Artı kaydıysa tüfeği kasla geri getirme. Kalçanı ve dirseklerini kaydır, sonra yeniden dene.",
    ],
    en: [
      "Aim at the target. Close your eyes, breathe out, and open them. If the cross is still in the middle, your body is in the right place.",
      "If the cross moved, do not muscle the rifle back. Shift your hips and elbows, then try again.",
    ],
  },
  mirage: {
    tr: [
      "Büyütmeyi 7× yap. Sıcak havada hedefin üstündeki hava titrer. Buna serap denir.",
      "Titreme bir yana akıyorsa rüzgâr da o yana iter. Önce bayrağa bak, sonra seraba bak.",
    ],
    en: [
      "Set the magnification to 7×. In warm air the air above the target shimmers. That shimmer is mirage.",
      "If the shimmer runs to one side, the wind is pushing that way too. Read the flag first, then the mirage.",
    ],
  },
  "turret-dir": {
    tr: [
      "Kuledeki ok, vuruşun gideceği yönü söyler. UP vuruşu yukarı taşır. R vuruşu sağa taşır.",
      "Vuruş alçaksa UP çevir. Vuruş sağdaysa sola çevir, yani R’nin tersine. Önce üç atışlık gruba bak.",
    ],
    en: [
      "The arrow on the turret says where the hit will move. UP moves the hit up. R moves the hit right.",
      "If the hit is low, turn UP. If the hit is on the right, turn left, the opposite of R. Look at a three-shot group first.",
    ],
  },
  "zero-stop": {
    tr: [
      "Whiskey3 kapağı vardır ve fabrikada sıfır durağı yoktur. Kapak açılınca kule bir turdan fazla dönebilir.",
      "Bilinen bir yöntem: kapağın altına uygun bir O-ring koymak. Sıfırdayken kuleyi fazla çevirmek zorlaşır. Bu ev yapımı bir settir, fabrika parçası değildir. Sıkışırsa zorlama.",
    ],
    en: [
      "The Whiskey3 has a cap and no factory zero stop. With the cap off, the turret can turn more than one revolution.",
      "A known method is to fit a suitable O-ring under the cap. At zero, turning too far becomes harder. This is a homemade stop, not a factory part. If it binds, do not force it.",
    ],
  },
  witness: {
    tr: [
      "Montajdan sonra halka ile dürbün borusuna tek bir boya çizgisi çek.",
      "Sonra çizgiye bak. Çizgi kırıldıysa dürbün kaymıştır. Kuleyi çevirmeden önce montajı kontrol et.",
    ],
    en: [
      "After mounting, draw one paint line across the ring and the scope tube.",
      "Look at the line later. If the line is broken, the scope has slipped. Check the mount before you turn the turrets.",
    ],
  },
  "cold-confirm": {
    tr: [
      "Sıfırı ertesi gün, soğuk namluyla kontrol et. İlk atış biraz başka yere gidebilir.",
      "O tek atışa bakıp kuleyi çevirme. Aynı nişanla bir grup at. Grup ortası yakınsa sıfır duruyordur.",
    ],
    en: [
      "Check the zero the next day, with a cold bore. The first shot may land a little elsewhere.",
      "Do not turn the turrets for that one shot. Fire a group with the same aim. If the middle is close, the zero held.",
    ],
  },
  travel: {
    tr: [
      "Uzak hedef için kuleyi yukarı çevirirsin. Yol bitince kule daha fazla çıkmaz, vuruş alçak kalır.",
      "20 MOA eğik taban dürbünü öne eğer. Böylece yukarı yönde daha çok yol kalır. Bu tezgahtaki Saint tabanı düzdür; uzun mesafe için taban ayrıca seçilir.",
    ],
    en: [
      "For a far target you turn the turret up. When the travel runs out, the turret will not go farther and the hit stays low.",
      "A 20 MOA base tips the scope forward, so more upward travel remains. The Saint base on this bench is flat; a long-range base is a separate choice.",
    ],
  },
  "focal-plane": {
    tr: [
      "Solda senin Whiskey3, ikinci düzlem. Büyütünce hedef büyür, artı aynı kalır.",
      "Sağda birinci düzlem. Artı hedefle birlikte büyür. Düşük büyütmede artı ince kalır. Tutuş çizgileri her büyütmede doğrudur.",
      "BDC çizgisi 7× için kesilir. 4× iken aynı çizgi hedefte daha büyük bir açı tutar. Tutuş hatasını yan yana gör.",
    ],
    en: [
      "On the left is your Whiskey3, second focal plane. Zoom in and the target grows. The cross stays the same size.",
      "On the right is first focal plane. The cross grows with the target. At low power the cross stays thin. Hold marks stay true at every power.",
      "A BDC mark is cut for 7×. At 4× the same mark covers a larger angle on the target. See the hold error side by side.",
    ],
  },
};

export function coachLine(id: string, step: number, lang: Language): string {
  const pack = COACH[id];
  if (!pack) return lang === "tr" ? "Hazır olunca devam et." : "Continue when you are ready.";
  const lines = pack[lang];
  return lines[Math.min(step, lines.length - 1)] ?? lines[0];
}
