/** "Hesap": sign in, cloud save, the day's and the week's tables, duels, clubs, Pro, and a line to the makers. */
import { btn, el, labeled, text } from "./dom";
import type { SavedState } from "./data/schema";
import { saveFile } from "./dope/picturePdf";
import { dailyChallenge } from "./game/growth";
import { num } from "./game/hitReport";
import { account, api, ApiError, fetchSave, keepAccount, note, sendSave } from "./net/api";

export interface AccountHost {
  state: SavedState;
  lang: () => "tr" | "en";
  go: (path: string) => void;
  render: () => void;
  /** Take over a save that came from the server. */
  adopt: (text: string) => void;
}

type Score = { name: string; score: number; spread: number };

export function accountPage(host: AccountHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const page = el("main", "page account");
  const said = text("p", "", "");
  said.setAttribute("role", "status");
  const WHY: Record<string, string> = {
    code: say("Kod yanlış ya da süresi geçmiş.", "The code is wrong or too old."), "slow down": say("Çok sık denedin. Bir dakika bekle.", "Too many tries. Wait a minute."),
    email: say("E-posta adresini kontrol et.", "Check the email address."), name: say("Ad 2 ile 24 harf arasında olsun.", "Use 2 to 24 letters."), "newer save": say("Sunucuda daha yeni bir kayıt var. Önce onu indir.", "The server has a newer save. Load that first."),
    club: say("Böyle bir kulüp yok.", "There is no such club."), "not on sale": say("Pro henüz satışta değil.", "Pro is not on sale yet."),
  };
  const act = (work: () => Promise<unknown>, done = "") => async () => {
    said.textContent = "…";
    try {
      await work();
      said.textContent = done;
    } catch (e) {
      said.textContent = e instanceof ApiError ? (WHY[e.message] ?? say("Sunucu kabul etmedi.", "The server said no.")) : say("Sunucuya ulaşılamıyor. Oyun yine çalışır.", "The server cannot be reached. The game still works.");
    }
  };
  const input = (type: string, max: number) => Object.assign(document.createElement("input"), { type, maxLength: max });
  const card = (title: string, ...body: HTMLElement[]) => {
    const c = el("section", "card");
    c.append(text("h2", "", title), ...body);
    return c;
  };
  const table = (rows: Score[]) => {
    if (!rows.length) return text("p", "muted", say("Daha kimse atmadı.", "Nobody has shot yet."));
    const list = el("ol", "board");
    for (const r of rows) list.append(text("li", "", `${r.name} · ${r.score} · ${num(r.spread, 2, lang)} MOA`));
    return list;
  };
  page.append(text("h1", "", say("Hesap", "Account")), said);

  const me = account();
  const mail = input("email", 200);
  const code = Object.assign(input("text", 6), { inputMode: "numeric" });
  const signIn = [
    labeled(say("E-posta", "Email"), mail),
    btn(say("Kod gönder", "Send a code"), act(() => api("POST", "login/start", { email: mail.value }), say("Kod gönderildi, on dakika geçerli.", "Code sent. It works for ten minutes.")), "quiet"),
    labeled(say("Kod", "Code"), code),
    btn(say("Giriş yap", "Sign in"), act(async () => {
      const got = await api<{ id: string; token: string }>("POST", "login/finish", { email: mail.value, code: code.value.trim() });
      keepAccount({ ...got, rev: me?.id === got.id ? me.rev : 0, counts: me?.counts ?? false });
      host.render();
    }), "quiet"),
  ];
  if (!me) {
    const name = input("text", 24);
    page.append(
      card(say("Yeni hesap", "New account"), text("p", "", say("Bir ad yeter. E-posta istersen sonra eklenir, başka bilgisayardan girmene yarar.", "A name is enough. Add an email later if you want to sign in elsewhere.")), labeled(say("Görünen ad", "Name others see"), name), btn(say("Aç", "Create"), act(async () => {
        keepAccount({ ...(await api<{ id: string; token: string }>("POST", "accounts", { name: name.value })), rev: 0, counts: false });
        host.render();
      }))),
      card(say("Hesabım var", "I have an account"), ...signIn),
    );
    return page;
  }

  const today = dailyChallenge(new Date());
  const dayBox = el("div", "");
  const weekBox = el("div", "");
  const clubBox = el("div", "");
  const planBox = el("div", "");
  const load = async () => {
    const [mine, day, week, clubs] = await Promise.all([
      api<{ name: string; plan: string; email: string | null }>("GET", "me"), api<Score[]>("GET", `boards/${today.id}`),
      api<{ division: number; table: { name: string; total: number; days: number }[] }>("GET", "league"), api<{ id: string; name: string }[]>("GET", "clubs"),
    ]);
    dayBox.replaceChildren(table(day));
    const list = el("ol", "board");
    for (const r of week.table) list.append(text("li", "", `${r.name} · ${r.total} ${say("puan", "points")} · ${r.days} ${say("gün", "days")}`));
    weekBox.replaceChildren(text("p", "", say(`${week.division}. lig. Lig, geçen haftanın toplam puanına göre belirlenir.`, `Division ${week.division}, set by last week's total.`)), list);
    clubBox.replaceChildren(...clubs.map((c) => {
      const box = el("div", "row");
      const out = el("div", "");
      box.append(text("strong", "", c.name), text("code", "", c.id), btn(say("Bugünkü sıra", "Today's table"), act(async () => out.replaceChildren(table(await api<Score[]>("GET", `boards/${today.id}?club=${c.id}`)))), "quiet"), out);
      return box;
    }));
    const pro = mine.plan === "pro";
    planBox.replaceChildren(text("p", "", pro ? say("Pro açık (deneme satışı).", "Pro is on (test sale).") : say("Şu an her şey ücretsiz ve açık.", "Everything is free and open for now.")), btn(say("Fiyatlar", "Prices"), () => host.go("/pro"), "quiet"));
  };

  const clubName = input("text", 40);
  const clubCode = input("text", 8);
  const duelCode = input("text", 40);
  const words = Object.assign(document.createElement("textarea"), { rows: 3, maxLength: 2000 });
  const duelOut = el("div", "");
  const counts = Object.assign(input("checkbox", 0), { checked: me.counts });
  counts.removeAttribute("maxlength");
  counts.addEventListener("change", () => keepAccount({ ...account()!, counts: counts.checked }));
  const showDuel = async (board: string) => {
    const d = await api<{ done: number; results: Score[] }>("GET", `duels/${board}`);
    duelOut.replaceChildren(text("p", "", d.results.length ? "" : say(`${d.done} kişi attı. Sonucu görmek için sen de at.`, `${d.done} shot so far. Shoot to see the result.`)), ...(d.results.length ? [table(d.results)] : [btn(say("Düelloya gir", "Shoot the duel"), () => host.go(`/stage/${board}`))]));
  };
  page.append(
    card(today.name[lang], text("p", "", today.brief[lang]), dayBox, btn(say("At", "Shoot"), () => host.go(`/stage/${today.id}`))),
    card(say("Haftanın ligi", "This week's league"), weekBox),
    card(say("Düello", "Duel"), text("p", "", say("İkiniz de aynı hedefe aynı rüzgârda bir kez atarsınız. Sonuç ikiniz de atınca açılır.", "Both of you shoot once at the same target in the same wind. Results open when both are done.")), btn(say("Yeni düello", "New duel"), act(async () => {
      const { board } = await api<{ board: string }>("POST", "duels", {});
      duelCode.value = board;
      await showDuel(board);
    })), labeled(say("Düello kodu", "Duel code"), duelCode), btn(say("Bak", "Look"), act(() => showDuel(duelCode.value.trim())), "quiet"), duelOut),
    card(say("Kulüpler", "Clubs"), clubBox, labeled(say("Yeni kulübün adı", "Name of a new club"), clubName), btn(say("Kur", "Create"), act(async () => (await api("POST", "clubs", { name: clubName.value }), await load())), "quiet"), labeled(say("Kulüp kodu", "Club code"), clubCode), btn(say("Katıl", "Join"), act(async () => (await api("POST", "clubs/join", { id: clubCode.value.trim() }), await load())), "quiet")),
    card(say("Bulut kaydı", "Cloud save"), btn(say("Bu cihazı yükle", "Send this device"), act(() => sendSave(host.state), say("Yüklendi.", "Sent."))), btn(say("Sunucudakini indir", "Load from the server"), act(async () => {
      const got = await fetchSave();
      if (!got) return;
      keepAccount({ ...account()!, rev: got.rev });
      host.adopt(got.text);
    }, say("İndirildi.", "Loaded.")), "quiet")),
    card("Pro", planBox),
    card(say("Bize yaz", "Tell us"), labeled(say("Ne bozuk, ne eksik?", "What is broken or missing?"), words), btn(say("Gönder", "Send"), act(async () => {
      await api("POST", "feedback", { words: words.value });
      words.value = "";
    }, say("Ulaştı.", "Received.")), "quiet")),
    card(say("Verilerin", "Your data"), labeled(say("Hangi dersi bitirdiğim gibi sayımları ve hata raporlarını gönder", "Send play counts, such as finished lessons, and error reports"), counts), ...signIn, btn(say("Hepsini indir", "Download everything"), act(async () => saveFile(new Blob([JSON.stringify(await api("GET", "me/export"), null, 1)], { type: "application/json" }), "zero-book-data.json")), "quiet"), btn(say("Bu cihazdan çık", "Sign out here"), () => {
      keepAccount(null);
      host.render();
    }, "quiet"), btn(say("Hesabı sil", "Delete the account"), (() => {
      let sure = false;
      return () => {
        if (!sure) {
          sure = true;
          said.textContent = say("Sunucudaki her şey silinir. Eminsen bir daha bas.", "This deletes everything on the server. Press again if you are sure.");
          return;
        }
        void act(async () => {
          await api("DELETE", "me");
          keepAccount(null);
          host.render();
        })();
      };
    })(), "quiet")),
  );
  void act(load)();
  return page;
}

