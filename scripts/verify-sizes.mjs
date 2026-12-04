// Belirli bölümlerin birden çok ekran boyutunda ekran görüntüleri.
// node scripts/verify-sizes.mjs <çıktı> [url]   (SIZES="1920x922,1920x1080,1440x900,1440x800,390x844")
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "shots";
const url = process.argv[3] ?? "http://localhost:3300/";
mkdirSync(out, { recursive: true });
const sizes = (process.env.SIZES ?? "1920x922,1920x1080,1440x900,1440x800,390x844").split(",");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

for (const size of sizes) {
  const [w, h] = size.split("x").map(Number);
  const mobile = w < 700;
  const browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  await page.goto(url, { waitUntil: "load" });
  await wait(3500);
  const shot = async (name) => {
    await wait(900);
    await page.screenshot({ path: join(out, `${size}-${name}.png`) });
  };
  // Ürün hikâyesi: gözlük kartları ve saat kartları.
  for (const p of [0.36, 0.44, 0.86, 0.95]) {
    await page.evaluate((p) => {
      const t = document.querySelector(".story__track");
      window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY + p * (t.offsetHeight - window.innerHeight));
    }, p);
    await shot(`story-${Math.round(p * 100)}`);
  }
  // Kağıt → lacivert geçiş: bölüm boyunca birkaç konum.
  for (const f of [0, 0.2, 0.4, 0.6, 0.8, 1]) {
    await page.evaluate((f) => {
      const el = document.querySelector(".ink-transition");
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - window.innerHeight + f * el.offsetHeight);
    }, f);
    await shot(`ink-${Math.round(f * 100)}`);
  }
  await page.evaluate(() => document.querySelector("#hakkimizda").scrollIntoView());
  await shot("about");
  await page.evaluate(() => document.querySelector("#iletisim").scrollIntoView());
  await shot("contact");
  await page.evaluate(() => document.querySelector(".color-transition").scrollIntoView());
  await shot("paper");
  await browser.close();
  console.log("ok", size);
}
