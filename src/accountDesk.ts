/** "Hesap": sign in, cloud save, the day's and the week's tables, duels, clubs, Pro, and a line to the makers. */
import { btn, choiceRow, el, labeled, text } from "./dom";
import type { SavedState } from "./data/schema";
import { saveFile } from "./dope/picturePdf";
import { dailyChallenge } from "./game/growth";
import { num } from "./game/hitReport";
import { classCard, clubCards, friendsCard, noticesCard } from "./peopleDesk";
import { account, api, ApiError, fetchSave, keepAccount, sendSave } from "./net/api";
import { flush, onSync, settled, syncState, type SyncState } from "./net/sync";

export interface AccountHost {
  state: SavedState;
  lang: () => "tr" | "en";
  go: (path: string) => void;
  render: () => void;
  /** Take over a save that came from the server. */
  adopt: (text: string) => void;
}

/** Twelve plain target signs. Drawn, so there is nothing to upload. */
export function avatar(i: number): HTMLElement {
  const box = el("span", "avatar");
  const ring = (r: number, w: number) => `<circle cx="12" cy="12" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"/>`;
  const shape = [ring(8, 2), ring(8, 2) + ring(3, 2), '<path d="M12 3v18M3 12h18" stroke="currentColor" stroke-width="2"/>', '<path d="M12 4l8 8-8 8-8-8z" fill="none" stroke="currentColor" stroke-width="2"/>', '<rect x="5" y="5" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"/>', '<path d="M4 19l8-14 8 14z" fill="none" stroke="currentColor" stroke-width="2"/>'][i % 6];
  box.innerHTML = `<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">${shape}${i > 5 ? '<circle cx="12" cy="12" r="2.4" fill="currentColor"/>' : ""}</svg>`;
  return box;
}

export type Say = (tr: string, en: string) => string;
type Score = { name: string; score: number; spread: number; place?: number; me?: boolean };
type Table = { rows: Score[]; of: number; near: Score[] };
interface Mine { name: string; plan: string; email: string | null; avatar: number; country: string | null; open_profile: number; young: number; ways: string[]; providers: string[]; notices: { id: number; kind: string; detail: string; at: number }[] }

export const why = (e: unknown, say: Say): string => {
  if (!(e instanceof ApiError)) return say("Sunucuya ulaşılamıyor. Oyun yine çalışır.", "The server cannot be reached. The game still works.");
  const WHY: Record<string, string> = {
    code: say("Kod yanlış ya da süresi geçmiş.", "The code is wrong or too old."), "slow down": say("Çok sık denedin. Bir dakika bekle.", "Too many tries. Wait a minute."),
    email: say("E-posta adresini kontrol et.", "Check the email address."), name: say("Ad 2 ile 24 harf arasında olsun.", "Use 2 to 24 letters."), "name taken": say("Bu ad ya da çok benzeri alınmış.", "This name, or one that looks like it, is taken."),
    "newer save": say("Sunucuda daha yeni bir kayıt var. Hangisi kalsın, aşağıdan seç.", "The server has a newer save. Choose below which one stays."), "save too big": say("Kayıt 500 KB sınırını aşıyor. Eski atışları defterden sil.", "The save is over the 500 KB limit. Delete old shots from the logbook."),
    club: say("Böyle bir kulüp yok ya da buna yetkin yok.", "There is no such club, or this is not yours to do."), class: say("Böyle bir sınıf yok.", "There is no such class."), player: say("Bu adda bir oyuncu yok.", "There is no player of that name."), owner: say("Kulübü kuran çıkarılamaz.", "The one who opened the club cannot be removed."),
    "not on sale": say("Pro henüz satışta değil.", "Pro is not on sale yet."), young: say("Bu hesap 18 yaş altı olarak işaretli, satın alma kapalı.", "This account is marked as under 18, so buying is off."), promo: say("Kod yanlış ya da süresi geçmiş.", "The code is wrong or too old."), "promo used": say("Bu kod kullanılmış.", "This code has been used."),
    "last way": say("Tek giriş yolun bu. Önce başka bir yol ekle.", "This is your only way in. Add another first."), "sign in": say("Oturum bitmiş. Yeniden giriş yap.", "You were signed out. Sign in again."), "after 14 days": say("İade 14 gün içinde yapılabilir.", "Refunds are for the first 14 days."), already: say("İtirazın zaten inceleniyor.", "Your appeal is being looked at."),
    "no seat": say("Boş yer kalmadı.", "No free seat."), "licence over": say("Lisansın süresi bitmiş.", "The licence has run out."), licence: say("Bu kulübün lisansı yok.", "This club has no licence."),
  };
  return WHY[e.message] ?? say("Sunucu kabul etmedi.", "The server said no.");
};

