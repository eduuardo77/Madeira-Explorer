"""The map Reel: a real stretch of days lighting up the island, drawn for the Reel (5 Dec 2026).

    node tools/map-reel-data.mjs --db <copy of madeira.db> --trip 31 --until 2026-12-04
    python tools/render-map-reel.py [name ...]   → marketing/trends/<name>.mp4, every reel in REELS by default

The lead, after the 72 days: a tourist is not here for 72 days; make them for realistic trips, the
family's own of four days or less. So each reel is one window of days (cut by map-reel-data.mjs
--from/--until), counted as a visitor counts them: Dia 1, Dia 2.

First cut used the video the app makes. The lead: the idea is nice, "the video of the timelapse
is a bit weird", the whole thing needs polish. That video is made for one person's phone: its
camera hops from day to day, the island sits small in a band, a big watermark and a header of
counters and stamp chips. For a Reel the island stays whole and still, and only the roads move.

What is drawn and why:
- The roads come from tools/map-reel-data.mjs: the app's own export path, so the place where the
  trips start is masked (D-040) and only road matched to the map is drawn, never a raw fix.
- Paced by new ground: a road already lit costs almost no time when it is driven again, so the
  film spends its seconds on the island filling in, not on the daily commute.
- No counters. A km figure here would be an approximation of the app's, and a place count is
  kept out of public posts (D-114); the date moving is enough.
- The look follows the lead's reference, @madeirafunapp: quiet serif type, no boxes, no stickers.
- © OpenStreetMap in every frame (ODbL), as in the app's video.
"""

import importlib.util
import json
import math
import pathlib
import subprocess
import sys
from datetime import datetime

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

FRAMES = ROOT / 'tools' / 'out' / 'map-reel'
OUT = ROOT / 'marketing' / 'trends'

# name: (data file in tools/out/map-reel, headline, English line, whole-window label, seconds drawing)
REELS = {
    'mapa-72-dias': ('data', '72 dias na Madeira.', '72 days in Madeira.', '24 de setembro a 4 de dezembro', 11.0),
    'mapa-3-dias': ('oct16', '3 dias na Madeira.', '3 days in Madeira.', '16 a 18 de outubro', 9.0),
    'mapa-2-dias': ('nov21', '2 dias na Madeira.', '2 days in Madeira.', '21 e 22 de novembro', 8.0),
}
FONT = 'C:/Windows/Fonts/SitkaVF.ttf'

W, H, SS, FPS = 1080, 1920, 2, 30
INTRO, HOLD = 0.8, 2.0          # seconds
ISLAND_W, ISLAND_CY = 1010, 960            # the island's width on screen, and its centre's height

INK = (16, 44, 58)
SEA_TOP, SEA_BOTTOM = (232, 243, 244), (196, 226, 231)
LAND, LAND_EDGE, SHADOW = (246, 244, 236), (214, 217, 204), (120, 160, 168)
ROAD = (215, 214, 202)
LIT, GLOW = (205, 66, 30), (240, 120, 60)
FADED = 0.4
HALF = round(2.4 * SS)   # half the lit line's width, in drawing pixels

MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro',
          'outubro', 'novembro', 'dezembro']


def font(style, size):
    f = ImageFont.truetype(FONT, size * SS)
    f.set_variation_by_name(style)
    return f


def projector(land):
    pts = [p for poly in land for ring in poly for p in ring]
    lon0, lon1 = min(p[0] for p in pts), max(p[0] for p in pts)
    lat0, lat1 = min(p[1] for p in pts), max(p[1] for p in pts)
    k = math.cos(math.radians((lat0 + lat1) / 2))
    scale = ISLAND_W * SS / ((lon1 - lon0) * k)
    cx, cy = (lon0 + lon1) / 2, (lat0 + lat1) / 2
    return lambda lon, lat: (W * SS / 2 + (lon - cx) * k * scale, ISLAND_CY * SS - (lat - cy) * scale)


def text_centered(draw, y, s, f, fill):
    w = draw.textlength(s, font=f)
    draw.text(((W * SS - w) / 2, y * SS), s, font=f, fill=fill)


def base_map(data, P, title, title_en):
    img = Image.new('RGB', (W * SS, H * SS))
    top, bottom = SEA_TOP, SEA_BOTTOM
    grad = Image.new('RGB', (1, H * SS))
    for y in range(H * SS):
        t = y / (H * SS - 1)
        grad.putpixel((0, y), tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    img.paste(grad.resize((W * SS, H * SS)))
    polys = [[P(*p) for p in poly[0]] for poly in data['land']]
    shadow = Image.new('L', img.size, 0)
    sd = ImageDraw.Draw(shadow)
    for poly in polys:
        sd.polygon([(x, y + 14 * SS) for x, y in poly], fill=110)
    shadow = shadow.filter(ImageFilter.GaussianBlur(22 * SS))
    img.paste(Image.new('RGB', img.size, SHADOW), mask=shadow)
    d = ImageDraw.Draw(img)
    for poly in polys:
        d.polygon(poly, fill=LAND)
    for poly in polys:
        d.line(poly + [poly[0]], fill=LAND_EDGE, width=2 * SS)
    for line in data['roads']:
        d.line([P(*p) for p in line], fill=ROAD, width=2 * SS, joint='curve')

    # The words that do not move.
    text_centered(d, 250, title, font('Display', 92), INK)
    text_centered(d, 375, 'Cada estrada percorrida,', font('Subheading', 54), INK)
    text_centered(d, 442, 'desenhada sozinha no mapa.', font('Subheading', 54), INK)
    en = font('Text', 32)
    en.set_variation_by_name('Text')
    text_centered(d, 548, f'{title_en} Every road travelled, drawn on the map by itself.',
                  ImageFont.truetype('C:/Windows/Fonts/georgiai.ttf', 30 * SS), (88, 110, 118))
    small = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 22 * SS)
    d.text((36 * SS, (H - 52) * SS), '© OpenStreetMap', font=small, fill=(120, 145, 150))
    return img


