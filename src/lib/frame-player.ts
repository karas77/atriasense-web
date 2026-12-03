import { smoothstep } from "@/lib/story-timeline";
import frameBounds from "@/lib/frame-bounds.json";

/** Video zemin rengi (kare kenarlarıyla aynı). */
export const PAPER = "#FBFAF7";
const ASPECT = 16 / 9;
/** Dikey ekranda temel çizim genişliği (ekran genişliğinin katı). */
const PORTRAIT_FIT = 1.18;
const PORTRAIT_CENTER = 0.46;

/**
 * Her karede ürünün sınır kutusu [cx, cy, w, h] (kareye göre 0-1, yumuşatılmış).
 * scripts/measure-frames.py üretir.
 */
const BOUNDS = frameBounds as [number, number, number, number][];

/**
 * Ürün çerçeveleme hedefi (ekrana göre 0-1): ürün kutusunun merkezi (x, y),
 * yüksekliği (h) ve en fazla genişliği (w). Gözlük dönerken kaynağın yakınlaşması
 * ve sağa kayması böylece telafi edilir; ürün metin alanlarına taşmaz.
 */
const FRAMING = {
  lens: { land: { x: 0.5, y: 0.55, h: 0.25, w: 0.4 }, port: { x: 0.5, y: 0.47, h: 0.2, w: 0.86 } },
  watch: { land: { x: 0.5, y: 0.53, h: 0.62, w: 0.32 }, port: { x: 0.5, y: 0.355, h: 0.34, w: 0.64 } },
} as const;

/** Bekleme karesinde (144) gözlüğün hedef boyutu. */
const HOLD = { land: { h: 0.36, w: 0.5 }, port: { h: 0.26, w: 0.94 } } as const;

export type Rect = { x: number; y: number; w: number; h: number };

const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  w: a.w + (b.w - a.w) * t,
  h: a.h + (b.h - a.h) * t,
});

/** Kaynak kareyi, içindeki ürün hedef kutuya oturacak şekilde konumlar. */
function framedRect(cw: number, ch: number, frame: number, kind: keyof typeof FRAMING): Rect {
  const [bx, by, bw, bh] = BOUNDS[Math.min(Math.max(Math.round(frame), 0), BOUNDS.length - 1)];
  const land = cw > ch;
  const t = land ? FRAMING[kind].land : FRAMING[kind].port;
  let th: number = t.h;
  let tw: number = t.w;
  if (kind === "lens" && frame > 138) {
    // Dönüş biterken (metinler sönerken) gözlük büyür: bekleme karesindeki
    // "Ready for AtriaSense?" yazısı okunur olsun.
    const g = smoothstep((frame - 138) / 6);
    const hold = land ? HOLD.land : HOLD.port;
    th += (hold.h - th) * g;
    tw += (hold.w - tw) * g;
  }
  const w = Math.min((th * ch * ASPECT) / bh, (tw * cw) / bw);
  const h = w / ASPECT;
  return { x: t.x * cw - bx * w, y: t.y * ch - by * h, w, h };
}

/** Merceğe giriş için temel çizim: yatayda cover, dikeyde genişliğe sığdırıp cover'a büyür. */
function baseRect(cw: number, ch: number, frame: number): Rect {
  const coverW = Math.max(cw, ch * ASPECT);
  if (cw > ch) {
    const h = coverW / ASPECT;
    return { x: (cw - coverW) / 2, y: (ch - h) / 2, w: coverW, h };
  }
  const k = frame <= 144 ? 0 : smoothstep((frame - 144) / 6);
  const w = cw * PORTRAIT_FIT + (coverW - cw * PORTRAIT_FIT) * k;
  const h = w / ASPECT;
  const cy = ch * (PORTRAIT_CENTER + (0.5 - PORTRAIT_CENTER) * k);
  return { x: (cw - w) / 2, y: cy - h / 2, w, h };
}

/**
 * Kare 1600x900 kaynağın tuvaldeki konumu (CSS pikseli).
 * 0-144: gözlük ortada, sabit görsel boyutta. 144-152: merceğe giriş için kaynak
 * çerçevesine (cover) geçiş. 168-188: saat ortadaki hedef kutuya oturur.
 */
