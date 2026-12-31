// The barrel warms with the shots, the group card reads like a chronograph, and the bore can be cleaned by hand.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, still, shoot, done } = await open("sandbox", { save: { mapId: "club", sinceClean: 500 } });
  await still();
  const text = (sel) => page.locator(sel).first().textContent();
  const heat = async () => Number((await text(".barrel-c")).match(/(-?\d+)/)[1]);
  const cold = await heat();
  for (let i = 0; i < 3; i++) await shoot(900);
  check("three shots warm the barrel", (await heat()) >= cold + 6, [cold, await heat()]);
  check("the group card shows speed, SD and ES", /SD [\d,]+, ES \d+/.test(await text(".group-card")), await text(".group-card"));
  await page.keyboard.press("KeyO");
  await page.getByText("Namluyu temizle").click();
  const push = () => page.getByText("Çubuğu yataktan it").click();
  await page.getByText("Bronz fırça").click();
  await push();
  check("a dry brush is explained", (await text(".sheet-clean [role=status]")).includes("kuru") || (await text(".sheet-clean [role=status]")).includes("Kuru"));
  const box = await page.locator(".clean-bore").boundingBox();
  const drag = async (a, b) => {
    await page.mouse.move(box.x + a * box.width, box.y + 48);
    await page.mouse.down();
    await page.mouse.move(box.x + b * box.width, box.y + 48, { steps: 6 });
    await page.mouse.up();
  };
  await drag(0.97, 0.03);
  check("a rod from the muzzle is stopped", (await text(".sheet-clean [role=status]")).includes("Ters yön"));
  for (let turn = 0; turn < 4; turn++) {
    await page.getByText("Solventli bez").click();
    await drag(0.04, 0.98);
    await page.getByText("5 dakika bekle").click();
    await page.getByText("Bronz fırça").click();
    for (let i = 0; i < 5; i++) await push();
    await page.getByText("Kuru bez", { exact: true }).click();
    await push();
    if ((await text(".sheet-clean [role=status]")).includes("temiz çıktı")) break;
  }
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/clean.png` });
  await page.getByText("Yağlı bez").click();
  await push();
  check("the bore ends clean and oiled", (await text(".sheet-clean [role=status]")).startsWith("Bitti"), await text(".sheet-clean [role=status]"));
  check("the count starts again", await page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).sinceClean) === 0);
  await done();
});
