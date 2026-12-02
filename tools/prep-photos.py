"""Make metadata-free working copies of the photos the marketing pages use.

    python tools/prep-photos.py

Reads marketing/photos-map.json, opens each named original in marketing/photos/ (HEIC or
JPEG, kept out of git because every one carries its GPS position), turns it upright, scales
the long side to 2000 px and writes tools/out/photos/<photo>.jpg with no EXIF at all.
The page renderers (preview-stamp-week.mjs, preview-reels.mjs) only ever see these copies.

Needs pillow-heif: pip install pillow-heif
"""

import json
import pathlib

from PIL import Image, ImageOps
import pillow_heif

pillow_heif.register_heif_opener()

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'marketing' / 'photos'
OUT = ROOT / 'tools' / 'out' / 'photos'

mapping = json.loads((ROOT / 'marketing' / 'photos-map.json').read_text(encoding='utf-8'))
names = sorted({entry['photo'] for group in ('stampOfTheWeek', 'reel', 'photography') for entry in mapping[group]})

OUT.mkdir(parents=True, exist_ok=True)
for name in names:
    original = next(SRC.glob(name + '.*'), None)
    if original is None:
        raise SystemExit(f'{name}: not found in {SRC}')
    image = ImageOps.exif_transpose(Image.open(original)).convert('RGB')
    image.thumbnail((2000, 2000), Image.LANCZOS)
    # A fresh image object carries no EXIF, GPS or maker notes into the copy.
    clean = Image.new('RGB', image.size)
    clean.paste(image)
    clean.save(OUT / f'{name}.jpg', quality=90)
    print(f'{name}: {clean.size[0]} x {clean.size[1]}')
