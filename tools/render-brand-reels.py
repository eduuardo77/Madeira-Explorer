"""Reels in the brand look of marketing/BRAND.md (7 Dec 2026): the one look from 18 Jan 2027.

    python tools/prep-photos.py                  # clean copies (no GPS, no sound)
    node tools/lib/brand-kit.mjs                 # the island and the palette, shared with the carousels
    python tools/render-brand-reels.py [id ...]  # → marketing/trends/<id>.mp4

Every Reel here is the same machine, so they cannot drift apart:

- Real clips first (`tools/out/photos/<IMG>.mp4`), photos only between them, on a slow push.
- The hook in Instrument Serif, white, centred in the top third, on screen for the whole first
  shot, with the orange rule drawing itself under it (the line, BRAND.md §7, way 3).
- Subtitles in Inter 600, one or two lines, changing on cuts, never below y 1450.
- Hard cuts. No zooms, shakes, stickers or emoji. One grade for every frame.
- The end card, 2.5 s, identical on every Reel: Paper, the coast in Ink, the orange trace
  drawing across it, then *Bruma*, the line and *Grátis no Google Play*.
- Real sound of the place, quiet (BRAND.md §8, about 20% under a song): a bed cut from the lead's
  own clips, only the stretches in CLEAN_SOUND (no voices). The song is added in the app on top.
- The hook stays readable on bright sky: the top shade is measured per Reel (hook_shade).

A Reel is an entry in REELS: a hook, shots of (file, seconds, subtitle, start), a sound bed, and
nothing else. Add one there; never restyle one Reel by hand. The text layers are drawn by headless
Chrome (the web fonts render as designed), the motion is composed here with numpy and piped to
ffmpeg.

    python tools/render-brand-reels.py --strip <id> [tag]   # the 360 px strip of the rendered file
    python tools/render-brand-reels.py --sheet <id> ...     # the covers side by side, as a feed

Every render also writes its strip: tools/out/brand/<id>-strip.png, the file the gate is scored
from (content-audit-2026-12-08.md §5).
"""

import hashlib
import json
import math
import pathlib
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTOS = ROOT / 'tools' / 'out' / 'photos'
ORIGINALS = ROOT / 'marketing' / 'photos'   # the lead's own clips, with their sound (not in git)
SR = 48000
WORK = ROOT / 'tools' / 'out' / 'brand'
OUT = ROOT / 'marketing' / 'trends'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
W, H, FPS = 1080, 1920, 30
END_SECS = 2.5

GEO = json.loads((WORK / 'geometry.json').read_text(encoding='utf-8'))
PAL = GEO['palette']
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
TRACE, PAPER = hexrgb(PAL['trace']), hexrgb(PAL['paper'])

# The sound we may put under a Reel: stretches of the lead's own clips (marketing/photos/*.MOV) with
# no voices, read from their spectrograms on 8 Dec 2026 (speech shows as stacked harmonics that bend
# with syllables; these show none). Not listened to by ear: the lead confirms by ear before posting.
# name -> (from s, to s, what it is). Clips left out, and why: 1460 parade and 7290 fireworks
# (crowd, music); 3176 Penha d'Águia (talk throughout); 1447, 7509, 7514 (voices); 7857 Seixal
# (children at 6 to 7 s); 9813 Pico do Facho (an event at 2 s); 3477, 7166, 7687, 8142 (aircraft).
CLEAN_SOUND = {
    'IMG_2280': (0.0, 7.9, 'water running into a tank, Levada do Rei'),
    'IMG_9908': (0.0, 6.5, 'the waterfall at Paul do Mar'),
    'IMG_2563': (0.0, 6.6, 'the sea below the cliffs between Reis Magos and Garajau, evening'),
    'IMG_8281': (0.0, 7.5, 'the shore at Caniço'),
}

