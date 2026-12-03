"""Kare zeminini sayfa rengine (#FBFAF7) eşitler ve WebP'ye kodlar.

Videonun kağıt zemini kareden kareye 1-4 seviye oynuyor ve hafif gradyan içeriyor;
sayfa zemininin yanında kare kutusu seçiliyordu. Zemine yakın pikseller (renk farkı
< 4) tam sayfa rengine çekilir, 4-16 arası yumuşakça karıştırılır (gölge kenarları
bantlanmasın), daha uzak pikseller (ürün) olduğu gibi kalır.

Kullanım: python scripts/flatten-frames.py <png klasörü> <çıktı klasörü> <kalite>
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

PAPER = np.array([251, 250, 247], dtype=np.float32)
src, out, quality = Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)

for f in sorted(src.glob("*.png")):
    a = np.asarray(Image.open(f).convert("RGB"), dtype=np.float32)
    # Bu karenin zemini: kenar şeritlerindeki açık piksellerin medyanı.
    border = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bright = border[border.sum(1) > 720]
    bg = np.median(bright, axis=0) if len(bright) > 50 else PAPER
    # Önce tüm kareyi zemin farkı kadar kaydır (ürün renkleri de aynı miktar, ≤ 4 seviye).
    a = a + (PAPER - bg)
    d = np.abs(a - PAPER).max(axis=2, keepdims=True)
    w = np.clip((d - 4) / 12, 0, 1)  # 0 = tam zemin, 1 = ürün
    a = PAPER * (1 - w) + a * w
    Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).save(out / f.with_suffix(".webp").name, quality=quality, method=6)
print(out, len(list(out.glob("*.webp"))))
