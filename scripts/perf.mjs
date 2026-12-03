// Kaba kare süresi ölçümü: ürün hikâyesi boyunca tekerlekle kaydırırken rAF aralıkları.
// Kullanım: node scripts/perf.mjs [url] [cpu yavaşlatma katsayısı]
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://localhost:3300/";
const throttle = Number(process.argv[3] ?? 1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function measure(label, css) {
  const browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  await page.goto(url, { waitUntil: "load" });
  await wait(5000);
  if (css) await page.addStyleTag({ content: css });
  if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  await page.mouse.move(700, 450);
  await page.evaluate(() => {
    window.__ft = [];
    let last = performance.now();
    const loop = (t) => {
      window.__ft.push(t - last);
      last = t;
      if (window.__ft.length < 100000) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  // ≈ 8 sn boyunca sabit hızla kaydır (hikâyenin büyük kısmı).
  for (let i = 0; i < 480; i++) {
    await page.mouse.wheel(0, 40);
    await wait(16);
  }
  await wait(500);
  const ft = await page.evaluate(() => window.__ft.slice(5));
  const sorted = [...ft].sort((a, b) => a - b);
  const avg = ft.reduce((a, b) => a + b, 0) / ft.length;
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const slow = ft.filter((x) => x > 25).length / ft.length;
  console.log(
    `${label}: kare ${ft.length}, ort ${avg.toFixed(1)} ms (${(1000 / avg).toFixed(0)} fps), p95 ${p95.toFixed(1)} ms, >25ms %${(slow * 100).toFixed(1)}`,
  );
  await browser.close();
}

const OFF = "{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}";
const BLUR = "{backdrop-filter:blur(14px) saturate(1.7)!important}";
const variants = (process.env.VARIANTS ?? "on,off").split(",");
const table = {
  on: ["glass açık", ""],
  off: ["glass kapalı", `.lg${OFF}`],
  cardsBlur: ["kartlar yalnız blur", `.story__feature.lg${BLUR}`],
  headerBlur: ["menü yalnız blur", `.site-header.lg${BLUR}`],
  bothBlur: ["kartlar+menü blur", `.story__feature.lg${BLUR} .site-header.lg${BLUR}`],
};
for (const v of variants) await measure(`${table[v][0]} (cpu x${throttle})`, table[v][1]);