# id -> hook (Portuguese, one language on screen), shots: (file, seconds, subtitle or None, start s),
# bed: the CLEAN_SOUND clips under it, in order, crossfaded and looped to length. A shot cut from a
# clip in CLEAN_SOUND plays its own sound, in sync, instead of the bed.
REELS = {
    # The first one, 7 Dec 2026: the name's own weather. Seixal's light through the mist (a clip,
    # the two far-off children of the map's note stay silhouettes; later in it one comes closer, so
    # it stops at 5.5 s), clouds in a valley, Fanal's cows in the fog. Each subtitle says only what
    # the shot shows.
    'ha-dias-de-bruma': dict(
        hook='Há dias em que a ilha se esconde.',
        shots=[('IMG_7857', 4.5, 'Seixal.', 1.0),
               ('IMG_4037', 2.8, 'Nuvens na serra.', 0),
               ('IMG_3270', 3.4, 'No Fanal. Os madeirenses chamam-lhe bruma.', 0)],
    ),
    # 8 Dec 2026, the first with online footage (STK-*, marketing/footage/SOURCES.md, cropped
    # upright by tools/prep-stock.py). One stock clip of a named place, the rest the lead's own
    # from the same place, so stock is never more than half (BRAND.md §8).
    'porto-da-cruz-dia-de-mar': dict(
        hook='Porto da Cruz, num dia de mar.',
        shots=[('STK-penha-daguia', 2.6, None, 6.0),
               ('IMG_3176', 3.0, "A Penha d'Águia, do miradouro.", 1.0),
               ('STK-porto-da-cruz-piscinas', 3.4, 'Há dias em que o mar entra nas piscinas.', 4.0),
               ('IMG_6030', 2.8, 'E dias em que fica lá fora.', 0)],
    ),
    'por-baixo-do-cabo-girao': dict(
        hook='Por baixo do Cabo Girão.',
        shots=[('STK-camara-de-lobos', 3.0, None, 30.0),
               ('IMG_3315', 2.8, 'Os barcos de Câmara de Lobos.', 0),
               ('IMG_2393', 2.8, 'O Cabo Girão, do lado do mar.', 0),
               ('IMG_6387', 3.0, 'E lá de cima, 580 metros mais alto.', 0)],
    ),
    'quando-a-bruma-desce': dict(
        hook='A costa norte, quando a bruma desce.',
        # IMG_6887 left out: upright, its crop loses the beach and repeats IMG_6890's house.
        shots=[('STK-sao-jorge', 3.5, None, 4.0),
               ('IMG_6892', 3.2, 'São Jorge, a praia de calhau.', 0),
               ('IMG_6890', 3.0, 'E o vale, por trás.', 0)],
        bed=['IMG_8281', 'IMG_2563'],   # a stony shore, then the sea from above
    ),
    'esta-praia-tem-teleferico': dict(
        hook='Esta praia tem teleférico.',
        shots=[('STK-garajau', 3.0, None, 2.0),
               ('IMG_7711', 2.8, 'O teleférico do Garajau.', 0),
               ('IMG_6044', 2.8, 'Lá em baixo, a praia.', 0),
               ('IMG_7704', 2.8, 'Ao lado, a Ponta do Garajau.', 0)],
        bed=['IMG_2563', 'IMG_8281'],   # recorded on this coast, between Reis Magos and Garajau
    ),
    'a-oeste-onde-o-sol-se-poe': dict(
        hook='A oeste, onde o sol se põe.',
        shots=[('STK-calheta', 3.4, None, 14.0),
               ('IMG_6309', 2.8, 'A marina da Calheta.', 0),
               ('IMG_9890', 2.8, 'O Jardim do Mar, ao lado.', 0),
               ('IMG_9908', 3.0, 'A cascata do Paul do Mar.', 1.0),
               ('IMG_7770', 3.0, 'E o fim do dia, na Calheta.', 0)],
    ),
}

CSS = """* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1080px; height: 1920px; background: transparent; overflow: hidden; }
.a { position: absolute; left: 90px; right: 90px; text-align: center; }
.hook { top: 300px; font: 400 100px/1.04 'Instrument Serif', serif; color: #fff; text-wrap: balance;
        text-shadow: 0 2px 22px rgba(0,0,0,.35), 0 1px 3px rgba(0,0,0,.3); }
.sub { bottom: 470px; font: 600 50px/1.25 Inter, sans-serif; color: #fff; text-wrap: balance;
       text-shadow: 0 2px 12px rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.4); }
.brand { top: 1040px; font: 400 132px/1 'Instrument Serif', serif; color: #1C1C1E; }
.claim { top: 1205px; font: 400 42px/1.3 Inter, sans-serif; color: #1C1C1E; }
.play { top: 1340px; font: 600 32px Inter, sans-serif; color: #6B604E; }
.isl { position: absolute; left: 117px; top: 497px; }
"""


