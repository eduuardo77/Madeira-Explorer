"""Online footage made ready for the Reels: upright 1080 x 1920, 30 fps, no sound.

    python tools/prep-stock.py   # → tools/out/photos/STK-<name>.mp4

The clips come from marketing/footage/online/ (not in git; where each came from is in
marketing/footage/SOURCES.md). A landscape clip is cropped to 9:16 around `x`, the share of the
width where its subject sits, from the 4K copy so the crop is never enlarged. The grade is not
applied here: render-brand-reels.py grades every frame alike, ours and these.
"""

import pathlib
import subprocess

import imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'marketing' / 'footage' / 'online'
OUT = ROOT / 'tools' / 'out' / 'photos'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# name -> (file under SRC, x centre of the crop, 0 to 1; None if already upright)
STOCK = {
    'camara-de-lobos': ('4k/12936390.mp4', 0.62),           # Cabo Girão and the town
    'penha-daguia': ('4k/19951453.mp4', 0.68),               # the rock over Porto da Cruz
    'porto-da-cruz-piscinas': ('4k/19951416.mp4', 0.45),     # the wave over the pool wall
    'sao-jorge': ('4k/19951366.mp4', 0.35),                  # the cliffs going into the haze
    'calheta': ('4k/39452114.mp4', 0.60),                    # the beach and its breakwaters
    'garajau': ('pexels-30100487-garajau-vertical.mp4', None),
    'ponta-de-sao-lourenco': ('pexels-33050416-ponta-de-sao-lourenco-vertical.mp4', None),  # 9 Dec
    'porto-santo': ('pixabay-344377-porto-santo-vertical.mp4', None),                      # 9 Dec
}


def prep(name, src, x):
    vf = 'fps=30,'
    if x is not None:
        # crop a 9:16 window of full height, centred on x and kept inside the frame
        vf += f"crop=ih*9/16:ih:min(max(iw*{x}-ih*9/32\\,0)\\,iw-ih*9/16):0,"
    vf += 'scale=1080:1920:flags=lanczos,setsar=1'
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', str(SRC / src), '-an', '-vf', vf,
                    '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p',
                    '-map_metadata', '-1', str(OUT / f'STK-{name}.mp4')], check=True)
    print(f'STK-{name}.mp4')


if __name__ == '__main__':
    import sys
    for name, (src, x) in STOCK.items():
        if len(sys.argv) < 2 or name in sys.argv[1:]:
            prep(name, src, x)
