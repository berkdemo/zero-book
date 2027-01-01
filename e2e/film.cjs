// The slow replay saved as a video: a real file that the browser can play again.
const { readFileSync } = require("node:fs");
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, shoot, done } = await open("sandbox", { save: { mapId: "club" }, width: 800, height: 500 });
  await page.waitForFunction(() => window.__zb?.progress().ready, null, { polling: 500 });
  await shoot(900);
  await page.keyboard.press("KeyM");
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 90000 }), page.locator("button", { hasText: "Videoyu kaydet" }).click()]);
  const film = readFileSync(await file.path());
  check("it is a webm with pictures in it", film.readUInt32BE(0) === 0x1a45dfa3 && film.length > 50000, film.length);
  const size = await page.evaluate((src) => new Promise((r) => {
    const v = Object.assign(document.createElement("video"), { muted: true, onloadeddata: () => r(v.videoWidth), onerror: () => r(0) });
    v.src = src;
  }), `data:video/webm;base64,${film.toString("base64")}`);
  check("it plays", size > 300, size);
  await done();
});
