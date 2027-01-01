/** The account page's other people: friends, clubs with their seats, classes, and what the server has to tell. */
import { btn, el, labeled, text } from "./dom";
import { ITEMS } from "./data/tiers";
import type { AccountHost, Say } from "./accountDesk";
import { api } from "./net/api";
import { saveFile } from "./dope/picturePdf";

interface Ctx { say: Say; act: (work: () => Promise<unknown>, done?: string) => () => Promise<void>; host: AccountHost; today: string }

const field = (max: number) => Object.assign(document.createElement("input"), { type: "text", maxLength: max });
const card = (title: string, ...body: HTMLElement[]) => {
  const c = el("section", "card");
  c.append(text("h2", "", title), ...body);
  return c;
};
const row = (words: string, ...buttons: HTMLElement[]) => {
  const r = el("div", "row");
  r.append(text("span", "", words), ...buttons);
  return r;
};

export function noticesCard({ say, act }: Ctx, list: { id: number; kind: string; detail: string }[]): HTMLElement {
  const KINDS: Record<string, [string, string]> = {
    "looked-at": ["Çok dar bir grup attın. Bir insan bakana kadar sıralamada görünmez.", "A very tight group. It stays off the table until a person has looked."],
    removed: ["Sonucun sıralamadan kaldırıldı.", "Your result was taken off the table."], kept: ["Sonucun incelendi ve sıralamada.", "Your result was looked at and stands."], corrected: ["Puanın yeniden sayıldı ve düzeltildi.", "Your points were counted again and corrected."],
    fault: ["Sunucu hatalıydı, o sıradaki sonuçlar silindi. Yeniden atabilirsin.", "The server was at fault and the results of that time are gone. You can shoot again."], "appeal-closed": ["İtirazın incelendi, karar değişmedi.", "Your appeal was looked at and the decision stands."],
    way: ["Hesabına yeni bir giriş yolu eklendi.", "A new way to sign in was added to your account."], grace: ["Yenileme ödenemedi. Pro şimdilik açık; gün sayısı:", "The renewal failed. Pro stays open for now; days:"], ended: ["Pro süresi bitti. Yaptığın her şey duruyor.", "Pro has ended. Everything you did is still here."], refunded: ["İade edildi.", "Refunded."],
  };
  const c = card(say("Haberler", "News"));
  for (const n of list) {
    const line = el("div", "row");
    line.append(text("span", "", `${say(...(KINDS[n.kind] ?? [n.kind, n.kind]))} ${ITEMS.find((i) => i.id === n.detail)?.name[say("tr", "en") as "tr" | "en"] ?? n.detail}`));
    if (n.kind === "removed" || n.kind === "looked-at") {
      const words = Object.assign(document.createElement("textarea"), { rows: 2, maxLength: 1000 });
      const fold = document.createElement("details");
      fold.append(text("summary", "", say("İtiraz et", "Appeal")), labeled(say("Ne oldu?", "What happened?"), words), btn(say("Gönder", "Send"), act(() => api("POST", "appeals", { board: n.detail, words: words.value }), say("İtirazın ulaştı.", "Your appeal was received.")), "quiet"));
      line.append(fold);
    }
    c.append(line);
  }
  c.append(btn(say("Okudum", "Read"), act(async () => {
    await api("POST", "notices/read", {});
    c.remove();
  }), "quiet"));
  return c;
}

export async function friendsCard(ctx: Ctx): Promise<HTMLElement> {
  const { say, act } = ctx;
  const list = await api<{ name: string; state: string; mine: number }[]>("GET", "friends");
  const again = async () => box.replaceWith(await friendsCard(ctx));
  const go = (path: string, name: string) => act(async () => (await api("POST", path, { name }), await again()));
  const name = field(24);
  const box = card(say("Arkadaşlar", "Friends"), ...list.map((f) =>
    f.state === "blocked" ? row(`${f.name} · ${say("engelli", "blocked")}`, btn(say("Engeli kaldır", "Unblock"), go("friends/remove", f.name), "quiet"))
    : f.state === "friends" ? row(f.name, btn(say("Çıkar", "Remove"), go("friends/remove", f.name), "quiet"), btn(say("Engelle", "Block"), go("friends/block", f.name), "quiet"))
    : f.mine ? row(`${f.name} · ${say("cevap bekleniyor", "waiting for an answer")}`, btn(say("Vazgeç", "Take back"), go("friends/remove", f.name), "quiet"))
    : row(`${f.name} · ${say("arkadaş olmak istiyor", "wants to be friends")}`, btn(say("Kabul et", "Accept"), go("friends", f.name)), btn(say("Reddet", "Decline"), go("friends/remove", f.name), "quiet"))),
    labeled(say("Arkadaşının adı", "Your friend's name"), name), btn(say("İste", "Ask"), () => go("friends", name.value)(), "quiet"));
  return box;
}

