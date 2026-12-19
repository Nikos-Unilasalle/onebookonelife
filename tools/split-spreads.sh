#!/bin/bash
# Turn a PDF made of double-page spreads into a single-page PDF,
# dropping halves that are (almost) blank, e.g. beside the front and back covers.
# Usage: tools/split-spreads.sh input.pdf output.pdf [single_page_width_px=1300] [jpeg_quality=82]
set -euo pipefail
in="$1"; out="$2"; width="${3:-1300}"; q="${4:-82}"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
pt=$(gs -q -dNODISPLAY -dNOSAFER -c "($in) (r) file runpdfbegin 1 pdfgetpage /MediaBox pget pop aload pop exch pop sub abs = quit" 2>/dev/null | tail -1)
dpi=$(python3 -c "print(round(2 * $width / ($pt / 72), 2))")
gs -q -dNOPAUSE -dBATCH -sDEVICE=png16m -r"$dpi" -dTextAlphaBits=4 -dGraphicsAlphaBits=4 -sOutputFile="$tmp/s-%03d.png" "$in"
n=0
for f in "$tmp"/s-*.png; do
  for half in 0 1; do
    w=$(magick identify -format '%w' "$f"); h=$(magick identify -format '%h' "$f"); hw=$((w / 2))
    magick "$f" -crop "${hw}x${h}+$((half * hw))+0" +repage "$tmp/h.png"
    # keep the half unless it is practically empty (std-dev of brightness ~ 0)
    sd=$(magick "$tmp/h.png" -colorspace gray -format '%[fx:standard_deviation]' info:)
    if python3 -c "import sys; sys.exit(0 if $sd > 0.01 else 1)"; then
      n=$((n + 1)); mv "$tmp/h.png" "$tmp/p-$(printf %03d $n).png"
    fi
  done
done
magick "$tmp"/p-*.png -units PixelsPerInch -density "$dpi" -quality "$q" -sampling-factor 4:2:0 -compress jpeg "$out"
echo "$(basename "$out"): $n pages, $(du -h "$out" | cut -f1)"
