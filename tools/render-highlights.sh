#!/usr/bin/env bash
# Render the Instagram Highlights (covers and stories) to marketing/highlights/.
#
#     python tools/prep-photos.py      # once, or after the photo map changes
#     bash tools/render-highlights.sh
set -euo pipefail
cd "$(dirname "$0")/.."

CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
OUT="marketing/highlights"
PAGE="file:///$(cygpath -m "$PWD/tools/out/highlights.html")"

LIST=$(node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/preview-highlights.mjs)
COVERS=$(node -e "console.log(JSON.parse(process.argv[1]).covers.join(' '))" "$LIST")
STORIES=$(node -e "console.log(JSON.parse(process.argv[1]).stories.join(' '))" "$LIST")
mkdir -p "$OUT"
shot() {
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size="$1" \
    --virtual-time-budget=6000 --screenshot="$(cygpath -w "$PWD/$OUT/$3")" "$PAGE?$2" 2>/dev/null
}
# Covers: style A, the seals (tools/preview-highlight-covers.mjs), chosen by the lead on 2 Dec.
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tools/preview-highlight-covers.mjs >/dev/null
COVERPAGE="file:///$(cygpath -m "$PWD/tools/out/highlight-covers.html")"
for id in $COVERS; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1080,1080     --virtual-time-budget=6000 --screenshot="$(cygpath -w "$PWD/$OUT/cover-$id.png")" "$COVERPAGE?c=A-$id" 2>/dev/null
done
for id in $STORIES; do shot 1080,1920 "story=$id" "$id.png"; done
shot 1160,1150 sheet overview.png
# Stories with a photo compress badly as PNG; JPEG at high quality is what Instagram keeps anyway.
python -c "
import pathlib; from PIL import Image
for p in pathlib.Path('$OUT').glob('*.png'):
    if p.stem.startswith(('cover-', 'overview')): continue
    Image.open(p).convert('RGB').save(p.with_suffix('.jpg'), quality=92); p.unlink()
"
ls -1 "$OUT"
