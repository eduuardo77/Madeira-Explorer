#!/usr/bin/env bash
# Render Bruma's first Instagram posts and profile picture to marketing/instagram/.
#
#     bash tools/render-instagram.sh
#
# Builds tools/out/instagram.html, then draws each post at 1080 x 1350 (Instagram's
# portrait size), the profile picture at 1080 x 1080, and the grid preview, with
# headless Chrome. The design lives in tools/preview-instagram.mjs.
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
OUT="marketing/instagram"
PAGE="file:///$(cygpath -m "$PWD/tools/out/instagram.html")"

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/preview-instagram.mjs
mkdir -p "$OUT"

shot() { # <window> <query> <file>
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size="$1" \
    --virtual-time-budget=5000 --screenshot="$(cygpath -w "$PWD/$OUT/$3")" "$PAGE?$2" 2>/dev/null
}

for n in 1 2 3 4 5 6 7 8 9; do shot 1080,1350 "post=$n" "post-$n.png"; done
for id in launch-price; do shot 1080,1350 "extra=$id" "post-$id.png"; done
shot 1080,1080 avatar profile-picture.png
shot 1136,1426 grid grid-preview.png
ls -1 "$OUT"
