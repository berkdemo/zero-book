# Store pages and the first release

Nothing here is published. Each step that others can see waits for the owner's yes.

## Short text (300 characters at most)

**TR** · Kendi tüfeğini, dürbününü ve fişeğini seç. Kâğıda üç atış yap, farkı ölç, kuleyi çevir, bir daha at. Gerçek değerlerle çalışan bir atış simülatörü: dersler, rüzgâr, 25 metreden 3 kilometreye poligonlar, yarışma etapları ve vadide av. Türkçe ve İngilizce.

**EN** · Pick your own rifle, scope and load. Fire three at paper, measure the miss, turn the turret, fire again. A shooting simulator built on real figures: lessons, wind, ranges from 25 metres to 3 kilometres, match stages and hunting in a valley. Turkish and English.

## Long text

**TR**

Zero Book'ta hedefi vurmak yetmez, neden vurduğunu bilirsin.

- **Akademi.** Dürbünü bağlamaktan soğuk namluya kadar dersler. Her ders bir iş: kuleyi çevirirsin, grubu ölçersin, hatayı bulursun.
- **Serbest atış.** Mesafeyi, havayı, duruşu ve hedefi sen seçersin. Her atış deftere geçer.
- **Etaplar.** PRS, F-Class, benchrest ve kendi kurduğun parkurlar.
- **Teçhizat.** 134 tüfek, 37 dürbün, 14 susturucu. Değerlerin yanında kaynağı yazar; üreticinin yayımlamadığı değer için "yaklaşık" yazar.
- **Av.** Açık vadide karaca, geyik ve yaban domuzu.
- **Birlikte.** İki kişi bir hatta, aynı bilgisayarda ya da doğrudan bağlantıyla.

Hesap, Federal'in 2025 kataloğundaki on fişekle karşılaştırıldı: 274 metrede en büyük yükseklik farkı 0,3 cm. Markalar sahiplerinindir; hiçbir üretici bu oyunu onaylamadı.

**EN**

In Zero Book a hit is not enough: you know why it was one.

- **Academy.** Lessons from mounting the scope to the cold barrel. Each one is a job: turn the turret, measure the group, find the fault.
- **Free shooting.** You choose distance, air, position and target. Every shot goes into the logbook.
- **Stages.** PRS, F-Class, benchrest and courses you build yourself.
- **Gear.** 134 rifles, 37 scopes, 14 suppressors. The source stands beside the figures; where a maker publishes none, it says "approximate".
- **Hunting.** Roe deer, red deer and wild boar in an open valley.
- **Together.** Two on one line, at one computer or over a direct connection.

The solver was compared with ten loads from Federal's 2025 catalogue: at 274 metres the largest difference in height is 0.3 cm. Brand names belong to their owners; no maker has endorsed this game.

Online matches with more players are built but there is no server online. Leave them out of the text until there is.

## Pictures

`node scripts/store-shots.cjs` takes the 1920 × 1080 pictures in the running game (title, scope, hit card, gear, three ranges) and builds the Steam capsules from them, into `store/`. So far only the title and the scope picture were taken; the capsule part has not been run. That folder is not in git. Sizes as in the Steam pages on 1 January 2027 ([store](https://partner.steamgames.com/doc/store/assets/standard), [library](https://partner.steamgames.com/doc/store/assets/libraryassets)): header 920 × 430, small 462 × 174, main 1232 × 706, vertical 748 × 896, library 600 × 900, hero 3840 × 1240, logo 1280 wide. The hero is enlarged from a 1920 picture: take it again on a real graphics card in double size. The final set should be taken there anyway, with `GPU=1`.

## Trailer, 60 seconds

Record on a real Mac (Cmd-Shift-5, 1920 × 1080, 60 pictures a second, game sound on). No speech, no claims in text. It cannot be recorded on the build machine: that draws only a few pictures a second.

| Seconds | Picture |
|---|---|
| 0–5 | Title, the rifle on the bench, the line in the morning |
| 5–14 | Three shots at 100 m, low and left. The card: how far off |
| 14–22 | The turret turned, seen from above, the clicks heard |
| 22–28 | Three more, in the middle |
| 28–38 | 600 m. Mirage and flags, the hold into the wind, the bullet flies, steel rings |
| 38–46 | The shot again from the side |
| 46–54 | Two at one line: one fires, one reads the wind |
| 54–60 | Name, "Zero it. Write it down." |

## What a computer needs

**Measured:** only on a machine without a graphics card, so this is no basis for a promise. A page opens on a 9 Mbit/s line in 1.5 s (`e2e/speed.cjs`); the range media is 69 MB, the Mac app about 310 MB.

Until `docs/qa-checklist.md` has figures from real machines, write this and nothing more: a browser with WebGL 2 or macOS 13, 8 GB memory, 1 GB disk, and "speed not measured yet". Minimum is what holds 30 pictures a second on Low, recommended what holds 60 on High, both at 1920 × 1080.

## Steam demo

`VITE_DEMO=1 npm run build` makes it: the safety page and the first eight lessons, free shooting on the club range and the plain, two stages, saves that open in the full game. The list is in `src/data/demo.ts`, the check in `e2e/demo.cjs`. On Steam it becomes an app of its own beside the game; that needs the owner's account.

## itch.io

`npm run release` makes the zip, with `index.html` at the top ([rules](https://itch.io/docs/creators/html5)). Page settings: playable in the browser, 1280 × 720, full-screen button on. Files: see `node scripts/check-dist.mjs`; users speak of a limit of 1000 files in a zip, the game has under 200. `e2e/release.cjs` plays it inside another page: sound, mouse lock, full screen and the save work there. In a strict private window the browser may throw the save away; the game then says so.

## First patch notes

**0.2.0, TR** · İlk herkese açık sürüm. Akademi, serbest atış, etaplar, av, tabanca, iki kişilik hat. Yeni: arayüz boyu, yüksek karşıtlık, üç renk profili, tek basışla tetik, süresiz etaplar, oyun koluyla bütün sayfalar, internetsiz oynama, Yardım sayfası. Bilinen sorunlar: `docs/known-issues.md`.

**0.2.0, EN** · First public version. Academy, free shooting, stages, hunting, pistols, two on one line. New: interface size, high contrast, three colour profiles, one-press trigger, stages without a clock, a gamepad on every page, playing without internet, a Help page. Known problems: `docs/known-issues.md`.

## Mailing list

The form on `landing/index.html` is switched off (`API = ""`). Switched on, it sends the address and the yes, and the server keeps the address and the time. No letter is ever sent by the server.

## Before the owner says go

`docs/release-candidate.md` and `docs/compliance.md`, both to the end.
