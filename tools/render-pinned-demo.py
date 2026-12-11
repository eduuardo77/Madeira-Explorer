"""Pinned post 1, the demo (Instagram), as one continuous move rather than cut stills (11 Dec 2026).

The lead on the first cuts: the map bigger than a window, the stamp not a black screen, one
typeface, and then "much better: better transitions, a better place for the text". So:

  0.0 to 2.4   day 1, the island full bleed on the app's own sea, pushing in slowly; the question
               above the island
  2.4 to 7.4   the week lights up road by road (each day's new roads fade in over the last), the
               day counter above the island, the line below it
  7.4 to 8.2   the camera dives to the Pico do Areeiro and the mist carries it into the stamp
  8.2 to 11.0  the app's stamp reveal, cut round the stamp
 11.0 to 13.4  the mist back out to the whole week's map, pulling back; where to get it
 13.4 to 15.9  the shared end card (the map dissolves to the card's bare Paper first, so the two
               oranges never share a frame, BRAND.md §7)

Text sits in the sea, above or below the island, never over the roads; it rises 14 px as it fades
in and leaves before every transition. Two mist dissolves: the lead asked for better transitions,
which BRAND.md §8 (one per video) did not foresee; recorded in queue.md.

Demo data from the emulator (app-screens/v18), never the P30's trips (D-016).

    python tools/render-pinned-demo.py      # writes marketing/trends/fixado-demonstracao.mp4
"""

import importlib.util
import pathlib
import subprocess

import numpy as np
from PIL import Image, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('rbr', HERE / 'render-brand-reels.py')
R = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(R)

W, H, FPS = R.W, R.H, R.FPS
RID = 'fixado-demonstracao'
PICO = (588, 354)          # the Pico do Areeiro in the island crop's pixels (from Funchal and Porto Moniz)
INK = np.array(R.hexrgb('#1C1C1E'), np.float32)

# ---------- the map ----------

maps = R.week_maps()
SEA = np.median(maps[7][:12, :].reshape(-1, 3), axis=0)
h0, w0 = maps[7].shape[:2]
S0 = (W - 16) / w0          # zoom 1: the island edge to edge
MAP_CY = 900
Z = 1.4                     # the island bigger than the frame (the lead, 11 Dec): the camera pans along it


def lit(a):
    return ((a[..., 0] - a[..., 1]) > 0.3) & ((a[..., 0] - a[..., 2]) > 0.35)


def soft(m):
    g = Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
    return np.asarray(g, np.float32) / 255.0


# Cumulative lit masks: road lit by day k stays lit.
LIT = {}
acc = np.zeros((h0, w0), bool)
for k in range(1, 8):
    acc = acc | lit(maps[k])
    LIT[k] = soft(acc)[..., None]


def island(d):
    """The island at day d (1 to 7, fractional): day 1's pixels, day 7's wherever road is lit by d."""
    k = int(np.floor(d))
    a = d - k
    m = LIT[min(k, 7)] if a <= 0 or k >= 7 else LIT[k] + (LIT[k + 1] - LIT[k]) * R.ease(a)
    return maps[1] * (1 - m) + maps[7] * m


def place(img, zoom, focus=0.0, pan=0.5):
    """The island on the sea at `zoom`, looking at `pan` (0 west to 1 east of the island's width);
    `focus` 0 to 1 moves the anchor on to the Pico do Areeiro (and the screen point it lands on from
    the island's spot to the frame centre)."""
    px = w0 * pan
    ax = px + (PICO[0] - px) * focus
    ay = h0 / 2 + (PICO[1] - h0 / 2) * focus
    cx, cy = W / 2, MAP_CY + (H / 2 - MAP_CY) * focus
    s = S0 * zoom
    im = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8))
    # output (x, y) -> input ((x - cx) / s + ax, (y - cy) / s + ay)
    sea = tuple(int(c * 255 + 0.5) for c in SEA)
    out = im.transform((W, H), Image.AFFINE, (1 / s, 0, ax - cx / s, 0, 1 / s, ay - cy / s),
                       resample=Image.BICUBIC, fillcolor=sea)
    return np.asarray(out, np.float32) / 255.0


# ---------- text ----------

def text(html_cls, words, top, color='#1C1C1E', size=72):
    return R.layer(f'<div class="a {html_cls}" style="top:{top}px;bottom:auto;color:{color};text-shadow:none;'
                   f"font:400 {size}px/1.1 'Instrument Serif', serif\">{words}</div>")


