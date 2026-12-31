// `node e2e/routes.cjs tr` or `en`. Every page of a language in several window sizes: opens, says something and does not run off the side.
const { open, run } = require("./lib.cjs");
const PAGES = ["", "academy", "stages", "together", "progress", "rifle", "dope", "pistol", "paper", "wind", "settings", "lesson/no-such-lesson", "no-such-page"];
run(async () => {
  {
    const [language, sizes] = process.argv[2] === "en" ? ["en", [[1280, 720], [390, 844]]] : ["tr", [[1280, 720], [960, 600], [390, 844]]];
    const { page, check, done } = await open("settings", { save: { language, quality: "low" } });
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const bad = [];
      for (const name of PAGES) {
        await page.evaluate((h) => (location.hash = `#/${h}`), name);
        await page.waitForTimeout(250);
        const r = await page.evaluate(() => {
          const wide = document.documentElement.scrollWidth - innerWidth;
          const inScroll = (n) => { for (let p = n.parentElement; p; p = p.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX)) return true; return false; };
          const cut = [...document.querySelectorAll("#app button, #app select, #app a, #app input")].filter((b) => b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !inScroll(b)).filter((b) => { const q = b.getBoundingClientRect(); return q.width && (q.left < -1 || q.right > innerWidth + 1); }).slice(0, 3).map((b) => b.textContent.trim().slice(0, 30) || b.className);
          const clipped = [...document.querySelectorAll("#app button")].filter((b) => b.checkVisibility() && b.scrollWidth > b.clientWidth + 2).slice(0, 3).map((b) => b.textContent.trim().slice(0, 40));
          return { words: document.querySelector("#app")?.innerText.trim().length ?? 0, wide, cut, clipped };
        });
        if (r.words < 20 || r.wide > 1 || r.cut.length || r.clipped.length) bad.push([name || "home", r]);
      }
      check(`${language} ${width}x${height}: ${PAGES.length} pages`, !bad.length, bad);
    }
    await done();
  }
});
