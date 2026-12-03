"use client";

import { useEffect, useRef } from "react";

const RADIUS = 120; // izin ortalama yarıçapı (px)
const OPACITY = 0.75; // desen soluklığı
const FADE = 0.035; // izin sönme hızı (küçük = daha uzun iz)
const WORD_H = 8; // ATRIA yazısının yüksekliği (px)

/** Kendi zemini olan kutular: desen bunların üstüne çizilmez. */
const BOXES = [
  ".lg",
  ".site-header",
  ".mobile-nav",
  ".gallery__tile",
  ".gallery__filter",
  ".contact__card",
  ".partner-slide__btn",
  ".lightbox[open]",
  "button",
  "input",
  "textarea",
  "[data-slot=select-trigger]",
  "[data-slot=dialog-content]",
].join(",");
const SKIP_TEXT = "script,style,noscript,.sr-only,.cursor-trail,canvas";

type Box = { x: number; y: number; w: number; h: number; r: number };

/**
 * İmleç izi: gizli "ATRIA" deseni (logodaki yazı, lacivert) farenin geçtiği
 * yerde düzensiz, dağınık lekeler halinde açılır ve yavaşça söner. Sayfa
 * zemininde yaşıyormuş gibi görünsün diye metin satırlarının ve kendi zemini
 * olan kutuların (kartlar, form, menü, düğmeler) üstü her karede boşaltılır.
 * Yalnız ince işaretçide ve hareket azaltma kapalıyken çalışır; dekoratiftir.
 */