def layer(html):
    """A transparent 1080 x 1920 RGBA layer with this HTML on it, cached by content."""
    key = hashlib.sha1((html + CSS).encode()).hexdigest()[:16]
    png = WORK / f'layer-{key}.png'
    if not png.exists():
        page = WORK / f'layer-{key}.html'
        page.write_text(f'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{GEO["fonts"]}">'
                        f'<style>{CSS}</style></head><body>{html}</body></html>', encoding='utf-8')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={W},{H}',
                        '--default-background-color=00000000', '--virtual-time-budget=8000',
                        f'--screenshot={png}', page.as_uri()], check=True, capture_output=True)
    return np.asarray(Image.open(png).convert('RGBA'), dtype=np.float32) / 255.0


def over(frame, lay, alpha=1.0):
    if alpha <= 0:
        return frame
    a = lay[..., 3:4] * alpha
    return frame * (1 - a) + lay[..., :3] * a


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


def grade(f):
    """The one grade (BRAND.md §8): blacks lifted a touch, greens towards olive and a little less
    saturated, the rest left alone."""
    lum = f @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    green = np.clip((f[..., 1] - np.maximum(f[..., 0], f[..., 2])) * 4, 0, 1)[..., None]
    f = f * (1 - 0.12 * green) + lum[..., None] * (0.12 * green)       # greens 12% less saturated
    f[..., 0:1] += 0.025 * green                                          # and a little warmer
    return 0.04 + f * 0.96


# ---------- sources ----------

def clip_frames(name, start, secs):
    """Frames of a clean clip from `start`, as float RGB at 1080 x 1920 (prep-photos made them so)."""
    reader = imageio_ffmpeg.read_frames(str(PHOTOS / f'{name}.mp4'), input_params=['-ss', f'{start}'],
                                        output_params=['-vf', f'fps={FPS},scale={W}:{H}'])
    meta = next(reader)
    frames = []
    for raw in reader:
        frames.append(np.frombuffer(raw, dtype=np.uint8).reshape(H, W, 3).astype(np.float32) / 255.0)
        if len(frames) >= round(secs * FPS):
            break
    reader.close()
    if len(frames) < round(secs * FPS):
        raise SystemExit(f'{name}: only {len(frames) / FPS:.1f} s from {start} s, wanted {secs} s')
    return frames


_photo = {}


def photo_frame(name, p, zoom=1.08):
    """A photo covering the frame, pushed in slowly (p from 0 to 1)."""
    if name not in _photo:
        im = Image.open(PHOTOS / f'{name}.jpg').convert('RGB')
        s = max(W * zoom / im.width, H * zoom / im.height)
        im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
        _photo[name] = im
    im = _photo[name]
    k = 1 + (zoom - 1) * p
    cw, ch = im.width / zoom * (zoom / k), im.height / zoom * (zoom / k)
    x, y = (im.width - cw) / 2, (im.height - ch) / 2
    return np.asarray(im.resize((W, H), Image.BILINEAR, box=(x, y, x + cw, y + ch)), dtype=np.float32) / 255.0


# ---------- the shared parts ----------

def lin(f):
    """sRGB values to linear light, for contrast."""
    return np.where(f <= 0.04045, f / 12.92, ((f + 0.055) / 1.055) ** 2.4)


def rel_lum(f):
    l = lin(f)
    return l[..., 0] * 0.2126 + l[..., 1] * 0.7152 + l[..., 2] * 0.0722


def contrast(bg):
    """WCAG contrast of white text over a background of relative luminance bg."""
    return 1.05 / (bg + 0.05)


# What the hook must hold over its own background, at the 360 px a feed shows it at: 4.5:1 on the
# average under the letters, 3:1 on the brightest tenth (thin serif strokes vanish first there).
HOOK_MEAN, HOOK_P90 = 4.5, 3.0
SHADE_MIN, SHADE_MAX = 0.18, 0.62   # always a touch; never so dark it reads as a box