export function frameRect(cw: number, ch: number, frame: number): Rect {
  const lens = frame <= 144 ? 1 : 1 - smoothstep((frame - 144) / 8);
  const watch = frame < 168 ? 0 : smoothstep((frame - 168) / 20);
  if (lens >= 1) return framedRect(cw, ch, frame, "lens");
  if (watch >= 1) return framedRect(cw, ch, frame, "watch");
  let r = baseRect(cw, ch, frame);
  if (lens > 0) r = lerpRect(r, framedRect(cw, ch, 144, "lens"), lens);
  if (watch > 0) r = lerpRect(r, framedRect(cw, ch, frame, "watch"), watch);
  return r;
}

type Options = {
  canvas: HTMLCanvasElement;
  /** `/seq/d` gibi; kareler `0000.webp` … */
  base: string;
  count: number;
  /** Her kare yüklendiğinde (yeniden çizim için). */
  onLoad?: (index: number) => void;
  concurrency?: number;
};

/**
 * Kaydırmayla sürülen kare dizisi oynatıcısı. Kareler kaba → ince sırayla
 * yüklenir; istenen kare yoksa en yakın yüklü kare çizilir. Ondalıklı kare
 * konumunda iki komşu kare karıştırılır (24 fps kaynağı akıcı gösterir).
 */
export class FramePlayer {
  private images: (HTMLImageElement | null)[];
  /** Her karenin tarayıcıda çözülmüş zemin rengi (WebP YUV dönüşümü 1-2 seviye kaydırır). */
  private tints: ([number, number, number] | null)[];
  private probe: CanvasRenderingContext2D | null = null;
  private ctx: CanvasRenderingContext2D;
  private queue: number[] = [];
  private active = 0;
  private destroyed = false;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  private last = "";

  constructor(private opts: Options) {
    this.images = new Array(opts.count).fill(null);
    this.tints = new Array(opts.count).fill(null);
    const ctx = opts.canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("2d context yok");
    this.ctx = ctx;
    this.queue = this.loadOrder();
  }

  /** 0, sonra 32'şer, 16'şar … 1'er adımla: hızlı kaydırmada bile kaba bir dizi hazır. */
  private loadOrder() {
    const seen = new Set<number>();
    const order: number[] = [];
    for (const step of [32, 16, 8, 4, 2, 1]) {
      for (let i = 0; i < this.opts.count; i += step) {
        if (!seen.has(i)) {
          seen.add(i);
          order.push(i);
        }
      }
      const lastIdx = this.opts.count - 1;
      if (!seen.has(lastIdx)) {
        seen.add(lastIdx);
        order.push(lastIdx);
      }
    }
    return order;
  }

  start() {
    const n = this.opts.concurrency ?? 6;
    for (let i = 0; i < n; i++) this.next();
  }

  private next() {
    if (this.destroyed) return;
    const index = this.queue.shift();
    if (index === undefined) return;
    this.active++;
    const img = new Image();
    img.decoding = "async";
    img.src = `${this.opts.base}/${String(index).padStart(4, "0")}.webp`;
    img
      .decode()
      .then(() => {
        if (this.destroyed) return;
        this.images[index] = img;
        this.tints[index] = this.sampleBackground(img);
        this.opts.onLoad?.(index);
      })
      .catch(() => {})
      .finally(() => {
        this.active--;
        this.next();
      });
  }

  /** Karenin kenar şeritlerindeki açık piksellerin medyanı = çözülmüş zemin rengi. */
  private sampleBackground(img: HTMLImageElement): [number, number, number] | null {
    try {
      if (!this.probe) {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 36;
        this.probe = c.getContext("2d", { willReadFrequently: true });
      }
      const p = this.probe;
      if (!p) return null;
      p.drawImage(img, 0, 0, 64, 36);
      const d = p.getImageData(0, 0, 64, 36).data;
      const ch: number[][] = [[], [], []];
      for (let y = 0; y < 36; y++) {
        for (let x = 0; x < 64; x++) {
          if (y > 1 && y < 34 && x > 1 && x < 62) continue;
          const i = (y * 64 + x) * 4;
          if (d[i] + d[i + 1] + d[i + 2] < 720) continue;
          ch[0].push(d[i]);
          ch[1].push(d[i + 1]);
          ch[2].push(d[i + 2]);
        }
      }
      if (ch[0].length < 40) return null;
      const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
      return [med(ch[0]), med(ch[1]), med(ch[2])];
    } catch {
      return null;
    }
  }