/** What Pro would hold and cost. Nothing is locked in the game today, and the page says so. */
export function proPage(host: AccountHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  note("pricing_seen");
  const page = el("main", "page account");
  const said = text("p", "", "");
  said.setAttribute("role", "status");
  const col = (name: string, price: string, items: string[], ...more: HTMLElement[]) => {
    const c = el("section", "card");
    const list = el("ul", "");
    for (const i of items) list.append(text("li", "", i));
    c.append(text("h2", "", name), text("p", "trend-now", price), list, ...more);
    return c;
  };
  const buy = (item: string, label: string) => btn(label, () => {
    note("checkout_start");
    said.textContent = "…";
    api<{ receipt: string }>("POST", "checkout", { item }).then(
      ({ receipt }) => {
        note("pro");
        said.replaceChildren(`${say("Deneme makbuzu", "Test receipt")} ${receipt}. ${say("Para çekilmedi.", "No money was taken.")} `, btn(say("İade et", "Refund"), () => void api("POST", "refund", { receipt }).then(() => (said.textContent = say("İade edildi.", "Refunded.")), () => (said.textContent = say("İade olmadı.", "The refund failed."))), "quiet"));
      },
      () => (said.textContent = account() ? say("Pro henüz satışta değil.", "Pro is not on sale yet.") : say("Önce hesap aç.", "Create an account first.")),
    );
  });
  const grid = el("div", "grid cards");
  grid.append(
    col(say("Ücretsiz", "Free"), "0 €", [say("Bir tüfek", "One rifle"), say("İki poligon", "Two ranges"), say("Akademinin tamamı", "The whole Academy")]),
    col("Pro", say("5,99 € ay · 49 € yıl", "€5.99 a month · €49 a year"), [say("Bütün tüfek, dürbün ve fişekler", "Every rifle, scope and load"), say("Bütün haritalar, av ve etaplar", "Every map, hunting and stages"), say("Daha iyi atış satılmaz: parçaların değerleri herkeste aynıdır", "Nothing sold makes you shoot better: parts have the same figures for everyone")], buy("pro-month", say("Aylık", "Monthly")), buy("pro-year", say("Yıllık", "Yearly"))),
  );
  page.append(text("h1", "", say("Fiyatlar", "Prices")), text("p", "", say("Satış başlamadı. Bugün oyunda her şey açık. Fiyatlar taslaktır, düğmeler yalnızca deneme sunucusunda sahte satış yapar.", "Sales have not started and everything is open today. Prices are a draft; the buttons make a pretend sale on a test server only.")), said, grid);
  return page;
}
