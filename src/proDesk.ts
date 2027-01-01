/** Prices, a test checkout that can be left at any point, receipts and codes. Nothing is locked in the game today, and the page says so. */
import { why, type AccountHost } from "./accountDesk";
import { FEATURES, GRACE_DAYS, itemById, ITEMS, REFUND_DAYS, SELLING, type Feature } from "./data/tiers";
import { btn, el, labeled, text } from "./dom";
import { num } from "./game/hitReport";
import { account, api, note } from "./net/api";
import { loadRights } from "./net/rights";

interface Bill { id: string; item: string; cents: number; tax: number | null; mode: string; url?: string }

export function proPage(host: AccountHost): HTMLElement {
  const lang = host.lang();
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const money = (cents: number) => (lang === "tr" ? `${num(cents / 100, 2, lang)} €` : `€${num(cents / 100, 2, lang)}`);
  note("pricing_seen");
  const page = el("main", "page account");
  const said = text("p", "", "");
  said.setAttribute("role", "status");
  const act = (work: () => Promise<unknown>) => () => work().catch((e: unknown) => (said.textContent = account() ? why(e, say) : say("Önce hesap aç.", "Create an account first.")));
  const bill = el("section", "card bill");
  bill.hidden = true;
  const receipts = el("div", "");

  const leave = async (b: Bill) => {
    bill.hidden = true;
    await api("POST", "checkout/cancel", { id: b.id });
    said.textContent = say("Vazgeçtin. Hiçbir şey açılmadı.", "You left. Nothing was opened.");
  };
  const ask = (b: Bill) => {
    const item = itemById(b.item)!;
    bill.hidden = false;
    bill.replaceChildren(
      text("h2", "", item.name[lang]),
      text("p", "trend-now", money(b.cents)),
      text("p", "", b.tax === null ? say("Ülken profilde yazmıyor ya da vergisi listede yok; içindeki vergi hesaplanmadı.", "Your country is not in your profile or its tax is not on the list, so the tax inside is not worked out.") : say(`İçinde ${money(b.tax)} KDV var.`, `Includes ${money(b.tax)} VAT.`)),
      text("p", "", item.months === null ? say("Bir kez ödenir, yenilenmez.", "Paid once, never renewed.") : say(`Her ${item.months === 1 ? "ay" : "yıl"} yenilenir. İstediğin an iptal edersin, ödenmiş süre sonuna kadar açık kalır.`, `Renews every ${item.months === 1 ? "month" : "year"}. Cancel any time; it stays open to the end of the paid time.`)),
      text("p", "muted", say("Deneme satışı, para çekilmez.", "A test sale. No money is taken.")),
      b.url ? btn(say("Deneme ödemesine git", "Go to the test payment"), () => (location.href = b.url!)) : btn(say("Onayla", "Confirm"), act(async () => {
        const { receipt } = await api<{ receipt: string }>("POST", "checkout/confirm", { id: b.id });
        note("pro");
        bill.hidden = true;
        said.textContent = `${say("Deneme makbuzu", "Test receipt")} ${receipt}. ${say("Para çekilmedi.", "No money was taken.")}`;
        await show();
      })),
      btn(say("Vazgeç", "Cancel"), act(() => leave(b)), "quiet"),
    );
    bill.scrollIntoView({ block: "nearest" });
    bill.querySelector<HTMLElement>("button")?.focus();
  };
  const show = async () => {
    if (!account()) return;
    // Somebody who shut the window while paying finds it settled here.
    await api("POST", "checkout/settle", {});
    await loadRights();
    const list = await api<{ id: string; item: string; cents: number; tax: number; refunded: number | null; link: string | null; at: number }[]>("GET", "receipts");
    receipts.replaceChildren(...(list.length ? list.map((r) => {
      const row = el("div", "row");
      row.append(text("span", "", `${new Date(r.at).toLocaleDateString(lang)} · ${itemById(r.item)?.name[lang] ?? r.item} · ${money(r.cents)} · ${r.id}${r.refunded ? ` · ${say("iade edildi", "refunded")}` : ""}`));
      if (!r.refunded) row.append(btn(say("İade et", "Refund"), act(async () => {
        await api("POST", "refund", { receipt: r.id });
        said.textContent = say("İade edildi.", "Refunded.");
        await show();
      }), "quiet"));
      return row;
    }) : [text("p", "muted", say("Makbuz yok.", "No receipts."))]));
  };

  const table = el("table", "tiers");
  const line = (cells: string[], tag: "th" | "td") => {
    const r = el("tr", "");
    r.append(...cells.map((v) => text(tag, "", v)));
    return r;
  };
  const yes = say("var", "yes");
  table.append(line(["", say("Ücretsiz", "Free"), "Pro"], "th"), ...(Object.keys(FEATURES) as Feature[]).filter((f) => FEATURES[f].tier !== "pack").map((f) => line([FEATURES[f].name[lang], FEATURES[f].tier === "free" ? yes : "", yes], "td")));
  const grid = el("div", "grid cards");
  for (const i of ITEMS) {
    const c = el("section", "card");
    c.append(text("h2", "", i.name[lang]), text("p", "trend-now", money(i.cents)), text("p", "", i.months === null ? say("Bir kez ödenir.", "Paid once.") : say(`Her ${i.months === 1 ? "ay" : "yıl"} yenilenir, istediğin an iptal.`, `Renews every ${i.months === 1 ? "month" : "year"}, cancel any time.`)), btn(say("Al", "Buy"), act(async () => {
      note("checkout_start");
      ask(await api<Bill>("POST", "checkout", { item: i.id }));
    }), "quiet"));
    if (i.gives === "looks") c.append(text("p", "muted", say("Yalnız görünüş. Aynı renkler başarılarla ücretsiz de açılır.", "Looks only. The same colours also open free with achievements.")));
    grid.append(c);
  }
  const code = Object.assign(document.createElement("input"), { type: "text", maxLength: 20 });
  const own = el("section", "card");
  own.append(text("h2", "", say("Makbuzların", "Your receipts")), receipts, labeled(say("Kod", "Code"), code), btn(say("Kodu kullan", "Use the code"), act(async () => {
    const { until } = await api<{ until: number }>("POST", "promo", { code: code.value.trim() });
    said.textContent = say(`Açıldı, ${new Date(until).toLocaleDateString(lang)} tarihine kadar.`, `Open until ${new Date(until).toLocaleDateString(lang)}.`);
    await loadRights();
  }), "quiet"), btn(say("Aboneliği yönet", "Manage the subscription"), act(async () => {
    location.href = (await api<{ url: string }>("GET", "portal")).url;
  }), "quiet"));
  page.append(
    text("h1", "", say("Fiyatlar", "Prices")),
    text("p", "", SELLING ? say("Aşağıda neyin ücretsiz, neyin Pro olduğu yazıyor.", "Below is what is free and what is Pro.") : say("Satış başlamadı. Bugün oyunda her şey açık. Fiyatlar taslaktır, düğmeler yalnızca deneme sunucusunda sahte satış yapar.", "Sales have not started and everything is open today. Prices are a draft; the buttons make a pretend sale on a test server only.")),
    said, bill, table, grid,
    text("p", "", say("Satılan hiçbir şey daha iyi attırmaz: parçaların değerleri, salınım ve geri tepme herkeste aynıdır.", "Nothing sold makes you shoot better: parts, sway and recoil are the same for everyone.")),
    text("p", "", say(`Pro biterse akademi, varsayılan tüfek, iki poligon, çevrimiçi ve bütün kayıtların açık kalır. Yenileme ödenemezse ${GRACE_DAYS} gün daha sürer. İade ${REFUND_DAYS} gün içinde, sebep sorulmadan.`, `When Pro ends, the Academy, the default rifle, two ranges, online play and all your records stay open. If a renewal fails it runs ${GRACE_DAYS} more days. Refunds within ${REFUND_DAYS} days, no questions.`)),
    own,
  );
  void act(show)();
  return page;
}
