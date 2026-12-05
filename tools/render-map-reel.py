"""The map Reel: a real trip lighting up the island, drawn for the Reel (5 Dec 2026).

    node tools/map-reel-data.mjs --db <copy of madeira.db> --trip 31 --from 2026-10-16 --until 2026-10-18 --out oct16
    python tools/render-map-reel.py [name ...]   → marketing/trends/<name>.mp4, every reel in REELS by default

How it got here, each step the lead's word:
- First cut used the video the app makes. "The video of the timelapse is a bit weird", the whole
  thing needs polish. That video is made for one person's phone (a camera that hops between days,
  counters, stamp chips), so the Reel draws its own: the island whole and still, only roads move.
- "A tourist in Madeira is not going to be here for 72 days": each reel is one real family trip of
  a few days, counted as a visitor counts them, Dia 1, Dia 2.
- "It needs more appealing colours for the map. Try to include some real photos of the most famous
  places." The island is now the app's own tiles with their relief, recoloured green on a deep sea
  (tools/lib/map-reel-basemap.html, drawn once by headless Chrome), and when the line reaches a
  famous place the trip passed, the lead's own photo of it comes up for a moment.

What is drawn and why:
- The roads come from tools/map-reel-data.mjs: the app's own export path, so the place where the
  trips start is masked (D-040) and only road matched to the map is drawn, never a raw fix.
- Paced by new ground: a road already lit costs almost no time when it is driven again.
- Then "show more the photos": each photo now opens out of its pin to the whole screen and is
  held there, rather than sitting in a card under the island.
- The photos are the lead's (marketing/photos), each within metres of that trip's road, chosen
  from the famous places it passed and checked full size: no people, no business names. The line
  pauses while a photo comes in, so the photo belongs to the place the pen is at.
- No counters. A km figure would be an approximation of the app's, and a place count is kept out
  of public posts (D-114).
- The look follows the lead's reference, @madeirafunapp: quiet serif type, no boxes, no stickers.
- © OpenStreetMap in every frame (ODbL), as in the app's video.
"""

import base64
import functools
import http.server
import importlib.util
import io
import json
import math
import pathlib
import queue
import subprocess
import sys
import tempfile
import threading
from datetime import datetime

import pillow_heif
from PIL import Image, ImageDraw, ImageChops, ImageFilter, ImageFont, ImageOps

pillow_heif.register_heif_opener()

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

FRAMES = ROOT / 'tools' / 'out' / 'map-reel'
OUT = ROOT / 'marketing' / 'trends'
PHOTOS = ROOT / 'marketing' / 'photos'

# name: (data file in tools/out/map-reel, headline, English line, whole-window label, seconds drawing,
#        [(photo, place name as shown[, where to crop])])
REELS = {
    'mapa-72-dias': ('data', '72 dias na Madeira.', '72 days in Madeira.', '24 de setembro a 4 de dezembro', 11.0, []),
    'mapa-3-dias': ('oct16', '3 dias na Madeira.', '3 days in Madeira.', '16 a 18 de outubro', 6.5, [
        ('IMG_2387', 'Cabo Girão'), ('IMG_2785', 'Porto Moniz'), ('IMG_2546', 'Fanal', (0.3, 0.5)),
        ('IMG_4032', 'Ponta de São Lourenço'), ('IMG_1207', 'Santana')]),
    'mapa-2-dias': ('nov21', '2 dias na Madeira.', '2 days in Madeira.', '21 e 22 de novembro', 6.0, [
        ('IMG_4032', 'Ponta de São Lourenço'), ('IMG_3195', 'Santana'), ('IMG_6383', 'Cabo Girão'),
        ('IMG_9983', 'Paul do Mar')]),
}
FONT = 'C:/Windows/Fonts/SitkaVF.ttf'

W, H, SS, FPS = 1080, 1920, 2, 30
INTRO, HOLD = 0.8, 2.0          # seconds
# At a photo the line stops: the place's pin comes up, the photo opens out of it to the whole
# screen, is held with a slow push in, then fades back to the map as the line goes on.
PIN, GROW, SHOW, BACK = 0.3, 0.4, 1.4, 0.35   # seconds
ZOOM = 0.07                     # how far the photo pushes in while it is on screen
ISLAND_CY = 960                 # the island's centre's height on screen

# The island's colours (tools/lib/map-reel-basemap.html): green relief, a deep sea behind it.
BASE_STYLE = dict(sea='none', land='#b9cf94', forest='#6f9e5a', grass='#9fc07a', town='#e3dcc0', relief='0.7',
                  shadow='#24361f', light='#fbf6dc', roads='0', bbox='-17.27,32.62,-16.64,32.88', pad='30')