/** Back from Google or Apple: the address holds a one-time word that is worth a sign-in. */
export async function comeBack(): Promise<boolean> {
  const q = new URLSearchParams(location.search);
  const word = q.get("handoff");
  if (!word && !q.get("signin")) return false;
  q.delete("handoff");
  q.delete("signin");
  history.replaceState(null, "", `${location.pathname}${q.size ? `?${q}` : ""}${location.hash}`);
  if (!word) return false;
  const got = await api<{ id: string; token: string }>("POST", "auth/finish", { code: word }).catch(() => null);
  if (!got) return false;
  const old = account();
  keepAccount({ ...got, rev: old?.id === got.id ? old.rev : 0, counts: old?.counts ?? false, auto: old?.auto ?? true });
  return true;
}

export function accountPage(host: AccountHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const page = el("main", "page account");
  const said = text("p", "", "");
  said.setAttribute("role", "status");
  const act = (work: () => Promise<unknown>, done = "") => async () => {
    said.textContent = "…";
    try {
      await work();
      said.textContent = done;
    } catch (e) {
      said.textContent = why(e, say);
    }
  };
  const input = (type: string, max: number) => Object.assign(document.createElement("input"), { type, maxLength: max });
  const card = (title: string, ...body: HTMLElement[]) => {
    const c = el("section", "card");
    c.append(text("h2", "", title), ...body);
    return c;
  };
  const line = (r: Score) => {
    const li = document.createElement("li");
    li.textContent = `${r.name} · ${r.score} · ${num(r.spread, 2, lang)} MOA`;
    if (r.me) li.className = "mine";
    if (r.place) li.value = r.place;
    return li;
  };
  const table = ({ rows, near, of }: Table) => {
    if (!rows.length) return text("p", "muted", say("Daha kimse atmadı.", "Nobody has shot yet."));
    const box = el("div", "");
    const list = el("ol", "board");
    list.append(...rows.map(line));
    box.append(list);
    if (near.length) {
      const mine = el("ol", "board near");
      mine.append(...near.map(line));
      box.append(text("p", "muted", say(`${of} kişi içinde senin yerin:`, `Your place among ${of}:`)), mine);
    }
    return box;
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
      keepAccount({ ...got, rev: me?.id === got.id ? me.rev : 0, counts: me?.counts ?? false, auto: me?.auto ?? true });
      host.render();
    }), "quiet"),
  ];
  const through = (provider: string) => btn(provider === "google" ? say("Google ile", "With Google") : say("Apple ile", "With Apple"), act(async () => {
    location.href = (await api<{ url: string }>("POST", "auth/begin", { provider })).url;
  }), "quiet");
  if (!me) {
    const name = input("text", 24);
    page.append(
      card(say("Yeni hesap", "New account"), text("p", "", say("Bir ad yeter. E-posta istersen sonra eklenir, başka bilgisayardan girmene yarar.", "A name is enough. Add an email later if you want to sign in elsewhere.")), labeled(say("Görünen ad", "Name others see"), name), btn(say("Aç", "Create"), act(async () => {
        keepAccount({ ...(await api<{ id: string; token: string }>("POST", "accounts", { name: name.value })), rev: 0, counts: false, auto: true });
        host.render();
      }))),
      card(say("Hesabım var", "I have an account"), ...signIn),
    );
    return page;
  }

  const today = dailyChallenge(new Date());
  const dayBox = el("div", "");
  const weekBox = el("div", "");
  const planBox = el("div", "");
  const profileBox = el("div", "");
  const waysBox = el("div", "");
  const people = el("div", "grid cards");
  const top = el("div", "");
  const ctx = { say, act, host, today: today.id };

  // Everybody, only friends; with the correction advice on or off.
  let scope = "all";
  let helped = host.state.shotCard === "clicks";
  const showDay = async () => {
    const t = await api<Table>("GET", `boards/${encodeURIComponent(today.id + (helped ? "+help" : ""))}${scope === "friends" ? "?scope=friends" : ""}`);
    dayBox.replaceChildren(
      choiceRow(say("Kimler", "Who"), [["all", say("herkes", "everybody")], ["friends", say("arkadaşlar", "friends")]], scope, (v) => ((scope = v), void act(showDay)())),
      choiceRow(say("Düzeltme tavsiyesi", "Correction advice"), [["on", say("açık atanlar", "on")], ["off", say("kapalı atanlar", "off")]], helped ? "on" : "off", (v) => ((helped = v === "on"), void act(showDay)())),
      table(t), text("p", "muted", say("Puan eşitse dar grup, o da eşitse önce atan üsttedir.", "On equal points the tighter group stands first, then whoever shot first.")),
    );
  };
  const load = async () => {
    const mine = await api<Mine>("GET", "me");
    keepAccount({ ...account()!, name: mine.name, country: mine.country });
    const week = await api<{ division: number; table: { name: string; total: number; days: number }[] }>("GET", "league");
    const list = el("ol", "board");
    for (const r of week.table) list.append(text("li", r.name === mine.name ? "mine" : "", `${r.name} · ${r.total} ${say("puan", "points")} · ${r.days} ${say("gün", "days")}`));
    weekBox.replaceChildren(text("p", "", say(`${week.division}. lig. Lig, geçen haftanın toplam puanına göre belirlenir.`, `Division ${week.division}, set by last week's total.`)), list);
    planBox.replaceChildren(text("p", "", mine.plan === "pro" ? say("Pro açık (deneme satışı).", "Pro is on (test sale).") : say("Şu an her şey ücretsiz ve açık.", "Everything is free and open for now.")), btn(say("Fiyatlar ve makbuzlar", "Prices and receipts"), () => host.go("/pro"), "quiet"));
    profileBox.replaceChildren(...profile(mine));
    waysBox.replaceChildren(...mine.ways.map((w) => {
      const row = el("div", "row");
      row.append(text("span", "", w === "email" ? mine.email! : w === "google" ? "Google" : "Apple"), btn(say("Kaldır", "Remove"), act(async () => (await api("DELETE", `ways/${w}`), await load())), "quiet"));
      return row;
    }), ...mine.providers.filter((p) => !mine.ways.includes(p)).map(through));
    top.replaceChildren(...(mine.notices.length ? [noticesCard(ctx, mine.notices)] : []));
    await showDay();
    people.replaceChildren(await friendsCard(ctx), ...(await clubCards(ctx, (r) => table(r as Table))), await classCard(ctx));
  };
  const profile = (mine: Mine): HTMLElement[] => {
    const name = Object.assign(input("text", 24), { value: mine.name });
    const country = Object.assign(input("text", 2), { value: mine.country ?? "", placeholder: "UA" });
    const tick = (on: number, change: (v: boolean) => void) => {
      const c = Object.assign(input("checkbox", 0), { checked: Boolean(on) });
      c.removeAttribute("maxlength");
      c.addEventListener("change", () => change(c.checked));
      return c;
    };
    const patch = (body: Record<string, unknown>) => act(async () => (await api("PATCH", "me", body), await load()), say("Kaydedildi.", "Saved."));
    const faces = el("div", "avatars");
    for (let i = 0; i < 12; i++) {
      const b = btn("", patch({ avatar: i }), "quiet");
      b.setAttribute("aria-label", say(`Simge ${i + 1}`, `Badge ${i + 1}`));
      b.setAttribute("aria-pressed", String(i === mine.avatar));
      b.append(avatar(i));
      faces.append(b);
    }
    return [
      labeled(say("Ad", "Name"), name), labeled(say("Ülke (iki harf, istersen boş)", "Country (two letters, or empty)"), country),
      btn(say("Kaydet", "Save"), () => patch({ name: name.value, country: country.value.trim().toUpperCase() || null })(), "quiet"), faces,
      labeled(say("Profilimi herkes görsün", "Everybody may see my profile"), tick(mine.open_profile, (v) => void patch({ open: v })())),
      labeled(say("18 yaşından küçüğüm: yazışma ve satın alma kapalı", "I am under 18: written chat and buying are off"), tick(mine.young, (v) => void patch({ young: v })())),
    ];
  };

  // The save.
  const cloud = el("p", "");
  const choose = el("div", "");
  const NAMES: Record<SyncState, string> = {
    off: say("Yalnız bu cihazda.", "Only on this device."), saved: say("Sunucuda.", "On the server."), waiting: say("Birazdan gönderilecek.", "Will be sent shortly."), sending: say("Gönderiliyor.", "Sending."),
    offline: say("Bağlantı yok. Gelince gönderilir, oyun sürer.", "No connection. It goes out when there is one; the game goes on."), conflict: say("Başka bir cihaz daha yenisini yazmış.", "Another device wrote a newer one."),
  };
  const mineAsFile = () => saveFile(new Blob([JSON.stringify(host.state)], { type: "application/json" }), "zero-book-bu-cihaz.json");
  const take = async () => {
    const got = await fetchSave();
    if (!got) return;
    settled();
    keepAccount({ ...account()!, rev: got.rev });
    host.adopt(got.text);
  };
  const conflict = () => choose.replaceChildren(
    btn(say("Önce bu cihazdakini indir", "First download the one here"), mineAsFile, "quiet"),
    btn(say("Bu cihazdaki kalsın", "Keep the one here"), act(async () => {
      const got = await fetchSave();
      keepAccount({ ...account()!, rev: got?.rev ?? 0 });
      await sendSave(host.state);
      settled();
      choose.replaceChildren();
    }, say("Yüklendi. Ötekinin yerine geçen kayıt, eski kayıtlarda durur.", "Sent. The one it replaced is among the older saves."))),
    btn(say("Sunucudaki gelsin", "Take the server's"), act(take), "quiet"),
  );
  const showSync = (s: SyncState) => {
    cloud.textContent = NAMES[s];
    if (s === "conflict") conflict();
  };
  showSync(syncState());
  onSync(showSync);
  const auto = Object.assign(input("checkbox", 0), { checked: me.auto ?? false });
  auto.removeAttribute("maxlength");
  auto.addEventListener("change", () => {
    keepAccount({ ...account()!, auto: auto.checked });
    showSync(syncState());
  });
  const olderBox = el("div", "");
  const older = act(async () => {
    const list = await api<{ rev: number; at: number; size: number }[]>("GET", "saves");
    olderBox.replaceChildren(...(list.length ? list.map((s) => {
      const row = el("div", "row");
      row.append(text("span", "", `${new Date(s.at).toLocaleString(lang)} · ${Math.ceil(s.size / 1024)} KB`), btn(say("Geri getir", "Bring back"), act(async () => {
        const old = await api<{ body: string }>("GET", `saves/${s.rev}`);
        host.adopt(old.body);
      }), "quiet"));
      return row;
    }) : [text("p", "muted", say("Daha eski kayıt yok.", "No older saves."))]));
  });
  const duelCode = input("text", 40);
  const words = Object.assign(document.createElement("textarea"), { rows: 3, maxLength: 2000 });
  const duelOut = el("div", "");
  const counts = Object.assign(input("checkbox", 0), { checked: me.counts });
  counts.removeAttribute("maxlength");
  counts.addEventListener("change", () => keepAccount({ ...account()!, counts: counts.checked }));
  const showDuel = async (board: string) => {
    const d = await api<{ done: number; results: Score[] }>("GET", `duels/${board}`);
    duelOut.replaceChildren(text("p", "", d.results.length ? "" : say(`${d.done} kişi attı. Sonucu görmek için sen de at.`, `${d.done} shot so far. Shoot to see the result.`)), ...(d.results.length ? [table({ rows: d.results, near: [], of: d.results.length })] : [btn(say("Düelloya gir", "Shoot the duel"), () => host.go(`/stage/${board}`))]));
  };
  const grid = el("div", "grid cards");
  grid.append(
    card(today.name[lang], text("p", "", today.brief[lang]), dayBox, btn(say("At", "Shoot"), () => host.go(`/stage/${today.id}`))),
    card(say("Haftanın ligi", "This week's league"), weekBox),
    card(say("Düello", "Duel"), text("p", "", say("İkiniz de aynı hedefe aynı rüzgârda bir kez atarsınız. Sonuç ikiniz de atınca açılır.", "Both of you shoot once at the same target in the same wind. Results open when both are done.")), btn(say("Yeni düello", "New duel"), act(async () => {
      const { board } = await api<{ board: string }>("POST", "duels", {});
      duelCode.value = board;
      await showDuel(board);
    })), labeled(say("Düello kodu", "Duel code"), duelCode), btn(say("Bak", "Look"), act(() => showDuel(duelCode.value.trim())), "quiet"), duelOut),
    card(say("Bulut kaydı", "Cloud save"), cloud, choose, labeled(say("Değişince kendi göndersin", "Send by itself after changes"), auto), btn(say("Bu cihazı yükle", "Send this device"), act(async () => {
      try {
        await sendSave(host.state);
        settled();
      } catch (e) {
        if (e instanceof ApiError && e.message === "newer save") conflict();
        throw e;
      }
    }, say("Yüklendi.", "Sent."))), btn(say("Sunucudakini indir", "Load from the server"), act(take, say("İndirildi.", "Loaded.")), "quiet"), btn(say("Eski kayıtlar", "Older saves"), older, "quiet"), olderBox),
    card(say("Profil", "Profile"), profileBox),
    card(say("Giriş yolların", "Ways to sign in"), waysBox, ...signIn),
    card("Pro", planBox),
    card(say("Bize yaz", "Tell us"), labeled(say("Ne bozuk, ne eksik?", "What is broken or missing?"), words), btn(say("Gönder", "Send"), act(async () => {
      await api("POST", "feedback", { words: words.value });
      words.value = "";
    }, say("Ulaştı.", "Received.")), "quiet")),
    card(say("Verilerin", "Your data"), labeled(say("Hangi dersi bitirdiğim gibi sayımları ve hata raporlarını gönder", "Send play counts, such as finished lessons, and error reports"), counts), btn(say("Hepsini indir", "Download everything"), act(async () => saveFile(new Blob([JSON.stringify(await api("GET", "me/export"), null, 1)], { type: "application/json" }), "zero-book-data.json")), "quiet"), btn(say("Bu cihazdan çık", "Sign out here"), act(async () => {
      await flush();
      await api("POST", "logout").catch(() => {});
      keepAccount(null);
      host.render();
    }), "quiet"), btn(say("Bütün cihazlardan çık", "Sign out everywhere"), act(async () => {
      await api("POST", "logout/all");
      keepAccount(null);
      host.render();
    }), "quiet"), btn(say("Hesabı sil", "Delete the account"), (() => {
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
  page.append(grid, people);
  said.after(top);
  void act(load)();
  return page;
}
