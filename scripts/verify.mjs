// Tarayıcı doğrulaması: Edge (playwright-core) ile masaüstü ve mobilde kaydırma
// konumlarının ekran görüntüleri. Kullanım:
//   node scripts/verify.mjs [çıktı klasörü] [url]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "shots";
const url = process.argv[3] ?? "http://localhost:3300/";
mkdirSync(out, { recursive: true });

const STORY = [0, 0.03, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28, 0.32, 0.36, 0.4, 0.44, 0.5, 0.6, 0.66, 0.72, 0.78, 0.84, 0.9, 1];
const SECTIONS = ["#urunler", ".ink-transition", "#hakkimizda", ".partners", ".partners__marquee", ".color-transition", "#iletisim", ".site-footer"];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function scrollStory(page, p) {
  await page.evaluate((p) => {
    const t = document.querySelector(".story__track");
    const top = t.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + p * (t.offsetHeight - window.innerHeight));
  }, p);
  await wait(900);
}

async function run(name, viewport, opts = {}) {
  const browser = await chromium.launch({ channel: "msedge" });
  const ctx = await browser.newContext({
    viewport,
    deviceScaleFactor: opts.dpr ?? 1,
    isMobile: opts.mobile ?? false,
    hasTouch: opts.mobile ?? false,
    reducedMotion: opts.reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url, { waitUntil: "load" });
  await wait(4000);
  if (opts.reduced) {
    for (let i = 0; i < 4; i++) {
      await page.evaluate((i) => window.scrollTo(0, i * window.innerHeight * 0.9), i);
      await wait(400);
      await page.screenshot({ path: join(out, `${name}-static-${i}.png`) });
    }
  } else {
    for (const p of STORY) {
      await scrollStory(page, p);
      await page.screenshot({ path: join(out, `${name}-story-${String(Math.round(p * 100)).padStart(3, "0")}.png`) });
    }
    for (const sel of SECTIONS) {
      await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        const off =
          sel === ".color-transition" || sel === ".ink-transition"
            ? el.offsetHeight * 0.45
            : sel === ".partners__marquee"
              ? el.offsetHeight / 2 - window.innerHeight / 2
              : 0;
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + off);
      }, sel);
      await wait(1400);
      await page.screenshot({ path: join(out, `${name}-sec-${sel.replace(/[#.]/g, "")}.png`) });
    }
    // Geri dönüş: dizi tersine oynamalı.
    for (const p of [0.7, 0.3, 0]) {
      await scrollStory(page, p);
      await page.screenshot({ path: join(out, `${name}-back-${String(Math.round(p * 100)).padStart(3, "0")}.png`) });
    }
  }
  console.log(name, errors.length ? errors : "no console errors");
  await browser.close();
}

const only = process.env.ONLY;
if (!only || only === "desktop") await run("desktop", { width: 1440, height: 900 });
if (!only || only === "mobile") await run("mobile", { width: 390, height: 844 }, { mobile: true, dpr: 2 });
if (!only || only === "reduced") await run("reduced", { width: 1440, height: 900 }, { reduced: true });
