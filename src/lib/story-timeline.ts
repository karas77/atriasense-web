/**
 * Ürün hikâyesinin zaman çizelgesi. Tüm değerler sabitlenmiş bölümün kaydırma
 * ilerlemesi (0 → 1) cinsindendir; memo-mind'daki gibi tek bir ScrollTrigger
 * ilerlemesi hem kareyi hem metin katmanlarını sürer.
 */

export const FRAME_COUNT = 265;
/** Gözlüğün arkadan "Ready for AtriaSense?" göründüğü son kare. */
export const LENS_LAST_FRAME = 144;

/** Bölüm yüksekliği (vh). Kaydırma mesafesi = yükseklik − 100vh. */
export const STORY_VH = { desktop: 1000, mobile: 860 } as const;

export const PHASE = {
  /** Hero metni: kare 0 sabit, yazı söner. */
  hero: [0, 0.05],
  /** Gözlük döner: kare 0 → 144. */
  lens: [0.05, 0.47],
  /** Arka görünüm + yeşil HUD yazısı bekler. */
  hold: [0.47, 0.56],
  /**
   * Merceğe giriş, saat belirir ve %100'e dolar: kare 144 → 264.
   * Saat bilgileri halka dolarken belirir (kare ≈180 → ≈247).
   */
  push: [0.56, 0.9],
  /** 0.90 → 1: dolu saat ve bilgiler kısa bir süre bekler, sonra bölüm biter. */
} as const;

/** İlerlemeyi kare konumuna (ondalıklı; ara kareler karıştırılarak çizilir) çevirir. */
export function frameAt(p: number): number {
  const [l0, l1] = PHASE.lens;
  const [p0, p1] = PHASE.push;
  if (p <= l0) return 0;
  if (p < l1) return ((p - l0) / (l1 - l0)) * LENS_LAST_FRAME;
  if (p <= p0) return LENS_LAST_FRAME;
  if (p < p1) return LENS_LAST_FRAME + ((p - p0) / (p1 - p0)) * (FRAME_COUNT - 1 - LENS_LAST_FRAME);
  return FRAME_COUNT - 1;
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** memo-mind'daki yumuşatma: x*x*(3-2x). */
export const smoothstep = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/**
 * Bir katmanın görünürlüğü: [girişBaşı, girişSonu, çıkışBaşı, çıkışSonu].
 * Çıkış verilmezse katman bölüm sonuna kadar kalır. Dönen değer 0 → 1 → 0.
 */
export type Window = readonly [number, number, number?, number?];
export function visibility(p: number, w: Window): { v: number; leaving: boolean } {
  const [a, b, c, d] = w;
  const enter = smoothstep((p - a) / (b - a));
  if (c === undefined || d === undefined || p < c) return { v: enter, leaving: false };
  return { v: enter * (1 - smoothstep((p - c) / (d - c))), leaving: true };
}

/**
 * Saat bilgileri şarj sırasında: kare f'nin ilerlemesi 0.56 + (f − 144) × 0.34 / 120.
 * Başlık ≈ kare 178'de, 01–04 ≈ 195 / 209 / 223 / 237'de başlar; ≈ kare 247'de
 * (halka ~%95) hepsi görünür.
 */
const WATCH_HEAD: Window = [0.655, 0.685];
const WATCH_FEATURES: Window[] = [
  [0.7, 0.725],
  [0.74, 0.765],
  [0.78, 0.805],
  [0.82, 0.845],
];

/** Masaüstü: gözlük özellikleri dört köşede birikir, beklemeden önce birlikte söner. */
const LENS_OUT: [number, number] = [0.445, 0.47];
export const WINDOWS = {
  desktop: {
    hero: [-1, -0.5, 0.004, 0.04] as Window,
    lensHead: [0.05, 0.075, ...LENS_OUT] as Window,
    lens: [
      [0.08, 0.11, ...LENS_OUT],
      [0.17, 0.2, ...LENS_OUT],
      [0.26, 0.29, ...LENS_OUT],
      [0.35, 0.38, ...LENS_OUT],
    ] as Window[],
    watchHead: WATCH_HEAD,
    watch: WATCH_FEATURES,
  },
  /** Mobil: gözlük özellikleri alt alanda tek tek yer değiştirir. */
  mobile: {
    hero: [-1, -0.5, 0.004, 0.04] as Window,
    lensHead: [0.05, 0.075, ...LENS_OUT] as Window,
    lens: [
      [0.08, 0.1, 0.165, 0.18],
      [0.18, 0.2, 0.265, 0.28],
      [0.28, 0.3, 0.365, 0.38],
      [0.38, 0.4, ...LENS_OUT],
    ] as Window[],
    watchHead: WATCH_HEAD,
    watch: WATCH_FEATURES,
  },
};
