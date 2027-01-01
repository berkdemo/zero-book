// Two browsers and a bot server: a room, a match shot to the end, the same board on both screens, a third one looking on.
const { spawn } = require("node:child_process");
const { open, run } = require("./lib.cjs");
const port = process.env.PORT || 4173;
const LIVE = 8796;
run(async () => {
  const kid = spawn("node", ["server/dist/main.js"], { env: { ...process.env, ZB_DB: ":memory:", PORT: String(LIVE), ZB_MODE: "test", ZB_ORIGINS: `http://127.0.0.1:${port}` }, stdio: "ignore" });
  process.on("exit", () => kid.kill());
  for (let i = 0; i < 80 && !(await fetch(`http://127.0.0.1:${LIVE}/v1/health`).catch(() => null)); i++) await new Promise((ok) => setTimeout(ok, 250));
  const url = `http://127.0.0.1:${port}/?api=http://127.0.0.1:${LIVE}`;
  const { page: a, check, done } = await open("online", { url, save: { mapId: "club" } });
  const b = await a.context().newPage();
  const w = await a.context().newPage();
  for (const [p, n] of [[b, "b"], [w, "w"]]) {
    p.on("pageerror", (e) => check(`${n} page error: ${e.message}`, false, e.stack?.split("\n")[1]));
    await p.goto(`${url}#/online`);
  }
  // Only the page in front draws at full speed, and a page has to draw to load its range and to land a bullet.
  const front = async (p, does, timeout) => {
    await p.bringToFront();
    await p.waitForFunction(does, null, { timeout, polling: 200 });
  };
  const still = async (p) => {
    await p.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500, timeout: 150000 });
    await p.evaluate(() => {
      const z = window.__zb;
      if (z.draw) return;
      z.draw = z.render.bind(z);
      z.render = () => {};
    });
  };
  const shot = async (name, p) => process.env.OUT && p.screenshot({ path: `${process.env.OUT}/${name}.png` });
  for (const p of [a, b, w]) await p.setViewportSize({ width: 960, height: 600 });
  await shot("door", a);
  await a.getByLabel("Masadaki adın").fill("Ayşe");
  await a.getByRole("button", { name: "Kur", exact: true }).click();
  await a.locator("output.room-code").waitFor();
  const code = await a.locator("output.room-code").textContent();
  for (const [p, n, go] of [[b, "Can", "Katıl"], [w, "Ece", "İzle"]]) {
    await p.getByLabel("Masadaki adın").fill(n);
    await p.getByLabel("Oda kodu").fill(code);
    await p.getByRole("button", { name: go, exact: true }).click();
    await p.locator("output.room-code").waitFor();
  }
  await a.getByLabel("Turda atış").selectOption({ label: "3" });
  await b.waitForFunction(() => document.querySelectorAll("select")[3]?.selectedOptions[0].textContent === "3");
  check("the guest sees the host's rules and cannot change them", await b.getByLabel("Mesafe").isDisabled());
  await b.getByRole("button", { name: "Güzel atış" }).click();
  await a.getByText("Can: Güzel atış").waitFor();
  await shot("room", a);
  await a.getByRole("button", { name: "Hazırım", exact: true }).first().click();
  await b.locator(".match-table").getByText("hazır", { exact: true }).waitFor();
  await b.getByRole("button", { name: "Hazırım", exact: true }).first().click();
  for (const p of [a, b, w]) await p.waitForFunction(() => location.hash === "#/sandbox", null, { timeout: 15000 });
  // All at once: three ranges share one drawing process, so each has to stop drawing the moment it is ready.
  await Promise.all([a, b, w].map(still));
  check("all stand on the same range", (await Promise.all([a, b, w].map((p) => p.evaluate(() => `${window.__zb.view.mapId} ${window.__zb.view.distanceM} ${window.__zb.view.paperKind}`)))).every((v, _, all) => v === all[0]));
  await w.evaluate(() => window.dispatchEvent(new Event("focus")));
  const shoot = async (p, n) => {
    await p.bringToFront();
    for (let i = 0; i < n; i++) {
      await p.waitForFunction(() => !document.body.classList.contains("flying"), null, { timeout: 30000, polling: 100 });
      await p.keyboard.down("Space");
      await p.waitForTimeout(700);
      await p.keyboard.up("Space");
      await p.waitForTimeout(1300);
    }
  };
  await front(a, () => /atış kaldı/.test(document.querySelector(".match-clock")?.textContent ?? ""), 15000);
  await shoot(a, 1);
  for (const p of [a, w]) await front(p, () => window.__zb.view.shots.length === 1, 15000);
  const mine = await a.evaluate(() => window.__zb.view.shots.map((s) => [s.xM, s.yM]));
  const seen = await w.evaluate(() => window.__zb.view.shots.map((s) => [s.xM, s.yM]));
  check("my hole is where the server put it", mine.length === 1 && seen.length === 1 && Math.hypot(mine[0][0] - seen[0][0], mine[0][1] - seen[0][1]) < 0.001, { mine, seen });
  if (process.env.OUT) await a.evaluate(() => window.__zb.draw());
  await shot("match", a);
  await shoot(a, 2);
  await shoot(a, 1);
  check("a fourth shot is not fired", await a.evaluate(() => window.__zb.view.shots.length) === 3);
  await shoot(b, 3);
  for (const p of [a, b, w]) await p.getByText("Maç bitti").waitFor();
  const boards = await Promise.all([a, b, w].map((p) => p.locator(".match-board").innerText()));
  check("the same board for all", new Set(boards).size === 1 && /Ayşe · \d+/.test(boards[0]), boards);
  await a.bringToFront();
  await a.getByRole("button", { name: "Sonuçlar" }).click();
  await a.getByText("Sonuç", { exact: true }).waitFor();
  await shot("result", a);
  await a.getByRole("button", { name: "Odadan çık" }).click();
  await a.getByText("Hemen oyna").waitFor();
  check("my own save is untouched", await a.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).mapId) === "club");
  await b.bringToFront();
  await b.locator(".match-bar").getByRole("button", { name: "Çık", exact: true }).click();
  await b.waitForFunction(() => location.hash === "#/online" && !document.body.classList.contains("match"));
  check("leaving gives the range back", true);
  await done();
});
