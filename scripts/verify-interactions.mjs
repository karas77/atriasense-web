// Etkileşim kontrolü: galeri ışık kutusu (klavye), dil geçişi, mobil saat karesi.
import { chromium } from "playwright-core";
import { join } from "node:path";

const out = process.argv[2] ?? "shots";
const url = process.argv[3] ?? "http://localhost:3300/";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: "load" });
await wait(2000);

await page.evaluate(() => document.querySelector("#urunler").scrollIntoView());
await wait(1200);
const tile = page.locator(".gallery__tile").first();
await tile.focus();
await page.keyboard.press("Enter");
await wait(600);
const opened = await page.evaluate(() => ({
  open: document.querySelector(".lightbox").open,
  active: document.activeElement?.getAttribute("aria-label"),
  count: document.querySelector(".lightbox__count")?.textContent,
}));
await page.screenshot({ path: join(out, "lightbox-1.png") });
await page.keyboard.press("ArrowRight");
await wait(400);
const next = await page.evaluate(() => document.querySelector(".lightbox__count")?.textContent);
await page.screenshot({ path: join(out, "lightbox-2.png") });
// Odak hapsi: Tab birkaç kez basılınca odak diyalog içinde kalmalı.
for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
const trapped = await page.evaluate(() => !!document.activeElement?.closest(".lightbox"));
await page.keyboard.press("Escape");
await wait(400);
const closed = await page.evaluate(() => ({
  open: document.querySelector(".lightbox").open,
  focusBack: document.activeElement?.classList.contains("gallery__tile"),
}));
console.log({ opened, next, trapped, closed });

// İmleç izi: metnin ve kartların üstüne çizilmemeli.
async function trail(name) {
  const box = await page.evaluate(() => [window.innerWidth, window.innerHeight]);
  for (let i = 0; i <= 40; i++) {
    await page.mouse.move(120 + (i / 40) * (box[0] - 240), box[1] * 0.35 + Math.sin(i / 4) * 140);
    await wait(16);
  }
  await wait(60);
  await page.screenshot({ path: join(out, name) });
}
await page.evaluate(() => document.querySelector(".gallery__grid").scrollIntoView({ block: "center" }));
await wait(1200);
await trail("trail-gallery.png");
await page.evaluate(() => window.scrollTo(0, 0));
await wait(1200);
await trail("trail-hero.png");
await page.evaluate(() => document.querySelector("#iletisim").scrollIntoView());
await wait(1500);
await trail("trail-contact.png");

// Filtre
await page.locator(".gallery__filter").nth(2).click();
await wait(300);
console.log("watch filter items:", await page.locator(".gallery__item").count());

// Dil geçişi
await page.evaluate(() => window.scrollTo(0, 0));
await wait(800);
await page.locator(".site-header__lang").click();
await wait(800);
console.log("lang:", await page.evaluate(() => [document.documentElement.lang, document.querySelector("h1")?.textContent]));
await page.screenshot({ path: join(out, "en-hero.png") });
await page.locator(".site-header__lang").click();
await browser.close();

// Mobil saat
const b2 = await chromium.launch({ channel: "msedge" });
const m = await b2.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await m.goto(url, { waitUntil: "load" });
await wait(4000);
for (const p of [0.6, 0.9]) {
  await m.evaluate((p) => {
    const t = document.querySelector(".story__track");
    window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY + p * (t.offsetHeight - window.innerHeight));
  }, p);
  await wait(900);
  await m.screenshot({ path: join(out, `mobile-watch-${p * 100}.png`) });
}
await b2.close();
