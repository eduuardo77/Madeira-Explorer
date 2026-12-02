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
END_SHOT = ROOT / 'marketing' / 'reels' / 'source' / 'end-shot.mp4'
FADE = 0.35

# Each video: (file, [(scene id, seconds on screen), ...]). Seconds include the fade out.
VIDEOS = [
    ('reel-1-how-much-have-you-seen.mp4', [
        ('seen-hook', 2.2), ('seen-island', 2.4), ('seen-close', 2.6),
        ('seen-zoom', 2.4), ('seen-stamp', 2.6), ('end', 3.6)]),
    ('reel-2-collect-the-island.mp4', [
        ('collect-hook', 2.0), ('collect-1', 1.0), ('collect-2', 0.7), ('collect-3', 0.7),
        ('collect-4', 0.7), ('collect-5', 0.7), ('collect-6', 1.4), ('collect-kinds', 2.8), ('end', 3.6)]),
    ('reel-4-how-many-have-you-been-to.mp4', [('photo-hook', 2.2)] + [
        (f'photo-{i}', 2.1) for i in range(1, 7)] + [('photo-app', 2.6), ('end', 3.6)]),
    ('reel-3-no-signal-no-account.mp4', [
        ('quiet-hook', 2.2), ('quiet-record', 2.6), ('quiet-private', 2.8),
        ('quiet-relive', 2.6), ('end', 3.6)]),
]

# Stamps arriving one by one should cut, not fade: a fade reads as a slideshow.
HARD_CUT = {('collect-1', 'collect-2'), ('collect-2', 'collect-3'), ('collect-3', 'collect-4'),
            ('collect-4', 'collect-5'), ('collect-5', 'collect-6'),
            # The end shot has its own entrance; a fade into it doubled the phone and the words.
            ('seen-stamp', 'end'), ('collect-kinds', 'end'), ('photo-app', 'end'), ('quiet-relive', 'end')}

# One place's photo pushes the last one off sideways, like a swipe through a camera roll.
SLIDE = {(f'photo-{i}', f'photo-{i + 1}') for i in range(1, 6)}
SLIDE_TIME = 0.4

# Reel 4's places are built from layers (preview-reels.mjs): the photo drifts, alternately in
# and out with a slight pan; the name rises in; the stamp lands with a small overshoot.
NAME_AT, STAMP_AT, POP = 0.15, 0.6, 0.36
STAMP_BOX = 680  # the transparent stamp page; its centre sits at y 1020 in the frame


def is_layered(sid):
    return sid.startswith('photo-') and sid[6:].isdigit()


