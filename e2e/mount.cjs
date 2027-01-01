// The scope is mounted on the gear page: wrong first, then right, and the old zero stays but waits for a group.
const { open, run } = require("./lib.cjs");
run(async () => {
  const { page, check, done } = await open("rifle", { save: { mapId: "club" }, width: 1200, height: 900 });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")));
  await page.waitForFunction(() => document.querySelector("#gear-preview")?.dataset.tookMs, null, { timeout: 20000 });
  await page.getByRole("button", { name: "Dürbünü tak" }).click();
  await page.locator(".mount-desk").waitFor();
  const told = async () => {
    await page.getByRole("button", { name: "Vidaları sık" }).click();
    return page.locator(".mount-told").innerText();
  };
  const first = await told();
  check("a scope laid on in a hurry is refused, with the reasons", /Ön halka/.test(first) && /çok yakın/.test(first) && /yatık/.test(first), first);
  check("and the zero still counts", !(await saved()).zeroUnsure);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(600);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/mount-1.png` });
  for (const [name, v] of [["front", 92], ["eye", 90], ["roll", 0]]) await page.locator(`.mount-desk input[name=${name}]`).fill(String(v));
  const last = await told();
  check("set right, it holds", /düzgün oturdu/.test(last), last);
  const s = await saved();
  check("the zero is kept and not confirmed", s.zeroUnsure === true && s.zeroDistanceM === 100, [s.zeroUnsure, s.zeroDistanceM]);
  check("the page says so", await page.locator(".zero-doubt").isVisible());
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(600);
  if (process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/mount-2.png` });
  await page.locator("select[name=scope]").first().evaluate((el) => {
    const other = [...el.options].find((o) => o.value !== el.value);
    window.__was = el.value;
    el.value = other.value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }).catch((e) => check("there is a list of scopes", false, String(e)));
  await page.waitForTimeout(200);
  check("another scope has no zero to doubt", (await saved()).zeroUnsure === false);
  await done();
});
