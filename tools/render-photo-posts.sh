#!/usr/bin/env bash
# Render the plain photography posts to marketing/photography/, and the planned feed.
#
#     python tools/prep-photos.py      # once, or after the photo map changes
#     bash tools/render-photo-posts.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
OUT="marketing/photography"
PAGE="file:///$(cygpath -m "$PWD/tools/out/photo-posts.html")"
N=$(node -e "console.log(require('./marketing/photos-map.json').photography.length)")

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/preview-photo-posts.mjs
mkdir -p "$OUT"
shot() {
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size="$1" \
    --virtual-time-budget=6000 --screenshot="$(cygpath -w "$PWD/$OUT/$3")" "$PAGE?$2" 2>/dev/null
}
for n in $(seq 1 "$N"); do shot 1080,1350 "post=$n" "$(printf 'photo-%02d.png' "$n")"; done
shot 1086,4350 feed feed-preview.png
# Photos compress badly as PNG (about 2 MB a post); a high quality JPEG is what Instagram keeps anyway.
python -c "
import pathlib; from PIL import Image
for p in pathlib.Path('$OUT').glob('*.png'):
    Image.open(p).convert('RGB').save(p.with_suffix('.jpg'), quality=92); p.unlink()
"
ls -1 "$OUT"
