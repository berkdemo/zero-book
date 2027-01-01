// A picture of the six main screens in both languages. OUT=<folder> keeps them; without it the check is that each has drawn something.
const { open, run } = require("./lib.cjs");
const { mkdirSync } = require("node:fs");
const OUT = process.env.OUT;
run(async () => {
  if (OUT) mkdirSync(OUT, { recursive: true });
  const { page, check, still, done } = await open("", { save: { language: "tr", quality: "low", mapId: "club" }, width: 1280, height: 720 });
  for (const language of ["tr", "en"]) {
    if (language === "en") {
      // The page saves on its way out, so the language is changed after that.
      await page.addInitScript(() => localStorage.setItem("zerobook.v2", JSON.stringify({ ...JSON.parse(localStorage.getItem("zerobook.v2")), language: "en" })));
      await page.reload();
    }
    for (const [name, path] of [["title", ""], ["academy", "academy"], ["range", "sandbox"], ["gear", "rifle"], ["logbook", "dope"], ["settings", "settings"]]) {
      await page.evaluate((h) => (location.hash = `#/${h}`), path);
      await page.waitForTimeout(900);
      if (name === "range" || name === "title") await still();
      await page.evaluate(() => window.__zb?.draw?.(performance.now()));
      const png = await page.screenshot(OUT ? { path: `${OUT}/${language}-${name}.png` } : {});
      // One flat colour packs into a few kilobytes at this size.
      check(`${language} ${name} is drawn`, png.length > 30000, png.length);
    }
    const words = await page.locator("#app").innerText();
    check(`${language} says so`, (language === "tr") === /Ayarlar|Dil/.test(words), words.slice(0, 80));
  }
  await done();
});
