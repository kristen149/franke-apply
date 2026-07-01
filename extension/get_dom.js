import puppeteer from "puppeteer";
import fs from "fs";

(async () => {
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  await page.goto("https://voiio.jobs.personio.de/job/1768047?language=de&apply", {
    waitUntil: "networkidle2",
  });

  const html = await page.content();
  fs.writeFileSync("personio_dom.html", html);

  await browser.close();
  console.log("DOM dumped to personio_dom.html");
})();
