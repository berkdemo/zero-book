/** Help, a word to the makers, and whose work is in the game. Nothing here is sent by itself. */
import type { SavedState } from "./data/schema";
import { btn, choiceRow, el, labeled, text } from "./dom";
import { saveFile } from "./dope/picturePdf";
import { visit, type BetaFile, type Note } from "./game/beta";

export interface SupportHost {
  state: SavedState;
  lang: () => "tr" | "en";
  word: (tr: string, en: string) => string;
  persist: () => void;
  render: () => void;
  go: (path: string) => void;
  diagnosis: () => string;
  device: () => string;
  build: string;
  /** What was played last, in words. */
  last: () => string;
  /** With a server: sends the words. Null without one. */
  send: ((words: string) => Promise<void>) | null;
}

type Pair = [tr: string, en: string];
const HELP: { name: Pair; steps: Pair[] }[] = [
  {
    name: ["Görüntü", "Picture"],
    steps: [
      ["Takılıyorsa Ayarlar'da grafik düzeyini Düşük yap. Dürbün görüntüsü aynı kalır.", "If it stutters, set graphics to Low in Settings. The picture in the scope stays the same."],
      ["Siyah ekran: tarayıcıyı güncelle, ayarlarında donanım hızlandırma açık olsun, sonra sayfayı yenile.", "Black screen: update the browser, see that hardware acceleration is on in its settings, then reload."],
      ["Başka ağır bir program ekran kartını dolduruyorsa onu kapat.", "Close another heavy program that fills the graphics card."],
    ],
  },
  {
    name: ["Ses", "Sound"],
    steps: [
      ["Tarayıcı, ilk tıklamana kadar sesi açmaz. Sayfaya bir kez tıkla.", "A browser keeps quiet until your first click. Click the page once."],
      ["Ayarlar'da ana sesi ve kulaklık seçimini kontrol et. Kulaklık sesleri kısar.", "Check the main volume and the ear protection in Settings. Ear protection makes everything quieter."],
      ["Kulaklığı oyun açıkken taktıysan ve ses gelmiyorsa sayfayı yenile.", "If you plugged headphones in while playing and hear nothing, reload."],
    ],
  },
  {
    name: ["Tuşlar", "Controls"],
    steps: [
      ["H bütün tuşları gösterir. Ayarlar'da hepsi değişir ve eski hâline döner.", "H shows every key. All of them can be changed and put back in Settings."],
      ["Fare kilidini Esc bırakır.", "Esc lets go of the mouse."],
      ["Oyun kolu görünmüyorsa bir düğmesine bas; tarayıcı onu o zaman tanır.", "If the gamepad is not seen, press one of its buttons; the browser notices it then."],
    ],
  },
  {
    name: ["Kayıt", "Save"],
    steps: [
      ["Kayıt bu bilgisayarda, bu tarayıcıda durur. Tarayıcı verilerini silersen o da gider. Ayarlar'dan bir dosyaya al.", "The save stays on this computer, in this browser. Clearing the browser's data takes it away. Keep a copy from Settings."],
      ["Gizli pencerede kayıt, pencere kapanınca silinir.", "In a private window the save goes when the window closes."],
      ["Bozuk kayıt silinmez: bir kopyası kenara konur ve sana söylenir.", "A broken save is not deleted: a copy is set aside and you are told."],
    ],
  },
  {
    name: ["Hesap", "Account"],
    steps: [
      ["Oynamak için hesap gerekmez.", "You need no account to play."],
      ["Giriş kodu on dakika geçerlidir. Gelmediyse istenmeyen klasörüne bak, sonra yeni kod iste.", "A login code works for ten minutes. If it did not come, look in the junk folder, then ask for a new one."],
      ["Hesap sayfasında her şeyi indirebilir ve hesabı silebilirsin.", "On the account page you can download everything and delete the account."],
    ],
  },
];

let stars: number | null = null;
let words = "";
let quote = "";
let withBuild = true;
let picture: string | null = null;