def schedule(data, P):
    """Every lit segment in time order, with the moment of the drawing it appears at."""
    segs = []
    for r, run in enumerate(data['lit']):
        pts = run['p']
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            segs.append((b[2], P(a[0], a[1]), P(b[0], b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, run['f'], r, i))
    segs.sort(key=lambda s: s[0])
    seen, weights = set(), []
    for ts, pa, pb, lon, lat, *_ in segs:
        cell = (round(lat / 0.0004), round(lon / 0.0005))
        length = math.dist(pa, pb)
        weights.append(length if cell not in seen else length * 0.03)
        seen.add(cell)
    total = sum(weights)
    at, acc = [], 0.0
    for w in weights:
        acc += w
        at.append(acc / total)
    return segs, at


def area(ring):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2


def ease(t):
    return t * t * (3 - 2 * t)


def render(name, source, title, title_en, period, draw_s):
    data = json.loads((FRAMES / f'{source}.json').read_text(encoding='utf-8'))
    # Each municipality's largest polygon only: Santa Cruz also owns the Desertas, which pulled the
    # island off centre (seen in the first render, 5 Dec). The app's video does the same.
    data['land'] = [max(group, key=lambda poly: area(poly[0])) for group in data['land']]  # by area, not points
    P = projector(data['land'])
    base = base_map(data, P, title, title_en)
    segs, at = schedule(data, P)
    first = datetime.fromtimestamp(data['first'] / 1000)

    # Two opaque layers, so overlapping strokes never darken into beads: the sure road, and the
    # matcher's guesses, laid under it at FADED opacity.
    lit = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lit)
    guess = Image.new('RGBA', base.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(guess)
    date_font = font('Subheading', 40)
    n_intro, n_draw, n_hold = round(INTRO * FPS), round(draw_s * FPS), round(HOLD * FPS)
    film = FRAMES / f'{name}-film.mp4'
    enc = subprocess.Popen([reels.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                            '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium',
                            '-crf', '16', '-pix_fmt', 'yuv420p', str(film)], stdin=subprocess.PIPE)
    k = 0
    head = None
    day = first
    for f in range(n_intro + n_draw + n_hold):
        progress = 0.0 if f < n_intro else min(1.0, ease((f - n_intro + 1) / n_draw))
        # What this frame reveals, joined into one polyline per unbroken stretch of a run: drawn
        # point by point with round caps, the line came out knobbly (5 Dec).
        stretches = []
        while k < len(segs) and at[k] <= progress + 1e-9:
            ts, pa, pb, _, _, faded, r, i = segs[k]
            last = stretches[-1] if stretches else None
            if last and last[0] == r and last[1] == i - 1:
                last[1] = i
                last[3].append(pb)
            else:
                stretches.append([r, i, faded, [pa, pb]])
            head, day = pb, datetime.fromtimestamp(ts / 1000)
            k += 1
        for _, _, faded, pts in stretches:
            layer = gd if faded else ld
            layer.line(pts, fill=LIT + (255,), width=2 * HALF, joint='curve')
            for x, y in (pts[0], pts[-1]):
                layer.ellipse((x - HALF, y - HALF, x + HALF, y + HALF), fill=LIT + (255,))
        glow = lit.filter(ImageFilter.GaussianBlur(9 * SS))
        frame = base.copy()
        tint = Image.new('RGB', base.size, GLOW)
        frame.paste(tint, mask=glow.getchannel('A').point(lambda v: v * 0.55))
        frame.paste(Image.new('RGB', base.size, LIT), mask=guess.getchannel('A').point(lambda v: v * FADED))
        frame.paste(lit, mask=lit)
        d = ImageDraw.Draw(frame)
        if head is not None and f < n_intro + n_draw:
            x, y = head
            r = 11 * SS
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255), outline=LIT, width=4 * SS)
        label = f'{day.day} de {MONTHS[day.month - 1]}'
        if len(period) < 25:   # a short trip: counted as a visitor counts it
            label = f'Dia {(day.date() - first.date()).days + 1}  ·  {label}'
        if f >= n_intro + n_draw:   # held: the whole stretch, which the headline counts
            label = period
        text_centered(d, 1270, label, date_font, (70, 96, 106))
        enc.stdin.write(frame.resize((W, H), Image.LANCZOS).tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit('encoding the film failed')

    listing = FRAMES / f'{name}.txt'
    out = OUT / f'{name}.mp4'
    listing.write_text(f"file '{film.as_posix()}'\nfile '{reels.END_SHOT.as_posix()}'\n", encoding='utf-8')
    reels.run([reels.FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', str(listing), '-an', '-c:v', 'libx264',
               '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-r', '30',
               '-movflags', '+faststart', str(out)])
    print(f'{out.name}: {INTRO + draw_s + HOLD + 3.6:.1f} s, {len(segs)} segments, last day {day:%d %b}')


if __name__ == '__main__':
    for name in sys.argv[1:] or REELS:
        render(name, *REELS[name])
