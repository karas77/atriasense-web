"use client";

import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useLang } from "@/components/providers/lang-provider";
import { FramePlayer } from "@/lib/frame-player";
import { FRAME_COUNT, WINDOWS, frameAt, visibility, type Window } from "@/lib/story-timeline";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Masaüstü düzeni (CSS'teki `.story` medya sorgusuyla aynı). */
const WIDE_QUERY = "(min-width: 900px) and (orientation: landscape)";

const num = (i: number) => String(i + 1).padStart(2, "0");

/**
 * Ürün hikâyesi: 100svh yapışkan sahne + uzun kaydırma izi. Tek bir
 * ScrollTrigger (start "top top", end "bottom bottom") ilerlemesi hem tuvaldeki
 * kareyi hem de metin katmanlarını sürer. Hareket azaltma tercihinde sahne hiç
 * kurulmaz; CSS hareketsiz görselleri ve tüm metni gösterir.
 */
export function ProductStory() {
  const { t } = useLang();
  const root = useRef<HTMLElement>(null);
  const s = t.story;

  useGSAP(
    () => {
      const el = root.current;
      if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const track = el.querySelector<HTMLElement>(".story__track")!;
      const canvas = el.querySelector<HTMLCanvasElement>(".story__canvas")!;
      const poster = el.querySelector<HTMLElement>(".story__poster")!;
      const layers = Array.from(el.querySelectorAll<HTMLElement>("[data-win]"));

      const wideMq = window.matchMedia(WIDE_QUERY);
      // Küçük ekranlarda daha hafif kare seti (960 px), aynı kare sayısı.
      const small = Math.min(window.innerWidth, window.innerHeight) < 600 || !wideMq.matches;
      let progress = 0;
      let raf = 0;
      let shown = false;
      // Kaydırma durunca en yakın tam kareye otur: iki karenin karışımı (hayalet
      // görüntü) yalnız hareket sırasında görünür.
      let settled = true;
      let settleTimer = 0;

      const player = new FramePlayer({
        canvas,
        base: small ? "/seq/m" : "/seq/d",
        count: FRAME_COUNT,
        onLoad: () => schedule(),
      });

      const windowFor = (key: string): Window | undefined => {
        const set = wideMq.matches ? WINDOWS.desktop : WINDOWS.mobile;
        const [name, idx] = key.split("-");
        if (name === "lens" || name === "watch") return set[name][Number(idx)];
        return set[name as "hero" | "lensHead" | "watchHead"];
      };

      const draw = () => {
        raf = 0;
        const pos = frameAt(progress);
        if (player.render(settled ? Math.round(pos) : pos) && !shown) {
          shown = true;
          poster.style.opacity = "0";
        }
        const rise = wideMq.matches ? 56 : 34;
        for (const layer of layers) {
          const w = windowFor(layer.dataset.win!);
          if (!w) continue;
          const { v, leaving } = visibility(progress, w);
          const y = leaving ? -(1 - v) * rise * 0.5 : (1 - v) * rise;
          layer.style.opacity = v.toFixed(3);
          layer.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
          layer.style.pointerEvents = v > 0.5 ? "auto" : "none";
        }
      };
      function schedule() {
        if (!raf) raf = requestAnimationFrame(draw);
      }

      const onResize = () => {
        player.resize();
        if (!shown) player.placePoster(poster);
        schedule();
      };
      player.resize();
      player.placePoster(poster);
      player.start();
      window.addEventListener("resize", onResize);
      wideMq.addEventListener("change", onResize);

      const st = ScrollTrigger.create({
        trigger: track,
        start: "top top",
        end: "bottom bottom",
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress = self.progress;
          settled = false;
          window.clearTimeout(settleTimer);
          settleTimer = window.setTimeout(() => {
            settled = true;
            schedule();
          }, 140);
          schedule();
        },
        onRefresh: (self) => {
          progress = self.progress;
          schedule();
        },
      });
      progress = st.progress;
      draw();

      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(settleTimer);
        window.removeEventListener("resize", onResize);
        wideMq.removeEventListener("change", onResize);
        st.kill();
        player.destroy();
        for (const layer of layers) layer.removeAttribute("style");
        poster.removeAttribute("style");
      };
    },
    { scope: root },
  );

  return (
    <section id="top" ref={root} data-theme="light" className="story" aria-label={s.label}>
      <div className="story__track">
        <div className="story__stage">
          {/* İlk kare: tuval hazır olana kadar aynı geometriyle görünür. */}
          <img
            className="story__poster"
            src="/img/still-lens-front.webp"
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
          />
          <canvas className="story__canvas" aria-hidden="true" />

          <div className="story__hero" data-win="hero">
            <div className="story__hero-top">
              <p className="story__eyebrow" lang="en">{s.hero.eyebrow}</p>
              <h1 className="story__title">{`${s.hero.lineOne} ${s.hero.lineTwo}`}</h1>
            </div>
            <div className="story__hero-bottom">
              <p className="story__lead">{s.hero.lead}</p>
              <p className="story__hint" aria-hidden="true">
                <span className="story__hint-line" />
                {s.hero.hint}
              </p>
            </div>
          </div>

          <div className="story__head story__head--lens" data-win="lensHead">
            <p className="story__eyebrow" lang="en">{s.lens.name}</p>
            <h2 className="story__heading">{s.lens.heading}</h2>
          </div>
          <ol className="story__features story__features--lens">
            {s.lens.features.map((f, i) => (
              <li key={f.title} className={`story__feature story__feature--${i} lg`} data-win={`lens-${i}`} data-lg-svg="off">
                <span className="story__num" aria-hidden="true">
                  {num(i)}
                </span>
                <h3 className="story__feature-title">
                  <span className="story__dot" aria-hidden="true" />
                  {f.title}
                </h3>
                <p className="story__feature-text">{f.text}</p>
              </li>
            ))}
          </ol>
          <p className="sr-only">{s.lens.ready}</p>

          <div className="story__head story__head--watch" data-win="watchHead">
            <p className="story__eyebrow" lang="en">{s.watch.name}</p>
            <h2 className="story__heading">{s.watch.heading}</h2>
            <p className="story__head-lead">{s.watch.lead}</p>
          </div>
          <ol className="story__features story__features--watch">
            {s.watch.features.map((f, i) => (
              <li key={f.title} className={`story__feature story__feature--${i} lg`} data-win={`watch-${i}`} data-lg-svg="off">
                <span className="story__num" aria-hidden="true">
                  {num(i)}
                </span>
                <h3 className="story__feature-title">
                  <span className="story__dot" aria-hidden="true" />
                  {f.title}
                </h3>
                <p className="story__feature-text">{f.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Hareket azaltma: sabitleme yok; hareketsiz görseller + tüm metin. */}
      <div className="story-static">
        <div className="story-static__hero">
          <p className="story__eyebrow" lang="en">{s.hero.eyebrow}</p>
          <h1 className="story__title">{`${s.hero.lineOne} ${s.hero.lineTwo}`}</h1>
          <p className="story__lead">{s.hero.lead}</p>
        </div>
        <div className="story-static__block">
          <img src="/img/still-lens-front.webp" alt={t.gallery.items.find((g) => g.id === "lens-front")?.alt ?? ""} width={1600} height={900} loading="lazy" />
          <div>
            <p className="story__eyebrow" lang="en">{s.lens.name}</p>
            <h2 className="story__heading">{s.lens.heading}</h2>
            <ol className="story-static__list">
              {s.lens.features.map((f, i) => (
                <li key={f.title}>
                  <span className="story__num" aria-hidden="true">
                    {num(i)}
                  </span>
                  <h3>{f.title}</h3>
                  <span>{f.text}</span>
                </li>
              ))}
            </ol>
          </div>
          <img src="/img/still-lens-ready.webp" alt={s.lens.ready} width={1600} height={900} loading="lazy" />
        </div>
        <div className="story-static__block">
          <img src="/img/still-watch.webp" alt={t.gallery.items.find((g) => g.id === "watch-ivory")?.alt ?? ""} width={1600} height={900} loading="lazy" />
          <div>
            <p className="story__eyebrow" lang="en">{s.watch.name}</p>
            <h2 className="story__heading">{s.watch.heading}</h2>
            <p className="story__head-lead">{s.watch.lead}</p>
            <ol className="story-static__list">
              {s.watch.features.map((f, i) => (
                <li key={f.title}>
                  <span className="story__num" aria-hidden="true">
                    {num(i)}
                  </span>
                  <h3>{f.title}</h3>
                  <span>{f.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
