#!/usr/bin/env bash
# Render the "stamp of the week" posts to marketing/stamp-of-the-week/.
#
#     python tools/prep-photos.py      # once, or after the photo map changes
#     bash tools/render-stamp-week.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
OUT="marketing/stamp-of-the-week"
PAGE="file:///$(cygpath -m "$PWD/tools/out/stamp-week.html")"
N=$(node -e "console.log(require('./marketing/photos-map.json').stampOfTheWeek.length)")

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/preview-stamp-week.mjs
mkdir -p "$OUT"
shot() {
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size="$1" \
    --virtual-time-budget=6000 --screenshot="$(cygpath -w "$PWD/$OUT/$3")" "$PAGE?$2" 2>/dev/null
}
for n in $(seq 1 "$N"); do shot 1080,1350 "post=$n" "$(printf 'week-%02d.png' "$n")"; done
shot 1136,1880 grid grid-preview.png
# Photos compress badly as PNG (about 2 MB a post); a high quality JPEG is what Instagram keeps anyway.
python -c "
import pathlib; from PIL import Image
for p in pathlib.Path('$OUT').glob('*.png'):
    Image.open(p).convert('RGB').save(p.with_suffix('.jpg'), quality=92); p.unlink()
"
ls -1 "$OUT"
