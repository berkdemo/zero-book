/** Accounts, ways to sign in, saves, friends, clubs and classes. */
import { createHash, createPrivateKey, createPublicKey, randomInt, sign, verify, type JsonWebKey } from "node:crypto";
import type { Config } from "./config";
import { DAY, handleOf, hash, Page, Refused, same, secret, word, type Handler, type Kit, type Me } from "./kit";

/** Unused for this long, a sign-in ends by itself. */
export const SESSION_DAYS = 90;
/** An account with no way back in that nobody has opened for this long is cleared away. */
export const GUEST_DAYS = 400;
export const KEPT_SAVES = 5;

interface Provider { auth: string; token: string; keys: string; issuer: string[]; form: boolean }
export const PROVIDERS: Record<"google" | "apple", Provider> = {
  google: { auth: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", keys: "https://www.googleapis.com/oauth2/v3/certs", issuer: ["https://accounts.google.com", "accounts.google.com"], form: false },
  apple: { auth: "https://appleid.apple.com/auth/authorize", token: "https://appleid.apple.com/auth/token", keys: "https://appleid.apple.com/auth/keys", issuer: ["https://appleid.apple.com"], form: true },
};

const part = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");
/** Apple wants its "secret" signed anew by the developer's key. */
function appleSecret(a: NonNullable<Config["apple"]>, nowS: number): string {
  const text = `${part({ alg: "ES256", kid: a.keyId })}.${part({ iss: a.team, iat: nowS, exp: nowS + 600, aud: "https://appleid.apple.com", sub: a.id })}`;
  return `${text}.${sign("sha256", Buffer.from(text), { key: createPrivateKey(a.key), dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

interface Claims { iss: string; aud: string; sub: string; exp: number; nonce?: string; email?: string; email_verified?: boolean | string }
export function readIdToken(idToken: string, keys: (JsonWebKey & { kid?: string })[], want: { issuer: string[]; aud: string; nonce: string; nowS: number }): Claims {
  const [head, body, mark] = idToken.split(".");
  const { alg, kid } = JSON.parse(Buffer.from(head, "base64url").toString()) as { alg: string; kid: string };
  const jwk = keys.find((k) => k.kid === kid);
  if (!jwk || alg !== "RS256" || !verify("sha256", Buffer.from(`${head}.${body}`), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(mark ?? "", "base64url"))) throw new Refused(400, "provider");
  const c = JSON.parse(Buffer.from(body, "base64url").toString()) as Claims;
  if (!want.issuer.includes(c.iss) || c.aud !== want.aud || c.exp < want.nowS || c.nonce !== want.nonce || !c.sub) throw new Refused(400, "provider");
  return c;
}

export function peopleRoutes(k: Kit, c: Config, mail: (email: string, code: string) => void, providers = PROVIDERS): Record<string, Handler> {
  const { one, all, run, both, limit, text, must, now, tell, log } = k;
  const mailOf = (v: unknown) => {
    const s = text(v, 5, 200, "email").toLowerCase();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s)) throw new Refused(400, "email");
    return s;
  };
  const token = (player: string) => {
    const t = secret();
    run("INSERT INTO tokens (hash, player, created, used) VALUES (?, ?, ?, ?)", hash(t), player, now(), now());
    return t;
  };
  const freeName = (given: string, me = ""): { name: string; handle: string } => {
    const handle = handleOf(given);
    if (handle.length < 2) throw new Refused(400, "name");
    if (one("SELECT 1 AS x FROM players WHERE handle = ? AND id != ?", handle, me)) throw new Refused(409, "name taken");
    return { name: given, handle };
  };
  const addPlayer = (name: string, email: string | null): string => {
    const id = word(12);
    let given = name;
    // Somebody who came through Google did not choose a name yet, so a number makes it their own.
    for (let i = 0; one("SELECT 1 AS x FROM players WHERE handle = ?", handleOf(given)); i++) {
      if (i > 20) throw new Refused(409, "name taken");
      given = `${name.slice(0, 18)} ${randomInt(1000, 99999)}`;
    }
    run("INSERT INTO players (id, name, handle, email, created, seen) VALUES (?, ?, ?, ?, ?, ?)", id, given, handleOf(given), email, now(), now());
    return id;
  };
  const ways = (id: string) => [...(one("SELECT 1 AS x FROM players WHERE id = ? AND email IS NOT NULL", id) ? ["email"] : []), ...all("SELECT provider FROM identities WHERE player = ?", id).map((r) => String(r.provider))];
  const othersOut = (me: Me) => run("DELETE FROM tokens WHERE player = ? AND hash != ?", me.id, hash(me.token));
  const role = (club: string, player: string) => one("SELECT role FROM members WHERE club = ? AND player = ?", club, player)?.role as string | undefined;
  const mayRun = (club: string, me: Me, roles: string[]) => {
    if (!roles.includes(role(club, me.id) ?? "")) throw new Refused(403, "club");
  };
  const between = (a: string, b: string) => one("SELECT asker, state FROM friends WHERE (asker = ? AND other = ?) OR (asker = ? AND other = ?)", a, b, b, a);
  const byName = (v: unknown) => {
    const p = one("SELECT id, name FROM players WHERE handle = ?", handleOf(text(v, 2, 24, "name")));
    if (!p) throw new Refused(404, "player");
    return { id: String(p.id), name: String(p.name) };
  };

  return {
    "POST accounts": ({ body, ip }) => {
      limit(`new ${ip}`, 5);
      const { name } = freeName(text(body.name, 2, 24, "name"));
      const id = addPlayer(name, null);
      return { id, token: token(id) };
    },
    "GET me": ({ me }) => {
      const id = must(me).id;
      const p = one("SELECT id, name, plan, email, avatar, country, open_profile, young FROM players WHERE id = ?", id)!;
      return { ...p, ways: ways(id), providers: [...(c.google ? ["google"] : []), ...(c.apple ? ["apple"] : [])], notices: all("SELECT id, kind, detail, at FROM notices WHERE player = ? AND read = 0 ORDER BY id", id) };
    },
    "PATCH me": ({ me, body }) => {
      const id = must(me).id;
      if (body.name !== undefined) {
        const n = freeName(text(body.name, 2, 24, "name"), id);
        run("UPDATE players SET name = ?, handle = ? WHERE id = ?", n.name, n.handle, id);
      }
      if (body.avatar !== undefined) {
        if (!Number.isInteger(body.avatar) || Number(body.avatar) < 0 || Number(body.avatar) > 11) throw new Refused(400, "avatar");
        run("UPDATE players SET avatar = ? WHERE id = ?", Number(body.avatar), id);
      }
      if (body.country !== undefined) {
        if (body.country !== null && !/^[A-Z]{2}$/.test(String(body.country))) throw new Refused(400, "country");
        run("UPDATE players SET country = ? WHERE id = ?", body.country === null ? null : String(body.country), id);
      }
      // A younger player's profile stays closed, and no written chat reaches or leaves them.
      if (typeof body.young === "boolean") run("UPDATE players SET young = ?, open_profile = CASE WHEN ? THEN 0 ELSE open_profile END WHERE id = ?", body.young ? 1 : 0, body.young ? 1 : 0, id);
      if (typeof body.open === "boolean") run("UPDATE players SET open_profile = CASE WHEN young = 1 THEN 0 ELSE ? END WHERE id = ?", body.open ? 1 : 0, id);
      return { ok: true };
    },
    "POST notices/read": ({ me }) => (run("UPDATE notices SET read = 1 WHERE player = ?", must(me).id), { ok: true }),
    "GET players/:": ({ me, path }) => {
      const p = byName(decodeURIComponent(path[1]));
      const full = one("SELECT name, avatar, country, open_profile, created FROM players WHERE id = ?", p.id)!;
      const near = me && (me.id === p.id || between(me.id, p.id)?.state === "friends");
      if (!full.open_profile && !near) return { name: full.name, closed: true };
      return { name: full.name, avatar: full.avatar, country: full.country, since: full.created, best: all("SELECT board, score, spread FROM scores WHERE player = ? AND review = 0 ORDER BY at DESC LIMIT 10", p.id) };
    },
    "GET me/export": ({ me }) => {
      const id = must(me).id;
      const mine = (table: string, cols = "*", col = "player") => all(`SELECT ${cols} FROM ${table} WHERE ${col} = ?`, id);
      return {
        player: one("SELECT id, name, email, plan, avatar, country, open_profile, young, created FROM players WHERE id = ?", id),
        signIn: mine("identities", "provider, at"), sessions: mine("tokens", "created, used"), save: one("SELECT rev, body, at FROM saves WHERE player = ?", id) ?? null, olderSaves: mine("old_saves", "rev, body, at"),
        scores: mine("scores", "board, score, spread, shots, assist, review, at"), matches: all("SELECT m.id, m.settings, m.at, p.place, p.score FROM match_players p JOIN matches m ON m.id = p.match WHERE p.player = ?", id),
        friends: all("SELECT p.name, f.state FROM friends f JOIN players p ON p.id = CASE WHEN f.asker = ? THEN f.other ELSE f.asker END WHERE f.asker = ? OR f.other = ?", id, id, id),
        clubs: mine("members", "club, role"), classes: mine("students", "class, at"), teaches: mine("classes", "id, name", "teacher"), events: mine("events", "name, detail, at"), feedback: mine("feedback", "words, at"),
        receipts: mine("receipts", "id, item, cents, tax, currency, refunded, at"), entitlements: mine("entitlements", "item, source, state, until, at"), promo: mine("promo_used", "code, at"), notices: mine("notices", "kind, detail, at"), appeals: mine("appeals", "board, words, state, at"),
        reportsSent: mine("reports", "why, at", "by_player"),
      };
    },
    "DELETE me": ({ me }) => {
      const id = must(me).id;
      both(() => {
        // What others shot with this player stays on their boards, without the name.
        for (const m of all("SELECT m.id, m.seats, p.pid FROM match_players p JOIN matches m ON m.id = p.match WHERE p.player = ?", id)) {
          const seats = (JSON.parse(String(m.seats)) as { pid: number; name: string }[]).map((s) => (s.pid === m.pid ? { ...s, name: "—" } : s));
          run("UPDATE matches SET seats = ? WHERE id = ?", JSON.stringify(seats), String(m.id));
        }
        run("DELETE FROM feedback WHERE player = ?", id);
        run("UPDATE reports SET by_player = NULL WHERE by_player = ?", id);
        run("UPDATE reports SET about = '—' WHERE about = ?", id);
        run("DELETE FROM waitlist WHERE email = (SELECT email FROM players WHERE id = ?)", id);
        run("DELETE FROM codes WHERE email = (SELECT email FROM players WHERE id = ?)", id);
        run("DELETE FROM sign_ins WHERE player = ?", id);
        run("DELETE FROM players WHERE id = ?", id);
      });
      return { ok: true };
    },

    // Signing in.
    "POST login/start": ({ body, ip }) => {
      const email = mailOf(body.email);
      limit(`mail ${ip}`, 5);
      limit(`mail ${email}`, 2);
      const code = String(randomInt(1e6)).padStart(6, "0");
      run("INSERT INTO codes VALUES (?, ?, ?, 0) ON CONFLICT (email) DO UPDATE SET hash = excluded.hash, expires = excluded.expires, tries = 0", email, hash(code), now() + 600000);
      mail(email, code);
      return { ok: true };
    },
    "POST login/finish": ({ body, me, ip }) => {
      limit(`code ${ip}`, 30);
      const email = mailOf(body.email);
      const c = one("SELECT hash, expires, tries FROM codes WHERE email = ?", email);
      run("UPDATE codes SET tries = tries + 1 WHERE email = ?", email);
      if (!c || Number(c.expires) < now() || Number(c.tries) >= 5 || c.hash !== hash(String(body.code))) throw new Refused(400, "code");
      run("DELETE FROM codes WHERE email = ?", email);
      const known = one("SELECT id FROM players WHERE email = ?", email);
      if (known) return { id: known.id, token: token(String(known.id)) };
      if (!me) {
        const id = addPlayer("Atıcı", email);
        return { id, token: token(id) };
      }
      run("UPDATE players SET email = ? WHERE id = ?", email, me.id);
      // A new way in: every other device has to show itself again.
      othersOut(me);
      return { id: me.id, token: me.token };
    },
    "POST logout": ({ me }) => (run("DELETE FROM tokens WHERE hash = ?", hash(must(me).token)), { ok: true }),
    "POST logout/all": ({ me }) => (run("DELETE FROM tokens WHERE player = ?", must(me).id), { ok: true }),
    "POST auth/begin": ({ body, me, ip }) => {
      limit(`auth ${ip}`, 10);
      const name = body.provider as "google" | "apple";
      const own = name === "google" ? c.google : name === "apple" ? c.apple : null;
      if (!own) throw new Refused(503, "not set up");
      const [state, verifier, nonce] = [secret(), secret(48), secret()];
      run("INSERT INTO sign_ins VALUES (?, ?, ?, ?, ?, ?)", hash(state), name, verifier, nonce, me?.id ?? null, now() + 600000);
      const q = new URLSearchParams({ client_id: own.id, redirect_uri: `${c.self}/v1/auth/${name}`, response_type: "code", scope: name === "apple" ? "email" : "openid email", state, nonce });
      if (providers[name].form) q.set("response_mode", "form_post");
      else {
        q.set("code_challenge", createHash("sha256").update(verifier).digest("base64url"));
        q.set("code_challenge_method", "S256");
      }
      return { url: `${providers[name].auth}?${q}` };
    },
    "GET auth/:": ({ path, query }) => back(path[1], query),
    "POST auth/:": ({ path, raw }) => back(path[1], new URLSearchParams(raw)),
    "POST auth/finish": ({ body, ip }) => {
      limit(`auth ${ip}`, 10);
      const h = one("SELECT player, expires FROM handoffs WHERE hash = ?", hash(text(body.code, 20, 60, "code")));
      run("DELETE FROM handoffs WHERE hash = ?", hash(String(body.code)));
      if (!h || Number(h.expires) < now()) throw new Refused(400, "code");
      return { id: h.player, token: token(String(h.player)) };
    },
    "DELETE ways/:": ({ me, path }) => {
      const who = must(me);
      const have = ways(who.id);
      if (!have.includes(path[1])) throw new Refused(404, "way");
      if (have.length < 2) throw new Refused(409, "last way");
      if (path[1] === "email") run("UPDATE players SET email = NULL WHERE id = ?", who.id);
      else run("DELETE FROM identities WHERE player = ? AND provider = ?", who.id, path[1]);
      othersOut(who);
      return { ok: true };
    },

    // Saves.
    "GET save": ({ me }) => one("SELECT rev, body, at FROM saves WHERE player = ?", must(me).id) ?? { rev: 0, body: null },
    "PUT save": ({ me, body }) => {
      const id = must(me).id;
      limit(`save ${id}`, 20);
      const old = one("SELECT rev, body, at FROM saves WHERE player = ?", id);
      const kept = Number(old?.rev ?? 0);
      // Two devices: the later one must first look at what the other wrote.
      if (body.rev !== kept) throw new Refused(409, "newer save");
      const save = JSON.stringify(body.save);
      if (!save?.startsWith("{")) throw new Refused(400, "save");
      if (save.length > 500_000) throw new Refused(413, "save too big");
      both(() => {
        if (old) run("INSERT OR REPLACE INTO old_saves VALUES (?, ?, ?, ?)", id, old.rev, old.body, old.at);
        run("DELETE FROM old_saves WHERE player = ? AND rev <= ?", id, kept - KEPT_SAVES);
        run("INSERT INTO saves VALUES (?, ?, ?, ?) ON CONFLICT (player) DO UPDATE SET rev = excluded.rev, body = excluded.body, at = excluded.at", id, kept + 1, save, now());
      });
      return { rev: kept + 1 };
    },
    "GET saves": ({ me }) => all("SELECT rev, at, LENGTH(body) AS size FROM old_saves WHERE player = ? ORDER BY rev DESC", must(me).id),
    "GET saves/:": ({ me, path }) => {
      const s = one("SELECT rev, body, at FROM old_saves WHERE player = ? AND rev = ?", must(me).id, Number(path[1]) || 0);
      if (!s) throw new Refused(404, "save");
      return s;
    },

    // Friends.
    "GET friends": ({ me }) => {
      const id = must(me).id;
      return all("SELECT p.name, p.avatar, f.state, f.asker = ? AS mine FROM friends f JOIN players p ON p.id = CASE WHEN f.asker = ? THEN f.other ELSE f.asker END WHERE (f.asker = ? OR f.other = ?) AND NOT (f.state = 'blocked' AND f.asker != ?) ORDER BY f.state, p.name", id, id, id, id, id);
    },
    "POST friends": ({ me, body, ip }) => {
      const id = must(me).id;
      limit(`friend ${ip}`, 20);
      const p = byName(body.name);
      if (p.id === id) throw new Refused(400, "player");
      const f = between(id, p.id);
      // Somebody who blocked you looks like somebody who has not answered.
      if (f?.state === "blocked") return { state: "asked" };
      if (f?.state === "friends") return { state: "friends" };
      if (f && f.asker === p.id) {
        run("UPDATE friends SET state = 'friends' WHERE asker = ? AND other = ?", p.id, id);
        return { state: "friends" };
      }
      if (!f) run("INSERT INTO friends VALUES (?, ?, 'asked', ?)", id, p.id, now());
      return { state: "asked" };
    },
    "POST friends/remove": ({ me, body }) => {
      const [id, p] = [must(me).id, byName(body.name)];
      run("DELETE FROM friends WHERE ((asker = ? AND other = ?) OR (asker = ? AND other = ?)) AND NOT (state = 'blocked' AND asker != ?)", id, p.id, p.id, id, id);
      return { ok: true };
    },
    "POST friends/block": ({ me, body }) => {
      const [id, p] = [must(me).id, byName(body.name)];
      if (p.id === id) throw new Refused(400, "player");
      if (between(id, p.id)?.state === "blocked" && between(id, p.id)?.asker !== id) return { ok: true };
      run("DELETE FROM friends WHERE (asker = ? AND other = ?) OR (asker = ? AND other = ?)", id, p.id, p.id, id);
      run("INSERT INTO friends VALUES (?, ?, 'blocked', ?)", id, p.id, now());
      return { ok: true };
    },

    // Clubs.
    "GET clubs": ({ me }) => all("SELECT c.id, c.name, m.role, (SELECT COUNT(*) FROM members WHERE club = c.id) AS members FROM clubs c JOIN members m ON m.club = c.id WHERE m.player = ?", must(me).id),
    "POST clubs": ({ me, body, ip }) => {
      limit(`club ${ip}`, 5);
      const id = word();
      const who = must(me);
      run("INSERT INTO clubs VALUES (?, ?, ?)", id, text(body.name, 2, 40, "name"), who.id);
      run("INSERT INTO members VALUES (?, ?, 'owner')", id, who.id);
      return { id };
    },
    "POST clubs/join": ({ me, body }) => {
      const id = text(body.id, 8, 8, "club").toUpperCase();
      if (!one("SELECT 1 AS x FROM clubs WHERE id = ?", id)) throw new Refused(404, "club");
      run("INSERT OR IGNORE INTO members VALUES (?, ?, 'member')", id, must(me).id);
      return { id };
    },
    "GET clubs/:": ({ me, path }) => {
      const who = must(me);
      mayRun(path[1], who, ["owner", "moderator", "member"]);
      const month = new Date(now()).toISOString().slice(0, 7);
      const done = all("SELECT v.body FROM members m JOIN saves v ON v.player = m.player WHERE m.club = ?", path[1]).reduce((n, v) => n + groupsIn(String(v.body), month), 0);
      const goal = k.flag(`goal ${path[1]}`);
      return { goal: goal ? { groups: Number(goal), done } : null, members: all("SELECT p.name, m.role FROM members m JOIN players p ON p.id = m.player WHERE m.club = ? ORDER BY m.role DESC, p.name", path[1]), log: role(path[1], who.id) === "member" ? [] : all("SELECT what, about, at FROM audit WHERE who = ? ORDER BY id DESC LIMIT 50", `club ${path[1]}`) };
    },
    /** A number of finished groups for the month that the whole club shoots together. Nobody sees who shot how many. */
    "POST clubs/goal": ({ me, body }) => {
      const club = text(body.club, 8, 8, "club");
      mayRun(club, must(me), ["owner", "moderator"]);
      if (!Number.isInteger(body.groups) || Number(body.groups) < 1 || Number(body.groups) > 100000) throw new Refused(400, "groups");
      run("INSERT INTO flags VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value", `goal ${club}`, String(body.groups));
      return { ok: true };
    },
    "POST clubs/role": ({ me, body }) => {
      const club = text(body.club, 8, 8, "club");
      const who = must(me);
      mayRun(club, who, ["owner"]);
      const p = byName(body.name);
      if (body.role !== "moderator" && body.role !== "member") throw new Refused(400, "role");
      if (p.id === who.id || !role(club, p.id)) throw new Refused(404, "player");
      run("UPDATE members SET role = ? WHERE club = ? AND player = ?", body.role, club, p.id);
      log(`club ${club}`, `${who.name}: ${body.role}`, p.name);
      return { ok: true };
    },
    "POST clubs/remove": ({ me, body }) => {
      const club = text(body.club, 8, 8, "club");
      const who = must(me);
      const p = body.name === undefined ? { id: who.id, name: who.name } : byName(body.name);
      const its = role(club, p.id);
      if (!its) throw new Refused(404, "player");
      if (its === "owner") throw new Refused(409, "owner");
      // Anybody may go. Only the owner sends a moderator away.
      if (p.id !== who.id) mayRun(club, who, its === "moderator" ? ["owner"] : ["owner", "moderator"]);
      run("DELETE FROM members WHERE club = ? AND player = ?", club, p.id);
      log(`club ${club}`, `${who.name}: remove`, p.name);
      return { ok: true };
    },

    // Classes: a teacher sees a student only while the student wants it.
    "POST classes": ({ me, body, ip }) => {
      limit(`club ${ip}`, 5);
      const id = word();
      run("INSERT INTO classes VALUES (?, ?, ?)", id, text(body.name, 2, 40, "name"), must(me).id);
      return { id };
    },
    "GET classes": ({ me }) => {
      const id = must(me).id;
      return { teach: all("SELECT id, name, (SELECT COUNT(*) FROM students WHERE class = c.id) AS students FROM classes c WHERE teacher = ?", id), learn: all("SELECT c.id, c.name, p.name AS teacher FROM students s JOIN classes c ON c.id = s.class JOIN players p ON p.id = c.teacher WHERE s.player = ?", id) };
    },
    "POST classes/join": ({ me, body }) => {
      const id = text(body.id, 8, 8, "class").toUpperCase();
      if (!one("SELECT 1 AS x FROM classes WHERE id = ?", id)) throw new Refused(404, "class");
      run("INSERT OR IGNORE INTO students VALUES (?, ?, ?)", id, must(me).id, now());
      return { id };
    },
    "POST classes/leave": ({ me, body }) => (run("DELETE FROM students WHERE class = ? AND player = ?", text(body.id, 8, 8, "class"), must(me).id), { ok: true }),
    "GET classes/:": ({ me, path, query }) => {
      const t = one("SELECT teacher, name FROM classes WHERE id = ?", path[1]);
      if (!t || t.teacher !== must(me).id) throw new Refused(403, "class");
      // For showing on a wall: numbers instead of names.
      const bare = query.get("demo") === "1";
      const rows = all("SELECT p.name, v.body FROM students s JOIN players p ON p.id = s.player LEFT JOIN saves v ON v.player = p.id WHERE s.class = ? ORDER BY s.at", path[1]);
      return { name: bare ? "—" : t.name, students: rows.map((r, i) => ({ name: bare ? String(i + 1) : r.name, ...progressOf(r.body === null ? null : String(r.body)) })) };
    },
  };

  async function back(name: string, q: URLSearchParams): Promise<Page> {
    const kept = one("SELECT provider, verifier, nonce, player, expires FROM sign_ins WHERE state = ?", hash(q.get("state") ?? ""));
    run("DELETE FROM sign_ins WHERE state = ?", hash(q.get("state") ?? ""));
    const home = (how: string) => new Page(302, { Location: `${c.game}?${how}#/account`, "Cache-Control": "no-store" });
    if (!kept || kept.provider !== name || Number(kept.expires) < now() || !q.get("code")) return home("signin=failed");
    const own = name === "google" ? c.google! : c.apple!;
    const p = providers[name as "google" | "apple"];
    try {
      const r = await fetch(p.token, {
        method: "POST", signal: AbortSignal.timeout(10000),
        body: new URLSearchParams({ grant_type: "authorization_code", code: q.get("code")!, redirect_uri: `${c.self}/v1/auth/${name}`, client_id: own.id, client_secret: name === "apple" ? appleSecret(c.apple!, Math.floor(now() / 1000)) : c.google!.secret, ...(p.form ? {} : { code_verifier: String(kept.verifier) }) }),
      });
      if (!r.ok) return home("signin=failed");
      const { id_token } = (await r.json()) as { id_token: string };
      const { keys } = (await (await fetch(p.keys, { signal: AbortSignal.timeout(10000) })).json()) as { keys: JsonWebKey[] };
      const got = readIdToken(id_token, keys, { issuer: p.issuer, aud: own.id, nonce: String(kept.nonce), nowS: now() / 1000 });
      // Apple may hand out a relay address. It is an address like any other.
      const email = got.email && String(got.email_verified) === "true" ? got.email.toLowerCase() : null;
      const player = both(() => {
        const known = one("SELECT player FROM identities WHERE provider = ? AND subject = ?", name, got.sub)?.player;
        if (known && kept.player && known !== kept.player) return null;
        const byMail = email ? one("SELECT id FROM players WHERE email = ?", email)?.id : undefined;
        const id = String(known ?? kept.player ?? byMail ?? addPlayer("Atıcı", email));
        if (!known) {
          run("INSERT INTO identities VALUES (?, ?, ?, ?)", name, got.sub, id, now());
          if (kept.player) run("DELETE FROM tokens WHERE player = ?", id);
          tell(id, "way", name);
        }
        return id;
      });
      if (!player) return home("signin=taken");
      const code = secret();
      run("INSERT INTO handoffs VALUES (?, ?, ?)", hash(code), player, now() + 120000);
      return home(`handoff=${code}`);
    } catch (e) {
      if (!(e instanceof Refused)) console.error(e);
      return home("signin=failed");
    }
  }
}

