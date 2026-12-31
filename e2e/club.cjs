// A student gets a certificate and a report file; an instructor turns the file into a table.
const { open, run } = require("./lib.cjs");
const { readFileSync } = require("fs");
const ids = [...readFileSync(`${__dirname}/../src/data/lessons.ts`, "utf8").matchAll(/^    id: "([\w-]+)"/gm)].map((m) => m[1]);
run(async () => {
  const { page, check, done } = await open("academy", { save: { lessonsDone: ids, roundsFired: 42 } });
  const save = async (label) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByText(label).click()]);
    return file.path();
  };
  await page.getByText("Sertifikayı indir").click();
  check("a certificate needs a name", (await page.locator("body").innerText()).includes("Önce adını yaz"));
  await page.getByLabel("Ad soyad").fill("Ayşe Işık Öğün");
  const pdf = readFileSync(await save("Sertifikayı indir"));
  check("the certificate is a PDF with a picture", pdf.toString("latin1", 0, 8) === "%PDF-1.4" && pdf.length > 40000, pdf.length);
  if (process.env.OUT) require("fs").writeFileSync(`${process.env.OUT}/cert.pdf`, pdf);
  const report = await save("Eğitmenim için rapor");
  await page.getByLabel("Rapor dosyaları").setInputFiles({ name: "r.json", mimeType: "application/json", buffer: readFileSync(report) });
  await page.locator(".table-wrap td", { hasText: "Ayşe Işık Öğün" }).waitFor();
  check("the instructor sees the student", true);
  await page.getByLabel("Rapor dosyaları").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await page.getByText("1 dosya okunamadı").waitFor();
  check("a wrong file is named, not swallowed", true);
  const csv = readFileSync(await save("Tabloyu indir"), "utf8");
  check("the table can be taken away", csv.includes("Ayşe Işık Öğün") && csv.split("\r\n").length === 2);
  await done();
});
