// Neden varız'dan yukarı tekerlekle geri kaydırırken amblem ve mürekkep durumunu kaydeder.
import { chromium } from "playwright-core";
import { join } from "node:path";
const out = process.argv[2] ?? "shots";
const [W, H] = (process.env.SIZE ?? "1920x922").split("x").map(Number);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(process.argv[3] ?? "http://localhost:3300/", { waitUntil: "load" });
await wait(3000);
const aboutTop = await page.evaluate(() => document.querySelector("#hakkimizda").getBoundingClientRect().top + window.scrollY);
await page.evaluate((y) => window.scrollTo(0, y), aboutTop + 200);
await wait(1200);
await page.mouse.move(W / 2, H / 2);
for (const off of [0, 450, 900, 1300, 1800]) {
  const target = aboutTop - off;
  for (let i = 0; i < 400; i++) {
    const cur = await page.evaluate(() => window.scrollY);
    if (cur <= target + 4) break;
    await page.mouse.wheel(0, -Math.min(60, cur - target));
    await wait(20);
  }
  await wait(700);
  await page.screenshot({ path: join(out, `${W}x${H}-back-${off}.png`) });
  console.log(off, await page.evaluate(() => getComputedStyle(document.querySelector(".ink-transition__mark")).opacity));
}
await browser.close();