/** What a teacher gets to see out of a save: lessons and groups, nothing else. */
export function progressOf(body: string | null): { lessons: number; groups: number; best: number | null; last: string | null } {
  try {
    const s = JSON.parse(body ?? "{}") as { lessonsDone?: unknown[]; growth?: { groups?: { spreadMoa?: number; date?: string }[] } };
    const groups = Array.isArray(s.growth?.groups) ? s.growth!.groups! : [];
    const sizes = groups.map((g) => Number(g?.spreadMoa)).filter((n) => n > 0);
    return { lessons: Array.isArray(s.lessonsDone) ? s.lessonsDone.length : 0, groups: groups.length, best: sizes.length ? Math.min(...sizes) : null, last: typeof groups.at(-1)?.date === "string" ? groups.at(-1)!.date!.slice(0, 10) : null };
  } catch {
    return { lessons: 0, groups: 0, best: null, last: null };
  }
}

function groupsIn(body: string, month: string): number {
  try {
    const list = (JSON.parse(body) as { growth?: { groups?: { date?: string }[] } }).growth?.groups;
    // One person cannot carry the month alone with an invented save.
    return Array.isArray(list) ? Math.min(500, list.filter((g) => String(g?.date).startsWith(month)).length) : 0;
  } catch {
    return 0;
  }
}

/** Every hour: what has run out goes. */
export function sweep(k: Kit): Record<string, number> {
  const t = k.now();
  return {
    tokens: k.run("DELETE FROM tokens WHERE MAX(used, created) < ?", t - SESSION_DAYS * DAY),
    codes: k.run("DELETE FROM codes WHERE expires < ?", t),
    signIns: k.run("DELETE FROM sign_ins WHERE expires < ?", t) + k.run("DELETE FROM handoffs WHERE expires < ?", t),
    answers: k.run("DELETE FROM answers WHERE at < ?", t - DAY),
    guests: k.run("DELETE FROM players WHERE email IS NULL AND MAX(seen, created) < ? AND id NOT IN (SELECT player FROM identities) AND id NOT IN (SELECT player FROM entitlements)", t - GUEST_DAYS * DAY),
    errors: k.run("DELETE FROM errors WHERE at < ?", t - 90 * DAY),
    frames: k.run("DELETE FROM frames WHERE at < ?", t - 180 * DAY),
    events: k.run("DELETE FROM events WHERE at < ?", t - 400 * DAY),
    notices: k.run("DELETE FROM notices WHERE read = 1 AND at < ?", t - 60 * DAY),
  };
}
export { same };
