"""The map Reel: a real trip lighting up the island, drawn for the Reel (5 Dec 2026).

    node tools/map-reel-data.mjs --db <copy of madeira.db> --trip 31 --from 2026-10-16 --until 2026-10-18 --out oct16
    python tools/render-map-reel.py [name ...]   → marketing/trends/<name>.mp4, every reel in REELS by default

How it got here, each step the lead's word:
- First cut used the video the app makes. "The video of the timelapse is a bit weird", the whole
  thing needs polish. So the Reel draws its own map.
- "A tourist in Madeira is not going to be here for 72 days": each reel is one real family trip of
  a few days, counted as a visitor counts them, Dia 1, Dia 2.
- "It needs more appealing colours for the map. Try to include some real photos of the most famous
  places." The island is the app's own tiles with their relief, recoloured green on a deep sea
  (tools/lib/map-reel-basemap.html, drawn once by headless Chrome and cut to the coast).
- "Show more the photos": each photo opens out of its pin to the whole screen.
- "They are a bit boring." Three reasons, as seen in the frames: the first seconds were a still
  map under a block of text, which is where most viewers leave (3 to 8 s watched, research of
  5 Dec); nothing moved but a thin line on a small island; and every photo was a still. Now:
  - it opens on real moving footage of the lead's, the headline over it, which then folds into
    its pin on the map;
  - a camera follows the pen close over the relief, and pulls back at the end to the whole
    route, the payoff;
  - where the lead filmed a place on the route, the stop plays that clip, not a still;
  - the photo moments are quicker, and the text on the map is one small line.

What is drawn and why:
- The roads come from tools/map-reel-data.mjs: the app's own export path, so the place where the
  trips start is masked (D-040) and only road matched to the map is drawn, never a raw fix.
- Paced by new ground: a road already lit costs almost no time when it is driven again.
- Photos and clips are the lead's (marketing/photos; clips through tools/prep-photos.py, which
  strips sound and metadata and maps the iPhone's HDR to ordinary colour), each taken by that
  trip's road, checked full size: nobody recognisable, no business names.
- No counters, no number of places (D-114).
- The look follows the lead's reference, @madeirafunapp: quiet serif type, no boxes, no stickers.
- © OpenStreetMap on every map frame (ODbL), as in the app's video.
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
import re
import subprocess
import sys
import tempfile
import threading
from datetime import datetime

import pillow_heif
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

pillow_heif.register_heif_opener()

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

FRAMES = ROOT / 'tools' / 'out' / 'map-reel'
OUT = ROOT / 'marketing' / 'trends'
PHOTOS = ROOT / 'marketing' / 'photos'
CLIPS = ROOT / 'tools' / 'out' / 'photos'     # the clips as tools/prep-photos.py made them

# hook: (clip, place, second it starts at); stops: (photo or clip, place[, where to crop a photo]),
# a clip being one of the `trendVideos` with a copy in tools/out/photos.
REELS = {
    'mapa-3-dias': dict(source='oct16', title='3 dias na Madeira.', title_en='3 days in Madeira.',
                        period='16 a 18 de outubro', draw_s=7.0,
                        hook=('IMG_3176', "Penha d'Águia", 2.2),
                        stops=[('IMG_2387', 'Cabo Girão'), ('IMG_2785', 'Porto Moniz'),
                               ('IMG_2546', 'Fanal', (0.3, 0.5)), ('IMG_4032', 'Ponta de São Lourenço'),
                               ('IMG_1207', 'Santana')]),
    'mapa-2-dias': dict(source='nov21', title='2 dias na Madeira.', title_en='2 days in Madeira.',
                        period='21 e 22 de novembro', draw_s=6.5,
                        hook=('IMG_3176', "Penha d'Águia", 2.2),
                        stops=[('IMG_4032', 'Ponta de São Lourenço'), ('IMG_3195', 'Santana'),
                               ('IMG_6383', 'Cabo Girão'), ('IMG_9908', 'Paul do Mar')]),
}
FONT = 'C:/Windows/Fonts/SitkaVF.ttf'

W, H, FPS = 1080, 1920, 30
HOOK, FOLD = 1.7, 0.4            # the opening clip, and its fold into the map (seconds)
SETTLE = 0.5                     # the whole island, before the camera goes in
PIN, GROW, SHOW, BACK = 0.2, 0.3, 1.2, 0.3   # a stop: pin, photo opening, held, back to the map
PULL, HOLD = 0.9, 1.8            # the camera back out to the whole route, and the end held
ZOOM = 0.07                      # how far a photo pushes in while it is on screen
CLOSE = 2.8                      # the camera's zoom while it follows the pen: close enough that
                                 # the island fills the screen's width, not a band in an empty sea

# The world the camera looks at: four times the screen's width, the whole island across it, so
# the camera can go in close and still draw from more pixels than it shows.
WW, WH = 4 * W, 4 * H
ISLAND_CY = 1000                 # where the island's centre sits on screen when it is all in view
BASE_STYLE = dict(sea='none', land='#b9cf94', forest='#6f9e5a', grass='#9fc07a', town='#e3dcc0', relief='0.7',
                  shadow='#24361f', light='#fbf6dc', roads='0', bbox='-17.27,32.62,-16.64,32.88', pad='120',
                  w=str(WW), h='2200')
SEA_TOP, SEA_BOTTOM = (22, 96, 124), (8, 46, 66)
TEXT, TEXT_SOFT, TEXT_FAINT = (252, 250, 242), (196, 222, 228), (140, 178, 190)
LIT, GLOW = (240, 84, 36), (255, 160, 70)
FADED = 0.45
HALF = 6                         # half the lit line's width, in world pixels

MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro',
          'outubro', 'novembro', 'dezembro']


TOP_BAND = Image.new('L', (1, H))
for _y in range(H):
    TOP_BAND.putpixel((0, _y), round(225 * min(1.0, max(0.0, (380 - _y) / 120))))
TOP_BAND = TOP_BAND.resize((W, H))


def font(style, size):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_name(style)
    return f


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def unease(p):
    lo, hi = 0.0, 1.0
    for _ in range(40):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if ease(mid) < p else (lo, mid)
    return lo


# ---- the island ---------------------------------------------------------------------------------

def basemap():
    """The island drawn by MapLibre, cut to its coast, transparent around it, cached: (image, bounds)."""
    png, meta = FRAMES / 'basemap-camera.png', FRAMES / 'basemap-camera.json'
    if meta.exists() and json.loads(meta.read_text())['style'] == BASE_STYLE:
        return Image.open(png).convert('RGBA'), json.loads(meta.read_text())
    img, d = maplibre(BASE_STYLE)
    land, _ = maplibre({**BASE_STYLE, 'mask': '1'})
    img.putalpha(ImageChops.multiply(img.getchannel('A'), land.getchannel('A')))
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
                               '--hide-scrollbars', '--window-size=4400,2300', f'--user-data-dir={tempfile.mkdtemp()}',
                               '--remote-debugging-port=0',
                               f'http://127.0.0.1:{srv.server_port}/tools/lib/map-reel-basemap.html?{q}'],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        d = json.loads(got.get(timeout=300))
    finally:
        chrome.kill()
        srv.shutdown()
    if 'error' in d:
        raise SystemExit(f'basemap: {d["error"]}')
    return Image.open(io.BytesIO(base64.b64decode(d.pop('png').split(',')[1]))).convert('RGBA'), d


def projector(b, top):
    """Web Mercator, as MapLibre drew the basemap; top is where the basemap sits in the world."""
    mx = lambda lon: math.radians(lon)
    my = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    x0, x1, y0, y1 = mx(b['west']), mx(b['east']), my(b['north']), my(b['south'])
    return lambda lon, lat: ((mx(lon) - x0) / (x1 - x0) * b['width'], top + (my(lat) - y0) / (y1 - y0) * b['height'])


def world_base(island, top):
    img = Image.new('RGB', (WW, WH))
    grad = Image.new('RGB', (1, WH))
    for y in range(WH):
        t = y / (WH - 1)
        grad.putpixel((0, y), tuple(round(SEA_TOP[i] + (SEA_BOTTOM[i] - SEA_TOP[i]) * t) for i in range(3)))
    img.paste(grad.resize((WW, WH)))
    shadow = Image.new('L', img.size, 0)
    shadow.paste(island.getchannel('A').point(lambda v: v * 0.55), (0, top + 48))
    img.paste(Image.new('RGB', img.size, (2, 22, 34)), mask=shadow.filter(ImageFilter.GaussianBlur(64)))
    img.paste(island.convert('RGB'), (0, top), mask=island.getchannel('A'))
    return img


# ---- photos and clips ---------------------------------------------------------------------------

def gps(name):
    """Where a photo or clip was taken, from the original's metadata: (lon, lat)."""
    path = next(PHOTOS.glob(f'{name}.*'))
    if path.suffix.lower() == '.mov':
        info = subprocess.run([reels.FFMPEG, '-i', str(path)], capture_output=True, text=True).stderr
        lat, lon = re.search(r'ISO6709: ([+-][\d.]+)([+-][\d.]+)', info).groups()
        return float(lon), float(lat)
    ex = Image.open(path).getexif().get_ifd(0x8825)
    dms = lambda v: float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
    return dms(ex[4]) * (1 if ex[3] == 'E' else -1), dms(ex[2]) * (1 if ex[1] == 'N' else -1)


