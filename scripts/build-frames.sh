#!/usr/bin/env bash
# Kaydırma dizisi kareleri (tüm 265 kaynak kare; ara kareler tuvalde karıştırılarak üretilir): atria_birlesik.mp4 -> WebP (masaüstü + mobil) ve hareketsiz görseller.
# Kullanım: bash scripts/build-frames.sh [video yolu]
set -euo pipefail
SRC="${1:-$HOME/OneDrive/Desktop/Atria_Video_Kareleri/atria_birlesik.mp4}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
D="$ROOT/public/seq/d"; M="$ROOT/public/seq/m"; IMG="$ROOT/public/img"
rm -rf "$D" "$M"; mkdir -p "$D" "$M" "$IMG"
# Sağ/alt kenardaki filigran izini kırp (16:9 korunur).
CROP="crop=1824:1026:0:0"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/d" "$TMP/m" "$TMP/s" "$TMP/so"
ffmpeg -v error -y -i "$SRC" -vf "$CROP,scale=1600:900:flags=lanczos" -start_number 0 "$TMP/d/%04d.png"
ffmpeg -v error -y -i "$SRC" -vf "$CROP,scale=960:540:flags=lanczos" -start_number 0 "$TMP/m/%04d.png"
# Zemin rengini sayfa rengine (#FBFAF7) eşitle ve WebP'ye kodla.
PY="${PYTHON:-python}"
"$PY" "$ROOT/scripts/flatten-frames.py" "$TMP/d" "$D" 72
"$PY" "$ROOT/scripts/flatten-frames.py" "$TMP/m" "$M" 70
# Hareketsiz görseller (reduced-motion ve poster): aynı karelerden.
cp "$TMP/d/0000.png" "$TMP/s/lens-front.png"
cp "$TMP/d/0144.png" "$TMP/s/lens-ready.png"
cp "$TMP/d/0264.png" "$TMP/s/watch.png"
"$PY" "$ROOT/scripts/flatten-frames.py" "$TMP/s" "$TMP/so" 82
for n in lens-front lens-ready watch; do cp "$TMP/so/$n.webp" "$IMG/still-$n.webp"; done
echo "desktop: $(ls "$D" | wc -l) kare, $(du -sh "$D" | cut -f1)"
echo "mobile:  $(ls "$M" | wc -l) kare, $(du -sh "$M" | cut -f1)"
