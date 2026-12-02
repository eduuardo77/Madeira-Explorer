"""The end shot every Bruma video closes on (2 Dec 2026): marketing/reels/source/end-shot.mp4.

    python tools/render-end-shot.py

The lead found the old still end card weak. This one shows the product: the phone rises into
frame with the island's roads lighting up on its screen (the app's own whole-trip timelapse,
recorded on the emulator from the demo month, sped up), then the line and the Play button
arrive. Layers are scenes in tools/preview-reels.mjs (`endshot-*`); the motion is here.

The screen clip is cut once from tools/out/demo-reel/clips/map.mp4 (tools/record-demo-reel.sh)
into marketing/reels/source/end-film.mp4, which is committed, so the end shot can be rebuilt
without the emulator. The phone sits low enough that the map's passport badge, which shows a
count (D-114), stays below the frame. The trip timelapse was tried first: its camera follows
each day around the island, which sped up reads as lurching, and its count card comes early.
"""

import importlib.util
import pathlib
import subprocess

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

SOURCE = ROOT / 'marketing' / 'reels' / 'source'
FILM = SOURCE / 'end-film.mp4'
OUT = SOURCE / 'end-shot.mp4'
RECORDING = ROOT / 'tools' / 'out' / 'demo-reel' / 'clips' / 'map.mp4'
FPS = 30
SECS = 3.6
SCREEN_X, SCREEN_W, RADIUS = 188, 704, 78
LIFT = 140         # lower than in the other scenes: under the button, and the badge off the bottom
RISE, RISE_FROM = 0.6, 900
FILM_AT = 0.5      # the zoom starts as the phone settles


def film():
    if not RECORDING.exists():
        if FILM.exists():
            return
        raise SystemExit(f'no {FILM.name} and no recording to cut it from: bash tools/record-demo-reel.sh film')
    SOURCE.mkdir(parents=True, exist_ok=True)
    # 2.2 to 7.0 s: the island, then two zooms into Funchal; before the pan.
    span, plays = 4.8, 3.1
    reels.run([reels.FFMPEG, '-y', '-ss', '2.2', '-t', str(span), '-i', str(RECORDING),
               '-vf', f'setpts=PTS/{span / plays:.4f},fps={FPS},crop=1080:1599:0:0,scale={SCREEN_W}:-2,setsar=1',
               '-an', '-map_metadata', '-1', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', str(FILM)])


def mask(height):
    path = reels.FRAMES / 'endshot-mask.png'
    im = Image.new('L', (SCREEN_W, height), 0)
    ImageDraw.Draw(im).rounded_rectangle((0, 0, SCREEN_W - 1, height + RADIUS), RADIUS, fill=255)
    im.save(path)
    return path


def main():
    film()
    subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', str(ROOT / 'tools' / 'preview-reels.mjs')],
                   check=True, stdout=subprocess.DEVNULL)
    reels.draw_scenes({'endshot-bg', 'endshot-text', 'endshot-cta', 'endshot-phone'})
    height = 1042
    m = mask(height)
    still = lambda name: ['-loop', '1', '-framerate', str(FPS), '-t', str(SECS), '-i', str(reels.FRAMES / f'{name}.png')]
    dy = f'{LIFT}+{RISE_FROM}*pow(max(0,1-t/{RISE}),3)'
    arrive = lambda at: f"'30*pow(max(0,1-(t-{at})/0.45),3)'"
    filters = [
        f'[1:v]format=rgba[phone]',
        f'[2:v]tpad=start_mode=clone:start_duration={FILM_AT}:stop_mode=clone:stop_duration={SECS},'
        f'trim=0:{SECS},setpts=PTS-STARTPTS,format=rgba[f]',
        '[3:v]format=gray[m]', '[f][m]alphamerge[screen]',
        '[4:v]format=rgba,fade=t=in:st=0.15:d=0.4:alpha=1[text]',
        '[5:v]format=rgba,fade=t=in:st=0.8:d=0.35:alpha=1[cta]',
        f"[0:v][phone]overlay=x=0:y='{dy}'[a]",
        f"[a][screen]overlay=x={SCREEN_X}:y='738+{dy}'[b]",
        f'[b][text]overlay=x=0:y={arrive(0.15)}[c]',
        f'[c][cta]overlay=x=0:y={arrive(0.8)},setsar=1,format=yuv420p,fps={FPS}[v]',
    ]
    reels.run([reels.FFMPEG, '-y', *still('endshot-bg'), *still('endshot-phone'), '-i', str(FILM),
               '-loop', '1', '-framerate', str(FPS), '-t', str(SECS), '-i', str(m),
               *still('endshot-text'), *still('endshot-cta'),
               '-filter_complex', ';'.join(filters), '-map', '[v]', '-t', str(SECS),
               '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS), str(OUT)])
    print(f'{OUT.relative_to(ROOT)}: {SECS} s')


if __name__ == '__main__':
    main()
