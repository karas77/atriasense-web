"""Her karede ürünün (zemin dışı piksellerin) sınır kutusunu ölçer.

Çıktı: src/lib/frame-bounds.json -> [[cx, cy, w, h], ...] (kaynak kareye göre 0-1).
Gözlük (0-144) ve saat (185-264) bölümleri ayrı ayrı yumuşatılır; aradaki merceğe
giriş kareleri komşu bölümün değerini alır (yalnız geçiş karışımında kullanılır).
Kullanım: python scripts/measure-frames.py
"""
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SEQ = ROOT / "public/seq/d"
OUT = ROOT / "src/lib/frame-bounds.json"
COUNT = 265
LENS = (0, 144)
WATCH = (185, 264)
BG = (252, 250, 248)


def bbox(path: Path):
    im = Image.open(path).convert("RGB")
    w, h = im.size
    small = im.resize((w // 4, h // 4), Image.BILINEAR)
    diff = ImageChops.difference(small, Image.new("RGB", small.size, BG)).convert("L")
    # Gölge ve sıkıştırma gürültüsü kutuyu büyütmesin.
    mask = diff.point(lambda v: 255 if v > 22 else 0).filter(ImageFilter.MinFilter(3))
    box = mask.getbbox()
    sw, sh = small.size
    if not box:
        return [0.5, 0.5, 0.3, 0.3]
    x0, y0, x1, y1 = box
    return [(x0 + x1) / 2 / sw, (y0 + y1) / 2 / sh, (x1 - x0) / sw, (y1 - y0) / sh]


def smooth(rows, radius=5):
    out = []
    for i in range(len(rows)):
        lo, hi = max(0, i - radius), min(len(rows), i + radius + 1)
        win = rows[lo:hi]
        out.append([sum(r[k] for r in win) / len(win) for k in range(4)])
    return out


raw = [bbox(SEQ / f"{i:04d}.webp") for i in range(COUNT)]
lens = smooth(raw[LENS[0] : LENS[1] + 1])
watch = smooth(raw[WATCH[0] : WATCH[1] + 1], radius=8)
bounds = []
for i in range(COUNT):
    if i <= LENS[1]:
        b = lens[i]
    elif i < WATCH[0]:
        b = lens[-1] if i - LENS[1] < WATCH[0] - i else watch[0]
    else:
        b = watch[i - WATCH[0]]
    bounds.append([round(v, 4) for v in b])
OUT.write_text(json.dumps(bounds, separators=(",", ":")), encoding="utf-8")
for i in (0, 40, 80, 120, 144, 185, 220, 264):
    print(i, raw[i], bounds[i])
