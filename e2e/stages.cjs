// Stages run from the signal to the score, the lost turn can be found, and a range travels as a code.
const { open, run } = require("./lib.cjs");
const { mkdirSync } = require("fs");
run(async () => {
  const out = process.env.OUT;
  if (out) mkdirSync(out, { recursive: true });
  const { page, check, still, shoot, done } = await open("stages", { save: { mapId: "club" } });
  const snap = async (name) => {
    if (!out) return;
    await page.evaluate(() => window.__zb?.draw?.());
    await page.screenshot({ path: `${out}/${name}.png` });
  };
  const text = (sel) => page.locator(sel).first().innerText();
  check("the page lists the matches", await page.locator(".stage-card").count() >= 8);
  await snap("list");

  // Build a range, share it, delete it and add it back from the code.
  await page.getByText("Yeni poligon kur").click();
  await page.locator(".field input").first().fill("Deneme çayırı");
  await page.getByText("Hedef ekle").click();
  await page.locator(".stage-part").nth(1).locator("input").first().fill("37");
  await page.locator(".stage-part").nth(1).locator("input").first().blur();
  await page.locator(".stage-part").nth(0).locator("input").nth(1).fill("1");
  await page.locator(".stage-part").nth(0).locator("input").nth(1).blur();
  await snap("editor");
  await page.getByText("Kaydet", { exact: true }).click();
  const card = page.locator(".stage-card", { hasText: "Deneme çayırı" });
  await card.getByText("Paylaş").click();
  const link = await card.locator(".stage-share input").inputValue();
  check("the range has a link", link.includes("#/stage-in/"), link.slice(0, 80));
  page.once("dialog", (d) => d.accept());
  await card.getByText("Sil").click();
  check("deleting removes it", await card.count() === 0);
  await page.getByPlaceholder("Bağlantı ya da kod").fill(link);
  await page.getByText("Ekle", { exact: true }).click();
  await card.getByText("4", { exact: true }).click();
  check("the rating is kept", (await card.innerText()).includes("4,0 / 5"), await card.innerText());

  // Shoot it.
  await card.getByText("Poligona geç").click();
  await still();
  await page.locator("#stage-start").click();
  await shoot(1500);
  check("one shot moves to the second target", (await page.locator(".stage-list .now").textContent()).includes("37 m"));
  await snap("run");

  // The lost turn.
  await page.goto(page.url().split("#")[0] + "#/stage/lost-turn");
  await page.locator("#stage-start").click();
  check("the cap reads 0", (await text(".stage-clock")) === "Kapak: 0", await text(".stage-clock"));
  await shoot(1200);
  await page.waitForFunction(() => /Kâğıtta/.test(document.querySelector(".stage-call")?.textContent ?? ""));
  await snap("lost");
  await page.getByText("Dürbün bozulmuş").click();
  check("a wrong answer is explained", (await text(".stage-panel")).includes("her turda bir kez"));
  await page.getByText("bir tam tur uzakta").click();
  const book = (await text(".stage-panel")).match(/dayanaktan (\d+) tur \+ (\d+) tık/);
  await page.getByText("Dayanağa kadar aşağı").click();
  await page.getByText("Saymayı sıfırla").click();
  for (let i = 0; i < Number(book[1]); i++) await page.getByText("1 tur yukarı").click();
  for (let i = 0; i < Number(book[2]); i++) await page.keyboard.press("ArrowUp");
  check("the count matches the notebook", (await text(".stage-panel")).includes(`Saydığın: ${book[1]} tur + ${book[2]} tık`), await text(".stage-panel"));
  await snap("found");
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")));
  check("the player's own zero is untouched", save.zeroDistanceM === 100, save.zeroDistanceM);

  // A .22 stage lends a .22.
  await page.goto(page.url().split("#")[0] + "#/stage/rimfire");
  check("a rimfire stage lends a .22", (await text(".stage-panel")).includes(".22 LR"));
  await page.goto(page.url().split("#")[0] + "#/sandbox");
  check("the player's rifle comes back", !(await page.locator("body").innerText()).includes("CZ 457"));

  // The stage field: numbers on the targets, a barricade in place of the bench, and nothing on the page that tells a distance before it is ranged.
  await page.goto(page.url().split("#")[0] + "#/stage/field-numbers");
  await page.waitForSelector("#stage-start");
  await still();
  const tells = async (m) => new RegExp(`(^|\\D)${m} ?m(\\W|$)`).test(await page.locator("body").innerText()) || (await page.evaluate(() => [...document.querySelectorAll("input")].map((i) => i.value))).includes(String(m));
  check("the targets go by number", (await text(".stage-list")).includes("Hedef 1") && (await text(".dist-readout")) === "Hedef 1", await text(".stage-list"));
  check("the page keeps the distances to itself", !(await tells(172)) && !(await tells(318)));
  for (const key of ["KeyK", "KeyB"]) {
    await page.keyboard.press(key);
    await page.waitForSelector(".sheet-table, .solve");
    check(`${key === "KeyK" ? "the card" : "the computer"} does not tell it either`, !(await tells(172)) && !(await tells(318)));
    await page.keyboard.press("Escape");
  }
  const rests = () => page.evaluate(() => (window.__zb.draw(), [window.__zb.env.ownBarricade.visible, window.__zb.env.ownBench.visible].join()));
  check("prone has neither bench nor barricade", (await rests()) === "false,false", await rests());
  // Four shots end the prone part. A shot while he still walks to the next place does not count, so there may be more.
  await page.locator("#stage-start").click();
  for (let i = 0; i < 10 && !(await text(".stage-list .now")).includes("Hedef 4"); i++) await shoot(1500);
  check("the barricade stands in place of the bench", (await rests()) === "true,false", await rests());
  await done();
});