SEA_TOP, SEA_BOTTOM = (22, 96, 124), (8, 46, 66)
TEXT, TEXT_SOFT, TEXT_FAINT = (252, 250, 242), (196, 222, 228), (140, 178, 190)
LIT, GLOW = (240, 84, 36), (255, 160, 70)
FADED = 0.45
HALF = round(2.6 * SS)   # half the lit line's width, in drawing pixels

MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro',
          'outubro', 'novembro', 'dezembro']


def font(style, size):
    f = ImageFont.truetype(FONT, size * SS)
    f.set_variation_by_name(style)
    return f


def basemap():
    """The island drawn by MapLibre, cut to its coast, transparent around it, cached: (image, bounds)."""
    png, meta = FRAMES / 'basemap.png', FRAMES / 'basemap.json'
    if meta.exists() and json.loads(meta.read_text())['style'] == BASE_STYLE:
        return Image.open(png).convert('RGBA'), json.loads(meta.read_text())
    img, d = maplibre(BASE_STYLE)
    land, _ = maplibre({**BASE_STYLE, 'mask': '1'})
    alpha = ImageChops.multiply(img.getchannel('A'), land.getchannel('A'))
    img.putalpha(alpha)
    img.save(png)
    d['style'] = BASE_STYLE
    meta.write_text(json.dumps(d))
    return img, d


def maplibre(style):
    """One drawing of tools/lib/map-reel-basemap.html by headless Chrome: (image, bounds)."""
    got = queue.Queue()

    class Handler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_POST(self):
            got.put(self.rfile.read(int(self.headers['Content-Length'])))
            self.send_response(200)
            self.end_headers()

    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    q = '&'.join(f'{k}={v.replace("#", "%23")}' for k, v in style.items())
    chrome = subprocess.Popen([reels.CHROME, '--headless=new', '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
                               '--hide-scrollbars', '--window-size=2160,1200', f'--user-data-dir={tempfile.mkdtemp()}',
                               '--remote-debugging-port=0',
                               f'http://127.0.0.1:{srv.server_port}/tools/lib/map-reel-basemap.html?{q}'],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        d = json.loads(got.get(timeout=240))
    finally:
        chrome.kill()
        srv.shutdown()
    if 'error' in d:
        raise SystemExit(f'basemap: {d["error"]}')
    img = Image.open(io.BytesIO(base64.b64decode(d.pop('png').split(',')[1]))).convert('RGBA')
    return img, d


def projector(b, top):
    """Web Mercator, as MapLibre drew the basemap; top is where the basemap sits in the frame."""
    mx = lambda lon: math.radians(lon)
    my = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    x0, x1, y0, y1 = mx(b['west']), mx(b['east']), my(b['north']), my(b['south'])
    return lambda lon, lat: ((mx(lon) - x0) / (x1 - x0) * b['width'], top + (my(lat) - y0) / (y1 - y0) * b['height'])


def text_centered(draw, y, s, f, fill):
    w = draw.textlength(s, font=f)
    draw.text(((W * SS - w) / 2, y * SS), s, font=f, fill=fill)


def base_frame(island, top, title, title_en):
    img = Image.new('RGB', (W * SS, H * SS))
    grad = Image.new('RGB', (1, H * SS))
    for y in range(H * SS):
        t = y / (H * SS - 1)
        grad.putpixel((0, y), tuple(round(SEA_TOP[i] + (SEA_BOTTOM[i] - SEA_TOP[i]) * t) for i in range(3)))
    img.paste(grad.resize((W * SS, H * SS)))
    # A soft shadow under the island lifts it off the sea.
    shadow = Image.new('L', img.size, 0)
    shadow.paste(island.getchannel('A').point(lambda v: v * 0.55), (0, top + 12 * SS))
    shadow = shadow.filter(ImageFilter.GaussianBlur(16 * SS))
    img.paste(Image.new('RGB', img.size, (2, 22, 34)), mask=shadow)
    img.paste(island.convert('RGB'), (0, top), mask=island.getchannel('A'))

    d = ImageDraw.Draw(img)
    text_centered(d, 230, title, font('Display', 92), TEXT)
    text_centered(d, 355, 'Cada estrada percorrida,', font('Subheading', 54), TEXT)
    text_centered(d, 422, 'desenhada sozinha no mapa.', font('Subheading', 54), TEXT)
    text_centered(d, 524, f'{title_en} Every road travelled, drawn on the map by itself.',
                  ImageFont.truetype('C:/Windows/Fonts/georgiai.ttf', 30 * SS), TEXT_SOFT)
    small = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 22 * SS)
    d.text((36 * SS, (H - 52) * SS), '© OpenStreetMap', font=small, fill=TEXT_FAINT)
    return img


