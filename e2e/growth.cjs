// Progress page, skill check, daily course, wind school and the dope PDF.
const { open, run } = require("./lib.cjs");
const OUT = process.env.OUT;
const groups = Array.from({ length: 24 }, (_, i) => ({ date: "2026-12-01", rangeM: 100, shots: 5, spreadMoa: 3.4 - i * 0.07 + Math.sin(i * 2.1) * 0.5, offXMoa: 1.6 - i * 0.05 + Math.cos(i) * 0.3, offYMoa: 0.1, crossMps: 2 }));
run(async () => {
  const dark = Boolean(process.env.DARK);
  const { page, check, still, shoot, done } = await open("progress", { save: { dark, growth: { groups, daily: {}, windBest: null, skill: null, cleanKills: 0, roundsToZero: 12 } } });
  const shot = async (n) => OUT && page.screenshot({ path: `${OUT}/${n}${dark ? "-dark" : ""}.png`, fullPage: true });
  await page.waitForSelector(".trend-line");
  check("two trends, each with a readout", (await page.locator(".trend svg").count()) === 2);
  await page.locator(".trend svg").first().hover();
  check("pointing reads a group", /MOA/.test(await page.locator(".trend-tip").first().textContent()));
  await shot("growth");
  await page.evaluate(() => (location.hash = "#/academy"));
  await page.locator(".glossary summary").click();
  check("the glossary knows its words", (await page.locator(".glossary dt").count()) >= 12);
  await page.evaluate(() => (location.hash = "#/wind"));
  await page.getByRole("button", { name: "Başla", exact: true }).click();
  for (let i = 0; i < 10; i++) {
    await page.locator(".wind-school .row .btn").first().click();
    if (i === 0) await shot("wind");
    await page.getByRole("button", { name: "Sonraki" }).click();
  }
  check("the wind test ends with a score", /\d+\/10/.test(await page.locator(".wind-school .card h2").textContent()));
  await page.evaluate(() => (location.hash = "#/dope"));
  const [pdf] = await Promise.all([page.waitForEvent("download"), page.locator(".dope-book .btn.quiet").first().click()]);
  const path = await pdf.path();
  check("the dope card is a PDF", require("fs").readFileSync(path).subarray(0, 4).toString() === "%PDF");
  if (OUT) require("fs").copyFileSync(path, `${OUT}/dope.pdf`);
  await page.evaluate(() => (location.hash = "#/stage/skill-check"));
  await still();
  await page.getByRole("button", { name: /Başla/ }).first().click();
  for (let i = 0; i < 3; i++) await shoot(1400);
  await page.waitForTimeout(500);
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).growth);
  check("three shots give a level", ["beginner", "mid", "senior"].includes(g.skill), g.skill);
  check("the wind score is kept", g.windBest !== null);
  await done();
});
