"""Make metadata-free working copies of the photos the marketing pages use.

    python tools/prep-photos.py

Reads marketing/photos-map.json, opens each named original in marketing/photos/ (HEIC or
JPEG, kept out of git because every one carries its GPS position), turns it upright, scales
the long side to 2000 px and writes tools/out/photos/<photo>.jpg with no EXIF at all.
The page renderers (preview-stamp-week.mjs, preview-reels.mjs) only ever see these copies.

Needs pillow-heif: pip install pillow-heif

Videos (the `trendVideos` group) become tools/out/photos/<video>.mp4: upright, 1080 x 1920,
no sound (voices and other people's talk stay out) and no metadata (the MOV carries the place).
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
names = sorted({entry['photo'] for group in ('stampOfTheWeek', 'reel', 'photography', 'trends') for entry in mapping[group]})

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

import subprocess
import imageio_ffmpeg

for entry in mapping.get('trendVideos', []):
    name = entry['photo']
    original = next(SRC.glob(name + '.*'), None)
    if original is None:
        raise SystemExit(f'{name}: not found in {SRC}')
    target = OUT / f'{name}.mp4'
    # An optional crop, fractions of the upright frame (x, y, w, h), keeps someone out of shot (6 Dec).
    x, y, w, h = entry.get('crop', (0, 0, 1, 1))
    crop = f'crop=trunc(iw*{w}/2)*2:trunc(ih*{h}/2)*2:iw*{x}:ih*{y},' if 'crop' in entry else ''
    if target.exists() and target.stat().st_mtime > original.stat().st_mtime:
        continue
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-i', str(original),
                    # iPhone video is HDR (HLG): mapped to ordinary colour, or it posts grey and flat.
                    '-vf', 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,'
                           'zscale=t=bt709:m=bt709:r=tv,format=yuv420p,' + crop +
                           'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30',
                    '-an', '-map_metadata', '-1', '-map_chapters', '-1', '-c:v', 'libx264', '-crf', '17',
                    '-preset', 'medium', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709',
                    '-color_trc', 'bt709', '-colorspace', 'bt709', str(target)], check=True)
    print(f'{name}: video')