def photo_gps(path):
    ex = Image.open(path).getexif().get_ifd(0x8825)
    dms = lambda v: float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
    return dms(ex[4]) * (1 if ex[3] == 'E' else -1), dms(ex[2]) * (1 if ex[1] == 'N' else -1)


def full_photo(photo, centering=(0.5, 0.5)):
    """The photo cropped to the screen with room to push in, at film size: (image, its GPS)."""
    path = next(PHOTOS.glob(f'{photo}.*'))
    size = (round(W * (1 + ZOOM)), round(H * (1 + ZOOM)))
    img = ImageOps.fit(ImageOps.exif_transpose(Image.open(path)).convert('RGB'), size, Image.LANCZOS,
                       centering=centering)
    return img, photo_gps(path)


def photo_words(name, day_label):
    """What sits on a photo, at film size: a dark foot so it reads on any photo, the place, the day."""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    shade = Image.new('L', (1, H))
    for y in range(H):
        shade.putpixel((0, y), round(175 * max(0.0, (y / H - 0.5) / 0.32) ** 1.3 if y < H * 0.82 else 175))
    layer.paste(Image.new('RGBA', (W, H), (0, 0, 0, 255)), mask=shade.resize((W, H)))
    d = ImageDraw.Draw(layer)
    size = 84
    while True:
        f = ImageFont.truetype(FONT, size)
        f.set_variation_by_name('Display')
        if d.textlength(name, font=f) <= W - 120:
            break
        size -= 2
    # Above the last fifth of the screen, which Instagram's caption and buttons cover.
    d.text((W / 2, H - 400), name, font=f, fill=TEXT, anchor='ms')
    small = ImageFont.truetype(FONT, 38)
    small.set_variation_by_name('Subheading')
    d.text((W / 2, H - 338), day_label, font=small, fill=TEXT_SOFT, anchor='ms')
    return layer


def photo_frame(map_frame, stop, age, n_grow, n_show, n_out):
    """The map with the photo over it: opening out of its pin, held, or fading back to the map."""
    img = stop['img']
    z = 1 + ZOOM * min(1.0, age / (n_grow + n_show + n_out))   # the push in, all the while it shows
    cw, ch = img.width / z, img.height / z
    l, t = (img.width - cw) / 2, (img.height - ch) / 2
    full = img.resize((W, H), Image.BILINEAR, box=(l, t, l + cw, t + ch)).convert('RGBA')
    full.alpha_composite(stop['words'])
    full = full.convert('RGB')
    if age < n_grow:     # opening out of the pin
        g = ease((age + 1) / n_grow)
        px, py = stop['xy'][0] / SS, stop['xy'][1] / SS
        x0, y0 = px - 45 + (0 - (px - 45)) * g, py - 80 + (0 - (py - 80)) * g
        x1, y1 = px + 45 + (W - (px + 45)) * g, py + 80 + (H - (py + 80)) * g
        box = tuple(round(v) for v in (x0, y0, x1, y1))
        piece = full.resize((box[2] - box[0], box[3] - box[1]), Image.BILINEAR)
        mask = Image.new('L', piece.size, 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, piece.width - 1, piece.height - 1),
                                               radius=round(44 * (1 - g)), fill=round(255 * min(1.0, g * 2.5)))
        out = map_frame.copy()
        out.paste(piece, box[:2], mask)
        return out
    held = age - n_grow
    if held < n_show:
        return full
    a = 1 - ease(min(1.0, (held - n_show + 1) / n_out))   # back to the map
    return Image.blend(map_frame, full, a)


def schedule(data, P):
    """Every lit segment in time order, with the point of the drawing it appears at."""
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


def ease(t):
    return t * t * (3 - 2 * t)


def unease(p):
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if ease(mid) < p else (lo, mid)
    return lo