interface Licence { organisation: string; teachers: number; students: number; until: number; cents: number; seats: { name: string; kind: string }[]; free: string[] }

export async function clubCards(ctx: Ctx, table: (rows: unknown) => HTMLElement): Promise<HTMLElement[]> {
  const { say, act, host } = ctx;
  const list = await api<{ id: string; name: string; role: string; members: number }[]>("GET", "clubs");
  const box = card(say("Kulüpler", "Clubs"));
  const again = async () => box.replaceWith(...(await clubCards(ctx, table)));
  for (const c of list) {
    const out = el("div", "");
    const line = row(`${c.name} · ${c.members} ${say("üye", "members")}`, text("code", "", c.id),
      btn(say("Bugünkü sıra", "Today's table"), act(async () => out.replaceChildren(table(await api("GET", `boards/${encodeURIComponent(ctx.today + (host.state.shotCard === "clicks" ? "+help" : ""))}?club=${c.id}`)))), "quiet"),
      btn(say("Üyeler", "Members"), act(async () => {
        const { goal, members, log } = await api<{ goal: { groups: number; done: number } | null; members: { name: string; role: string }[]; log: { what: string; about: string; at: number }[] }>("GET", `clubs/${c.id}`);
        const ROLE: Record<string, string> = { owner: say("kuran", "owner"), moderator: say("yardımcı", "moderator"), member: say("üye", "member") };
        const turn = (path: string, body: Record<string, unknown>) => act(async () => (await api("POST", path, { club: c.id, ...body }), await again()));
        const aim = Object.assign(field(6), { inputMode: "numeric", value: goal ? String(goal.groups) : "" });
        const bar = Object.assign(document.createElement("progress"), { max: goal?.groups ?? 1, value: goal?.done ?? 0 });
        out.replaceChildren(
          ...(goal ? [text("p", "", say(`Kulübün bu ayki hedefi: ${goal.groups} grup. Atılan: ${goal.done}.`, `The club's goal this month: ${goal.groups} groups. Shot: ${goal.done}.`)), bar] : []),
          ...(c.role === "member" ? [] : [labeled(say("Aylık hedef, grup", "Goal for the month, groups"), aim), btn(say("Hedefi koy", "Set the goal"), () => turn("clubs/goal", { groups: Number(aim.value) })(), "quiet")]),
          ...members.map((m) => row(`${m.name} · ${ROLE[m.role]}`,
          ...(c.role === "owner" && m.role !== "owner" ? [btn(m.role === "member" ? say("Yardımcı yap", "Make moderator") : say("Üye yap", "Make member"), turn("clubs/role", { name: m.name, role: m.role === "member" ? "moderator" : "member" }), "quiet")] : []),
          ...(m.role !== "owner" && (c.role === "owner" || (c.role === "moderator" && m.role === "member")) ? [btn(say("Çıkar", "Remove"), turn("clubs/remove", { name: m.name }), "quiet")] : []))),
          ...log.map((l) => text("p", "muted", `${new Date(l.at).toLocaleDateString(host.lang())} · ${l.what} · ${l.about}`)));
      }), "quiet"),
      ...(c.role === "owner" ? [btn(say("Lisans", "Licence"), act(async () => out.replaceChildren(await licencePart(ctx, c.id))), "quiet")] : [btn(say("Ayrıl", "Leave"), act(async () => (await api("POST", "clubs/remove", { club: c.id }), await again())), "quiet")]));
    box.append(line, out);
  }
  const [name, code] = [field(40), field(8)];
  box.append(labeled(say("Yeni kulübün adı", "Name of a new club"), name), btn(say("Kur", "Create"), act(async () => (await api("POST", "clubs", { name: name.value }), await again())), "quiet"), labeled(say("Kulüp kodu", "Club code"), code), btn(say("Katıl", "Join"), act(async () => (await api("POST", "clubs/join", { id: code.value.trim() }), await again())), "quiet"));
  return [box];
}

