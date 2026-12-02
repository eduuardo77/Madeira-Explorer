"""Render the trend format reels and carousels to marketing/trends/ (2 Dec 2026).

    python tools/prep-photos.py      # clean copies of the photos and videos (no GPS, no sound)
    python tools/render-trends.py    # all of them; or name some: render-trends.py serra-ou-mar

The plan and every word on screen live in tools/preview-trends.mjs. Here: each shot's text is
drawn by headless Chrome on a transparent page, laid over its photo (a slow push in or out) or
its video clip, and the shots are joined by hard cuts, the way trend videos are cut. Each video
ends on the reels' own end card (tools/preview-reels.mjs, scene `end`). The carousels are
drawn whole by Chrome and saved as JPEG.
"""

import importlib.util
import json
import pathlib
import subprocess
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

PHOTOS = ROOT / 'tools' / 'out' / 'photos'
FRAMES = ROOT / 'tools' / 'out' / 'trends-frames'
OUT = ROOT / 'marketing' / 'trends'
FPS = 30
END_SECS = 2.4
# Stills the carousels need from a video: (clean copy, second).
STILLS = {'IMG_7514-still': ('IMG_7514', 0.8), 'IMG_3477-still': ('IMG_3477', 11.0)}
ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS)]


def chrome(url, size, target):
    reels.run([reels.CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={size}',
               '--default-background-color=00000000', '--virtual-time-budget=6000', f'--screenshot={target}', url])


def push(photo, secs, target):
    """A photo pushed in slowly, drawn frame by frame at sub-pixel precision.

    ffmpeg's scale and crop work in whole pixels, so a zoom made with them moves in steps and
    wobbles (the lead saw it on 2 Dec). Here each frame is one affine resample of the original,
    so the push glides. Always in, at a constant rate: changing direction shot to shot read as odd.
    """
    im = Image.open(PHOTOS / f'{photo}.jpg').convert('RGB')
    w, h = im.size
    base = max(1080 / w, 1920 / h)
    frames = round(secs * FPS)
    amount = 0.035 if secs < 1 else 0.05
    proc = subprocess.Popen([reels.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                             '-s', '1080x1920', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'fast',
                             '-crf', '14', '-pix_fmt', 'yuv420p', str(target)], stdin=subprocess.PIPE)
    for f in range(frames):
        scale = base * (1 + amount) ** (f / max(1, frames - 1))
        inv = 1 / scale
        data = (inv, 0, w / 2 - 540 * inv, 0, inv, h / 2 - 960 * inv)
        proc.stdin.write(im.transform((1080, 1920), Image.AFFINE, data, resample=Image.BICUBIC).tobytes())
    proc.stdin.close()
    if proc.wait() != 0:
        raise SystemExit(f'{photo}: encoding the push failed')


def segment(shot, k, target, page):
    secs = shot['secs']
    inputs, chains = [], []
    for i, (src, is_video) in enumerate(zip(shot['src'], shot['video'])):
        if is_video:
            inputs += ['-ss', f"{shot['start']:.2f}", '-t', f'{secs:.2f}', '-i', str(PHOTOS / f'{src}.mp4')]
            size = '1080:1920' if len(shot['src']) == 1 else '1080:960'
            chains.append(f'[{i}:v]scale={size}:force_original_aspect_ratio=increase,crop={size},setsar=1[p{i}]')
        else:
            if len(shot['src']) == 1:
                moving = target.with_name(target.stem + '-push.mp4')
                push(src, secs, moving)
                inputs += ['-i', str(moving)]
                chains.append(f'[{i}:v]setsar=1[p{i}]')
            else:
                # The halves of a split stay still: two pushes side by side fight each other.
                inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{secs:.2f}', '-i', str(PHOTOS / f'{src}.jpg')]
                chains.append(f'[{i}:v]scale=1080:-2,crop=1080:960,setsar=1[p{i}]')
    base = 'p0' if len(shot['src']) == 1 else 'st'
    if len(shot['src']) == 2:
        chains.append('[p0][p1]vstack=inputs=2[st]')
    if shot['overlay']:
        inputs += ['-loop', '1', '-framerate', str(FPS), '-t', f'{secs:.2f}', '-i', str(FRAMES / f"{shot['overlay']}.png")]
        n = len(shot['src'])
        chains.append(f'[{base}][{n}:v]overlay=0:0:shortest=1,fps={FPS},format=yuv420p[v]')
    else:
        chains.append(f'[{base}]fps={FPS},format=yuv420p[v]')
    reels.run([reels.FFMPEG, '-y', *inputs, '-filter_complex', ';'.join(chains), '-map', '[v]',
               '-t', f'{secs:.2f}', *ENC, str(target)])


def main(only):
    plan = json.loads(subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', str(ROOT / 'tools' / 'preview-trends.mjs')],
                                     check=True, capture_output=True, text=True, encoding='utf-8').stdout)
    page = (ROOT / 'tools' / 'out' / 'trends.html').as_uri()
    FRAMES.mkdir(parents=True, exist_ok=True)
    for name, (video, at) in STILLS.items():
        reels.run([reels.FFMPEG, '-y', '-ss', str(at), '-i', str(PHOTOS / f'{video}.mp4'), '-frames:v', '1', '-q:v', '2', str(PHOTOS / f'{name}.jpg')])

    # The end card shared with the other reels, and a short clip of it.
    subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', str(ROOT / 'tools' / 'preview-reels.mjs')], check=True, stdout=subprocess.DEVNULL)
    reels.draw_scenes({'end'})
    end = FRAMES / 'end.mp4'
    reels.run([reels.FFMPEG, '-y', '-loop', '1', '-framerate', str(FPS), '-t', str(END_SECS), '-i', str(reels.FRAMES / 'end.png'),
               '-vf', f"scale=w='2*trunc(540*(1+0.04*t/{END_SECS}))':h=-2:eval=frame,crop=1080:1920,setsar=1,format=yuv420p", *ENC, str(end)])

    OUT.mkdir(parents=True, exist_ok=True)
    for reel in plan['reels']:
        if only and reel['id'] not in only:
            continue
        parts = []
        for k, shot in enumerate(reel['shots']):
            if shot['overlay']:
                chrome(f"{page}?o={shot['overlay']}", '1080,1920', FRAMES / f"{shot['overlay']}.png")
            target = FRAMES / f"{reel['id']}-{k:02d}.mp4"
            segment(shot, k, target, page)
            parts.append(target)
        parts.append(end)
        listing = FRAMES / f"{reel['id']}.txt"
        listing.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts), encoding='utf-8')
        out = OUT / f"{reel['id']}.mp4"
        # Capped at 8 Mbit/s: the platforms recompress to less, and the files stay light enough for git.
        reels.run([reels.FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', str(listing), '-c:v', 'libx264', '-preset', 'slow',
                   '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-r', str(FPS),
                   '-movflags', '+faststart', str(out)])
        print(f"{out.name}: {sum(s['secs'] for s in reel['shots']) + END_SECS:.1f} s")

    for car in plan['carousels']:
        if only and f"carousel-{car['id']}" not in only and car['id'] not in only:
            continue
        folder = OUT / f"carousel-{car['id']}"
        folder.mkdir(parents=True, exist_ok=True)
        for k, sid in enumerate(car['slides']):
            png = FRAMES / f'{sid}.png'
            chrome(f'{page}?c={sid}', '1080,1350', png)
            Image.open(png).convert('RGB').save(folder / f'{k + 1:02d}.jpg', quality=92)
        print(f"{folder.name}: {len(car['slides'])} slides")


if __name__ == '__main__':
    main(set(sys.argv[1:]))
