// Notices after a group, goals of the week, the visit in one card, the display, and words that explain themselves.
const { open, run } = require("./lib.cjs");
const OUT = process.env.OUT;
const day = (back) => new Date(Date.now() - back * 86400000).toISOString().slice(0, 10);
const groups = Array.from({ length: 8 }, (_, i) => ({ date: day(20 - i), rangeM: 100, shots: 2, spreadMoa: 60, offXMoa: 3, offYMoa: 0.1, crossMps: 0, holes: [[1, 1], [2, 2]] }));
run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "club", groupSize: 2, zeroDistanceM: 100, growth: { groups: [...groups, { ...groups[0], shots: 5, spreadMoa: 0.4, offXMoa: 0, holes: [[0, 0], [0.5, 0.5], [1, 0]] }], daily: {}, windBest: null, skill: "mid", cleanKills: 0, roundsToZero: 5, weeks: { 20454: 3 } } } });
  await still();
  await page.evaluate(() => {
    window.__said = [];
    new MutationObserver(() => { const w = document.querySelector(".notice.on span")?.textContent; if (w && window.__said.at(-1) !== w) window.__said.push(w); }).observe(document.body, { childList: true, subtree: true });
  });
  for (let i = 0; i < 2; i++) await shoot(1500);
  if (OUT) await page.screenshot({ path: `${OUT}/notice.png` });
  await page.evaluate(() => (location.hash = "#/progress"));
  await page.waitForSelector(".visit", { timeout: 9000 });
  const visit = await page.textContent(".visit");
  check("the visit is summed up", /1 grup, 2 mermi/.test(visit), visit);
  check("five goals for the week", (await page.locator(".week-goals .checks li").count()) === 5);
  await page.locator(".awards button").first().click();
  check("an achievement goes on display", !/koyabilirsin/.test(await page.textContent(".showcase")));
  if (OUT) await page.screenshot({ path: `${OUT}/goals.png`, fullPage: true });
  await page.waitForFunction(() => window.__said.some((w) => /1 grup attın/.test(w)), null, { timeout: 16000 });
  const said = await page.evaluate(() => window.__said);
  check("each message comes once", new Set(said).size === said.length, said);
  await page.evaluate(() => (location.hash = "#/settings"));
  check("the messages can be read again", (await page.locator(".past-notices li").count()) >= 1);

  await page.evaluate(() => (location.hash = "#/academy"));
  await page.waitForSelector(".lesson-list");
  const term = page.locator("button.term:visible").first();
  await term.focus({ timeout: 5000 });
  check("focus opens the meaning", await page.locator(".term-tip").isVisible());
  if (OUT) await page.screenshot({ path: `${OUT}/term.png` });
  await page.keyboard.press("Escape");
  check("Escape closes it and keeps the place", (await page.locator(".term-tip").count()) === 0 && (await term.evaluate((b) => b === document.activeElement)));
  await done();
});
