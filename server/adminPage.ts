/** One plain page for the owner. It holds nothing until somebody is in, and writes everything as text, never as markup. */
import { createHash } from "node:crypto";
import { Page } from "./kit";

const script = `
const $ = (id) => document.getElementById(id);
let token = "";
const call = async (method, path, body) => {
  const r = await fetch("/v1/" + path, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: body && JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
  return d;
};
const say = (t) => ($("said").textContent = t);
const safe = (work) => () => work().catch((e) => say("Olmadı: " + e.message));
const when = (t) => new Date(t).toLocaleString("tr");
const table = (title, rows, acts = []) => {
  const box = document.createElement("section");
  box.append(Object.assign(document.createElement("h2"), { textContent: title }));
  if (!rows.length) return box.append("Yok."), box;
  const t = document.createElement("table");
  const keys = Object.keys(rows[0]);
  const head = t.insertRow();
  keys.forEach((k) => head.append(Object.assign(document.createElement("th"), { textContent: k })));
  for (const r of rows) {
    const line = t.insertRow();
    keys.forEach((k) => (line.insertCell().textContent = ["at", "last", "until"].includes(k) && r[k] ? when(r[k]) : typeof r[k] === "object" ? JSON.stringify(r[k]) : r[k]));
    for (const [name, work] of acts) line.insertCell().append(Object.assign(document.createElement("button"), { textContent: name, onclick: safe(async () => { await work(r); await show(); }) }));
  }
  box.append(t);
  return box;
};
const show = async () => {
  const [n, s, q, b, a, p] = await Promise.all([call("GET", "live-numbers"), call("GET", "stats"), call("GET", "admin/review"), call("GET", "admin/sales"), call("GET", "admin/audit"), call("GET", "admin/promo")]);
  $("all").replaceChildren(
    table("Şu an", [n]),
    table("Bekleyen sonuçlar", q.scores, [["Kalsın", (r) => call("POST", "admin/score", { board: r.board, player: r.player, keep: true })], ["Kaldır", (r) => call("POST", "admin/score", { board: r.board, player: r.player })]]),
    table("İtirazlar", q.appeals, [["Haklı", (r) => call("POST", "admin/close", { kind: "appeal", id: r.id, grant: true })], ["Kapat", (r) => call("POST", "admin/close", { kind: "appeal", id: r.id })]]),
    table("Şikâyetler", q.reports, [["Kapat", (r) => call("POST", "admin/close", { kind: "report", id: r.id })]]),
    table("Açık kodlar", p, [["Geri al", (r) => call("POST", "admin/promo-stop", { code: r.code })]]),
    table("Deneme satışları", b.sales), table("Açık haklar", b.active), table("Yol", [s.funnel]), table("Dönenler", [s.retention]), table("Hatalar", s.errors), table("Ekran kartları", s.gpus), table("Yazılanlar", s.feedback), table("Kayıt", a),
  );
  say("Satın alma düğmesi aşağıda. Kapatınca hiçbir satış açılamaz.");
};
$("in").onclick = safe(async () => {
  token = (await call("POST", "admin/login", { word: $("word").value, code: $("code").value })).token;
  $("word").value = $("code").value = "";
  $("door").hidden = true;
  $("more").hidden = false;
  await show();
});
$("again").onclick = safe(show);
$("off").onclick = safe(async () => (await call("POST", "admin/flag", { name: "checkout", value: "off" }), show()));
$("on").onclick = safe(async () => (await call("POST", "admin/flag", { name: "checkout", value: "on" }), show()));
$("plan").onclick = safe(async () => (await call("POST", "admin/month", { id: "month-" + $("month").value, farM: Number($("far").value), windMps: Number($("blow").value) }), say("Ayın görevi kuruldu.")));
$("promo").onclick = safe(async () => say("Kod: " + (await call("POST", "admin/promo", { item: "pro-month", days: 90, most: 1, openDays: 60 })).code));
`;
const html = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Zero Book yönetim</title>
<style>body{font:15px/1.45 system-ui;margin:24px;max-width:1200px}table{border-collapse:collapse}td,th{border-bottom:1px solid #999;padding:5px 10px;text-align:left;vertical-align:top;overflow-wrap:anywhere}section{overflow-x:auto;margin-top:28px}input,button{font:inherit;padding:6px 10px}</style>
<h1>Zero Book yönetim</h1><p id="said" role="status"></p>
<div id="door"><label>Parola <input id="word" type="password" autocomplete="off"></label> <label>Altı hane <input id="code" inputmode="numeric" autocomplete="one-time-code" size="6"></label> <button id="in">Gir</button></div>
<div id="more" hidden><button id="again">Yenile</button> <button id="off">Satışı kapat</button> <button id="on">Satışı aç</button> <label>Ay <input id="month" type="month"></label> <label>Uzak mesafe <select id="far"><option>200<option>300<option>400</select></label> <label>Rüzgâr m/s <input id="blow" type="number" min="0" max="6" step="0.5" value="1"></label> <button id="plan">Ayın görevini kur</button> <button id="promo">Tek kişilik 90 günlük kod</button></div>
<main id="all"></main><script>${script}</script></html>`;
export const adminPage = new Page(200, {
  "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": `default-src 'none'; script-src 'sha256-${createHash("sha256").update(script).digest("base64")}'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`,
}, html);
