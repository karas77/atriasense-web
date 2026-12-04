// 1920x922'de Neden varız girişini koordinatörün ofsetleriyle (About üstü − 900/600/300/0/−260 px)
// tekerlekle kaydırarak yakalar; pikselli başlığın zamanlamasını da birkaç anda çeker.
import { chromium } from "playwright-core";
import { join } from "node:path";
import { mkdirSync } from "node:fs";

const out = process.argv[2] ?? "shots";
const url = process.argv[3] ?? "http://localhost:3300/";
const [W, H] = (process.env.SIZE ?? "1920x922").split("x").map(Number);
mkdirSync(out, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(url, { waitUntil: "load" });
await wait(3000);
const aboutTop = await page.evaluate(() => document.querySelector("#hakkimizda").getBoundingClientRect().top + window.scrollY);
// Gerçek kullanıcı gibi: About'tan 1400px önceye atla, sonra tekerlekle in.
await page.evaluate((y) => window.scrollTo(0, y), aboutTop - H - 1400);
await wait(800);
await page.mouse.move(W / 2, H / 2);
for (const off of [1400, 1100, 900, 750, 600, 450, 300, 0, -260]) {
  const target = aboutTop - off;
  for (let i = 0; i < 400; i++) {
    const cur = await page.evaluate(() => window.scrollY);
    if (cur >= target - 4) break;
    await page.mouse.wheel(0, Math.min(60, target - cur));
    await wait(20);
  }
  await wait(700);
  const name = `about-${off}`;
  await page.screenshot({ path: join(out, `${W}x${H}-${name}.png`) });
  const info = await page.evaluate(() => ({
    aboutTop: Math.round(document.querySelector("#hakkimizda").getBoundingClientRect().top),
    pix: document.querySelector(".pixelated")?.className,
    mark: getComputedStyle(document.querySelector(".ink-transition__mark")).opacity,
  }));
  console.log(name, JSON.stringify(info));
}
await browser.close();