def pop_frames(sid):
    """The stamp landing, as a few PNG frames: scaled up from 55% with an ease out back,
    turned a few degrees and faded in. The last frame is the stamp at rest."""
    from PIL import Image
    stamp = Image.open(FRAMES / f'{sid}-stampsolo.png').convert('RGBA')
    n = round(POP * FPS)
    for f in range(n + 1):
        p = f / n
        q = p - 1
        ease = 1 + 2.70158 * q ** 3 + 1.70158 * q ** 2
        k = 0.55 + 0.45 * ease
        size = max(2, round(STAMP_BOX * k))
        frame = stamp.resize((size, size), Image.LANCZOS).rotate(-7 * (1 - p), Image.BICUBIC)
        if p < 0.3:
            frame.putalpha(frame.getchannel('A').point(lambda a: int(a * p / 0.3)))
        out = Image.new('RGBA', (STAMP_BOX, STAMP_BOX), (0, 0, 0, 0))
        out.alpha_composite(frame.crop((0, 0, size, size)) if size <= STAMP_BOX else
                            frame.crop(((size - STAMP_BOX) // 2, (size - STAMP_BOX) // 2,
                                        (size + STAMP_BOX) // 2, (size + STAMP_BOX) // 2)),
                            ((STAMP_BOX - min(size, STAMP_BOX)) // 2,) * 2)
        out.save(FRAMES / f'{sid}-pop-{f:02d}.png')


def run(cmd):
    done = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if done.returncode != 0:
        raise SystemExit(done.stderr[-2000:])


def draw_scenes(ids):
    page = (ROOT / 'tools' / 'out' / 'reels.html').as_uri()
    FRAMES.mkdir(parents=True, exist_ok=True)
    for sid in sorted(ids):
        size = f'{STAMP_BOX},{STAMP_BOX}' if sid.endswith('-stampsolo') else '1080,1920'
        run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={size}',
             '--default-background-color=00000000', '--virtual-time-budget=5000',
             f'--screenshot={FRAMES / (sid + ".png")}', f'{page}?scene={sid}'])


def encode(name, shots):
    inputs, filters = [], []

    def still(sid, secs):
        inputs.extend(['-loop', '1', '-framerate', str(FPS), '-t', f'{secs:.2f}', '-i', str(FRAMES / f'{sid}.png')])
        return sum(1 for a in inputs if a == '-i') - 1

    for i, (sid, secs) in enumerate(shots):
        tail = f'setsar=1,format=yuv420p,fps={FPS},settb=1/{FPS}[v{i}]'
        if sid == 'end':
            # The animated end shot (tools/render-end-shot.py), since 2 Dec.
            inputs.extend(['-i', str(END_SHOT)])
            n = sum(1 for a in inputs if a == '-i') - 1
            filters.append(f'[{n}:v]trim=0:{secs},setpts=PTS-STARTPTS,{tail}')
            continue
        if not is_layered(sid):
            n = still(sid, secs)
            # A slow push in, 4% over the shot, centred: the stills breathe instead of sitting still.
            filters.append(f"[{n}:v]scale=w='1080*(1+0.04*t/{secs})':h=-2:eval=frame,crop=1080:1920,{tail}")
            continue
        place = int(sid[6:])
        bg, words = still(sid, secs), still(f'{sid}-text', secs)
        inputs.extend(['-framerate', str(FPS), '-i', str(FRAMES / f'{sid}-pop-%02d.png')])
        pop = sum(1 for a in inputs if a == '-i') - 1
        zoom = f'(1.10-0.06*t/{secs})' if place % 2 else f'(1.04+0.06*t/{secs})'
        pan = 1 if place % 2 else -1
        half = 1080 * 0.04 / 2 - 2
        filters += [
            f"[{bg}:v]scale=w='2*trunc(540*{zoom})':h=-2:eval=frame,"
            f"crop=1080:1920:x='(iw-1080)/2+{pan}*{half:.0f}*(2*t/{secs}-1)':y='(ih-1920)/2',setsar=1[b{i}]",
            f"[{words}:v]format=rgba,fade=t=in:st={NAME_AT}:d=0.4:alpha=1[t{i}]",
            f"[{pop}:v]format=rgba,setpts=PTS+{STAMP_AT}/TB[p{i}]",
            f"[b{i}][t{i}]overlay=x=0:y='36*pow(max(0,1-(t-{NAME_AT})/0.5),3)'[bt{i}]",
            f"[bt{i}][p{i}]overlay=x={(1080 - STAMP_BOX) // 2}:y={1020 - STAMP_BOX // 2}:eof_action=repeat,{tail}",
        ]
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
        pair = (shots[segments[k - 1][-1]][0], shots[segments[k][0]][0])
        kind, length = ('smoothleft', SLIDE_TIME) if pair in SLIDE else ('fade', FADE)
        offset += FADE - length
        filters.append(f'[{last}][{names[k]}]xfade=transition={kind}:duration={length}:offset={offset:.3f}[x{k}]')
        last, offset = f'x{k}', offset + lengths[k]
    OUT.mkdir(parents=True, exist_ok=True)
    run([FFMPEG, '-y', *inputs, '-filter_complex', ';'.join(filters), '-map', f'[{last}]',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS),
         '-movflags', '+faststart', str(OUT / name)])
    print(f'{name}: {offset:.1f} s')


if __name__ == '__main__':
    subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', str(ROOT / 'tools' / 'preview-reels.mjs')],
                   check=True, stdout=subprocess.DEVNULL)
    ids = {sid for _, shots in VIDEOS for sid, _ in shots}
    layered = {sid for sid in ids if is_layered(sid)}
    draw_scenes(ids | {f'{sid}-text' for sid in layered} | {f'{sid}-stampsolo' for sid in layered})
    for sid in layered:
        pop_frames(sid)
    for name, shots in VIDEOS:
        encode(name, shots)
