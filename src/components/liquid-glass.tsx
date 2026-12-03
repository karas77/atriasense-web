"use client";

import { useEffect } from "react";
import { applyGlass, supportsSvgBackdrop } from "@/lib/liquid-glass";

/**
 * Sayfadaki tüm `.lg` öğelerine boyutlarına özel kırılma filtresi bağlar.
 * Yalnız Chromium'da ve şeffaflık azaltma kapalıyken çalışır; aksi halde CSS'teki
 * bulanık cam (ya da düz zemin) yedeği kalır. Yeni eklenen öğeler (dil değişimi,
 * diyalog, ışık kutusu) MutationObserver ile, boyut değişimleri ResizeObserver ile izlenir.
 */
export function LiquidGlass() {
  useEffect(() => {
    if (!supportsSvgBackdrop()) return;
    const rt = window.matchMedia("(prefers-reduced-transparency: reduce)");
    if (rt.matches) return;
    document.documentElement.classList.add("lg-svg");

    const pending = new Set<HTMLElement>();
    let raf = 0;
    const flush = () => {
      raf = 0;
      pending.forEach((n) => applyGlass(n));
      pending.clear();
    };
    const queue = (n: HTMLElement) => {
      pending.add(n);
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const ro = new ResizeObserver((entries) => entries.forEach((e) => queue(e.target as HTMLElement)));
    const seen = new WeakSet<HTMLElement>();
    const scan = () => {
      document.querySelectorAll<HTMLElement>(".lg").forEach((n) => {
        if (seen.has(n)) return;
        seen.add(n);
        ro.observe(n);
        queue(n);
      });
    };
    scan();
    let t = 0;
    const mo = new MutationObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(scan, 60);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      ro.disconnect();
      mo.disconnect();
      document.documentElement.classList.remove("lg-svg");
    };
  }, []);
  return null;
}
