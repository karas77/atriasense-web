/**
 * Liquid glass (iOS 26 benzeri) — SVG `feDisplacementMap` ile gerçek kırılma.
 *
 * Her `.lg` öğesi için, öğenin boyutu ve köşe yarıçapından yuvarlatılmış dikdörtgen
 * SDF'si hesaplanır ve bir bükme haritasına (R = x, G = y) yazılır: ortası nötr, kenara
 * yaklaştıkça içe doğru örnekleme artar (mercek gibi arka plan kenarda esner). Harita üç
 * kez farklı ölçekle uygulanıp R/G/B kanalları ayrı alınır (hafif renk ayrışması).
 * Filtre `backdrop-filter: url(#id)` ile bağlanır; bu yalnız Chromium'da çizilir, diğer
 * tarayıcılar CSS'teki bulanık cam yedeğinde kalır.
 */

const NS = "http://www.w3.org/2000/svg";
const cache = new Map<string, string>();
let defs: SVGDefsElement | null = null;
let counter = 0;

export function supportsSvgBackdrop() {
  if (typeof navigator === "undefined") return false;
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
  if (brands) return brands.some((b) => /Chromium|Google Chrome|Microsoft Edge/.test(b.brand));
  return /Chrome\//.test(navigator.userAgent) && !/Firefox|FxiOS|EdgiOS|CriOS/.test(navigator.userAgent);
}

function ensureDefs() {
  if (defs?.isConnected) return defs;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.position = "absolute";
  svg.style.pointerEvents = "none";
  defs = document.createElementNS(NS, "defs");
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return defs;
}

/** Yuvarlatılmış dikdörtgenin kenar bandında içe dönük bükme haritası (PNG data URL). */
function displacementMap(w: number, h: number, r: number, bezel: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const hw = w / 2;
  const hh = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hw;
      const py = y + 0.5 - hh;
      const qx = Math.abs(px) - (hw - r);
      const qy = Math.abs(py) - (hh - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const outside = Math.hypot(ox, oy);
      const sdf = outside + Math.min(Math.max(qx, qy), 0) - r; // içeride negatif
      const t = -sdf; // kenara uzaklık
      let dx = 0;
      let dy = 0;
      if (t < bezel) {
        // Kenara yaklaştıkça yumuşak artan güç (dairesel kesitli mercek profili).
        const k = 1 - Math.max(t, 0) / bezel;
        const s = 1 - Math.sqrt(1 - k * k);
        let nx: number;
        let ny: number;
        if (qx > 0 && qy > 0) {
          nx = ox / (outside || 1);
          ny = oy / (outside || 1);
        } else if (qx > qy) {
          nx = 1;
          ny = 0;
        } else {
          nx = 0;
          ny = 1;
        }
        nx *= Math.sign(px) || 1;
        ny *= Math.sign(py) || 1;
        dx = -nx * s;
        dy = -ny * s;
      }
      const i = (y * w + x) * 4;
      d[i] = Math.round(128 + dx * 127);
      d[i + 1] = Math.round(128 + dy * 127);
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

function el<K extends string>(name: K, attrs: Record<string, string | number>) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/** Boyuta özel filtreyi (gerekirse) oluşturur ve kimliğini döndürür. */
export function glassFilter(w: number, h: number, r: number, strength = 1, blur = 1.2, lite = false) {
  const W = Math.max(8, Math.round(w / 2) * 2);
  const H = Math.max(8, Math.round(h / 2) * 2);
  const R = Math.min(Math.round(r), W / 2, H / 2);
  const key = `${W}x${H}r${R}s${strength}b${blur}${lite ? "l" : ""}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const id = `lg-${++counter}`;
  const bezel = Math.max(6, Math.min(28, Math.min(W, H) * 0.42));
  const scale = bezel * 1.5 * strength;
  const f = el("filter", {
    id,
    x: 0,
    y: 0,
    width: W,
    height: H,
    filterUnits: "userSpaceOnUse",
    primitiveUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
  });
  f.appendChild(el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: blur, result: "blur" }));
  const image = el("feImage", { x: 0, y: 0, width: W, height: H, preserveAspectRatio: "none", result: "map" });
  image.setAttribute("href", displacementMap(W, H, R, bezel));
  f.appendChild(image);
  if (lite) {
    // Hafif sürüm (geniş öğeler, sürekli değişen arka plan): tek bükme, renk ayrışması
    // kenar parlamasına bırakılır. Kare süresini yaklaşık yarıya indirir.
    f.appendChild(
      el("feDisplacementMap", { in: "blur", in2: "map", scale: scale.toFixed(1), xChannelSelector: "R", yChannelSelector: "G", result: "d" }),
    );
    f.appendChild(el("feColorMatrix", { in: "d", type: "saturate", values: "1.35" }));
    ensureDefs().appendChild(f);
    cache.set(key, id);
    return id;
  }
  const channels = [
    ["1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", 1],
    ["0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", 0.93],
    ["0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", 0.86],
  ] as const;
  channels.forEach(([matrix, k], i) => {
    f.appendChild(
      el("feDisplacementMap", {
        in: "blur",
        in2: "map",
        scale: (scale * k).toFixed(1),
        xChannelSelector: "R",
        yChannelSelector: "G",
        result: `d${i}`,
      }),
    );
    f.appendChild(el("feColorMatrix", { in: `d${i}`, type: "matrix", values: matrix, result: `c${i}` }));
  });
  f.appendChild(el("feBlend", { in: "c0", in2: "c1", mode: "screen", result: "c01" }));
  f.appendChild(el("feBlend", { in: "c01", in2: "c2", mode: "screen", result: "rgb" }));
  f.appendChild(el("feColorMatrix", { in: "rgb", type: "saturate", values: "1.35" }));
  ensureDefs().appendChild(f);
  cache.set(key, id);
  return id;
}

/** Bir `.lg` öğesine boyutuna uygun filtreyi bağlar. */
export function applyGlass(node: HTMLElement) {
  const w = node.offsetWidth;
  const h = node.offsetHeight;
  if (w < 8 || h < 8) return;
  const cs = getComputedStyle(node);
  const r = parseFloat(cs.borderTopLeftRadius) || 0;
  // Düz zeminli, kaydırmayla sürekli hareket eden öğelerde (ürün hikâyesi kartları)
  // kırılma görünmez ama pahalıdır: yalnız bulanık cam yedeği kalır.
  if (node.dataset.lgSvg === "off") return;
  const strength = Number(node.dataset.lgStrength || 1);
  const blur = Number(node.dataset.lgBlur || 1.2);
  const id = glassFilter(w, h, Math.min(r, h / 2, w / 2), strength, blur, node.dataset.lgQuality === "lite");
  node.style.setProperty("--lg-backdrop", `url(#${id})`);
  node.dataset.lgOn = "";
}