class Clip:
    """A clip's frames at film size, read in order as the film needs them; holds on its last."""

    def __init__(self, name, start=0.0):
        self.proc = subprocess.Popen([reels.FFMPEG, '-loglevel', 'quiet', '-ss', str(start), '-i',
                                      str(CLIPS / f'{name}.mp4'), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                                     stdout=subprocess.PIPE)
        self.last = None

    def frame(self):
        raw = self.proc.stdout.read(W * H * 3)
        if len(raw) == W * H * 3:
            self.last = Image.frombytes('RGB', (W, H), raw)
        return self.last


class Still:
    """A photo cropped to the screen with room to push in."""

    def __init__(self, name, centering=(0.5, 0.5)):
        path = next(PHOTOS.glob(f'{name}.*'))
        size = (round(W * (1 + ZOOM)), round(H * (1 + ZOOM)))
        self.img = ImageOps.fit(ImageOps.exif_transpose(Image.open(path)).convert('RGB'), size, Image.LANCZOS,
                                centering=centering)
        self.age = 0

    def frame(self, length):
        z = 1 + ZOOM * min(1.0, self.age / length)
        self.age += 1
        cw, ch = self.img.width / z, self.img.height / z
        l, t = (self.img.width - cw) / 2, (self.img.height - ch) / 2
        return self.img.resize((W, H), Image.BILINEAR, box=(l, t, l + cw, t + ch))


def foot_shade(start=0.5, end=0.82, strength=175):
    shade = Image.new('L', (1, H))
    for y in range(H):
        shade.putpixel((0, y), round(strength * min(1.0, max(0.0, (y / H - start) / (end - start))) ** 1.3))
    return shade.resize((W, H))


def place_words(name, day_label):
    """The place and the day on a photo, above the bottom fifth that Instagram's caption covers."""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    layer.paste(Image.new('RGBA', (W, H), (0, 0, 0, 255)), mask=foot_shade())
    d = ImageDraw.Draw(layer)
    size = 84
    while d.textlength(name, font=font('Display', size)) > W - 120:
        size -= 2
    d.text((W / 2, H - 400), name, font=font('Display', size), fill=TEXT, anchor='ms')
    d.text((W / 2, H - 338), day_label, font=font('Subheading', 38), fill=TEXT_SOFT, anchor='ms')
    return layer


def hook_words(title, title_en, place):
    """The opening: the headline over the clip, the place small at the foot."""
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    top = Image.new('L', (1, H))
    for y in range(H):
        top.putpixel((0, y), round(150 * max(0.0, 1 - y / (H * 0.42)) ** 1.2))
    layer.paste(Image.new('RGBA', (W, H), (0, 0, 0, 255)), mask=top.resize((W, H)))
    layer.paste(Image.new('RGBA', (W, H), (0, 0, 0, 255)), mask=foot_shade(0.62, 0.85, 120))
    d = ImageDraw.Draw(layer)
    d.text((W / 2, 330), title, font=font('Display', 104), fill=TEXT, anchor='ms')
    d.text((W / 2, 420), 'Cada estrada, desenhada sozinha.', font=font('Subheading', 50), fill=TEXT, anchor='ms')
    d.text((W / 2, 490), f'{title_en} Every road, drawn by itself.',
           font=ImageFont.truetype('C:/Windows/Fonts/georgiai.ttf', 31), fill=TEXT_SOFT, anchor='ms')
    d.text((W / 2, H - 400), place, font=font('Subheading', 44), fill=TEXT, anchor='ms')
    return layer


def opening_out(map_frame, full, pin, g, radius=44):
    """full opened out of pin by g (0 shut, 1 the whole screen) over the map."""
    px, py = pin
    box = (round(px - 45 + (0 - (px - 45)) * g), round(py - 80 + (0 - (py - 80)) * g),
           round(px + 45 + (W - (px + 45)) * g), round(py + 80 + (H - (py + 80)) * g))
    piece = full.resize((max(1, box[2] - box[0]), max(1, box[3] - box[1])), Image.BILINEAR)
    mask = Image.new('L', piece.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, piece.width - 1, piece.height - 1),
                                           radius=round(radius * (1 - g)), fill=round(255 * min(1.0, g * 2.5)))
    out = map_frame.copy()
    out.paste(piece, box[:2], mask)
    return out