def render(name, source, title, title_en, period, draw_s, photos):
    data = json.loads((FRAMES / f'{source}.json').read_text(encoding='utf-8'))
    island, bounds = basemap()
    top = ISLAND_CY * SS - island.height // 2
    P = projector(bounds, top)
    base = base_frame(island, top, title, title_en)
    segs, at = schedule(data, P)
    first = datetime.fromtimestamp(data['first'] / 1000)

    # Each photo comes up where the trip came nearest its spot.
    stops = []
    for photo, label, *crop in photos:
        img, (lon, lat) = full_photo(photo, *crop)
        x, y = P(lon, lat)
        k = min(range(len(segs)), key=lambda j: math.dist(segs[j][2], (x, y)))
        ts = datetime.fromtimestamp(segs[k][0] / 1000)
        day_label = f'{ts.day} de {MONTHS[ts.month - 1]}'
        if len(period) < 25:
            day_label = f'Dia {(ts.date() - first.date()).days + 1}  ·  {day_label}'
        stops.append({'img': img, 'words': photo_words(label, day_label), 'xy': (x, y), 'u': unease(at[k]),
                      'name': label})
    stops.sort(key=lambda s: s['u'])

    lit = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lit)
    guess = Image.new('RGBA', base.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(guess)
    date_font = font('Subheading', 40)
    n_intro, n_draw, n_hold = round(INTRO * FPS), round(draw_s * FPS), round(HOLD * FPS)
    n_pin, n_grow, n_show, n_out = (round(v * FPS) for v in (PIN, GROW, SHOW, BACK))
    n_still = n_pin + n_grow + n_show     # frames the line waits at a photo
    film = FRAMES / f'{name}-film.mp4'
    enc = subprocess.Popen([reels.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                            '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium',
                            '-crf', '16', '-pix_fmt', 'yuv420p', str(film)], stdin=subprocess.PIPE)
    k, head, day = 0, None, first
    drawn = 0          # frames of drawing done; pauses do not count
    pause_left = 0
    next_stop = 0
    active = None      # (stop, frame its pin came up)
    total = n_intro + n_draw + n_still * len(stops) + n_hold
    for f in range(total):
        if active is not None and f - active[1] >= n_still + n_out:
            active = None
        if f >= n_intro and drawn < n_draw:
            if pause_left:
                pause_left -= 1
            elif active is None and next_stop < len(stops) and (drawn + 1) / n_draw >= stops[next_stop]['u']:
                active = (stops[next_stop], f)
                next_stop += 1
                pause_left = n_still - 1
            else:
                drawn += 1
        progress = min(1.0, ease(drawn / n_draw))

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
        glow = lit.filter(ImageFilter.GaussianBlur(8 * SS))
        frame = base.copy()
        frame.paste(Image.new('RGB', base.size, GLOW), mask=glow.getchannel('A').point(lambda v: v * 0.6))
        frame.paste(Image.new('RGB', base.size, LIT), mask=guess.getchannel('A').point(lambda v: v * FADED))
        frame.paste(lit, mask=lit)
        d = ImageDraw.Draw(frame)

        photo, ring_a = None, 0.0
        if active is not None:
            stop, since = active
            age = f - since
            ring_a = ease(min(1.0, (age + 1) / (n_pin * 0.7)))
            if age >= n_still:
                ring_a = 1 - (age - n_still + 1) / n_out
            x, y = stop['xy']
            r = 14 * SS
            ring = Image.new('RGBA', frame.size, (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 255),
                                         outline=LIT + (255,), width=5 * SS)
            frame.paste(ring, mask=ring.getchannel('A').point(lambda v: v * ring_a))
            if age >= n_pin:
                photo = (stop, age - n_pin)
        if head is not None and drawn < n_draw:
            x, y = head
            r = 11 * SS
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255), outline=LIT, width=4 * SS)
        label = f'{day.day} de {MONTHS[day.month - 1]}'
        if len(period) < 25:   # a short trip: counted as a visitor counts it
            label = f'Dia {(day.date() - first.date()).days + 1}  ·  {label}'
        if drawn >= n_draw:    # held: the whole stretch, which the headline counts
            label = period
        text_centered(d, 1262, label, date_font, TEXT_SOFT)
        out_frame = frame.resize((W, H), Image.LANCZOS)
        if photo is not None:
            out_frame = photo_frame(out_frame, *photo, n_grow, n_show, n_out)
        enc.stdin.write(out_frame.tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit('encoding the film failed')

    listing = FRAMES / f'{name}.txt'
    out = OUT / f'{name}.mp4'
    listing.write_text(f"file '{film.as_posix()}'\nfile '{reels.END_SHOT.as_posix()}'\n", encoding='utf-8')
    reels.run([reels.FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', str(listing), '-an', '-c:v', 'libx264',
               '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-r', '30',
               '-movflags', '+faststart', str(out)])
    print(f'{out.name}: {total / FPS + 3.6:.1f} s, {len(segs)} segments, photos at '
          + ', '.join(f"{s['name']} {s['u']:.2f}" for s in stops))


if __name__ == '__main__':
    for name in sys.argv[1:] or REELS:
        render(name, *REELS[name])
