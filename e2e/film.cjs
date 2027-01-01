// The slow replay saved as a video: a real file that the browser can play again.
const { readFileSync } = require("node:fs");
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, shoot, done } = await open("sandbox", { save: { mapId: "club" }, width: 480, height: 320 });
  page.on("console", (m) => /recording/.test(m.text()) && console.log(m.text()));
  await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });
  await shoot(900);
  await page.keyboard.press("KeyM");
  const coming = page.waitForEvent("download", { timeout: 60000 }).catch(() => null);
  await page.locator("button", { hasText: "Videoyu kaydet" }).click();
  const file = await coming;
  check("a file arrives", Boolean(file), file ? "" : await page.evaluate(() => [document.querySelector(".flight-panel").innerText, JSON.stringify(window.__zb.watched())]));
  if (!file) return done();
  const film = readFileSync(await file.path());
  check("it is a webm with pictures in it", film.readUInt32BE(0) === 0x1a45dfa3 && film.length > 20000, film.length);
  const size = await page.evaluate((src) => new Promise((r) => {
    const v = Object.assign(document.createElement("video"), { muted: true, onloadeddata: () => r(v.videoWidth), onerror: () => r(0) });
    v.src = src;
  }), `data:video/webm;base64,${film.toString("base64")}`);
  check("it plays", size > 100, size);
  await done();
});
