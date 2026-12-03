"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Kağıt → lacivert geçişi: lacivert → bej "kağıt" geçişinin (color-transition) aynası.
 * 100svh bölüm (yapışkan değil: Neden varız ardından boşluksuz gelir); üst kenarı yumuşak
 * gradyanlı lacivert "mürekkep" katmanı, bölüm ekrana girerken yPercent 65 → −40
 * yükselir ve bölüm ekranı tam kapladığında (top top) tamamen laciverttir. Ortadaki
 * amblem mürekkeple belirir, bölüm yukarı kayarken menüye ulaşmadan söner. Menü teması mürekkebin yarı saydam noktası menüye
 * ulaşınca koyuya döner. Hareket azaltmada düz bir gradyan bant kalır.
 */
export function InkTransition() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const ink = el.querySelector<HTMLElement>(".ink-transition__ink")!;
        const mark = el.querySelector<HTMLElement>(".ink-transition__mark")!;
        const sync = () => {
          const r = ink.getBoundingClientRect();
          el.dataset.theme = r.top + r.height * 0.22 <= 80 ? "dark" : "light";
        };
        gsap.fromTo(
          ink,
          // y: 0 şart (CSS'teki translateY yüzdesi GSAP'a piksel olarak okunmasın).
          { y: 0, yPercent: 65 },
          {
            y: 0,
            yPercent: -40,
            ease: "none",
            onUpdate: sync,
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "top top",
              scrub: true,
              invalidateOnRefresh: true,
              onRefresh: sync,
            },
          },
        );
        // Amblem: mürekkep ortayı kaplarken belirir, bölüm yukarı kaymaya başlayınca
        // (menüye ulaşmadan, Neden varız içeriği gelmeden) küçülerek söner.
        gsap
          .timeline({
            scrollTrigger: { trigger: el, start: "top 55%", end: "top -35%", scrub: 0.4 },
          })
          .fromTo(mark, { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, ease: "power1.out", duration: 0.55 })
          .to(mark, { autoAlpha: 0, scale: 0.9, ease: "power1.in", duration: 0.45 }, 0.62);
        sync();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={root} data-theme="light" className="ink-transition" aria-hidden="true">
      <div className="ink-transition__stage">
        <div className="ink-transition__ink" />
        <img className="ink-transition__mark" src="/img/emblem-256.webp" alt="" width={256} height={256} loading="lazy" />
      </div>
    </section>
  );
}
