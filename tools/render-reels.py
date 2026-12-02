"""Render Bruma's first vertical videos (Reels and TikTok) to marketing/reels/.

    python tools/render-reels.py

Builds tools/out/reels.html (tools/preview-reels.mjs), draws every scene with headless
Chrome at 1080 x 1920, then encodes each video with ffmpeg: a slow push in on every still,
short cross fades between them, H.264 at 30 fps. No soundtrack: add a sound from the
platform's own library when posting, which is licensed for use there and helps reach.

ffmpeg comes from the imageio-ffmpeg package (pip install imageio-ffmpeg).
"""

import pathlib
import subprocess

import imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'marketing' / 'reels'
FRAMES = ROOT / 'tools' / 'out' / 'reels-frames'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
FPS = 30
FADE = 0.35

# Each video: (file, [(scene id, seconds on screen), ...]). Seconds include the fade out.
VIDEOS = [
    ('reel-1-how-much-have-you-seen.mp4', [
        ('seen-hook', 2.2), ('seen-island', 2.4), ('seen-close', 2.6),
        ('seen-zoom', 2.4), ('seen-stamp', 2.6), ('end', 2.8)]),
    ('reel-2-collect-the-island.mp4', [
        ('collect-hook', 2.0), ('collect-1', 1.0), ('collect-2', 0.7), ('collect-3', 0.7),
        ('collect-4', 0.7), ('collect-5', 0.7), ('collect-6', 1.4), ('collect-kinds', 2.8), ('end', 2.8)]),
    ('reel-4-how-many-have-you-been-to.mp4', [('photo-hook', 2.2)] + [
        shot for i in range(1, 7) for shot in ((f'photo-{i}', 0.8), (f'photo-{i}-stamp', 1.2))]
        + [('photo-app', 2.6), ('end', 2.8)]),
    ('reel-3-no-signal-no-account.mp4', [
        ('quiet-hook', 2.2), ('quiet-record', 2.6), ('quiet-private', 2.8),
        ('quiet-relive', 2.6), ('end', 2.8)]),
]

# Stamps arriving one by one should cut, not fade: a fade reads as a slideshow.
HARD_CUT = {('collect-1', 'collect-2'), ('collect-2', 'collect-3'), ('collect-3', 'collect-4'),
            ('collect-4', 'collect-5'), ('collect-5', 'collect-6')} | {
            (f'photo-{i}', f'photo-{i}-stamp') for i in range(1, 7)}


def run(cmd):
    done = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if done.returncode != 0:
        raise SystemExit(done.stderr[-2000:])


def draw_scenes(ids):
    page = (ROOT / 'tools' / 'out' / 'reels.html').as_uri()
    FRAMES.mkdir(parents=True, exist_ok=True)
    for sid in sorted(ids):
        run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=1080,1920',
             '--virtual-time-budget=5000', f'--screenshot={FRAMES / (sid + ".png")}', f'{page}?scene={sid}'])


def encode(name, shots):
    inputs, filters = [], []
    for i, (sid, secs) in enumerate(shots):
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{secs:.2f}', '-i', str(FRAMES / f'{sid}.png')]
        # A slow push in, 4% over the shot, centred: the stills breathe instead of sitting still.
        filters.append(
            f"[{i}:v]scale=w='1080*(1+0.04*t/{secs})':h=-2:eval=frame,crop=1080:1920,setsar=1,format=yuv420p,fps={FPS},settb=1/{FPS}[v{i}]")
    # Shots joined by a hard cut become one segment through concat; xfade breaks on a
    # fade shorter than a few frames (it ended reel 2 at 3.3 s), so it only joins segments.
    segments = [[0]]
    for i in range(1, len(shots)):
        if (shots[i - 1][0], shots[i][0]) in HARD_CUT:
            segments[-1].append(i)
        else:
            segments.append([i])
    names, lengths = [], []
    for k, seg in enumerate(segments):
        if len(seg) == 1:
            names.append(f'v{seg[0]}')
        else:
            filters.append(''.join(f'[v{i}]' for i in seg) + f'concat=n={len(seg)}:v=1:a=0,settb=1/{FPS}[s{k}]')
            names.append(f's{k}')
        lengths.append(sum(shots[i][1] for i in seg))
    last, offset = names[0], lengths[0]
    for k in range(1, len(segments)):
        offset -= FADE
        filters.append(f'[{last}][{names[k]}]xfade=transition=fade:duration={FADE}:offset={offset:.3f}[x{k}]')
        last, offset = f'x{k}', offset + lengths[k]
    OUT.mkdir(parents=True, exist_ok=True)
    run([FFMPEG, '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', f'[{last}]',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS),
         '-movflags', '+faststart', str(OUT / name)])
    print(f'{name}: {offset:.1f} s')


if __name__ == '__main__':
    subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', str(ROOT / 'tools' / 'preview-reels.mjs')],
                   check=True, stdout=subprocess.DEVNULL)
    draw_scenes({sid for _, shots in VIDEOS for sid, _ in shots})
    for name, shots in VIDEOS:
        encode(name, shots)