/** Seats of a club licence. A seat given or taken back works at once. */
async function licencePart(ctx: Ctx, club: string): Promise<HTMLElement> {
  const { say, act, host } = ctx;
  const l = await api<Licence>("GET", `licences/${club}`);
  const box = el("div", "");
  const go = (path: string, body: Record<string, unknown>) => act(async () => (await api("POST", path, { club, ...body }), box.replaceWith(await licencePart(ctx, club))));
  const used = (kind: string) => l.seats.filter((s) => s.kind === kind).length;
  const pick = document.createElement("select");
  for (const n of l.free) pick.add(new Option(n));
  const date = new Date(l.until).toLocaleDateString(host.lang());
  box.append(
    text("p", "", say(`${l.organisation}. Eğitmen ${used("teacher")}/${l.teachers}, öğrenci ${used("student")}/${l.students}. Bitiş ${date}.`, `${l.organisation}. Teachers ${used("teacher")}/${l.teachers}, students ${used("student")}/${l.students}. Ends ${date}.`)),
    ...l.seats.map((s) => row(`${s.name} · ${s.kind === "teacher" ? say("eğitmen", "teacher") : say("öğrenci", "student")}`, btn(say("Yeri geri al", "Take the seat back"), go("licences/free", { name: s.name }), "quiet"))),
    ...(l.free.length ? [labeled(say("Yeri olmayan üye", "Member without a seat"), pick), btn(say("Öğrenci yeri ver", "Give a student seat"), () => go("licences/seat", { name: pick.value })(), "quiet"), btn(say("Eğitmen yeri ver", "Give a teacher seat"), () => go("licences/seat", { name: pick.value, kind: "teacher" })(), "quiet")] : []),
    btn(say("Deneme faturası", "Test invoice"), () => saveFile(new Blob([[say("DENEME FATURASI, geçerli belge değildir", "TEST INVOICE, not a valid document"), "Zero Book", "", `${say("Kurum", "Organisation")}: ${l.organisation}`, `${say("Yerler", "Seats")}: ${l.teachers} + ${l.students}`, `${say("Bitiş", "Ends")}: ${date}`, `${say("Tutar", "Amount")}: ${(l.cents / 100).toFixed(2)} EUR`, say("Vergi hesaplanmadı.", "Tax is not worked out.")].join("\n")], { type: "text/plain;charset=utf-8" }), "zero-book-deneme-faturasi.txt"), "quiet"),
  );
  return box;
}

interface Student { name: string; lessons: number; groups: number; best: number | null; last: string | null }

/** For teachers: who got how far. For students: whose class, and the way out. */
export async function classCard(ctx: Ctx): Promise<HTMLElement> {
  const { say, act } = ctx;
  const { teach, learn } = await api<{ teach: { id: string; name: string; students: number }[]; learn: { id: string; name: string; teacher: string }[] }>("GET", "classes");
  const box = card(say("Sınıflar", "Classes"));
  const again = async () => box.replaceWith(await classCard(ctx));
  const heads = [say("Öğrenci", "Student"), say("Ders", "Lessons"), say("Grup", "Groups"), say("En iyi MOA", "Best MOA"), say("Son atış", "Last shot")];
  const cells = (s: Student) => [s.name, String(s.lessons), String(s.groups), s.best === null ? "" : s.best.toFixed(2), s.last ?? ""];
  for (const c of teach) {
    const out = el("div", "");
    const show = (demo: boolean) => act(async () => {
      const { students } = await api<{ students: Student[] }>("GET", `classes/${c.id}${demo ? "?demo=1" : ""}`);
      const t = el("table", "class-table");
      const line = (cellsOf: string[], tag: "th" | "td") => {
        const r = el("tr", "");
        r.append(...cellsOf.map((v) => text(tag, "", v)));
        return r;
      };
      t.append(line(heads, "th"), ...students.map((s) => line(cells(s), "td")));
      // A leading =, + or - would be a formula in a spreadsheet.
      const safe = (v: string) => `"${(/^[=+\-@\t]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
      out.replaceChildren(t, btn(say("Tabloyu indir (CSV)", "Download (CSV)"), () => saveFile(new Blob([`\ufeff${[heads, ...students.map(cells)].map((r) => r.map(safe).join(";")).join("\r\n")}`], { type: "text/csv" }), "zero-book-sinif.csv"), "quiet"), btn(say("Yazdır ya da PDF", "Print or PDF"), () => print(), "quiet"));
    });
    box.append(row(`${c.name} · ${c.students} ${say("öğrenci", "students")}`, text("code", "", c.id), btn(say("Durumları", "Progress"), show(false), "quiet"), btn(say("İsimsiz göster", "Show without names"), show(true), "quiet")), out);
  }
  for (const c of learn) box.append(row(`${c.name} · ${c.teacher}`, btn(say("Ayrıl", "Leave"), act(async () => (await api("POST", "classes/leave", { id: c.id }), await again())), "quiet")));
  const [name, code] = [field(40), field(8)];
  box.append(
    labeled(say("Yeni sınıfın adı", "Name of a new class"), name), btn(say("Sınıf aç", "Open a class"), act(async () => (await api("POST", "classes", { name: name.value }), await again())), "quiet"),
    labeled(say("Sınıf kodu", "Class code"), code), btn(say("Sınıfa gir", "Join the class"), act(async () => (await api("POST", "classes/join", { id: code.value.trim() }), await again())), "quiet"),
    text("p", "muted", say("Hocan yalnız buluttaki kaydından bitirdiğin ders sayısını, grup sayını, en iyi grubunu ve son atış gününü görür. Ayrılınca göremez.", "Your teacher sees only these from your cloud save: lessons finished, groups, best group and the day of the last shot. After you leave, nothing.")),
  );
  return box;
}
