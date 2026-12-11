"""Pinned post 1, the demo (Instagram): the app itself, recorded on a real phone (11 Dec 2026).

The lead, after composited cuts: "I want to show users the app". So every shot is a plain screen
recording of the app, nothing redrawn, no camera moves of ours:

  film   the app's own whole-trip film (passport > Viagem > Toda a viagem), the island empty
         and then lit road by road, played 1.5x
  stamp  the Pico do Areeiro stamp opening, the whole reward screen, at its own speed
  map    the map with the week on it, then one double tap in, as a user would

Recorded on the P30 at 60 fps with scrcpy (EMUI has no screenrecord), version 20 field build,
with a modelled demo week whose every day leaves from and returns to Funchal (make-demo-db.mjs
DEMO_BASE=1), never the lead's trips (D-016): their database was backed up, swapped and restored
(Madeira-fieldwork/p30-2026-12-11-before-demo-recording), and location was off so no dot shows.
The clips are in tools/out/demo-p30/ (not in git).

Text sits in the sea, never over the app's controls; short crossfades between shots; no sound
(the lead adds the music in Instagram); the shared end card.

    python tools/render-pinned-demo.py      # writes marketing/trends/fixado-demonstracao.mp4
"""

import importlib.util
import pathlib
import subprocess

import imageio_ffmpeg
import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('rbr', HERE / 'render-brand-reels.py')
R = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(R)

W, H, FPS = R.W, R.H, R.FPS
RID = 'fixado-demonstracao'
CLIPS = R.ROOT / 'tools' / 'out' / 'demo-p30'
XF = 0.3   # crossfade between shots, seconds


def clip(name, start, secs, speed, crop_y):
    """`secs` seconds of output from the recording at `start`, `speed` times faster, the 1080 x
    1920 window from `crop_y` (the phone is 1080 x 2340)."""
    n = round(secs * FPS)
    r = imageio_ffmpeg.read_frames(str(CLIPS / f'{name}.mp4'), input_params=['-ss', f'{start}'],
                                   output_params=['-vf', f'setpts=PTS/{speed},fps={FPS},crop={W}:{H}:0:{crop_y}'])
    next(r)
    out = []
    for raw in r:
        out.append(np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float32) / 255.0)
        if len(out) >= n:
            break
    r.close()
    if len(out) < n:
        raise SystemExit(f'{name}: {len(out)} frames, wanted {n}')
    return out


def boxed(frames, scale=0.84):
    """The reward screen is full to its edges: shrink it into the bottom of the frame on its own
    dark, leaving a band at the top for our line."""
    out = []
    w, h = round(W * scale), round(H * scale)
    x, y = (W - w) // 2, H - h - 30
    for f in frames:
        bg = np.median(np.concatenate([f[:40, :40].reshape(-1, 3), f[:40, -40:].reshape(-1, 3)]), axis=0)
        g = np.ones((H, W, 3), np.float32) * bg
        g[y:y + h, x:x + w] = np.asarray(Image.fromarray((f * 255 + 0.5).astype(np.uint8)).resize((w, h), Image.LANCZOS), np.float32) / 255.0
        out.append(g)
    return out


def text(words, top, color='#1C1C1E', size=80):
    return R.layer(f'<div class="a sub" style="top:{top}px;bottom:auto;color:{color};text-shadow:none;'
                   f"font:400 {size}px/1.1 'Instrument Serif', serif\">{words}</div>")


def show(f, lay, t, t_in, t_out):
    if t < t_in or t > t_out:
        return f
    return R.over(f, lay, min(R.ease((t - t_in) / 0.4), 1 - R.ease((t - (t_out - 0.3)) / 0.3)))


DEMO_INK = R.layer(R.demo_label())
DEMO_LIGHT = R.layer(R.demo_label('#8E887E'))

# (frames, [(layer, from, to) in shot seconds], demo label)
FILM_S = 16.2 / 1.5                                   # 3.2 s to 19.4 s of the recording, at 1.5x
SHOTS = [
    (clip('film', 3.2, FILM_S, 1.5, 300),
     # The film's camera comes in close after about 5.5 s and the map reaches the top: the words
     # leave before it does, and the film plays on alone.
     [(text('Vais à Madeira?', 170, size=104), -1, 2.4),
      (text('Cada caminho que fazes, no teu mapa.', 170), 2.6, 5.4)], DEMO_INK),
    (boxed(clip('stamp', 2.1, 4.4, 1, 150)),
     [(text('E cada lugar vira um carimbo.', 160, color='#FFFFFF'), 0.5, 4.3)], DEMO_LIGHT),
    (clip('map', 1.0, 6.0, 1, 324),
     # The double tap at 2.6 s brings the island up to the top: the words go before it.
     [(text('Grátis no Google Play, para Android.', 160, size=76), 0.1, 2.55)], DEMO_INK),
]


def main():
    end = R.end_card()
    total = sum(len(s[0]) for s in SHOTS) / FPS + R.END_SECS
    out = R.OUT / f'{RID}.mp4'
    proc = subprocess.Popen([R.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-f', 'lavfi', '-i', f'anullsrc=r={R.SR}:cl=stereo',
                             '-map', '0:v', '-map', '1:a', '-map_metadata', '-1',
                             '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
                             '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '64k', '-shortest', '-movflags', '+faststart',
                             str(out)], stdin=subprocess.PIPE)

    def emit(f):
        proc.stdin.write((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())

    xf = round(XF * FPS)

    def frame(k, i):
        frames, texts, demo = SHOTS[k]
        f = R.over(frames[i].copy(), demo)
        for lay, a, b in texts:
            f = show(f, lay, i / FPS, a, b)
        return f

    for k, (frames, _, _) in enumerate(SHOTS):
        n = len(frames)
        for i in range(n):
            f = frame(k, i)
            if i >= n - xf:                                  # into the next shot, or the end card's Paper
                x = (i - (n - xf) + 1) / (xf + 1)
                f = f * (1 - x) + (frame(k + 1, 0) if k + 1 < len(SHOTS) else end[0]) * x
            emit(f)
    for f in end:
        emit(f)
    proc.stdin.close()
    proc.wait()
    print(f'{out.name}: {total:.1f} s; strip {R.strip(RID).name}')


R.REELS[RID] = dict(hook='Vais à Madeira?', shots=[(f'shot {k + 1}', len(s[0]) / FPS, None, 0) for k, s in enumerate(SHOTS)])

if __name__ == '__main__':
    main()