def hook_shade(hook, firsts):
    """The top shade for this Reel: measured, not fixed (8 Dec: a fixed 38% still lost the hook in
    the haze of quando-a-bruma-desce). Darkens evenly down to just under the hook, then fades to
    nothing by mid frame: a soft gradient, no box. Returns (shade map, strength, report)."""
    rows = np.where(hook[..., 3].max(axis=1) > 0.2)[0]
    cols = np.where(hook[..., 3].max(axis=0) > 0.2)[0]
    y0, y1 = int(rows.min()) - 20, int(rows.max()) + 20
    x0, x1 = int(cols.min()) - 20, int(cols.max()) + 20
    means, p90s = [], []
    for f in firsts:                       # the box around the words, as the eye reads them
        L = rel_lum(f[y0:y1, x0:x1])
        means.append(float(L.mean()))
        p90s.append(float(np.percentile(L, 90)))
    m, p = max(means), max(p90s)     # the worst moment of the first shot
    need = lambda L, c: 0.0 if L <= 1.05 / c - 0.05 else 1 - ((1.05 / c - 0.05) / L) ** (1 / 2.4)
    s = min(max(need(m, HOOK_MEAN), need(p, HOOK_P90), SHADE_MIN), SHADE_MAX)
    y = np.arange(H, dtype=np.float32)
    full, gone = y1 + 40, y1 + 520
    ramp = np.clip((gone - y) / (gone - full), 0, 1)
    ramp = ramp * ramp * (3 - 2 * ramp)               # smoothstep: no visible edge
    k = (1 - s) ** 2.4                               # what the shade does to linear light
    report = (f'hook background L {m:.2f} (p90 {p:.2f}): contrast {contrast(m):.1f}:1 before, '
              f'{contrast(m * k):.1f}:1 (p90 {contrast(p * k):.1f}:1) after a {s:.0%} shade')
    return (ramp * s)[:, None, None], s, report


def top_shade():
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    return np.clip(1 - y / 0.42, 0, 1) * 0.38


# ---------- sound ----------

BED_RMS_DB = -30.0   # about 14 dB under a song at -16 dB RMS: the "about 20%" of BRAND.md §8


def clip_sound(name, start, secs):
    """Mono float audio of a CLEAN_SOUND clip, from `start` for `secs`, high-passed (phone wind
    rumble), no metadata (it never leaves this process)."""
    a, b, _ = CLEAN_SOUND[name]
    if start < a or start + secs > b + 0.05:
        raise SystemExit(f'{name}: {start}..{start + secs:.1f} s is outside its clean stretch {a}..{b} s')
    src = next(ORIGINALS.glob(name + '.*'))
    raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-ss', f'{start}', '-t', f'{secs}', '-i', str(src),
                          '-map', '0:a:0', '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=90,lowpass=f=14000',
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    rms = float(np.sqrt(np.mean(x ** 2))) or 1e-6
    return x * (10 ** (BED_RMS_DB / 20) / rms)


def fade(x, a, b):
    n_a, n_b = int(a * SR), int(b * SR)
    if n_a:
        x[:n_a] *= np.linspace(0, 1, n_a)
    if n_b:
        x[-n_b:] *= np.linspace(1, 0, n_b)
    return x


def sound_track(spec, total):
    """The bed under the whole Reel: the bed clips in turn, 0.6 s crossfades, looped to length;
    a shot from a CLEAN_SOUND clip plays its own sound in sync; out over the end card's first 1.2 s."""
    n = int(round(total * SR))
    out = np.zeros(n, np.float32)
    bed = spec.get('bed') or []
    if bed:
        X = 0.6
        pieces = [fade(clip_sound(b, CLEAN_SOUND[b][0], CLEAN_SOUND[b][1] - CLEAN_SOUND[b][0]), X, X) for b in bed]
        pos, i = 0, 0
        while pos < n:
            p = pieces[i % len(pieces)]
            m = min(len(p), n - pos)
            out[pos:pos + m] += p[:m]
            pos += len(p) - int(X * SR)
            i += 1
    t = 0.0
    for name, secs, _, start in spec['shots']:
        if name in CLEAN_SOUND:
            a, b = int(t * SR), int((t + secs) * SR)
            own = fade(clip_sound(name, start, secs), 0.03, 0.03)[:b - a]
            ramp = fade(np.ones(b - a, np.float32), 0.03, 0.03)
            out[a:a + len(own)] = out[a:a + len(own)] * (1 - ramp[:len(own)]) + own
        t += secs
    shots_end = int(t * SR)
    out[:int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))
    tail = n - shots_end
    out[shots_end:] *= np.clip(1 - np.arange(tail) / (1.2 * SR), 0, 1)
    return out


