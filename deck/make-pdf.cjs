// Builds the PDF from deck.html:  node make-pdf.cjs
const { createRequire } = require("node:module");
const path = require("node:path");
const puppeteer = createRequire(path.join(__dirname, "..", "BolKhata", "package.json"))("puppeteer-core");
(async () => {
  const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto("file://" + path.join(__dirname, "deck.html"), { waitUntil: "networkidle0" });
  await page.evaluate(() => document.fonts.ready);
  // Report any slide whose content runs past the page.
  console.log("overflowing slides:", await page.$$eval("section", (list) => list.flatMap((s) => {
    const top = s.getBoundingClientRect().top;
    const low = Math.max(...[...s.querySelectorAll("*")].map((e) => e.getBoundingClientRect().bottom - top));
    return low > 706 ? [`${s.dataset.n} (${Math.round(low)}px)`] : [];
  })));
  await page.pdf({ path: path.join(__dirname, "Bol-Khata-pitch-deck.pdf"), width: "1280px", height: "720px", printBackground: true });
  await browser.close();
})();