# ---- the drawing --------------------------------------------------------------------------------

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


def render(name, source, title, title_en, period, draw_s, hook, stops):
    data = json.loads((FRAMES / f'{source}.json').read_text(encoding='utf-8'))
    island, bounds = basemap()
    top = round(ISLAND_CY * WH / H - island.height / 2)
    P = projector(bounds, top)
    base = world_base(island, top)
    segs, at = schedule(data, P)
    first = datetime.fromtimestamp(data['first'] / 1000)
    short = len(period) < 25

    def day_text(ts):
        label = f'{ts.day} de {MONTHS[ts.month - 1]}'
        return f'Dia {(ts.date() - first.date()).days + 1}  ·  {label}' if short else label

    plan = []
    for photo, label, *crop in stops:
        lon, lat = gps(photo)
        x, y = P(lon, lat)
        k = min(range(len(segs)), key=lambda j: math.dist(segs[j][2], (x, y)))
        plan.append({'name': photo, 'crop': crop, 'xy': (x, y), 'u': unease(at[k]),
                     'words': place_words(label, day_text(datetime.fromtimestamp(segs[k][0] / 1000))),
                     'video': (CLIPS / f'{photo}.mp4').exists() and next(PHOTOS.glob(f'{photo}.*')).suffix.lower() == '.mov'})
    plan.sort(key=lambda s: s['u'])
    hook_clip = Clip(hook[0], hook[2])
    hook_layer = hook_words(title, title_en, hook[1])
    hook_xy = P(*gps(hook[0]))

    lit = Image.new('RGBA', base.size, (0, 0, 0, 0))
    ld = ImageDraw.Draw(lit)
    guess = Image.new('RGBA', base.size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(guess)
    small = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 22)
    n_hook, n_fold, n_settle = round(HOOK * FPS), round(FOLD * FPS), round(SETTLE * FPS)
    n_draw = round(draw_s * FPS)
    n_pin, n_grow, n_show, n_back = (round(v * FPS) for v in (PIN, GROW, SHOW, BACK))
    n_pull, n_hold = round(PULL * FPS), round(HOLD * FPS)
    n_still = n_pin + n_grow + n_show
    film = FRAMES / f'{name}-film.mp4'
    enc = subprocess.Popen([reels.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                            '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium',
                            '-crf', '16', '-pix_fmt', 'yuv420p', str(film)], stdin=subprocess.PIPE)

    # The camera: centre and zoom in world pixels; zoom 1 shows the whole world (the whole island).
    cx, cy, z = WW / 2, WH / 2, 1.0
    k, head, day = 0, None, first
    drawn = pause_left = next_stop = 0
    active, media = None, None      # the stop on screen, (stop, frame its pin came up); its photo or clip
    begin = n_hook + n_fold + n_settle
    total = begin + n_draw + n_still * len(plan) + n_pull + n_hold
    done_at = None
    for f in range(total):
        # -- what the pen does this frame
        if active is not None and f - active[1] >= n_still + n_back:
            active, media = None, None
        if f >= begin and drawn < n_draw:
            if pause_left:
                pause_left -= 1
            elif active is None and next_stop < len(plan) and (drawn + 1) / n_draw >= plan[next_stop]['u']:
                stop = plan[next_stop]
                active = (stop, f)
                media = Clip(stop['name']) if stop['video'] else Still(stop['name'], *stop['crop'])
                next_stop += 1
                pause_left = n_still - 1
            else:
                drawn += 1
                if drawn == n_draw:
                    done_at = f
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

        # -- where the camera looks: close on the pen while it draws, the whole island otherwise
        following = f >= begin and done_at is None and head is not None
        # Up and down, halfway between the pen and the island's middle: on the pen alone, half the
        # screen was empty sea whenever it ran along a coast.
        mid_y = ISLAND_CY * WH / H
        tx, ty, tz = (head[0], 0.55 * head[1] + 0.45 * mid_y, CLOSE) if following else (WW / 2, WH / 2, 1.0)
        if f >= begin and head is None:
            tz = 1.0
        rate = 0.075 if done_at is None else 0.11
        z += (tz - z) * rate
        cx += (tx - cx) * rate * 2.4   # the first renders lagged, the pen at the screen's edge
        cy += (ty - cy) * rate * 2.4
        vw, vh = WW / z, WH / z
        l = min(max(cx - vw / 2, 0), WW - vw)
        t = min(max(cy - vh / 2, 0), WH - vh)
        to_screen = lambda x, y: ((x - l) * W / vw, (y - t) * H / vh)

        # -- the map, as the camera sees it
        box = (round(l), round(t), round(l + vw), round(t + vh))
        frame = base.crop(box)
        lit_v, guess_v = lit.crop(box), guess.crop(box)
        glow = lit_v.getchannel('A').resize((W, H), Image.BILINEAR).filter(ImageFilter.GaussianBlur(7))
        frame.paste(Image.new('RGB', frame.size, LIT), mask=guess_v.getchannel('A').point(lambda v: v * FADED))
        frame.paste(lit_v, mask=lit_v)
        frame = frame.resize((W, H), Image.BILINEAR, reducing_gap=2.0)
        frame.paste(Image.new('RGB', frame.size, GLOW), mask=ImageChops.subtract(glow.point(lambda v: v * 0.6),
                                                                            lit_v.getchannel('A').resize((W, H))))
        d = ImageDraw.Draw(frame)
        if active is not None:
            stop, since = active
            age = f - since
            a = ease((age + 1) / (n_pin * 0.8)) if age < n_still else 1 - (age - n_still + 1) / n_back
            x, y = to_screen(*stop['xy'])
            ring = Image.new('RGBA', frame.size, (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse((x - 15, y - 15, x + 15, y + 15), fill=(255, 255, 255, 255),
                                         outline=LIT + (255,), width=5)
            frame.paste(ring, mask=ring.getchannel('A').point(lambda v: v * max(0.0, a)))
        if head is not None and done_at is None and f >= begin:
            x, y = to_screen(*head)
            d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=(255, 255, 255), outline=LIT, width=4)
        # One small line at the top while it draws; the whole headline once the route is whole.
        if done_at is not None and f - done_at > n_pull * 0.6:
            a = ease((f - done_at - n_pull * 0.6) / 12)
            words = Image.new('RGBA', frame.size, (0, 0, 0, 0))
            wd = ImageDraw.Draw(words)
            wd.text((W / 2, 300), title, font=font('Display', 96), fill=TEXT + (255,), anchor='ms')
            wd.text((W / 2, 385), 'Cada estrada percorrida,', font=font('Subheading', 52), fill=TEXT + (255,), anchor='ms')
            wd.text((W / 2, 450), 'desenhada sozinha no mapa.', font=font('Subheading', 52), fill=TEXT + (255,), anchor='ms')
            wd.text((W / 2, 1420), period, font=font('Subheading', 42), fill=TEXT_SOFT + (255,), anchor='ms')
            frame.paste(words, mask=words.getchannel('A').point(lambda v: v * a))
        elif f >= n_hook:
            # Close in, the island runs under the line at the top: a band of sea keeps it readable.
            frame.paste(Image.new('RGB', frame.size, SEA_TOP), mask=TOP_BAND)
            d.text((W / 2, 200), title, font=font('Display', 64), fill=TEXT, anchor='ms')
            d.text((W / 2, 262), day_text(day), font=font('Subheading', 38), fill=TEXT_SOFT, anchor='ms')
        d.text((36, H - 52), '© OpenStreetMap', font=small, fill=TEXT_FAINT)

        # -- the opening clip, then folding into its place on the map
        if f < n_hook + n_fold:
            full = hook_clip.frame().convert('RGBA')
            full.alpha_composite(hook_layer)
            full = full.convert('RGB')
            if f < n_hook:
                frame = full
            else:
                g = 1 - ease((f - n_hook + 1) / n_fold)
                frame = opening_out(frame, full, to_screen(*hook_xy), g)
        # -- a stop: its photo or clip opens out of the pin, is held, and gives way to the map
        if active is not None and f - active[1] >= n_pin:
            stop, since = active
            age = f - since - n_pin
            full = (media.frame() if stop['video'] else media.frame(n_grow + n_show + n_back)).convert('RGBA')
            full.alpha_composite(stop['words'])
            full = full.convert('RGB')
            if age < n_grow:
                frame = opening_out(frame, full, to_screen(*stop['xy']), ease((age + 1) / n_grow))
            elif age < n_grow + n_show:
                frame = full
            else:
                frame = Image.blend(frame, full, 1 - ease((age - n_grow - n_show + 1) / n_back))
        enc.stdin.write(frame.tobytes())
    enc.stdin.close()
    if enc.wait() != 0:
        raise SystemExit('encoding the film failed')

    listing = FRAMES / f'{name}.txt'
    out = OUT / f'{name}.mp4'
    listing.write_text(f"file '{film.as_posix()}'\nfile '{reels.END_SHOT.as_posix()}'\n", encoding='utf-8')
    reels.run([reels.FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', str(listing), '-an', '-c:v', 'libx264',
               '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-r', '30',
               '-movflags', '+faststart', str(out)])
    print(f'{out.name}: {total / FPS + 3.6:.1f} s, stops at ' + ', '.join(f"{s['name']} {s['u']:.2f}" for s in plan))


if __name__ == '__main__':
    for name in sys.argv[1:] or REELS:
        render(name, **REELS[name])
