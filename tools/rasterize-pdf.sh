#!/bin/bash
# Rebuild a heavy PDF from page images, exactly as the pages render
# (keeps textures and transparency effects that pdfwrite compression can damage).
# Usage: tools/rasterize-pdf.sh input.pdf output.pdf [page_width_px=1400] [jpeg_quality=82]
# Needs Ghostscript (gs) and ImageMagick (magick).
set -euo pipefail
in="$1"; out="$2"; width="${3:-1400}"; q="${4:-82}"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
# width of page 1 in points -> resolution giving the wanted pixel width
pt=$(gs -q -dNODISPLAY -dNOSAFER -c "($in) (r) file runpdfbegin 1 pdfgetpage /MediaBox pget pop aload pop exch pop sub abs = quit" 2>/dev/null | tail -1)
dpi=$(python3 -c "print(round($width / ($pt / 72), 2))")
gs -q -dNOPAUSE -dBATCH -sDEVICE=png16m -r"$dpi" -dTextAlphaBits=4 -dGraphicsAlphaBits=4 -sOutputFile="$tmp/p-%03d.png" "$in"
magick "$tmp"/p-*.png -units PixelsPerInch -density "$dpi" -quality "$q" -sampling-factor 4:2:0 -compress jpeg "$out"
echo "$(basename "$out"): $(ls "$tmp" | wc -l | tr -d ' ') pages @ ${dpi} dpi, $(du -h "$out" | cut -f1)"
