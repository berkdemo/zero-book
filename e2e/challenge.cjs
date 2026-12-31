// A friend's code: read, answered on the line, and laid side by side. The month's course hands out one rifle. A colour is earned and worn.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, until, done } = await open("progress", { save: { mapId: "club" } });
  const said = () => page.evaluate(() => document.body.innerText);
  check("the course tells wind, range and time left", /Rüzgâr\s+\d,\d m\/s[\s\S]*Yenisine\s+(\d+ saat )?\d+ dakika/.test(await said()));
  const code = await page.evaluate(() => import("/src/game/challenge.ts").then((c) => c.challengeCode({ day: Math.floor(Date.now() / 864e5), name: "Deniz", kit: "Tikka T3x", holeIn: 0.224, holes: [[0, 0], [1, 2], [-3, 1], [2, -2], [900, 0]] })));
  const box = page.getByLabel("Gelen kod");
  await box.fill(code.slice(0, -3));
  await page.locator(".challenge").getByRole("button", { name: "Aç", exact: true }).click();
  check("a cut code is refused", /okunamadı/.test(await said()));
  await box.fill(code);
  await page.locator(".challenge").getByRole("button", { name: "Aç", exact: true }).click();
  check("the paper stays shut until it is answered", /Deniz[\s\S]*sen atınca açılır/.test(await said()) && !(await page.$(".rival-papers")));
  await page.getByRole("button", { name: "Karşılık ver" }).click();
  await still();
  check("the course bears the name", /Rakip: Deniz/.test(await said()));
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Başla/.test(b.textContent)).click());
  const mine = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).growth.rivals?.[0]?.mine?.holes.length ?? 0);
  for (let i = 0; i < 9 && !(await mine()); i++) await shoot(700);
  check("five shots are booked", await until(async () => (await mine()) === 5), await mine());
  await page.evaluate(() => (location.hash = "#/progress"));
  await page.waitForSelector(".rival-papers");
  check("both papers lie side by side, points counted from the holes", (await page.locator(".rival-papers svg").count()) === 2 && /Deniz: 4\d\/50/.test(await said()), (await said()).match(/Deniz:.*/)?.[0]);
  if (process.env.SHOT) await page.locator(".challenge").screenshot({ path: `${process.env.SHOT}/challenge.png` });
  check("my first attempt can be sent on", (await page.getByRole("button", { name: "Kodu kopyala" }).count()) === 1);

  await page.evaluate(() => (location.hash = `#/stage/month-${new Date().toISOString().slice(0, 7)}`));
  await still();
  check("the month hands out one rifle and no choice", /Ruger Precision/.test(await said()) && !/Kendi tüfeğim/.test(await page.evaluate(() => document.body.innerHTML)));
  await done();
});
