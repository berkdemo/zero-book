/** Test sales. The price always comes from src/data/tiers.ts, never from the caller, and only a signed event from the payment company opens anything. */
import { createHmac, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { CLUB, GRACE_DAYS, itemById, ITEMS, OFFLINE_DAYS, REFUND_DAYS, taxIn, TRIAL_DAYS, type Item, type Rights } from "../src/data/tiers";
import type { Config } from "./config";
import { DAY, Refused, same, secret, word, type Handler, type Kit, type Me, type Row } from "./kit";

interface StripeEvent { id: string; type: string; livemode: boolean; data: { object: Record<string, unknown> } }

export function checkHook(raw: string, header: string, key: string, nowS: number): StripeEvent {
  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const t = Number(parts.find(([k]) => k === "t")?.[1]);
  const mine = createHmac("sha256", key).update(`${t}.${raw}`).digest("hex");
  if (!(Math.abs(nowS - t) <= 300) || !parts.some(([k, v]) => k === "v1" && same(v, mine))) throw new Refused(400, "signature");
  return JSON.parse(raw) as StripeEvent;
}

const str = (v: unknown): string => (typeof v === "string" ? v : v && typeof v === "object" && "id" in v ? String(v.id) : "");

export function makePay(k: Kit, c: Config) {
  const { one, all, run, both, text, must, now, tell, log } = k;
  const open = () => (c.pretend || !!c.stripe) && k.flag("checkout") !== "off";

  const rights = (player: string): Rights & { until: number | null; grace: boolean } => {
    const rows = all("SELECT item, state, until FROM entitlements WHERE player = ? AND state IN ('active', 'grace') AND (until IS NULL OR until > ?)", player, now());
    const gives = (what: Item["gives"]) => rows.filter((r) => (itemById(r.item)?.gives ?? "pro") === what);
    const pro = gives("pro");
    const born = Number(one("SELECT created FROM players WHERE id = ?", player)?.created ?? 0);
    const trial = TRIAL_DAYS > 0 && now() < born + TRIAL_DAYS * DAY;
    return { pro: pro.length > 0 || trial, looks: gives("looks").length > 0, until: pro.some((r) => r.until === null) ? null : Math.max(0, ...pro.map((r) => Number(r.until))) || (trial ? born + TRIAL_DAYS * DAY : null), grace: pro.length > 0 && pro.every((r) => r.state === "grace") };
  };
  const settle = (player: string) => run("UPDATE players SET plan = ? WHERE id = ?", rights(player).pro ? "pro" : "free", player);
  const grant = (player: string, item: string, source: string, ref: string, until: number | null, state = "active") => {
    run("INSERT INTO entitlements VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (player, ref) DO UPDATE SET state = excluded.state, until = excluded.until", player, item, source, ref, state, until, now());
    settle(player);
    log("sales", `${state} ${item}`, `${player} ${source}`);
  };
  const end = (ref: string, state: "ended" | "refunded", player: string | null = null) => {
    // A code or a club is one reference for many people.
    const e = one("SELECT player, item FROM entitlements WHERE ref = ? AND player = COALESCE(?, player)", ref, player);
    if (!e) return;
    run("UPDATE entitlements SET state = ? WHERE ref = ? AND player = ?", state, ref, e.player);
    settle(String(e.player));
    log("sales", `${state} ${e.item}`, String(e.player));
    tell(String(e.player), state, String(e.item));
  };
  const after = (item: Item) => (item.months === null ? null : now() + Math.round(item.months * 30.44) * DAY);
  const receipt = (player: string, item: Item, mode: string, ref: string, link: string | null) => {
    const id = `T-${word(10)}`;
    const country = one("SELECT country FROM players WHERE id = ?", player)?.country as string | null;
    run("INSERT INTO receipts (id, player, item, cents, currency, mode, refunded, at, tax, link, ref) VALUES (?, ?, ?, ?, 'EUR', ?, NULL, ?, ?, ?, ?)", id, player, item.id, item.cents, mode, now(), taxIn(item.cents, country) ?? 0, link, ref);
    return id;
  };
  const buyer = (me: Me | null) => {
    const who = must(me);
    if (who.young) throw new Refused(403, "young");
    if (!open()) throw new Refused(503, "not on sale");
    return who;
  };
  const stripe = async (method: string, path: string, form?: Record<string, string>): Promise<Record<string, unknown>> => {
    const r = await fetch(`${c.stripe!.api}/v1/${path}`, { method, headers: { Authorization: `Bearer ${c.stripe!.key}`, ...(form ? { "Idempotency-Key": form.client_reference_id ?? secret() } : {}) }, body: form ? new URLSearchParams(form) : undefined, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Refused(502, "payment company");
    return (await r.json()) as Record<string, unknown>;
  };
  /** The same thing may be told twice, by the event and by our own question; it opens once. */
  const paid = (session: Record<string, unknown>) => {
    const row = one("SELECT id, player, item, state FROM checkouts WHERE id = ?", str(session.client_reference_id));
    const item = itemById(row?.item);
    if (!row || !item || row.state !== "open") return;
    if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") return;
    if (session.amount_subtotal !== item.cents) return log("sales", "wrong amount", String(row.id));
    const ref = str(session.subscription) || str(session.payment_intent) || String(row.id);
    run("UPDATE checkouts SET state = 'paid' WHERE id = ?", String(row.id));
    receipt(String(row.player), item, "stripe-test", str(session.payment_intent) || ref, null);
    // A word about the subscription may have come first and know the day better.
    if (!one("SELECT 1 AS x FROM entitlements WHERE ref = ?", ref)) grant(String(row.player), item.id, "stripe", ref, after(item));
  };
  const heard = (e: StripeEvent) => {
    const o = e.data.object;
    const meta = (o.metadata ?? {}) as Record<string, string>;
    if (e.type === "checkout.session.completed" || e.type === "checkout.session.async_payment_succeeded") return paid(o);
    if (e.type === "checkout.session.expired") return void run("UPDATE checkouts SET state = 'left' WHERE id = ? AND state = 'open'", str(o.client_reference_id));
    if (e.type === "customer.subscription.created" || e.type === "customer.subscription.updated") {
      if (!meta.player || !itemById(meta.item) || !one("SELECT 1 AS x FROM players WHERE id = ?", meta.player)) return;
      const first = (o.items as { data?: { current_period_end?: number }[] } | undefined)?.data?.[0]?.current_period_end;
      const until = Number(o.current_period_end ?? first) * 1000;
      if (!until) return;
      if (o.status === "active" || o.status === "trialing") return grant(meta.player, meta.item, "stripe", str(o.id), until + DAY);
      if (o.status === "past_due") return grace(meta.player, meta.item, str(o.id));
      if (o.status === "canceled" || o.status === "unpaid") return end(str(o.id), "ended");
      return;
    }
    if (e.type === "customer.subscription.deleted") return end(str(o.id), "ended");
    if (e.type === "charge.refunded" && o.refunded === true) {
      const r = one("SELECT id, player, ref FROM receipts WHERE ref = ? AND refunded IS NULL", str(o.payment_intent));
      if (!r) return;
      run("UPDATE receipts SET refunded = ? WHERE id = ?", now(), String(r.id));
      end(String(r.ref), "refunded");
    }
  };
  const grace = (player: string, item: string, ref: string) => {
    if (one("SELECT 1 AS x FROM entitlements WHERE ref = ? AND state = 'grace'", ref)) return;
    grant(player, item, "stripe", ref, now() + GRACE_DAYS * DAY, "grace");
    tell(player, "grace", String(GRACE_DAYS));
  };

  // The note a game keeps for days without a connection. The key lives in the database, made once.
  const signer = () => {
    const kept = k.flag("sign-key");
    if (kept) return createPrivateKey(kept);
    const made = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey;
    run("INSERT INTO flags VALUES ('sign-key', ?)", made.export({ type: "pkcs8", format: "pem" }) as string);
    return made;
  };

  const seated = (club: string, me: Me, roles = ["owner"]) => {
    if (!roles.includes(String(one("SELECT role FROM members WHERE club = ? AND player = ?", club, me.id)?.role))) throw new Refused(403, "club");
    const l = one("SELECT * FROM licences WHERE club = ?", club);
    if (!l) throw new Refused(404, "licence");
    return l;
  };
  const seat = (club: string, until: number, player: string) => grant(player, "pro-year", "club", `club-${club}`, until);

  const routes: Record<string, Handler> = {
    "GET shop": ({ me }) => ({ open: open(), pretend: c.pretend, items: ITEMS.map((i) => ({ ...i, tax: taxIn(i.cents, (me && (one("SELECT country FROM players WHERE id = ?", me.id)?.country as string | null)) || null) })) }),
    "GET rights": ({ me }) => {
      const id = must(me).id;
      const r = rights(id);
      const note = Buffer.from(JSON.stringify({ player: id, pro: r.pro, looks: r.looks, until: Math.min(now() + OFFLINE_DAYS * DAY, r.until ?? Infinity) })).toString("base64url");
      return { ...r, trial: TRIAL_DAYS > 0, note, mark: sign("sha256", Buffer.from(note), { key: signer(), dsaEncoding: "ieee-p1363" }).toString("base64url"), key: createPublicKey(signer()).export({ format: "jwk" }) };
    },
    "GET receipts": ({ me }) => all("SELECT id, item, cents, tax, currency, mode, refunded, link, at FROM receipts WHERE player = ? ORDER BY at DESC", must(me).id),
    "POST checkout": async ({ me, body }) => {
      const who = buyer(me);
      const item = itemById(body.item);
      if (!item) throw new Refused(400, "item");
      const id = secret(12);
      run("INSERT INTO checkouts VALUES (?, ?, ?, 'open', ?)", id, who.id, item.id, now());
      const bill = { id, item: item.id, cents: item.cents, currency: "EUR", tax: taxIn(item.cents, (one("SELECT country FROM players WHERE id = ?", who.id)?.country as string | null) ?? null) };
      if (!c.stripe) return { ...bill, mode: "pretend" };
      const price = c.stripe.prices[item.id];
      if (!price) throw new Refused(503, "not on sale");
      const about = { player: who.id, item: item.id };
      const s = await stripe("POST", "checkout/sessions", {
        mode: item.months === null ? "payment" : "subscription", "line_items[0][price]": price, "line_items[0][quantity]": "1", client_reference_id: id, success_url: `${c.game}#/pro?paid`, cancel_url: `${c.game}#/pro?left`, ...(who.email ? { customer_email: who.email } : {}),
        ...Object.fromEntries(Object.entries(about).flatMap(([a, v]) => [[`metadata[${a}]`, v], ...(item.months === null ? [] : [[`subscription_data[metadata][${a}]`, v]])])),
      });
      if (s.livemode !== false) throw new Refused(503, "not on sale");
      run("INSERT OR REPLACE INTO answers VALUES (?, 200, ?, ?)", `session ${id}`, str(s.id), now());
      return { ...bill, mode: "stripe-test", url: s.url };
    },
    "POST checkout/confirm": ({ me, body }) => {
      const who = buyer(me);
      if (!c.pretend) throw new Refused(409, "pretend only");
      const row = one("SELECT id, item, state FROM checkouts WHERE id = ? AND player = ?", text(body.id, 5, 40, "checkout"), who.id);
      const item = itemById(row?.item);
      if (!row || !item || row.state !== "open") throw new Refused(409, "checkout");
      return both(() => {
        run("UPDATE checkouts SET state = 'paid' WHERE id = ?", String(row.id));
        grant(who.id, item.id, "pretend", String(row.id), after(item));
        return { receipt: receipt(who.id, item, "pretend", String(row.id), null) };
      });
    },
    "POST checkout/cancel": ({ me, body }) => (run("UPDATE checkouts SET state = 'left' WHERE id = ? AND player = ? AND state = 'open'", text(body.id, 5, 40, "checkout"), must(me).id), { ok: true }),
    /** Asked at every sign-in: a browser closed in the middle of paying is put right here. */
    "POST checkout/settle": async ({ me }) => {
      const id = must(me).id;
      if (c.stripe) {
        for (const r of all("SELECT a.body AS session FROM checkouts o JOIN answers a ON a.key = 'session ' || o.id WHERE o.player = ? AND o.state = 'open'", id)) {
          const s = await stripe("GET", `checkout/sessions/${String(r.session)}`);
          both(() => (s.status === "expired" ? heard({ id: "", type: "checkout.session.expired", livemode: false, data: { object: s } }) : paid(s)));
        }
      }
      return { open: all("SELECT id, item FROM checkouts WHERE player = ? AND state = 'open' AND at > ?", id, now() - DAY), ...rights(id) };
    },
    "POST hook/stripe": ({ req, raw }) => {
      if (!c.stripe) throw new Refused(404, "no such call");
      const e = checkHook(raw, String(req.headers["stripe-signature"] ?? ""), c.stripe.hook, now() / 1000);
      // An event about real money has no business here.
      if (e.livemode) throw new Refused(400, "live");
      both(() => {
        if (run("INSERT OR IGNORE INTO pay_events VALUES (?, ?, ?)", e.id, e.type, now())) heard(e);
      });
      return { ok: true };
    },
    "GET portal": async ({ me }) => {
      const id = must(me).id;
      const sub = one("SELECT ref FROM entitlements WHERE player = ? AND source = 'stripe' ORDER BY at DESC", id);
      if (!c.stripe || !sub) throw new Refused(404, "portal");
      const s = await stripe("GET", `subscriptions/${String(sub.ref)}`);
      return { url: (await stripe("POST", "billing_portal/sessions", { customer: str(s.customer), return_url: `${c.game}#/pro` })).url };
    },
    "POST refund": async ({ me, body }) => {
      const id = must(me).id;
      const r = one("SELECT id, at, refunded, mode, ref FROM receipts WHERE id = ? AND player = ?", text(body.receipt, 3, 20, "receipt"), id);
      if (!r || r.refunded) throw new Refused(404, "receipt");
      if (now() - Number(r.at) > REFUND_DAYS * DAY) throw new Refused(409, "after 14 days");
      if (r.mode === "stripe-test") {
        // The event that follows closes it.
        await stripe("POST", "refunds", { payment_intent: String(r.ref) });
        return { ok: true };
      }
      both(() => {
        run("UPDATE receipts SET refunded = ? WHERE id = ?", now(), String(r.id));
        end(String(r.ref), "refunded");
      });
      return { ok: true };
    },
    "POST promo": ({ me, body, ip }) => {
      const id = must(me).id;
      k.limit(`promo ${ip}`, 10);
      const code = text(body.code, 6, 20, "promo").toUpperCase();
      return both(() => {
        const p = one("SELECT item, days, most, expires, (SELECT COUNT(*) FROM promo_used u WHERE u.code = p.code) AS used FROM promo p WHERE code = ?", code);
        if (!p || Number(p.expires) < now()) throw new Refused(404, "promo");
        if (one("SELECT 1 AS x FROM promo_used WHERE code = ? AND player = ?", code, id) || Number(p.used) >= Number(p.most)) throw new Refused(409, "promo used");
        run("INSERT INTO promo_used VALUES (?, ?, ?)", code, id, now());
        const until = now() + Number(p.days) * DAY;
        grant(id, String(p.item), "code", `code-${code}`, until);
        return { item: p.item, until };
      });
    },

    // Club licences.
    "GET licences/:": ({ me, path }) => {
      const l = seated(path[1], must(me));
      return { ...l, seats: all("SELECT p.name, s.kind, s.at FROM seats s JOIN players p ON p.id = s.player WHERE s.club = ? ORDER BY s.kind DESC, p.name", path[1]), free: all("SELECT p.name FROM members m JOIN players p ON p.id = m.player WHERE m.club = ? AND m.player NOT IN (SELECT player FROM seats WHERE club = ?) ORDER BY p.name", path[1], path[1]).map((r) => r.name) };
    },
    "POST licences/seat": ({ me, body }) => {
      const club = text(body.club, 8, 8, "club");
      const l = seated(club, must(me));
      const kind = body.kind === "teacher" ? "teacher" : "student";
      if (Number(l.until) < now()) throw new Refused(409, "licence over");
      const p = one("SELECT p.id FROM members m JOIN players p ON p.id = m.player WHERE m.club = ? AND p.name = ?", club, text(body.name, 2, 24, "name"));
      if (!p) throw new Refused(404, "player");
      both(() => {
        run("DELETE FROM seats WHERE club = ? AND player = ?", club, p.id);
        if (Number(one("SELECT COUNT(*) AS n FROM seats WHERE club = ? AND kind = ?", club, kind)!.n) >= Number(kind === "teacher" ? l.teachers : l.students)) throw new Refused(409, "no seat");
        run("INSERT INTO seats VALUES (?, ?, ?, ?)", club, p.id, kind, now());
        seat(club, Number(l.until), String(p.id));
      });
      log(`club ${club}`, `seat ${kind}`, String(body.name));
      return { ok: true };
    },
    "POST licences/free": ({ me, body }) => {
      const club = text(body.club, 8, 8, "club");
      seated(club, must(me));
      const p = one("SELECT p.id FROM seats s JOIN players p ON p.id = s.player WHERE s.club = ? AND p.name = ?", club, text(body.name, 2, 24, "name"));
      if (!p) throw new Refused(404, "player");
      run("DELETE FROM seats WHERE club = ? AND player = ?", club, p.id);
      run("DELETE FROM entitlements WHERE player = ? AND ref = ?", p.id, `club-${club}`);
      settle(String(p.id));
      log(`club ${club}`, "seat taken back", String(body.name));
      return { ok: true };
    },
  };
  const licence = (club: string, organisation: string, days: number = CLUB.days) => {
    run("INSERT INTO licences VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (club) DO UPDATE SET organisation = excluded.organisation, until = excluded.until", club, organisation, CLUB.teachers, CLUB.students, now() + days * DAY, CLUB.cents);
    for (const s of all("SELECT player FROM seats WHERE club = ?", club)) seat(club, now() + days * DAY, String(s.player));
  };
  /** Plans that ran out. */
  const sweepPlans = () => {
    for (const e of all("SELECT player, ref, item FROM entitlements WHERE state IN ('active', 'grace') AND until IS NOT NULL AND until < ?", now())) end(String(e.ref), "ended", String(e.player));
  };
  const books = () => ({
    sales: all("SELECT mode, item, COUNT(*) AS n, SUM(cents) AS cents, SUM(CASE WHEN refunded IS NULL THEN 0 ELSE cents END) AS back FROM receipts GROUP BY mode, item") as Row[],
    active: all("SELECT item, source, state, COUNT(*) AS n FROM entitlements GROUP BY item, source, state"),
    unpaidRights: Number(one("SELECT COUNT(*) AS n FROM entitlements e WHERE source IN ('stripe', 'pretend') AND state = 'active' AND NOT EXISTS (SELECT 1 FROM receipts r WHERE r.player = e.player)")!.n),
  });
  const reset = (player: string) => both(() => {
    for (const t of ["entitlements", "receipts", "checkouts", "promo_used"]) run(`DELETE FROM ${t} WHERE player = ?`, player);
    settle(player);
  });
  return { routes, rights, end, licence, sweepPlans, books, reset };
}
export type Pay = ReturnType<typeof makePay>;