def show(f, lay, t, t_in, t_out, rise=14):
    """`lay` fading in at t_in (rising `rise` px over 0.45 s) and out by t_out (0.3 s)."""
    if t < t_in or t > t_out:
        return f
    a = min(R.ease((t - t_in) / 0.45), 1 - R.ease((t - (t_out - 0.3)) / 0.3))
    dy = int(round(rise * (1 - R.ease((t - t_in) / 0.45))))
    return R.over(f, np.roll(lay, dy, axis=0) if dy else lay, a)


# At Z the island spans about y 500 to 1300: the words in the sea above it, the day count below.
HOOK = text('hook', 'Vais à Madeira?', 250, size=104)
LINE = text('sub', 'Cada caminho que fazes, no teu mapa.', 250, size=76)
STAMP_TXT = text('sub', 'E cada lugar vira um carimbo.', 250, color='#FFFFFF', size=76)
WHERE = text('sub', 'Grátis no Google Play, para Android.', 250, size=76)
DAY = {k: text('day', f'Dia {k}', 1390, size=64) for k in range(1, 8)}
DEMO_DARK = R.layer(R.demo_label())

# ---------- the stamp ----------

# The reward screen recorded again on 11 Dec, whole, at 30 fps by the emulator's own recorder (the
# 7 Dec clip was 9 fps and stopped as the stamp appeared): the madeira AVD, version 18, the demo
# week's day 7 database (40 of 84, Pico do Areeiro its last stamp), the passport's Pico do Areeiro.
# 720 x 1560; the spotlight lands at 2.25 s, the stamp rises from 2.4 s, its name and date follow.
REVEAL = R.ROOT / 'tools' / 'out' / 'demo-v18' / 'clips' / 'stamp-reveal-30fps.webm'
REVEAL_AT = 2.0                        # seek a little early; _reveal starts at the first dark frame
STAMP_SECS = 3.2
CROP_X, CROP_Y0, CROP_Y1 = 62, 175, 720   # stamp, name and date: the "40.º" count above and the medal below out
STAMP_Y = 470                             # where the crop sits in the frame; our line goes in the dark above
STAMP_S = W / (720 - 2 * CROP_X)


def _reveal():
    import imageio_ffmpeg
    n = round((STAMP_SECS + 0.2) * FPS)
    reader = imageio_ffmpeg.read_frames(str(REVEAL), input_params=['-ss', f'{REVEAL_AT}'])
    meta = next(reader)
    w, h = meta['size']
    ch = round((CROP_Y1 - CROP_Y0) * STAMP_S)
    out = []
    for raw in reader:
        a = np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(np.float32)
        if not out and a.mean() > 60:          # the input seek lands early: wait for the dark stage
            continue
        a = a[CROP_Y0:CROP_Y1, CROP_X:w - CROP_X].clip(0, 255).astype(np.uint8)
        a = np.asarray(Image.fromarray(a).resize((W, ch), Image.LANCZOS), np.float32) / 255.0
        # Above and below, the stage fades from the crop's edge row into its own dark, so the
        # spotlight seems to come from out of frame and our line sits on plain dark.
        dark = np.median(a[-1], axis=0)
        k = (1 - (1 - np.linspace(0, 1, STAMP_Y)) ** 2)[:, None, None]   # 0 at the top
        top = dark * (1 - k) + a[:1] * k
        rest = H - STAMP_Y - ch
        k = (1 - (1 - np.linspace(1, 0, rest)) ** 2)[:, None, None]
        bot = dark * (1 - k) + a[-1:] * k
        f = np.concatenate([top, a, bot], axis=0)
        out.append(R.over(f, DEMO_LIGHT))
        if len(out) >= n:
            break
    reader.close()
    return out


DEMO_LIGHT = R.layer(R.demo_label('#8E887E'))
stamp = _reveal()


def stamp_frame(t):
    """The reward screen t seconds after the spotlight lands."""
    return stamp[min(max(int(t * FPS), 0), len(stamp) - 1)].copy()


# ---------- the timeline ----------

T_HOOK, T_WEEK, T_DIVE, T_STAMP, T_BACK, T_END = 0.0, 2.4, 7.4, 8.2, 8.2 + STAMP_SECS, 8.2 + STAMP_SECS + 2.4
MIST = 0.6