export function supportPage(host: SupportHost): HTMLElement {
  const { state, word, render, persist } = host;
  const page = el("main", "page support");
  page.append(text("h1", "", word("Yardım", "Help")));
  const card = (name: string, ...inside: (HTMLElement | null)[]) => {
    const box = el("section", "card");
    box.append(text("h2", "", name), ...inside.filter((n) => n !== null));
    return box;
  };

  const help = HELP.map(({ name, steps }) => {
    const box = document.createElement("details");
    const list = el("ul", "");
    for (const step of steps) list.append(text("li", "", word(...step)));
    box.append(text("summary", "", word(...name)), list);
    return box;
  });

  const diag = document.createElement("textarea");
  diag.readOnly = true;
  diag.rows = 9;
  diag.value = host.diagnosis();
  const said = text("p", "note", "");
  said.setAttribute("role", "status");
  const tell = (line: string) => (said.textContent = line);

  const give = el("div", "star-row");
  give.setAttribute("role", "radiogroup");
  give.setAttribute("aria-label", word("Puan", "Rating"));
  for (let n = 1; n <= 5; n++) {
    const b = btn(stars !== null && n <= stars ? "★" : "☆", () => {
      stars = stars === n ? null : n;
      render();
    }, "quiet");
    b.id = `star-${n}`;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(stars === n));
    b.setAttribute("aria-label", word(`${n} yıldız`, n === 1 ? "1 star" : `${n} stars`));
    give.append(b);
  }
  const area = document.createElement("textarea");
  area.maxLength = 2000;
  area.value = words;
  area.addEventListener("input", () => (words = area.value));
  const name = document.createElement("input");
  name.maxLength = 40;
  name.value = quote;
  name.placeholder = word("boş bırakırsan alıntılanmaz", "left empty, it is not quoted");
  name.addEventListener("input", () => (quote = name.value));
  const shot = document.createElement("input");
  shot.type = "file";
  shot.accept = "image/*";
  shot.addEventListener("change", () => {
    const file = shot.files?.[0];
    picture = null;
    if (!file) return;
    if (file.size > 4e6) return tell(word("Resim 4 MB'tan küçük olmalı.", "The picture must be under 4 MB."));
    const read = new FileReader();
    read.onload = () => (picture = String(read.result));
    read.readAsDataURL(file);
  });
  const keep = (): Note | null => {
    if (stars === null && !words.trim()) {
      tell(word("Önce yıldız ver ya da birkaç kelime yaz.", "Give stars or write a few words first."));
      return null;
    }
    const note: Note = { at: new Date().toISOString().slice(0, 10), stars, words: words.trim(), about: host.last(), ...(quote.trim() ? { quote: quote.trim() } : {}) };
    state.beta.notes = [...state.beta.notes, note].slice(-50);
    stars = null;
    words = "";
    persist();
    return note;
  };
  const toFile = () => {
    if (words.trim() || stars !== null) keep();
    const b = state.beta;
    if (!b.notes.length && !b.on) return tell(word("Önce yıldız ver ya da birkaç kelime yaz.", "Give stars or write a few words first."));
    const file: BetaFile & { machine?: string } = {
      kind: "zero-book-beta", build: withBuild ? host.build : "", device: withBuild ? host.device() : "", skill: state.growth.skill ?? "",
      firstLesson: state.lessonsDone.length > 0, minutes: Math.round((state.growth.playS ?? 0) / 60), visits: b.visits, clean: b.clean + (b.open ? 1 : 0), days: b.days.length, notes: b.notes,
      ...(withBuild ? { machine: host.diagnosis() } : {}), ...(picture ? { picture } : {}),
    };
    saveFile(new Blob([JSON.stringify(file, null, 1)], { type: "application/json" }), "zero-book-note.json");
    render();
  };

  const send = host.send;
  page.append(
    card(word("Sorun mu var?", "Something wrong?"), ...help),
    card(
      word("Bize yaz", "Tell us"),
      text("p", "muted", word(`Son oynadığın: ${host.last()}`, `You last played: ${host.last()}`)),
      give,
      labeled(word("Ne iyiydi, ne takıldı?", "What was good, what got in the way?"), area),
      labeled(word("Adınla alıntılayabilir miyiz? Görünmesini istediğin ad", "May we quote you? The name to show"), name),
      labeled(word("Ekran görüntüsü ekle (isteğe bağlı)", "Add a screenshot (optional)"), shot),
      choiceRow(word("Sürüm ve bilgisayar bilgisini ekle", "Add the version and the machine"), [["on", word("evet", "yes")], ["off", word("hayır", "no")]], withBuild ? "on" : "off", (v) => (withBuild = v === "on")),
      (() => {
        const row = el("div", "row");
        row.append(btn(word("Dosyaya kaydet", "Save to a file"), toFile));
        if (send) row.append(btn(word("Gönder", "Send"), () => {
          const note = keep();
          if (note) send(`${note.stars ? `${note.stars}/5 ` : ""}${note.words}${withBuild ? `\n${host.build}` : ""}`).then(() => (render(), tell(word("Ulaştı.", "Received."))), () => tell(word("Gitmedi. Dosyaya kaydedebilirsin.", "It did not go through. You can save it to a file.")));
        }, "quiet"));
        return row;
      })(),
      said,
      text("p", "muted", send ? word("Yalnız düğmeye basınca gider.", "It leaves only when you press the button.") : word("Hiçbir şey kendiliğinden gönderilmez. Dosyayı sen yollarsın.", "Nothing is sent by itself. You pass the file on.")),
    ),
    card(
      word("Deneme oyuncusu", "Tester"),
      choiceRow(word("Sayımları bu bilgisayarda tut", "Keep counts on this computer"), [["off", word("kapalı", "off")], ["on", word("açık", "on")]], state.beta.on ? "on" : "off", (v) => {
        state.beta.on = v === "on";
        if (v === "on") visit(state.beta, new Date().toISOString().slice(0, 10));
        else Object.assign(state.beta, { visits: 0, clean: 0, open: false, days: [] });
        persist();
        render();
      }),
      text("p", "muted", word("Kaç kez açtığın, kaç gün geldiğin ve oyunun çöküp çökmediği sayılır. Sayılar yalnız yukarıda kaydettiğin dosyaya girer. Kapatınca silinir.", "It counts how often you opened the game, on how many days, and whether it went down. The counts only go into the file you save above. Switching it off deletes them.")),
    ),
    card(
      word("Destek için bilgi", "For support"),
      text("p", "muted", word("İçinde adın, e-postan ve notların yok.", "Your name, mail and notes are not in it.")),
      labeled(word("Makine ve sürüm", "Machine and version"), diag),
      btn(word("Kopyala", "Copy"), () => {
        diag.select();
        void (navigator.clipboard?.writeText(diag.value) ?? Promise.reject()).then(() => tell(word("Kopyalandı.", "Copied.")), () => tell(word("Seçildi. Kendin kopyala.", "Selected. Copy it yourself.")));
      }, "quiet"),
    ),
    card(
      word("Kimin emeği", "Whose work"),
      text("p", "", word("Markalar sahiplerinindir. Değerler üreticilerin herkese açık sayfalarından alındı. Hiçbir üretici bu oyunu onaylamadı, desteklemedi ya da yaptırmadı.", "Brand names belong to their owners. Figures come from the makers' public pages. No maker has endorsed, sponsored or ordered this game.")),
      text("p", "", word("Zemin, gökyüzü ve bitkiler: Poly Haven, ambientCG ve tevy.dev (CC0). Sesler: freesound.org, Kenney ve OpenGameArt (CC0). Atıcılar: Microsoft Rocketbox (MIT).", "Ground, skies and plants: Poly Haven, ambientCG and tevy.dev (CC0). Sounds: freesound.org, Kenney and OpenGameArt (CC0). Shooters: Microsoft Rocketbox (MIT).")),
      (() => {
        const a = document.createElement("a");
        a.href = "./THIRD-PARTY.txt";
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = word("Kod ve yazı tipi lisansları", "Licences of code and typefaces");
        return a;
      })(),
    ),
  );
  return page;
}