# ---------- the strip: what the gate is scored from ----------

STRIP_W = 360


def strip(rid, tag='', src=None):
    """Frames of the rendered file at the width a phone feed shows them: the first frame, the hook
    at 1 s, the middle of each shot, the end card. Read back from the mp4, never from memory."""
    from PIL import ImageFont
    spec = REELS[rid]
    src = src or OUT / f'{rid}.mp4'
    marks, t = [(0.05, 'first frame'), (1.0, 'hook, 1 s')], 0.0
    for k, (name, secs, _, _) in enumerate(spec['shots']):
        if k:
            marks.append((t + secs / 2, f'shot {k + 1}'))
        t += secs
    marks.append((t + END_SECS - 0.1, 'end card'))
    h = STRIP_W * H // W
    sheet = Image.new('RGB', (len(marks) * (STRIP_W + 8) + 8, h + 40), (24, 24, 24))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype('arial.ttf', 15)
    for i, (at, label) in enumerate(marks):
        raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-ss', f'{at}', '-i', str(src), '-frames:v', '1',
                              '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
        im = Image.frombytes('RGB', (W, H), raw).resize((STRIP_W, h), Image.LANCZOS)
        sheet.paste(im, (8 + i * (STRIP_W + 8), 8))
        draw.text((8 + i * (STRIP_W + 8), h + 14), f'{label}  {at:.1f} s', fill=(220, 220, 220), font=font)
    path = WORK / f'{rid}-strip{tag}.png'
    sheet.save(path)
    return path