export function CursorTrail() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const fine = window.matchMedia("(pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || reduce.matches) return;

    const ctx = canvas.getContext("2d")!;
    const pattern = document.createElement("canvas");
    const mask = document.createElement("canvas");
    const pctx = pattern.getContext("2d")!;
    const mctx = mask.getContext("2d")!;
    const range = document.createRange();
    let dpr = 1;
    let mouse: { x: number; y: number } | null = null;
    let last: { x: number; y: number } | null = null;
    let raf = 0;
    let idle = 0;
    // İzin kapladığı alan (yalnız bununla kesişen metin/kutu ölçülür).
    let area: { x0: number; y0: number; x1: number; y1: number } | null = null;

    // Metin düğümleri: dil değişince ya da DOM güncellenince yeniden toplanır.
    let textNodes: Text[] = [];
    let dirty = true;
    const collect = () => {
      textNodes = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) =>
          n.nodeValue && n.nodeValue.trim() && !n.parentElement?.closest(SKIP_TEXT)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT,
      });
      while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
      dirty = false;
    };
    const mo = new MutationObserver(() => {
      dirty = true;
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });

    const word = new Image();
    word.src = "/img/atria-wordmark.png";

    function drawPattern() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pctx.clearRect(0, 0, w, h);
      if (!word.complete || !word.naturalWidth) return;
      const ww = (WORD_H * word.naturalWidth) / word.naturalHeight;
      const sx = ww + 26;
      const sy = 17;
      pctx.globalAlpha = OPACITY;
      for (let row = 0, y = 6; y < h + sy; row++, y += sy) {
        const off = row % 2 ? sx / 2 : 0; // tuğla dizilimi
        for (let x = -sx + off; x < w + sx; x += sx) pctx.drawImage(word, x, y, ww, WORD_H);
      }
      pctx.globalAlpha = 1;
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [canvas!, pattern, mask]) {
        c.width = window.innerWidth * dpr;
        c.height = window.innerHeight * dpr;
      }
      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawPattern();
    }

    function blob(x: number, y: number, r: number, a: number) {
      const g = mctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(0.45 + Math.random() * 0.2, `rgba(0,0,0,${a * (0.55 + Math.random() * 0.3)})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = g;
      mctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    /** Düzensiz leke: birkaç kaydırılmış, farklı boyutlu leke + kenarda serpinti. */
    function stamp(x: number, y: number) {
      for (let i = 0; i < 3; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * RADIUS * 0.45;
        blob(
          x + Math.cos(ang) * dist,
          y + Math.sin(ang) * dist,
          RADIUS * (0.35 + Math.random() * 0.4),
          0.5 + Math.random() * 0.45,
        );
      }
      for (let i = 0; i < 3; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = RADIUS * (0.55 + Math.random() * 0.6);
        blob(
          x + Math.cos(ang) * dist,
          y + Math.sin(ang) * dist,
          RADIUS * (0.1 + Math.random() * 0.16),
          0.35 + Math.random() * 0.5,
        );
      }
      const e = RADIUS * 1.4;
      area = area
        ? {
            x0: Math.min(area.x0, x - e),
            y0: Math.min(area.y0, y - e),
            x1: Math.max(area.x1, x + e),
            y1: Math.max(area.y1, y + e),
          }
        : { x0: x - e, y0: y - e, x1: x + e, y1: y + e };
    }

    const hits = (r: DOMRect) =>
      !!area &&
      r.width > 0 &&
      r.height > 0 &&
      r.right > area.x0 &&
      r.left < area.x1 &&
      r.bottom > area.y0 &&
      r.top < area.y1;

    /** Hareketli katmanlarda (ürün hikâyesi) görünmeyen metin boşaltılmasın. */
    const visible = (el: Element) => {
      const layer = el.closest<HTMLElement>("[data-win]");
      return !layer || Number(layer.style.opacity || 1) > 0.04;
    };

    function occluders(): Box[] {
      if (!area) return [];
      if (dirty) collect();
      const out: Box[] = [];
      document.querySelectorAll(BOXES).forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!hits(r) || !visible(el)) return;
        const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
        out.push({ x: r.left - 2, y: r.top - 2, w: r.width + 4, h: r.height + 4, r: Math.min(radius + 2, r.height / 2) });
      });
      // Ürün hikâyesindeki gözlük/saat (tuvalde çizilen ürün) de içerik sayılır.
      const stage = document.querySelector<HTMLCanvasElement>(".story__canvas");
      const product = stage?.dataset.product?.split(",").map(Number);
      if (stage && product && product.length === 4) {
        const sr = stage.getBoundingClientRect();
        if (sr.bottom > 0 && sr.top < window.innerHeight) {
          const [px, py, pw, ph] = product;
          out.push({ x: sr.left + px - 12, y: sr.top + py - 12, w: pw + 24, h: ph + 24, r: Math.min(pw, ph) / 2 });
        }
      }
      let lastParent: Element | null = null;
      let parentHit = false;
      for (const node of textNodes) {
        const parent = node.parentElement;
        if (!parent) continue;
        if (parent !== lastParent) {
          lastParent = parent;
          parentHit = hits(parent.getBoundingClientRect()) && visible(parent);
        }
        if (!parentHit) continue;
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (hits(r)) out.push({ x: r.left - 4, y: r.top - 3, w: r.width + 8, h: r.height + 6, r: 4 });
        }
      }
      return out;
    }

    function frame() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      mctx.globalCompositeOperation = "destination-out";
      mctx.fillStyle = `rgba(0,0,0,${FADE})`;
      mctx.fillRect(0, 0, w, h);
      mctx.globalCompositeOperation = "source-over";
      if (mouse) {
        // Hızlı harekette boşluk kalmasın: son konumla arasını doldur.
        const from = last || mouse;
        const d = Math.hypot(mouse.x - from.x, mouse.y - from.y);
        const steps = Math.max(1, Math.ceil(d / 26));
        for (let i = 1; i <= steps; i++) {
          stamp(from.x + ((mouse.x - from.x) * i) / steps, from.y + ((mouse.y - from.y) * i) / steps);
        }
        last = mouse;
        mouse = null;
        idle = 0;
      } else {
        idle++;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(mask, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(pattern, 0, 0);
      // Metnin ve kutuların üstünü boşalt: desen içeriğin arkasında kalır.
      ctx.globalCompositeOperation = "destination-out";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#000";
      ctx.beginPath();
      for (const b of occluders()) ctx.roundRect(b.x, b.y, b.w, b.h, b.r);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      // İz tamamen söndükten sonra döngüyü durdur (boşta işlemci harcamasın).
      if (idle > 160) {
        raf = 0;
        area = null;
        mctx.clearRect(0, 0, w, h);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      } else {
        raf = requestAnimationFrame(frame);
      }
    }

    // İz görünürken sayfa kayarsa altındaki metin/kutular değişir: yeniden boşalt.
    const wake = () => {
      if (!raf && area) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse = { x: e.clientX, y: e.clientY };
      idle = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onLeave = () => {
      last = null;
    };

    word.onload = drawPattern;
    resize();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", wake);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="cursor-trail" aria-hidden="true" />;
}
