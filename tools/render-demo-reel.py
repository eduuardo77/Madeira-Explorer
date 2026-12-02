"""Cut reel 5, the app's own screens, from the emulator recordings (2 Dec 2026).

    bash tools/record-demo-reel.sh       # the clips, from the demo month on the emulator
    python tools/render-demo-reel.py     # marketing/reels/reel-5-the-app-as-it-is.mp4

Each screen scene is a still from tools/preview-reels.mjs (colour, headline, an empty phone)
with the recording played inside the phone, corners rounded to the phone's own. The clips'
cut points were read off the recordings of 2 Dec (a brightness and motion probe at 5 fps); if
the clips are recorded again, check them, since the emulator's timing drifts by a second.
"""

import importlib.util
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

CLIPS = ROOT / 'tools' / 'out' / 'demo-reel' / 'clips'
NAME = 'reel-5-the-app-as-it-is.mp4'
FPS, FADE = reels.FPS, reels.FADE

# The phone in preview-reels.mjs: left 170, top 720, 740 wide, an 18 px border, radius 96.
SCREEN_X, SCREEN_Y, SCREEN_W, RADIUS = 188, 738, 704, 78
SCREEN_H = round(SCREEN_W * 2340 / 1080 / 2) * 2

# (scene, clip, from s, to s, speed, hold the last frame s). Speeds squeeze the waits between
# gestures; the film stops before its closing card, which is only a big count.
SHOTS = [
    ('demo-hook', None, 0, 0, 1, 2.2),
    ('demo-map', 'map', 1.8, 11.4, 1.4, 0.3),
    ('demo-passport', 'passport', 5.4, 17.9, 2.0, 0.3),
    ('demo-stamp', 'stamp', 3.7, 5.7, 1.0, 1.6),
    ('demo-film', 'film', 5.0, 20.1, 2.2, 0.4),
    ('end', None, 0, 0, 1, 3.6),
]

# Painted out of a clip, in the recording's own pixels: the film's "Fazer o vídeo" button is
# the video export (T-329), on the emulator's build but not in the Play version (15), so the
# reel must not show it. delogo fills the box from the sea around it.
HIDE = {'film': 'delogo=x=680:y=140:w=350:h=95,'}


def mask():
    path = reels.FRAMES / 'demo-screen-mask.png'
    im = Image.new('L', (SCREEN_W, SCREEN_H), 0)
    ImageDraw.Draw(im).rounded_rectangle((0, 0, SCREEN_W - 1, SCREEN_H - 1), RADIUS, fill=255)
    im.save(path)
    return path


def main():
    reels.subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', str(ROOT / 'tools' / 'preview-reels.mjs')],
                         check=True, stdout=reels.subprocess.DEVNULL)
    reels.draw_scenes({sid for sid, *_ in SHOTS})
    m = mask()
    inputs, filters, lengths = [], [], []
    count = lambda: sum(1 for a in inputs if a == '-i') - 1
    for i, (sid, clip, t0, t1, speed, hold) in enumerate(SHOTS):
        tail = f'setsar=1,format=yuv420p,fps={FPS},settb=1/{FPS}[v{i}]'
        if sid == 'end':
            inputs += ['-i', str(reels.END_SHOT)]
            filters.append(f'[{count()}:v]trim=0:{hold},setpts=PTS-STARTPTS,{tail}')
            lengths.append(hold)
            continue
        if clip is None:
            inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{hold:.2f}', '-i', str(reels.FRAMES / f'{sid}.png')]
            filters.append(f"[{count()}:v]scale=w='1080*(1+0.04*t/{hold})':h=-2:eval=frame,crop=1080:1920,{tail}")
            lengths.append(hold)
            continue
        secs = (t1 - t0) / speed + hold
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{secs:.2f}', '-i', str(reels.FRAMES / f'{sid}.png')]
        bg = count()
        inputs += ['-i', str(CLIPS / f'{clip}.mp4')]
        vid = count()
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{secs:.2f}', '-i', str(m)]
        mk = count()
        filters += [
            f'[{vid}:v]{HIDE.get(clip, "")}fps={FPS},trim={t0}:{t1},setpts=(PTS-STARTPTS)/{speed},'
            f'tpad=stop_mode=clone:stop_duration={hold},scale={SCREEN_W}:{SCREEN_H},format=rgba[c{i}]',
            f'[{mk}:v]format=gray[m{i}]',
            f'[c{i}][m{i}]alphamerge[r{i}]',
            f'[{bg}:v][r{i}]overlay=x={SCREEN_X}:y={SCREEN_Y}:shortest=1,{tail}',
        ]
        lengths.append(secs)
    last, offset = 'v0', lengths[0]
    for k in range(1, len(SHOTS)):
        if SHOTS[k][0] == 'end':
            # The end shot has its own entrance: a cut, not a fade that doubles the phone.
            filters.append(f'[{last}][v{k}]concat=n=2:v=1:a=0[x{k}]')
            last, offset = f'x{k}', offset + lengths[k]
            continue
        offset -= FADE
        filters.append(f'[{last}][v{k}]xfade=transition=fade:duration={FADE}:offset={offset:.3f}[x{k}]')
        last, offset = f'x{k}', offset + lengths[k]
    reels.run([reels.FFMPEG, '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', f'[{last}]',
               '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS),
               '-movflags', '+faststart', str(reels.OUT / NAME)])
    print(f'{NAME}: {offset:.1f} s')


if __name__ == '__main__':
    main()