  /** Karenin zeminini sayfa rengine tam eşitle (açmak için "lighter", koyulaştırmak için "multiply"). */
  private correct(index: number, r: Rect) {
    const t = this.tints[index];
    if (!t) return;
    const target = [251, 250, 247];
    const delta = target.map((v, i) => v - t[i]);
    const { ctx } = this;
    if (delta.some((d) => d > 0)) {
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = `rgb(${delta.map((d) => Math.max(d, 0)).join(",")})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    if (delta.some((d) => d < 0)) {
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgb(${t.map((v, i) => (delta[i] < 0 ? Math.round((255 * target[i]) / v) : 255)).join(",")})`;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    ctx.globalCompositeOperation = "source-over";
  }

  isLoaded(index: number) {
    return this.images[index] !== null;
  }

  private nearest(index: number) {
    const imgs = this.images;
    if (imgs[index]) return index;
    for (let d = 1; d < imgs.length; d++) {
      if (index - d >= 0 && imgs[index - d]) return index - d;
      if (index + d < imgs.length && imgs[index + d]) return index + d;
    }
    return -1;
  }

  resize() {
    const c = this.opts.canvas;
    this.cssW = c.clientWidth;
    this.cssH = c.clientHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(this.cssW * this.dpr);
    c.height = Math.round(this.cssH * this.dpr);
    this.last = "";
  }

  /** Kare konumunu çizer. İlk kare çizildiyse true döner. */
  render(pos: number): boolean {
    const max = this.opts.count - 1;
    const p = Math.min(Math.max(pos, 0), max);
    const i0 = Math.floor(p);
    const i1 = Math.min(i0 + 1, max);
    const t = p - i0;
    const a = this.nearest(i0);
    if (a < 0 || !this.cssW) return false;
    const blend = a === i0 && t > 0.02 && this.images[i1] !== null && i1 !== i0;
    const key = `${a}|${blend ? i1 : ""}|${blend ? t.toFixed(2) : ""}|${this.cssW}x${this.cssH}`;
    if (key === this.last) return true;
    this.last = key;

    const { ctx, dpr, cssW, cssH } = this;
    const r = frameRect(cssW, cssH, p);
    // Ürünün ekrandaki kutusu: imleç izi ürünün üstüne çizilmesin diye paylaşılır.
    const [bx, by, bw, bh] = BOUNDS[Math.min(Math.max(Math.round(p), 0), BOUNDS.length - 1)];
    this.opts.canvas.dataset.product = [r.x + (bx - bw / 2) * r.w, r.y + (by - bh / 2) * r.h, bw * r.w, bh * r.h]
      .map((v) => v.toFixed(0))
      .join(",");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.drawImage(this.images[a]!, r.x, r.y, r.w, r.h);
    if (blend) {
      ctx.globalAlpha = t;
      ctx.drawImage(this.images[i1]!, r.x, r.y, r.w, r.h);
      ctx.globalAlpha = 1;
    }
    this.correct(a, r);
    // Karenin kenarı ekranın içindeyse zemin rengine yumuşat: ürün küçültülüp
    // ortalandığında da sahne kenardan kenara düz kağıt rengi görünür.
    this.feather(r);
    return true;
  }

  private feather(r: Rect) {
    const { ctx, cssW, cssH } = this;
    const f = Math.min(r.w, r.h) * 0.03; // zemin artık birebir aynı; yalnız ince bir geçiş
    const clear = "rgba(251,250,247,0)";
    const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, PAPER);
      g.addColorStop(1, clear);
      ctx.fillStyle = g;
      ctx.fillRect(rx, ry, rw, rh);
    };
    if (r.y > 0.5) edge(0, r.y, 0, r.y + f, 0, r.y - 1, cssW, f + 1);
    if (r.y + r.h < cssH - 0.5) edge(0, r.y + r.h, 0, r.y + r.h - f, 0, r.y + r.h - f, cssW, f + 1);
    if (r.x > 0.5) edge(r.x, 0, r.x + f, 0, r.x - 1, 0, f + 1, cssH);
    if (r.x + r.w < cssW - 0.5) edge(r.x + r.w, 0, r.x + r.w - f, 0, r.x + r.w - f, 0, f + 1, cssH);
    // Kare dışında kalan alan zaten kağıt rengiyle dolu.
  }

  /** Poster görselini ilk karenin geometrisine oturtur (yükleme sırasında kayma olmasın). */
  placePoster(el: HTMLElement) {
    const c = this.opts.canvas;
    const r = frameRect(c.clientWidth, c.clientHeight, 0);
    Object.assign(el.style, {
      inset: "auto",
      translate: "none",
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
      height: `${r.h}px`,
    });
  }

  destroy() {
    this.destroyed = true;
    this.queue = [];
    this.images = [];
  }
}
