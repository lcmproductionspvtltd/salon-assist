#!/usr/bin/env bash
# Downloads every photo and the Plus Jakarta Sans font into the repo, so the
# app never loads anything from a third-party server at runtime.
# Run on any machine with internet (the GitHub Action does this automatically).
set -euo pipefail
cd "$(dirname "$0")/.."

IMG_DIR=frontend/public/images
FONT_DIR=frontend/public/fonts
mkdir -p "$IMG_DIR" "$FONT_DIR"
: > "$IMG_DIR/MISSING.txt"

# Photos (Unsplash license: free to use, no attribution required).
while read -r id; do
  [ -z "$id" ] && continue
  out="$IMG_DIR/$id.jpg"
  if [ -s "$out" ]; then continue; fi
  if curl -fsSL --retry 3 "https://images.unsplash.com/$id?auto=format&fit=crop&q=75&w=1400&fm=jpg" -o "$out"; then
    echo "downloaded $out"
  else
    rm -f "$out"
    echo "MISSING $id (no longer on Unsplash)" | tee -a "$IMG_DIR/MISSING.txt"
  fi
done < scripts/images.txt

# Large hero background so it stays sharp on Retina / 4K screens.
HERO_OUT="$IMG_DIR/hero-salon-2400.jpg"
if [ ! -s "$HERO_OUT" ]; then
  curl -fsSL --retry 3 "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&q=78&w=2400&fm=jpg" -o "$HERO_OUT" \
    && echo "downloaded $HERO_OUT" || rm -f "$HERO_OUT"
fi

# Font (SIL Open Font License), variable weight 200-800, latin subset.
if [ ! -s "$FONT_DIR/plus-jakarta-sans-latin-wght-normal.woff2" ]; then
  tmp=$(mktemp -d)
  (cd "$tmp" && npm pack @fontsource-variable/plus-jakarta-sans --silent >/dev/null && tar -xzf ./*.tgz)
  cp "$tmp"/package/files/plus-jakarta-sans-latin-wght-normal.woff2 "$FONT_DIR/"
  cp "$tmp"/package/files/plus-jakarta-sans-latin-ext-wght-normal.woff2 "$FONT_DIR/"
  cp "$tmp"/package/LICENSE "$FONT_DIR/OFL-LICENSE.txt"
  rm -rf "$tmp"
  echo "downloaded font"
fi
ls -la "$IMG_DIR" "$FONT_DIR"
