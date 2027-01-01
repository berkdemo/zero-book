// The help page: notes with stars, the tester's counts, the file that is saved, and the text for support.
const { open, run } = require("./lib.cjs");
const { readFileSync } = require("node:fs");
run(async () => {
  const { page, check, until, done } = await open("help", { save: { profileName: "Ayse", lastPlace: "/lesson/mount" } });
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem("zerobook.v2")).beta);
  await page.getByRole("button", { name: "Dosyaya kaydet" }).click();
  check("an empty note is not kept", await until(async () => !(await save()).notes.length && /Önce/.test(await page.locator(".support").innerText())));
  await page.locator("#star-4").click();
  check("four stars are lit", await page.locator(".star-row .btn", { hasText: "★" }).count() === 4);
  await page.locator(".support textarea").first().fill("Kule sesi çok iyi");
  await page.locator(".support select").nth(1).selectOption("on");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Dosyaya kaydet" }).click()]);
  const got = JSON.parse(readFileSync(await file.path(), "utf8"));
  check("the file holds the note and the counts", got.kind === "zero-book-beta" && got.notes[0].stars === 4 && got.notes[0].words === "Kule sesi çok iyi" && got.visits === 1 && !got.notes[0].quote, got);
  check("the last lesson is named", got.notes[0].about.length > 3 && !/mount/.test(got.notes[0].about), got.notes[0].about);
  await page.reload();
  await page.waitForTimeout(400);
  const after = await save();
  check("the second visit counts, and the first ended well", after.visits === 2 && after.clean === 1 && after.open, after);
  check("the support text names nobody", await page.locator("textarea[readonly]").inputValue().then((v) => /Zero Book/.test(v) && !/Ayse|Kule sesi/.test(v)));
  await page.locator(".support select").nth(1).selectOption("off");
  check("switched off, the counts are gone", await until(async () => (await save()).visits === 0));
  await done();
});
