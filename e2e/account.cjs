// Two players against a real test server: accounts, a duel, the day's table, cloud save, a pretend sale.
// Starts its own API on port 8798; the game comes from the dev server.
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");
const kids = [
  spawn("node", ["server/dist/main.js"], { env: { ...process.env, ZB_DB: ":memory:", PORT: "8798", ZB_MODE: "test", ZB_ORIGINS: "http://127.0.0.1:4173" }, stdio: "ignore" }),
];
let failed = 0;
const check = (name, ok, seen = "") => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` · ${JSON.stringify(seen)}`}`); };
const end = (code) => { kids.forEach((k) => k.kill()); process.exit(code); };
(async () => {
  for (let i = 0; i < 80 && !(await fetch("http://127.0.0.1:8798/v1/health").catch(() => null)); i++) await new Promise((ok) => setTimeout(ok, 250));
  const browser = await chromium.launch();
  const player = async (name) => {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    page.setDefaultTimeout(8000);
    page.on("pageerror", (e) => check(`page error: ${e.message}`, false));
    await page.addInitScript(() => localStorage.getItem("zerobook.v2") || localStorage.setItem("zerobook.v2", JSON.stringify({ version: 2, profile: {}, language: "tr", tutorialDone: true, laneTargets: {} })));
    await page.goto("http://127.0.0.1:4173/?api=http://127.0.0.1:8798#/account");
    await page.getByLabel("Görünen ad").fill(name);
    await page.getByRole("button", { name: "Aç", exact: true }).click();
    await page.getByText("Haftanın ligi").waitFor();
    return page;
  };
  const [a, b] = [await player("Ayşe"), await player("Can")];
  globalThis.shown = a;
  await a.getByRole("button", { name: "Yeni düello" }).click();
  await a.getByRole("button", { name: "Düelloya gir" }).waitFor();
  const code = await a.getByLabel("Düello kodu").inputValue();
  // Shots go straight to the server here; shooting itself is covered by the stage check.
  const send = (page, board, x) => page.evaluate(async ([board, x]) => {
    const { token } = JSON.parse(localStorage.getItem("zerobook.account"));
    return (await fetch("http://127.0.0.1:8798/v1/scores", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ board, shots: [0, 1, 2, 3, 4].map((i) => ({ xM: x + i * 0.004, yM: 0, atS: 2 + i * 3 })) }) })).status;
  }, [board, x]);
  check("both shots of the duel are taken", (await send(a, code, 0)) === 200 && (await send(b, code, 0.05)) === 200);
  await send(a, code.slice(14), 0);
  await b.getByLabel("Düello kodu").fill(code);
  await b.getByRole("button", { name: "Bak" }).click();
  await b.locator(".board li", { hasText: "Ayşe" }).first().waitFor();
  check("the duel shows both", true);
  await a.reload();
  await a.locator(".board li", { hasText: "puan" }).waitFor();
  check("the league counts the day", true);
  if (process.env.OUT) await a.screenshot({ path: `${process.env.OUT}/account.png`, fullPage: true });
  await a.getByRole("button", { name: "Bu cihazı yükle" }).click();
  await a.getByText("Yüklendi.").waitFor();
  await a.evaluate(() => { const s = JSON.parse(localStorage.getItem("zerobook.v2")); s.roundsFired = 77; localStorage.setItem("zerobook.v2", JSON.stringify(s)); });
  await a.getByRole("button", { name: "Sunucudakini indir" }).click();
  await a.waitForFunction(() => (JSON.parse(localStorage.getItem("zerobook.v2")).roundsFired ?? 0) !== 77);
  check("the cloud save comes back", true);
  // Another device writes first: this one must ask, not write over it.
  await a.getByText("Haftanın ligi").waitFor();
  await a.evaluate(async () => {
    const { token, rev } = JSON.parse(localStorage.getItem("zerobook.account"));
    await fetch("http://127.0.0.1:8798/v1/save", { method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ rev, save: { other: 1 } }) });
  });
  await a.getByRole("button", { name: "Bu cihazı yükle" }).click();
  await a.getByRole("button", { name: "Bu cihazdaki kalsın" }).click();
  await a.getByText("Yüklendi. Ötekinin yerine").waitFor();
  await a.getByRole("button", { name: "Eski kayıtlar" }).click();
  check("two devices: the player chooses, and the other save is kept", (await a.getByRole("button", { name: "Geri getir" }).first().waitFor(), (await a.getByRole("button", { name: "Geri getir" }).count()) >= 2));
  // Friends, a club, a class.
  await a.getByLabel("Arkadaşının adı").fill("Can");
  await a.getByRole("button", { name: "İste" }).click();
  await a.getByText("cevap bekleniyor").waitFor();
  await b.reload();
  await b.getByRole("button", { name: "Kabul et" }).click();
  await b.locator(".row", { hasText: "Ayşe" }).getByRole("button", { name: "Engelle" }).waitFor();
  await b.getByLabel("Yeni sınıfın adı").fill("Pazar dersi");
  await b.getByRole("button", { name: "Sınıf aç" }).click();
  const room = await b.locator(".card", { hasText: "Sınıflar" }).locator("code").textContent();
  await a.getByLabel("Sınıf kodu").fill(room);
  await a.getByRole("button", { name: "Sınıfa gir" }).click();
  await a.locator(".card", { hasText: "Sınıflar" }).getByText("Pazar dersi").waitFor();
  await b.getByRole("button", { name: "Durumları" }).click();
  check("the teacher sees the student", (await b.locator(".class-table td").first().textContent()) === "Ayşe");
  if (process.env.OUT) await a.screenshot({ path: `${process.env.OUT}/account2.png`, fullPage: true });
  await b.evaluate(() => (location.hash = "#/pro"));
  const month = b.locator("section.card", { hasText: "Pro, aylık" }).getByRole("button", { name: "Al", exact: true });
  await month.click();
  await b.getByRole("button", { name: "Vazgeç" }).click();
  await b.getByText("Hiçbir şey açılmadı").waitFor();
  check("leaving the checkout opens nothing", (await b.getByText("Makbuz yok.").count()) === 1);
  await month.click();
  await b.getByRole("button", { name: "Onayla" }).click();
  await b.getByText("Deneme makbuzu").waitFor();
  if (process.env.OUT) await b.screenshot({ path: `${process.env.OUT}/pro.png`, fullPage: true });
  await b.getByRole("button", { name: "İade et" }).click();
  await b.getByText("İade edildi.").waitFor();
  check("a pretend sale and its refund", true);
  await browser.close();
  end(failed ? 1 : 0);
})().catch(async (e) => { await globalThis.shown?.screenshot({ path: `${process.env.FAIL_DIR || process.env.OUT || "."}/account-fail.png`, fullPage: true }); console.log("FAIL", e.message.split("\n").slice(0, 6).join(" / ")); end(1); });