def map_frame(t):
    # The camera drifts west to east along the island while it lights up, then dives.
    pan = 0.40 + 0.20 * min(t / T_DIVE, 1.0)
    if t < T_WEEK:                                   # day 1, pushing in
        d, z, foc = 1.0, Z + 0.03 * t / T_WEEK, 0.0
    elif t < T_DIVE:                                 # the week
        p = (t - T_WEEK) / (T_DIVE - T_WEEK - 0.4)
        d, z, foc = 1 + 6 * min(p, 1.0), Z + 0.03 + 0.07 * (t - T_WEEK) / (T_DIVE - T_WEEK), 0.0
    elif t < T_STAMP:                                # the dive to the Pico do Areeiro
        p = R.ease((t - T_DIVE) / (T_STAMP - T_DIVE))
        d, z, foc = 7.0, Z + 0.1 + 1.4 * p * p, p
    else:                                            # back out over the whole week, centred
        p = R.ease((t - T_BACK) / (T_END - T_BACK))
        d, z, foc, pan = 7.0, Z + 0.25 - 0.2 * p, 0.0, 0.5
    f = place(island(d), z, foc, pan)
    f = R.over(f, DEMO_DARK)
    if t < T_DIVE:
        if t < T_WEEK:
            f = show(f, HOOK, t, -9, T_WEEK - 0.05)    # on the first frame: the cover
        else:
            k = min(7, int(np.floor(d)) + 1)          # the day whose roads are coming in
            f = show(f, DAY[k], t, T_WEEK + 0.1 if k == 2 else -9, T_DIVE - 0.1, rise=14 if k == 2 else 0)
            f = show(f, LINE, t, T_WEEK + 0.25, T_DIVE - 0.1)
    elif t >= T_BACK:
        f = show(f, WHERE, t, T_BACK + 0.1, T_END - 0.05)
    return f


def frame(t):
    if t < T_STAMP - MIST:
        return map_frame(t)
    if t < T_STAMP:                                  # mist: the dive into the stamp
        x = (t - (T_STAMP - MIST)) / MIST
        return R.mist(map_frame(t), stamp_frame(0.0), x)
    if t < T_BACK - MIST:
        f = stamp_frame(t - T_STAMP)
        return show(f, STAMP_TXT, t, T_STAMP + 0.45, T_BACK - MIST - 0.05)
    if t < T_BACK:                                   # mist: the stamp back out to the map
        x = (t - (T_BACK - MIST)) / MIST
        return R.mist(stamp_frame(t - T_STAMP), map_frame(T_BACK), x)
    return map_frame(t)


# The strip (the gate's contact sheet) reads its marks from REELS: the timeline's sections as shots.
R.REELS[RID] = dict(hook='Vais à Madeira?', shots=[
    ('day 1', T_WEEK - T_HOOK, None, 0), ('the week', T_DIVE - T_WEEK, None, 0), ('the dive', T_STAMP - T_DIVE, None, 0),
    ('the stamp', T_BACK - T_STAMP, None, 0), ('the map', T_END - T_BACK, None, 0)])


def main():
    end = R.end_card()
    total = T_END + R.END_SECS
    spec = dict(bed=['IMG_9813'], shots=[('none', T_END, None, 0)])
    wav = R.WORK / f'{RID}-bed.f32'
    R.sound_track(spec, total).astype('<f4').tofile(wav)
    out = R.OUT / f'{RID}.mp4'
    proc = subprocess.Popen([R.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-f', 'f32le', '-ar', str(R.SR), '-ac', '1', '-i', str(wav),
                             '-map', '0:v', '-map', '1:a', '-map_metadata', '-1',
                             '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
                             '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest', '-movflags', '+faststart',
                             str(out)], stdin=subprocess.PIPE)

    def emit(f):
        proc.stdin.write((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())

    n = round(T_END * FPS)
    last = None
    for i in range(n):
        t = i / FPS
        f = frame(t)
        if t > T_END - 0.5:                          # the map to the card's bare Paper, then the card
            f = R.mist(f, end[0], (t - (T_END - 0.5)) / 0.5)
        emit(f)
    for f in end:
        emit(f)
    proc.stdin.close()
    proc.wait()
    wav.unlink()
    print(f'{out.name}: {total:.1f} s; strip {R.strip(RID).name}')


if __name__ == '__main__':
    main()
