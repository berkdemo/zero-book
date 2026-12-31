// First ever start: the player lands on the bench and can fire at once.
const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const t = Date.now();
  await p.goto(process.env.URL ?? "http://localhost:4173/");
  await p.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 200 });
  const s = (Date.now() - t) / 1000;
  await p.evaluate(() => { window.__zb.render = () => {}; });
  await p.keyboard.down("Space"); await p.waitForTimeout(700); await p.keyboard.up("Space"); await p.waitForFunction(() => /4 \/ 5/.test(document.body.innerText), null, { timeout: 9000 }).catch(() => {});
  const shots = await p.evaluate(() => Number(/4 \/ 5/.test(document.body.innerText)));
  console.log(`${shots === 1 ? "ok  " : "FAIL"} first shot without a menu (range up after ${s.toFixed(1)} s, software drawing)`);
  await b.close(); process.exit(shots === 1 ? 0 : 1);
})().catch((e) => { console.log("FAIL", e.message.split("\n")[0]); process.exit(1); });
