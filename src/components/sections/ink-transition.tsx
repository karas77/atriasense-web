"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Amblemin belirmeye başladığı nokta: bölüm üstü ekranın %35'inde (mürekkep ortayı kaplarken). */
const IN = 0.35;

/**
 * Kağıt → lacivert geçişi (Neden varız girişi), lacivert → kağıt geçişinin aynası.
 *
 * - 100svh bölüm, yapışkan değil. Üst kenarı yumuşak gradyanlı lacivert "mürekkep"
 *   katmanı, bölüm ekrana girerken ("top bottom") yükselir ve bölüm üst kenara
 *   ulaştığında ("top top") ekranı tamamen kaplar. Gradyan bölümün üstündeki ürün
 *   hikâyesinin sonuna taşabilir (clip-path yukarı açık), böylece sert kenar oluşmaz.
 * - Amblem bölümün içinde kaymaz: ekranın ortasına SABİTTİR (position: fixed), bu
 *   yüzden menünün altına giremez. Mürekkep ortayı kaplarken belirir, Neden varız
 *   içeriği alttan gelirken küçülerek söner (About "top bottom" → "top 45%").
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
        const about = document.getElementById("hakkimizda");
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
        // Tek zaman çizelgesi: giriş (mürekkep ortayı kaplarken) + çıkış (içerik gelirken).
        // İki ayrı fromTo aynı özelliği yarıştırırdı; burada konum doğrudan hesaplanır.
        const show = ScrollTrigger.create({
          trigger: el,
          start: `top ${IN * 100}%`,
          endTrigger: about ?? el,
          end: about ? "top 45%" : "bottom top",
          scrub: 0.3,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            // Bölüm "top 35%" → "top top" aralığı giriş, About "top bottom" → "top 45%"
            // aralığı çıkış. İkisi arası (bölüm üstte, About altta) tam görünür.
            const vh = window.innerHeight;
            const total = self.end - self.start;
            const inEnd = (vh * IN) / total;
            const outStart = (vh * IN + el.offsetHeight - vh) / total;
            const p = self.progress;
            let a: number;
            let s: number;
            if (p < inEnd) {
              const t = p / inEnd;
              a = t;
              s = 0.86 + 0.14 * t;
            } else if (p < outStart) {
              a = 1;
              s = 1;
            } else {
              const t = Math.min(1, (p - outStart) / Math.max(0.0001, 1 - outStart));
              a = 1 - t;
              s = 1 - 0.1 * t;
            }
            gsap.set(mark, { autoAlpha: a, scale: s });
          },
          onLeave: () => gsap.set(mark, { autoAlpha: 0 }),
          onLeaveBack: () => gsap.set(mark, { autoAlpha: 0 }),
        });
        sync();
        return () => show.kill();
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
      <div className="ink-transition__ink" />
      <img className="ink-transition__mark" src="/img/emblem-256.webp" alt="" width={256} height={256} loading="lazy" />
    </section>
  );
}
