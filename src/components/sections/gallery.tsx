"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useLang } from "@/components/providers/lang-provider";
import { useLenis } from "@/components/providers/smooth-scroll";
import type { GalleryCategory, GalleryItem } from "@/lib/content";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type Filter = "all" | GalleryCategory;
const FILTERS: Filter[] = ["all", "lens", "watch"];
const src = (id: string, w: 640 | 1280) => `/gallery/${id}-${w}.webp`;

/**
 * "Ürünler": ürün fotoğrafları galerisi. Süzgeç düğmeleri (aria-pressed),
 * bento ızgara ve yerel <dialog> ışık kutusu (odak hapsi + Esc yerleşik;
 * ← → ile gezinme, kapanınca odak tıklanan karta döner).
 */
export function Gallery() {
  const { t, lang } = useLang();
  const g = t.gallery;
  const lenis = useLenis();
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState<number | null>(null);

  const items: GalleryItem[] = filter === "all" ? g.items : g.items.filter((i) => i.category === filter);
  const current = index === null ? null : items[index];

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          el.querySelectorAll(".gallery__reveal"),
          { y: 40, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.08,
            scrollTrigger: { trigger: el, start: "top 80%", toggleActions: "play none none reverse" },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  );

  const open = (i: number, button: HTMLButtonElement) => {
    opener.current = button;
    setIndex(i);
  };
  // İçerik çizildikten sonra aç: showModal ilk odaklanabilir öğeye (Kapat) odaklanır.
  useEffect(() => {
    const dlg = dialog.current;
    if (index !== null && dlg && !dlg.open) {
      dlg.showModal();
      lenis?.stop();
    }
  }, [index, lenis]);
  const close = useCallback(() => dialog.current?.close(), []);
  const step = useCallback(
    (d: number) => setIndex((i) => (i === null ? i : (i + d + items.length) % items.length)),
    [items.length],
  );

  useEffect(() => {
    const dlg = dialog.current;
    if (!dlg) return;
    const onClose = () => {
      setIndex(null);
      lenis?.start();
      opener.current?.focus({ preventScroll: true });
    };
    dlg.addEventListener("close", onClose);
    return () => dlg.removeEventListener("close", onClose);
  }, [lenis]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };

  return (
    <section id="urunler" ref={root} tabIndex={-1} data-theme="light" className="gallery" aria-labelledby="gallery-heading">
      <div className="gallery__head">
        <p className="gallery__eyebrow gallery__reveal">{g.eyebrow}</p>
        <h2 id="gallery-heading" className="gallery__heading gallery__reveal">
          {g.heading}
        </h2>
        <p className="gallery__intro gallery__reveal">{g.intro}</p>
        <div className="gallery__filters gallery__reveal" role="group" aria-label={g.filterLabel}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className="gallery__filter lg lg--clear"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {g.filters[f]}
            </button>
          ))}
        </div>
      </div>

      <ul className="gallery__grid" aria-live="polite">
        {items.map((item, i) => (
          <li key={item.id} className={`gallery__item gallery__item--${item.size}`}>
            <button
              type="button"
              className={`gallery__tile gallery__tile--${item.fit}`}
              onClick={(e) => open(i, e.currentTarget)}
              aria-haspopup="dialog"
            >
              <picture>
                <source type="image/avif" srcSet={`/gallery/${item.id}-1280.avif 1280w`} sizes="(min-width: 900px) 50vw, 100vw" />
                <img
                  src={src(item.id, 640)}
                  srcSet={`${src(item.id, 640)} 640w, ${src(item.id, 1280)} 1280w`}
                  sizes="(min-width: 900px) 50vw, 100vw"
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <span className="gallery__caption">
                <span>{item.caption}</span>
                <Maximize2 size={16} aria-hidden="true" />
                <span className="sr-only">, {g.open}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={current?.caption ?? g.heading}
        onKeyDown={onKeyDown}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {current && index !== null && (
          <div className="lightbox__inner">
            <figure className="lightbox__figure">
              <picture>
                <source type="image/avif" srcSet={`/gallery/${current.id}-1280.avif`} />
                <img
                  key={current.id}
                  src={src(current.id, 1280)}
                  alt={current.alt}
                  width={current.width}
                  height={current.height}
                />
              </picture>
              <figcaption className="lightbox__caption">
                <span>{current.caption}</span>
                <span className="lightbox__count" aria-live="polite">
                  {index + 1} {g.of} {items.length}
                </span>
              </figcaption>
            </figure>
            <button type="button" className="lg lg--dark lightbox__btn lightbox__close" onClick={close} aria-label={g.close}>
              <X size={20} aria-hidden="true" />
            </button>
            <button type="button" className="lg lg--dark lightbox__btn lightbox__prev" onClick={() => step(-1)} aria-label={g.prev}>
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <button type="button" className="lg lg--dark lightbox__btn lightbox__next" onClick={() => step(1)} aria-label={g.next}>
              <ChevronRight size={22} aria-hidden="true" />
            </button>
          </div>
        )}
      </dialog>
    </section>
  );
}
