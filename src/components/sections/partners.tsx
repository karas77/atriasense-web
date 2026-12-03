"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { X } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/providers/lang-provider";
import type { Partner } from "@/lib/content";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** kgunes markalar şeridindeki dalga (px ve derece). */
const WAVE_Y = [22, 13] as const;
const WAVE_R = [2.4, 1.5] as const;
const DRIFT = 38; // kendiliğinden akış hızı (px/sn)

/**
 * Kurumlar (kgunes "selected-projects__practice" uyarlaması):
 * 1) Neden varız'dan geçiş: iki satırlık ifade karşı yönlerden kayarak soluk griden
 *    fildişine/lime'a döner (scrub .32, top 90% → top 48%).
 * 2) Dalga şeridi: kartlar iki kopya halinde döngüde; konum = kendiliğinden akış +
 *    kaydırma ofseti (quickTo 0.35 sn) + sürükleme (ataletli). Her kart dalga
 *    üzerinde y = 22·sin d + 13·sin 2d, dönüş = 2.4·cos d + 1.5·cos 2d.
 *    Üstüne gelince / odakta / diyalog açıkken akış durur; klavye odağı kartı ortaya
 *    getirir. Hareket azaltmada sabit, saran bir sıra.
 */
export function Partners() {
  const { t, lang } = useLang();
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState<Partner | null>(null);
  const activeRef = useRef(false);
  useEffect(() => {
    activeRef.current = active !== null;
  }, [active]);
  const dragged = useRef(false);
  const items = t.partners.items;

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1) Geçiş satırları
        el.querySelectorAll<HTMLElement>(".partners__line").forEach((line, i) => {
          gsap.fromTo(
            line,
            { autoAlpha: 0.18, color: "#5b6a85", x: i % 2 === 0 ? -42 : 42, y: 28 },
            {
              autoAlpha: 1,
              color: i % 2 === 0 ? "#fefdf0" : "#cdfc8a",
              x: 0,
              y: 0,
              ease: "none",
              scrollTrigger: { trigger: line, start: "top 90%", end: "top 48%", scrub: 0.32 },
            },
          );
        });
        gsap.fromTo(
          el.querySelectorAll(".partners__label, .partners__hint"),
          { autoAlpha: 0, y: 20 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.4,
            ease: "power2.out",
            scrollTrigger: { trigger: ".partners__marquee", start: "top 85%", toggleActions: "play none none reverse" },
          },
        );

        // 2) Dalga şeridi
        const viewport = el.querySelector<HTMLElement>(".partners__viewport")!;
        const rail = el.querySelector<HTMLElement>(".partners__rail")!;
        const cards = Array.from(rail.querySelectorAll<HTMLElement>(".partner-slide"));
        const perCopy = cards.length / 2;
        let loop = 0;
        let left = 0;
        let vw = 0;
        let v: number[] = [];
        let w: number[] = [];
        const measure = () => {
          cards.forEach((c) => (c.style.transform = ""));
          v = cards.map((c) => c.offsetLeft);
          w = cards.map((c) => c.offsetWidth);
          left = viewport.getBoundingClientRect().left;
          vw = window.innerWidth;
          loop = v[perCopy] - v[0];
        };
        // Taban konum: akış + sürükleme; kaydırma ofseti ayrı yumuşatılır.
        const state = { base: 0, scroll: 0 };
        const place = () => {
          if (loop <= 0) return;
          const off = state.base + state.scroll;
          const span = loop * 2;
          const start = -left - 220;
          for (let i = 0; i < cards.length; i++) {
            const s = start - w[i];
            const o = s + ((((v[i] + off - s) % span) + span) % span);
            const d = (o / loop) * Math.PI * 2;
            const y = WAVE_Y[0] * Math.sin(d) + WAVE_Y[1] * Math.sin(2 * d);
            const r = WAVE_R[0] * Math.cos(d) + WAVE_R[1] * Math.cos(2 * d);
            cards[i].style.transform = `translate3d(${(o - v[i]).toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(2)}deg)`;
          }
        };
        /** i. kartın şu anki görünür x konumu (viewport'a göre). */
        const cardX = (i: number) => {
          const off = state.base + state.scroll;
          const span = loop * 2;
          const s = -left - 220 - w[i];
          return left + s + ((((v[i] + off - s) % span) + span) % span);
        };
        measure();
        place();

        const toScroll = gsap.quickTo(state, "scroll", { duration: 0.35, ease: "power1.out", onUpdate: place });
        const isMobile = window.matchMedia("(max-width: 640px)");
        const st = ScrollTrigger.create({
          trigger: viewport,
          start: "top 120%",
          end: "bottom top",
          invalidateOnRefresh: true,
          onRefresh: () => {
            measure();
            place();
          },
          onUpdate: (self) => toScroll(-self.progress * loop * (isMobile.matches ? 1 : 1.8)),
        });

        // Kendiliğinden akış (görünürken, durdurulmadıkça).
        let paused = false;
        let dragging = false;
        let inView = false;
        let inertia: gsap.core.Tween | null = null;
        const tick = (_t: number, dt: number) => {
          if (!inView || paused || dragging || activeRef.current || inertia?.isActive()) return;
          state.base -= (DRIFT * Math.min(dt, 50)) / 1000;
          place();
        };
        gsap.ticker.add(tick);
        const io = new IntersectionObserver(([e]) => (inView = e.isIntersecting), { rootMargin: "100px 0px" });
        io.observe(viewport);

        const onEnter = () => (paused = true);
        const onLeave = () => {
          if (!viewport.contains(document.activeElement)) paused = false;
        };
        viewport.addEventListener("pointerenter", onEnter);
        viewport.addEventListener("pointerleave", onLeave);

        // Klavye: odaklanan kart görünür alanın ortasına kayar.
        const onFocus = (e: FocusEvent) => {
          const card = (e.target as HTMLElement).closest<HTMLElement>(".partner-slide");
          if (!card) return;
          paused = true;
          const i = cards.indexOf(card);
          const target = vw / 2 - w[i] / 2;
          let delta = target - cardX(i);
          delta = ((((delta + loop) % (loop * 2)) + loop * 2) % (loop * 2)) - loop;
          inertia?.kill();
          inertia = gsap.to(state, { base: state.base + delta, duration: 0.6, ease: "power3.out", onUpdate: place });
        };
        const onBlur = (e: FocusEvent) => {
          if (!viewport.contains(e.relatedTarget as Node)) paused = false;
        };
        viewport.addEventListener("focusin", onFocus);
        viewport.addEventListener("focusout", onBlur);

        // Sürükleme + atalet; sürükleme sonrası tıklama yutulur.
        let startX = 0;
        let startBase = 0;
        let lastX = 0;
        let lastT = 0;
        let vel = 0;
        const down = (e: PointerEvent) => {
          if (e.button !== 0 && e.pointerType === "mouse") return;
          dragging = true;
          dragged.current = false;
          inertia?.kill();
          startX = lastX = e.clientX;
          startBase = state.base;
          lastT = performance.now();
          vel = 0;
        };
        const move = (e: PointerEvent) => {
          if (!dragging) return;
          const dx = e.clientX - startX;
          if (!dragged.current && Math.abs(dx) > 6) {
            dragged.current = true;
            viewport.classList.add("is-dragging");
            try {
              viewport.setPointerCapture(e.pointerId);
            } catch {}
          }
          if (!dragged.current) return;
          const now = performance.now();
          vel = 0.4 * vel + (0.6 * (e.clientX - lastX)) / Math.max(1, now - lastT);
          lastX = e.clientX;
          lastT = now;
          state.base = startBase + dx;
          place();
        };
        const up = (e: PointerEvent) => {
          if (!dragging) return;
          dragging = false;
          viewport.classList.remove("is-dragging");
          try {
            if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId);
          } catch {}
          if (!dragged.current) return;
          const fling = gsap.utils.clamp(-2400, 2400, vel * 450);
          inertia = gsap.to(state, {
            base: state.base + fling,
            duration: Math.min(2.2, Math.max(0.5, Math.abs(fling) / 500)),
            ease: "power2.out",
            onUpdate: place,
          });
        };
        viewport.addEventListener("pointerdown", down);
        viewport.addEventListener("pointermove", move);
        viewport.addEventListener("pointerup", up);
        viewport.addEventListener("pointercancel", up);
        const ro = new ResizeObserver(() => {
          measure();
          place();
        });
        ro.observe(viewport);

        return () => {
          gsap.ticker.remove(tick);
          st.kill();
          inertia?.kill();
          io.disconnect();
          ro.disconnect();
          viewport.removeEventListener("pointerenter", onEnter);
          viewport.removeEventListener("pointerleave", onLeave);
          viewport.removeEventListener("focusin", onFocus);
          viewport.removeEventListener("focusout", onBlur);
          viewport.removeEventListener("pointerdown", down);
          viewport.removeEventListener("pointermove", move);
          viewport.removeEventListener("pointerup", up);
          viewport.removeEventListener("pointercancel", up);
          cards.forEach((c) => (c.style.transform = ""));
        };
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  );

  const open = (p: Partner) => {
    // Sürüklemeden hemen sonraki tıklama diyalog açmasın.
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    setActive(p);
  };

  // Sonsuz döngü için liste iki kez çizilir; ikinci kopya ekran okuyucudan ve
  // sekme sırasından gizlenir.
  const renderTrack = (copy: boolean) => (
    <ul className="partners__track" aria-hidden={copy || undefined}>
      {items.map((p) => (
        <li key={p.id} className="partner-slide">
          <button
            type="button"
            className={`${p.width === p.height ? "partner-slide__btn partner-slide__btn--square" : "partner-slide__btn"} lg lg--dark`}
            onClick={() => open(p)}
            tabIndex={copy ? -1 : undefined}
            aria-haspopup="dialog"
            data-lg-strength="1.2"
          >
            <img
              src={p.logo}
              alt={copy ? "" : p.name}
              width={p.width}
              height={p.height}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <section ref={root} data-theme="dark" className="partners" aria-labelledby="partners-heading">
      <div className="partners__statement">
        <p className="partners__line">{t.partners.lineOne}</p>
        <p className="partners__line partners__line--accent">{t.partners.lineTwo}</p>
      </div>

      <h2 id="partners-heading" className="partners__label">
        {t.partners.eyebrow} <span aria-hidden="true">/</span>
      </h2>

      <div className="partners__marquee">
        {/* Cam kartların arkasında kırılmayı görünür kılan ışıklar. */}
        <span className="partners__glow partners__glow--lime" aria-hidden="true" />
        <span className="partners__glow partners__glow--blue" aria-hidden="true" />
        <div className="partners__viewport">
          <div className="partners__rail">
            {renderTrack(false)}
            {renderTrack(true)}
          </div>
        </div>
      </div>
      <p className="partners__hint">{t.partners.hint}</p>

      <Dialog open={active !== null} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent showCloseButton={false} className="partner-dialog">
          {active && (
            <>
              <div className="partner-dialog__logo">
                <img src={active.logo} alt="" width={active.width} height={active.height} />
              </div>
              <p className="partner-dialog__badge">{active.badge}</p>
              <DialogTitle className="partner-dialog__title">{active.title}</DialogTitle>
              <DialogDescription className="partner-dialog__text">{active.text}</DialogDescription>
              <DialogClose
                render={<Button variant="navy" size="icon-pill" className="partner-dialog__close" />}
                aria-label={t.partners.close}
              >
                <X size={18} aria-hidden="true" />
              </DialogClose>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
