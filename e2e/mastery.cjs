// Certificates, mastery of a range and a rifle, hidden achievements, hours, and coming back after weeks.
const { open, run } = require("./lib.cjs");
const OUT = process.env.OUT;
const g = (o) => ({ date: "2026-12-01", rangeM: 100, shots: 5, spreadMoa: 1.2, offXMoa: 0.2, offYMoa: 0.1, crossMps: 0, mapId: "club", cal: ".223 Rem", pos: "bench", holes: [[0, 0], [1, 1], [2, 0]], ...o });
run(async () => {
  const groups = [g({ rangeM: 50 }), g({}), g({}), g({ rangeM: 200, mapId: "texas" }), g({ tempC: -18 })];
  const { page, check, done } = await open("home", { save: { roundsFired: 25, growth: { groups, daily: {}, windBest: null, skill: null, cleanKills: 0, roundsToZero: null, seen: 1000, playS: 7300 } } });
  await page.waitForSelector(".title-side");
  check("back after weeks: a warm-up is offered", /Isın/.test(await page.innerText(".title-side")));
  await page.evaluate(() => (location.hash = "#/progress"));
  const table = await page.innerText(".mastery");
  check("mastery by range and calibre", /Kulüp poligonu\s+2\/5/.test(table) && /\.223 Rem/.test(table) && /2 saat/.test(table), table);
  check("one hidden achievement found, two unnamed", /Gizli başarımlar: 1\/3/.test(await page.innerText("main")) && /Eldivenle/.test(await page.innerText("main")) && !/Hattın sonu/.test(await page.innerText("main")));
  if (OUT) await page.locator(".mastery").screenshot({ path: `${OUT}/mastery.png` });
  await page.evaluate(() => (location.hash = "#/academy"));
  const card = page.locator(".card", { hasText: "Yeterlikler" });
  check("zeroing and distance are earned, positions are not", (await card.locator("li.met").count()) === 2, await card.innerText());
  await card.locator("input").fill("Deneme");
  const [file] = await Promise.all([page.waitForEvent("download"), card.getByRole("button", { name: "İndir (PDF)", exact: true }).last().click()]);
  check("the certificate comes as a PDF", file.suggestedFilename() === "zero-book-distance.pdf", file.suggestedFilename());
  if (OUT) { await file.saveAs(`${OUT}/cert.pdf`); await card.screenshot({ path: `${OUT}/cert.png` }); }
  await done();
});
