"""Galeri görselleri: kaynakları kırpar, WebP (640/1280) ve AVIF (1280) üretir.
Kullanım: python scripts/build-gallery.py
"""
from pathlib import Path
from PIL import Image, ImageChops

HOME = Path.home()
V = HOME / "OneDrive/Desktop/Atria_Video_Kareleri"
G = HOME / "OneDrive/Desktop/AtriaLens_Analiz/Drive_Gorseller"
O = HOME / "atriasense-web/public/img"
OUT = Path(__file__).resolve().parent.parent / "public/gallery"
PAPER = (251, 250, 247)

# (çıktı adı, kaynak, kırpma: "auto" = nesneye göre 4:3, None = olduğu gibi)
ITEMS = [
    ("lens-front", V / "1_onden_16x9.png", "auto"),
    ("lens-three-quarter", V / "2_uc_ceyrek_16x9.png", "auto"),
    ("lens-side", V / "3_yandan_16x9.png", "auto"),
    ("lens-rear", V / "4_arkadan_16x9.png", "auto"),
    ("watch-ivory", V / "E_bant_beyaz_100.png", "auto"),
    ("watch-closeup", V / "bant_91.png", None),
    ("watch-navy", V / "D_bant_lacivert_16x9.png", "auto"),
    ("lens-case", G / "hf_20260821_230227_88ff4247-5b41-4bf4-b970-e6aee14f2169 (2).png", None),
    ("lens-navy-views", G / "hf_20260822_182952_e8c62aef-8a82-4248-a133-f070fc053f31 (1).png", None),
    ("lens-concept", O / "atrialens.webp", None),
    ("band-concept", O / "wristband.webp", None),
    ("emblem", O / "emblem.webp", None),
]


def flatten(im: Image.Image, bg) -> Image.Image:
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        base = Image.new("RGBA", im.size, bg + (255,))
        base.alpha_composite(im)
        return base.convert("RGB")
    return im.convert("RGB")


def auto_crop(im: Image.Image) -> Image.Image:
    """Nesnenin sınır kutusunu bulur, %22 pay bırakıp 4:3 kırpar."""
    w, h = im.size
    # Sağ alt köşedeki filigran izini hesaba katma.
    probe = im.crop((0, 0, int(w * 0.9), int(h * 0.94)))
    corner = probe.getpixel((4, 4))
    diff = ImageChops.difference(probe, Image.new("RGB", probe.size, corner)).convert("L")
    bbox = diff.point(lambda v: 255 if v > 28 else 0).getbbox()
    if not bbox:
        return im
    x0, y0, x1, y1 = bbox
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    bw, bh = (x1 - x0) * 1.44, (y1 - y0) * 1.44
    cw = max(bw, bh * 4 / 3)
    ch = cw * 3 / 4
    cw, ch = min(cw, w), min(ch, h)
    if cw / ch > 4 / 3:
        cw = ch * 4 / 3
    else:
        ch = cw * 3 / 4
    left = min(max(cx - cw / 2, 0), w - cw)
    top = min(max(cy - ch / 2, 0), h - ch)
    return im.crop((int(left), int(top), int(left + cw), int(top + ch)))


OUT.mkdir(parents=True, exist_ok=True)
for name, src, mode in ITEMS:
    im = flatten(Image.open(src), (6, 32, 69) if name == "emblem" else PAPER)
    if mode == "auto":
        im = auto_crop(im)
    for width in (640, 1280):
        out = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS) if im.width != width else im
        out.save(OUT / f"{name}-{width}.webp", quality=80, method=6)
    im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS).save(OUT / f"{name}-1280.avif", quality=58)
    print(name, im.size)