def sheet(rids, name='sheet'):
    """The first frames of several Reels side by side, at feed size: the weekly feed gate."""
    h = STRIP_W * H // W
    out = Image.new('RGB', (len(rids) * (STRIP_W + 8) + 8, h + 16), (24, 24, 24))
    for i, rid in enumerate(rids):
        raw = subprocess.run([FFMPEG, '-loglevel', 'error', '-ss', '1.0', '-i', str(OUT / f'{rid}.mp4'),
                              '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                             capture_output=True, check=True).stdout
        out.paste(Image.frombytes('RGB', (W, H), raw).resize((STRIP_W, h), Image.LANCZOS), (8 + i * (STRIP_W + 8), 8))
    path = WORK / f'{name}.png'
    out.save(path)
    return path


def bottom_shade():
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
    return np.clip((y - 0.55) / 0.45, 0, 1) * 0.42


def rule(frame, t, cy=0):
    """The orange rule under the hook: grows from the centre to 120 px in 0.4 s, from t = 0.3."""
    w = 120 * ease((t - 0.3) / 0.4)
    if w < 2:
        return frame
    y0 = cy
    x0, x1 = int(W / 2 - w / 2), int(W / 2 + w / 2)
    frame[y0:y0 + 5, x0:x1] = TRACE
    return frame


def end_card():
    """The end card, the same on every Reel: the coast, the trace drawing, then the words."""
    card = GEO['card']
    coast = layer(f'<div class="isl">{card["svg"]}</div>')
    words = layer('<div class="a brand">Bruma</div><div class="a claim">Cada caminho que fazes, no teu mapa.</div>'
                  '<div class="a play">Grátis no Google Play</div>')
    ox, oy = 117 + card['stroke'], 497 + card['stroke']   # where island(840, 420)'s origin sits
    pts = [(ox + x, oy + y) for x, y in card['trace']]
    seg = [math.dist(a, b) for a, b in zip(pts, pts[1:])]
    total = sum(seg)
    S = 2  # draw the trace at twice the size and scale down: smooth edges
    frames = []
    base = np.ones((H, W, 3), dtype=np.float32) * np.array(PAPER, dtype=np.float32)
    base = over(base, coast)
    for i in range(round(END_SECS * FPS)):
        t = i / FPS
        f = base.copy()
        upto = total * ease(t / 1.2)
        line, run = [pts[0]], 0.0
        for a, b, d in zip(pts, pts[1:], seg):
            if run + d >= upto:
                k = (upto - run) / d if d else 0
                line.append((a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k))
                break
            line.append(b)
            run += d
        if upto > 1:
            x0, y0 = int(min(p[0] for p in line)) - 12, int(min(p[1] for p in line)) - 12
            x1, y1 = int(max(p[0] for p in line)) + 12, int(max(p[1] for p in line)) + 12
            im = Image.new('L', ((x1 - x0) * S, (y1 - y0) * S), 0)
            d = ImageDraw.Draw(im)
            scaled = [((x - x0) * S, (y - y0) * S) for x, y in line]
            d.line(scaled, fill=255, width=9 * S, joint='curve')
            for x, y in (scaled[0], scaled[-1]):
                d.ellipse((x - 4.5 * S, y - 4.5 * S, x + 4.5 * S, y + 4.5 * S), fill=255)
            a = np.asarray(im.resize((x1 - x0, y1 - y0), Image.LANCZOS), dtype=np.float32)[..., None] / 255.0
            f[y0:y1, x0:x1] = f[y0:y1, x0:x1] * (1 - a) + np.array(TRACE, dtype=np.float32) * a
        frames.append(over(f, words, ease((t - 1.2) / 0.5)))
    return frames


# ---------- a Reel ----------

def render(rid):
    spec = REELS[rid]
    hook = layer(f'<div class="a hook" id="h">{spec["hook"]}</div>')
    # The rule sits 34 px under the hook's last line: find where Chrome put the text.
    rows = np.where(hook[..., 3].max(axis=1) > 0.3)[0]
    rule_y = int(rows.max()) + 40 if len(rows) else 560
    bottom = bottom_shade()
    def load(k):
        name, secs, _, start = spec['shots'][k]
        n = round(secs * FPS)
        return (clip_frames(name, start, secs) if (PHOTOS / f'{name}.mp4').exists() else None), n

    f0, n0 = first = load(0)
    name0 = spec['shots'][0][0]
    firsts = [grade((f0[i] if f0 is not None else photo_frame(name0, i / max(1, n0 - 1))).copy())
              for i in range(0, n0, 6)]
    top, _, report = hook_shade(hook, firsts)
    print(f'{rid}: {report}')

    length = sum(s[1] for s in spec['shots']) + END_SECS
    wav = WORK / f'{rid}-bed.f32'
    sound_track(spec, length).astype('<f4').tofile(wav)
    proc = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(wav),
                             '-map', '0:v', '-map', '1:a', '-map_metadata', '-1',
                             '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
                             '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p',
                             '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-shortest', '-movflags', '+faststart',
                             str(OUT / f'{rid}.mp4')], stdin=subprocess.PIPE)

    def emit(f):
        proc.stdin.write((np.clip(f, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())

    total = 0.0
    for k, (name, secs, sub, start) in enumerate(spec['shots']):
        frames, n = first if k == 0 else load(k)
        sub_layer = layer(f'<div class="a sub">{sub}</div>') if sub else None
        for i in range(n):
            t = i / FPS
            f = frames[i] if frames is not None else photo_frame(name, i / max(1, n - 1))
            f = grade(f.copy())
            if k == 0:
                f = f * (1 - top)
                f = over(f, hook)
                f = rule(f, t, rule_y)
            if sub_layer is not None:
                f = f * (1 - bottom)
                f = over(f, sub_layer, ease(t / 0.25) if k else ease((t - 0.8) / 0.3))
            emit(f)
        total += secs
    for f in end_card():
        emit(f)
    proc.stdin.close()
    proc.wait()
    wav.unlink()
    print(f'{rid}.mp4: {total + END_SECS:.1f} s, sound: {", ".join(spec.get("bed") or ["none"])}; strip {strip(rid).name}')


if __name__ == '__main__':
    WORK.mkdir(parents=True, exist_ok=True)
    args = sys.argv[1:]
    if args[:1] == ['--strip']:
        print(strip(args[1], args[2] if len(args) > 2 else ''))
    elif args[:1] == ['--sheet']:
        print(sheet(args[1:]))
    else:
        for rid in (args or REELS):
            render(rid)
