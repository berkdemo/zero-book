// The owner's own photo of Мішень №4 V: four marks on ring 8, holes found, clicks told, numbers kept.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, done } = await open("dope");
  await page.getByText("Gerçek kâğıdını ölç").click();
  await page.getByLabel("Fotoğraf seç").setInputFiles(`${__dirname}/../docs/reference/mishen-4-v.jpg`);
  await page.getByText("Dört turuncu noktayı").waitFor();
  const photo = page.locator(".paper-photo");
  // Drag the marks from their first places to ring 8 on the 1200 by 1600 photo.
  const from = [[600, 440], [960, 800], [600, 1160], [240, 800]];
  const to = [[604, 422], [1004, 690], [629, 886], [221, 626]];
  for (let i = 0; i < 4; i++) {
    await photo.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector(".paper-photo").scrollIntoView({ block: "center" }));
    const b = await photo.boundingBox();
    const s = b.width / 1200;
    await page.mouse.move(b.x + from[i][0] * s, b.y + from[i][1] * s);
    await page.mouse.down();
    await page.mouse.move(b.x + to[i][0] * s, b.y + to[i][1] * s, { steps: 4 });
    await page.mouse.up();
  }
  await page.getByText("Delikleri bul").click();
  const said = await page.locator("[role=status]").first().textContent();
  const n = Number(said.match(/\d+/)?.[0]);
  console.log(said);
  check("most holes are found", n >= 12 && n <= 30, said);
  const body = await page.locator("main").innerText();
  check("the clicks are told", /tık (YUKARI|AŞAĞI).*tık (SAĞ|SOL)/.test(body), body.slice(0, 800));
  console.log(body.match(/Grup\n[\s\S]{0,260}/)?.[0]);
  await page.getByText("Deftere kaydet").click();
  check("the numbers are kept, the photo is not", await page.evaluate(() => {
    const raw = localStorage.getItem("zerobook.v2");
    return JSON.parse(raw).realGroups.length === 1 && raw.length < 100000;
  }));
  if (process.env.OUT) await photo.screenshot({ path: `${process.env.OUT}/paper.png` });
  await done();
});
