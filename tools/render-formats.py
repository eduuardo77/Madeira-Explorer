"""Seven new Reel formats for the 21:00 week of Mon 11 Jan 2027 (6 Dec 2026).

    python tools/prep-photos.py              # clean copies of the photos (no GPS)
    python tools/render-formats.py [id ...]  # all of them, or some

The lead asked for new things and a free hand with the type: so each format has its own motion
and its own typeface (Anton, Caveat, Fraunces, Special Elite, Archivo Black, Cormorant), not
the boxed, split and serif looks of the earlier weeks. Text is drawn by headless Chrome on a
transparent page (so the web fonts render as designed); the motion (blur reveals, postcards
sliding in, a grid filling, chat bubbles, a letterbox) is composed here frame by frame with
numpy and piped to ffmpeg. Every video ends on the shared end shot. Nothing is written over the
bottom 420 px or the right 180 px, where TikTok and Instagram put their buttons.
"""

import hashlib
import math
import pathlib
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
PHOTOS = ROOT / 'tools' / 'out' / 'photos'
WORK = ROOT / 'tools' / 'out' / 'formats'
OUT = ROOT / 'marketing' / 'trends'
END = ROOT / 'marketing' / 'reels' / 'source' / 'end-shot.mp4'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
import imageio_ffmpeg
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
W, H, FPS = 1080, 1920, 30

FONTS = ('https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Caveat:wght@600;700'
         '&family=Cormorant+Garamond:ital,wght@1,500;1,600&family=Fraunces:ital,opsz,wght@1,9..144,800'
         '&family=Inter:wght@500;600;700;800&family=Special+Elite&display=block')
BASE_CSS = """* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1080px; height: 1920px; background: transparent; overflow: hidden; }
.a { position: absolute; }
.c { left: 90px; right: 180px; text-align: center; }
.sh { text-shadow: 0 3px 24px rgba(0,0,0,.55), 0 1px 4px rgba(0,0,0,.5); }
"""


# ---------- text layers, drawn by Chrome ----------

def layer(html, css=''):
    """A transparent 1080 x 1920 RGBA layer with this HTML on it, cached by content."""
    key = hashlib.sha1((html + css).encode()).hexdigest()[:16]
    png = WORK / f'layer-{key}.png'
    if not png.exists():
        page = WORK / f'layer-{key}.html'
        page.write_text(f'<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="{FONTS}">'
                        f'<style>{BASE_CSS}{css}</style></head><body>{html}</body></html>', encoding='utf-8')
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={W},{H}',
                        '--default-background-color=00000000', '--virtual-time-budget=8000',
                        f'--screenshot={png}', page.as_uri()], check=True, capture_output=True)
    return np.asarray(Image.open(png).convert('RGBA'), dtype=np.float32) / 255.0


def over(frame, lay, alpha=1.0, dx=0, dy=0):
    """Lay an RGBA layer (float 0..1) over an RGB frame (float 0..1), faded and shifted."""
    if alpha <= 0:
        return frame
    if dx or dy:
        # Shift without wrapping: what slides off one edge must not come back on the other.
        dx, dy = int(dx), int(dy)
        moved = np.zeros_like(lay)
        h, w = lay.shape[:2]
        if abs(dy) >= h or abs(dx) >= w:
            return frame
        moved[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = lay[max(-dy, 0):h - max(dy, 0), max(-dx, 0):w - max(dx, 0)]
        lay = moved
    a = lay[..., 3:4] * alpha
    return frame * (1 - a) + lay[..., :3] * a


# ---------- photos ----------

_cache = {}


def photo(name, w=W, h=H, zoom=1.12, blur=0):
    """The photo cut to cover w x h with room to move, as float RGB."""
    key = (name, w, h, zoom, blur)
    if key not in _cache:
        im = Image.open(PHOTOS / f'{name}.jpg').convert('RGB')
        tw, th = int(w * zoom), int(h * zoom)
        s = max(tw / im.width, th / im.height)
        im = im.resize((math.ceil(im.width * s), math.ceil(im.height * s)), Image.LANCZOS)
        l, t = (im.width - tw) // 2, (im.height - th) // 2
        im = im.crop((l, t, l + tw, t + th))
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur))
        _cache[key] = im
    return _cache[key]


def push(name, p, w=W, h=H, zoom=1.12, blur=0, pan=None):
    """One frame of a slow push in (p from 0 to 1), or a pan ('up', 'down', 'left', 'right')."""
    im = photo(name, w, h, zoom, blur)
    if pan:
        cw, ch = w, h
        mx, my = im.width - cw, im.height - ch
        x, y = mx // 2, my // 2
        if pan == 'up': y = int(my * (1 - p))
        if pan == 'down': y = int(my * p)
        if pan == 'left': x = int(mx * (1 - p))
        if pan == 'right': x = int(mx * p)
        box = (x, y, x + cw, y + ch)
    else:
        # From the whole cover (p = 0) to a crop 1/zoom of it (p = 1): a slow push in.
        k = 1 + (zoom - 1) * p
        cw, ch = im.width / k, im.height / k
        x, y = (im.width - cw) / 2, (im.height - ch) / 2
        box = (x, y, x + cw, y + ch)
    return np.asarray(im.resize((w, h), Image.BILINEAR, box=box), dtype=np.float32) / 255.0


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3


# ---------- the formats ----------
# Each returns a list of scenes: (seconds, draw(t, p) -> float RGB frame), t in seconds, p in 0..1.

def quiz():
    """Adivinha onde: a blurred photo, a countdown, then the place, sharp."""
    css = """.t { font-family: Anton, sans-serif; color: #fff; text-transform: uppercase; letter-spacing: 1px; }
    .y { color: #ffd23f; }"""
    rounds = [('IMG_6229', 'Santana'), ('IMG_6383', 'Cabo Girão'), ('IMG_2455', 'Véu da Noiva')]
    title = layer('<div class="a c sh" style="top:600px"><div class="t" style="font-size:150px;line-height:1">Adivinha<br>onde é</div>'
                  '<div class="t y" style="font-size:54px;margin-top:30px">Guess where</div></div>', css)
    scenes = [(1.6, lambda t, p: over(push(rounds[0][0], 0, blur=34) * 0.8, title, ease(t / 0.3)))]
    for n, (ph, name) in enumerate(rounds):
        tag = layer(f'<div class="a" style="left:90px;top:230px"><span class="t" style="font-size:60px;background:#000;padding:4px 22px">{n + 1}/3</span></div>', css)
        digits = [layer(f'<div class="a c" style="top:740px"><div class="t" style="margin:0 auto;width:330px;height:330px;border-radius:50%;'
                        f'border:10px solid #ffd23f;font-size:230px;line-height:310px;background:rgba(0,0,0,.35)">{d}</div></div>', css) for d in '321']
        reveal = layer(f'<div class="a c sh" style="top:760px"><div class="t y" style="font-size:{130 if len(name) < 11 else 112}px;line-height:1">{name}</div></div>', css)
        def guess(t, p, ph=ph, tag=tag, digits=digits):
            f = push(ph, p * 0.3, blur=34) * 0.85
            f = over(f, tag)
            d = min(int(t / 0.8), 2)
            return over(f, digits[d], ease((t - d * 0.8) / 0.15))
        def show(t, p, ph=ph, tag=tag, reveal=reveal):
            return over(over(push(ph, 0.3 + p * 0.5), tag), reveal, ease(t / 0.25), dy=int(40 * (1 - ease(t / 0.25))))
        scenes += [(2.4, guess), (1.9, show)]
    cta = layer('<div class="a c sh" style="top:720px"><div class="t" style="font-size:104px;line-height:1.05">Quantas<br>acertaste? 👇</div>'
                '<div class="t y" style="font-size:50px;margin-top:26px">How many did you get?</div></div>', css)
    scenes.append((2.0, lambda t, p: over(push(rounds[-1][0], 0.8 + p * 0.2) * 0.75, cta, ease(t / 0.3))))
    return scenes


def postcards():
    """Postais: each photo becomes a postcard that slides in, with a handwritten line and a stamp."""
    css = """.h { font-family: Caveat, cursive; color: #2b2b2b; }
    .stamp { position: absolute; width: 150px; height: 180px; background: #fff; padding: 9px;
      outline: 6px dotted #faf6ec; outline-offset: -3px; transform: rotate(4deg); box-shadow: 0 2px 6px rgba(0,0,0,.25); }
    .stamp div { width: 100%; height: 100%; border: 4px solid #c8102e; color: #c8102e; font: 700 24px/1.05 Inter, sans-serif;
      display: flex; align-items: flex-end; justify-content: center; text-align: center; padding: 8px; text-transform: uppercase; }"""
    cards = [('IMG_1639', 'Alecrim', 'Um beijinho da Levada do Alecrim.<br>No fim, uma cascata.', 'Love from Levada do Alecrim. A waterfall at the end.'),
             ('IMG_6763', 'Rocha do Navio', 'Do norte, com hortênsias.', 'From the north, with hydrangeas.'),
             ('IMG_0134', 'Porto Santo', 'Areia nos pés.<br>Porto Santo.', 'Sand between the toes. Porto Santo.'),
             ('IMG_7960', 'Ribeira da Janela', 'Um baloiço com vista.<br>Não queria vir embora.', 'A swing with a view. I did not want to leave.')]
    title = layer('<div class="a c sh" style="top:640px;color:#fff"><div style="font:700 150px/0.95 Caveat,cursive">Postais<br>da Madeira</div>'
                  '<div style="font:600 46px Inter,sans-serif;margin-top:28px">Postcards from Madeira</div></div>', css)
    CW, CH = 820, 1060  # the card: photo 760 x 760, then the writing
    scenes = [(1.6, lambda t, p: over(push(cards[0][0], p * 0.2, blur=24) * 0.7, title, ease(t / 0.3)))]
    for k, (ph, stamp, pt, en) in enumerate(cards):
        card = Image.new('RGBA', (CW, CH), (250, 246, 236, 255))
        pic = photo(ph, 760, 760, 1.0)
        card.paste(pic, (30, 30))
        writing = layer(f'<div class="a" style="left:0;top:0;width:{CW}px;height:{CH}px">'
                        f'<div class="h a" style="left:40px;top:800px;width:740px;font-size:{60 if len(pt) < 40 else 54}px;line-height:1.05;font-weight:700">{pt}</div>'
                        f'<div class="a" style="left:40px;top:985px;width:740px;font:600 26px/1.25 Inter,sans-serif;color:#777">{en}</div>'
                        f'<div class="stamp" style="left:{CW - 190}px;top:50px"><div>{stamp}</div></div></div>', css)
        card = Image.alpha_composite(card, Image.fromarray((writing[:CH, :CW] * 255).astype(np.uint8), 'RGBA'))
        angle = (-3, 2.5, -2, 3)[k]
        shadow = Image.new('RGBA', (CW + 80, CH + 80), (0, 0, 0, 0))
        shadow.paste(Image.new('RGBA', (CW, CH), (0, 0, 0, 120)), (40, 52))
        shadow = shadow.filter(ImageFilter.GaussianBlur(22))
        shadow.alpha_composite(card, (40, 40))
        rot = shadow.rotate(angle, resample=Image.BICUBIC, expand=True)
        big = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        big.paste(rot, ((W - rot.width) // 2 - 45, 260 + (1240 - rot.height) // 2))
        lay = np.asarray(big, dtype=np.float32) / 255.0
        def draw(t, p, ph=ph, lay=lay):
            f = push(ph, p, blur=26) * 0.55
            e = ease(t / 0.55)
            return over(f, lay, 1.0, dy=int((1 - e) * 1300))
        scenes.append((2.9, draw))
    cta = layer('<div class="a c sh" style="top:700px;color:#fff"><div style="font:700 120px/1 Caveat,cursive">Para quem<br>mandavas um? 👇</div>'
                '<div style="font:600 44px Inter,sans-serif;margin-top:26px">Who would you send one to?</div></div>', css)
    scenes.append((2.0, lambda t, p: over(push(cards[-1][0], 1, blur=26) * 0.5, cta, ease(t / 0.3))))
    return scenes


def colours():
    """A Madeira em cores: one huge word per photo."""
    css = """.w { font-family: Fraunces, serif; font-style: italic; font-weight: 800; color: #fff; letter-spacing: -3px; }
    .e { font: 600 44px Inter, sans-serif; color: #fff; letter-spacing: 6px; text-transform: uppercase; }"""
    shots = [('IMG_7626', 'Verde', 'Green', '#3fae5a'), ('IMG_6044', 'Azul', 'Blue', '#2f8fe0'),
             ('IMG_0802', 'Branco', 'White', '#ffffff'), ('IMG_3270', 'Cinzento', 'Grey', '#9aa3a8'),
             ('IMG_0121', 'Dourado', 'Golden', '#e8b84a'), ('IMG_3195', 'Vermelho', 'Red', '#d7263d')]
    title = layer('<div class="a c sh" style="top:700px"><div class="w" style="font-size:150px;line-height:.95">A Madeira<br>em cores</div>'
                  '<div class="e" style="margin-top:34px">Madeira in colour</div></div>', css)
    scenes = [(1.6, lambda t, p: over(push(shots[0][0], p * 0.15) * 0.7, title, ease(t / 0.3)))]
    for ph, pt, en, col in shots:
        size = 200 if len(pt) <= 6 else 170
        word = layer(f'<div class="a c sh" style="top:760px"><div class="w" style="font-size:{size}px;line-height:1">{pt}</div>'
                     f'<div style="margin:26px auto 0;width:140px;height:12px;border-radius:6px;background:{col}"></div>'
                     f'<div class="e" style="margin-top:22px">{en}</div></div>', css)
        scenes.append((1.7, lambda t, p, ph=ph, word=word: over(push(ph, p) * 0.82, word, ease(t / 0.25), dy=int(30 * (1 - ease(t / 0.25))))))
    cta = layer('<div class="a c sh" style="top:760px"><div class="w" style="font-size:130px;line-height:1">Qual é<br>a tua? 👇</div>'
                '<div class="e" style="margin-top:30px">Which one is yours?</div></div>', css)
    scenes.append((2.0, lambda t, p: over(push(shots[-1][0], 1) * 0.6, cta, ease(t / 0.3))))
    return scenes


def letter():
    """Uma carta à Madeira: typewriter lines appear on a sheet of paper, one per photo."""
    css = """.paper { left: 70px; right: 150px; top: 860px; height: 640px; background: #f3ead6; border-radius: 6px;
      box-shadow: 0 24px 60px rgba(0,0,0,.45); }
    .ln { left: 120px; right: 190px; font-family: 'Special Elite', monospace; color: #2a2622; }
    .en { font: 500 31px Inter, sans-serif; color: #7a7060; margin-top: 6px; }"""
    lines = [('IMG_7637', 'Querida Madeira,', 'Dear Madeira,'),
             ('IMG_7585', 'obrigado pelas levadas,', 'thank you for the levadas,'),
             ('IMG_0771', 'pelas montanhas,', 'for the mountains,'),
             ('IMG_6892', 'e pelo mar em todo o lado.', 'and for the sea everywhere.'),
             ('IMG_1011', 'Até já.', 'See you soon.')]
    paper = layer('<div class="a paper"></div>', css)
    tops = [895, 1012, 1129, 1246, 1380]
    lays = [layer(f'<div class="a ln" style="top:{y}px"><div style="font-size:54px;line-height:1.1">{pt}</div><div class="en">{en}</div></div>', css)
            for (_, pt, en), y in zip(lines, tops)]
    scenes = []
    for k, (ph, pt, _) in enumerate(lines):
        def draw(t, p, k=k, ph=ph, n=len(pt)):
            f = over(push(ph, p, pan=None) * 0.9, paper)
            for j in range(k):
                f = over(f, lays[j])
            # The newest line types itself out: a mask that opens left to right, a letter at a time.
            reveal = min(1.0, t / max(0.9, n * 0.055))
            steps = max(1, n)
            reveal = math.floor(reveal * steps) / steps
            lay = lays[k].copy()
            cut = int(120 + (W - 310) * reveal) if reveal < 1 else W
            lay[:, cut:, 3] = 0
            return over(f, lay)
        scenes.append((3.0 if k < 4 else 2.6, draw))
    cta = layer('<div class="a c sh" style="top:420px;color:#fff;font-family:\'Special Elite\',monospace"><div style="font-size:72px;line-height:1.15">E tu, o que<br>lhe escrevias? 👇</div>'
                '<div style="font:600 38px Inter,sans-serif;margin-top:22px">What would you write?</div></div>', css)
    def last(t, p):
        f = over(push(lines[-1][0], 1) * 0.8, paper)
        for j in range(5):
            f = over(f, lays[j])
        return over(f, cta, ease(t / 0.3))
    scenes.append((2.2, last))
    return scenes


def grid():
    """Nove sítios, uma ilha: a 3 x 3 grid fills a tile at a time."""
    css = """.t { font-family: 'Archivo Black', sans-serif; color: #fff; letter-spacing: -1px; }
    .e { font: 700 40px Inter, sans-serif; color: #ffd23f; }
    .lb { font: 700 26px Inter, sans-serif; color: #fff; text-shadow: 0 1px 8px rgba(0,0,0,.8); }"""
    tiles = [('IMG_1612', 'Rabaçal'), ('IMG_7960', 'Ribeira da Janela'), ('IMG_6890', 'São Jorge'),
             ('IMG_3167', "Penha d'Águia"), ('IMG_0771', 'Pico do Areeiro'), ('IMG_5944', 'Porto da Cruz'),
             ('IMG_2393', 'Câmara de Lobos'), ('IMG_6573', 'Praia Formosa'), ('IMG_9858', 'Pico do Facho')]
    G, TW, TH, X0, Y0 = 14, 300, 380, 60, 420  # tiles kept left of the right 180 px
    title = layer('<div class="a" style="left:60px;top:200px;right:180px"><div class="t" style="font-size:84px;line-height:1">9 sítios.<br>1 ilha.</div></div>'
                  , css)
    tile_lays = []
    for k, (ph, name) in enumerate(tiles):
        c, r = k % 3, k // 3
        x, y = X0 + c * (TW + G), Y0 + r * (TH + G)
        big = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        big.paste(photo(ph, TW, TH, 1.0), (x, y))
        lay = np.asarray(big, dtype=np.float32) / 255.0
        lab = layer(f'<div class="a lb" style="left:{x + 14}px;top:{y + TH - 44}px;width:{TW - 20}px">{name}</div>', css)
        tile_lays.append((over_rgba(lay, lab)))
    en = layer('<div class="a e" style="left:60px;top:1610px">9 places. 1 island.</div>', css)
    bg = np.zeros((H, W, 3), dtype=np.float32) + np.array([0.075, 0.125, 0.17], dtype=np.float32)
    cta = layer('<div class="a" style="left:60px;right:180px;top:1600px"><span class="t" style="font-size:58px;background:#e0452b;padding:6px 18px;line-height:1.3">Quantos já conheces? 👇</span></div>', css)
    def fill(t, p):
        f = over(over(bg.copy(), title), en)
        for k, lay in enumerate(tile_lays):
            a = ease((t - 0.25 - k * 0.32) / 0.25)
            if a > 0:
                f = over(f, lay, a, dy=int(30 * (1 - a)))
        return f
    def hold(t, p):
        f = over(bg.copy(), title)
        for lay in tile_lays:
            f = over(f, lay)
        return over(f, cta, ease(t / 0.3))
    return [(3.8, fill), (3.2, hold)]


def over_rgba(a, b):
    """b over a, both RGBA float layers."""
    ab = b[..., 3:4]
    out_a = ab + a[..., 3:4] * (1 - ab)
    rgb = (b[..., :3] * ab + a[..., :3] * a[..., 3:4] * (1 - ab)) / np.maximum(out_a, 1e-6)
    return np.concatenate([rgb, out_a], axis=2)


def chat():
    """Bora a uma levada: a chat planning Saturday, over the levada's own photos."""
    css = """.b { position: absolute; max-width: 640px; padding: 22px 30px; border-radius: 40px; font: 600 46px/1.2 Inter, sans-serif; }
    .me { right: 200px; background: #0b84ff; color: #fff; border-bottom-right-radius: 12px; }
    .you { left: 70px; background: #e9e9eb; color: #111; border-bottom-left-radius: 12px; }
    .en { display: block; margin-top: 6px; font: 500 26px Inter, sans-serif; opacity: .75; }
    .hd { left: 0; right: 0; top: 150px; text-align: center; font: 700 40px Inter, sans-serif; color: #fff; }"""
    head = layer('<div class="a hd sh">Sábado 🌿</div>', css)
    screens = [('IMG_7581', [('me', 'bora a uma levada no sábado?', 'a levada on Saturday?')]),
               ('IMG_7585', [('you', 'qual?', 'which one?'), ('me', 'a do Rei', 'Levada do Rei')]),
               ('IMG_7668', [('you', 'é bonita?', 'is it nice?'), ('me', 'a água vai ao lado do caminho', 'the water runs beside the path')]),
               ('IMG_7605', [('me', 'e há vistas assim', 'and views like this'), ('you', 'ok, vou 😅', 'ok, I am in')])]
    scenes = []
    for ph, bubbles in screens:
        lays, y = [], 330
        for who, pt, en in bubbles:
            lays.append(layer(f'<div class="b {who}" style="top:{y}px">{pt}<span class="en">{en}</span></div>', css))
            y += 230 if len(pt) < 24 else 300
        def draw(t, p, ph=ph, lays=lays):
            f = over(push(ph, p) * 0.78, head)
            for k, lay in enumerate(lays):
                a = ease((t - 0.2 - k * 1.1) / 0.2)
                f = over(f, lay, a, dy=int(24 * (1 - a)))
            return f
        scenes.append((1.4 + 1.1 * len(bubbles), draw))
    cta = layer('<div class="a c sh" style="top:760px;color:#fff"><div style="font:800 96px/1.05 Inter,sans-serif">Quem<br>levavas? 👇</div>'
                '<div style="font:600 42px Inter,sans-serif;margin-top:24px">Who would you bring?</div></div>', css)
    scenes.append((2.0, lambda t, p: over(push(screens[-1][0], 1) * 0.6, cta, ease(t / 0.3))))
    return scenes


def film():
    """Domingo lento: a letterboxed film with quiet subtitles and a little grain."""
    css = """.s { left: 90px; right: 180px; text-align: center; font-family: 'Cormorant Garamond', serif; font-style: italic; }
    .sub { font-size: 64px; font-weight: 600; color: #fff6d8; }
    .en { font: 500 30px Inter, sans-serif; color: #bdb5a0; margin-top: 10px; font-style: normal; }"""
    BT, BH = 430, 860  # the picture band
    shots = [('IMG_6573', 'domingo.', 'Sunday.'), ('IMG_2393', 'o mar e a falésia.', 'the sea and the cliff.'),
             ('IMG_5944', 'uma rocha no mar.', 'a rock in the sea.'), ('IMG_0118', 'e mais nada.', 'and nothing else.')]
    title = layer('<div class="a s" style="top:250px;font-size:56px;color:#fff;letter-spacing:8px;font-weight:500">domingo lento</div>'
                  '<div class="a s" style="top:330px;font:500 28px Inter,sans-serif;color:#9c9584;letter-spacing:6px;font-style:normal">SLOW SUNDAY</div>', css)
    rng = np.random.default_rng(7)
    grain = [rng.normal(0, 0.035, (BH, W, 1)).astype(np.float32) for _ in range(4)]
    scenes = []
    for k, (ph, pt, en) in enumerate(shots):
        sub = layer(f'<div class="a s" style="top:{BT + BH + 50}px"><div class="sub">{pt}</div><div class="en">{en}</div></div>', css)
        def draw(t, p, ph=ph, sub=sub, k=k):
            f = np.zeros((H, W, 3), dtype=np.float32)
            band = push(ph, p, W, BH, zoom=1.25, pan=('down', 'right', 'left', 'up')[k])
            band = np.clip(band * 0.95 + grain[int(t * FPS) % 4], 0, 1)
            f[BT:BT + BH] = band
            f = over(f, title)
            return over(f, sub, ease((t - 0.4) / 0.5))
        scenes.append((3.0, draw))
    cta = layer(f'<div class="a s" style="top:{BT + BH + 50}px"><div class="sub">o teu domingo ideal? 👇</div><div class="en">your perfect Sunday?</div></div>', css)
    def last(t, p):
        f = np.zeros((H, W, 3), dtype=np.float32)
        f[BT:BT + BH] = push(shots[-1][0], 1, W, BH, zoom=1.25, pan='up') * 0.8
        return over(over(f, title), cta, ease(t / 0.4))
    scenes.append((2.2, last))
    return scenes


FORMATS = {'adivinha-onde': quiz, 'postais-da-madeira': postcards, 'madeira-em-cores': colours,
           'carta-a-madeira': letter, 'nove-sitios': grid, 'bora-a-levada': chat, 'domingo-lento': film}


def render(name):
    scenes = FORMATS[name]()
    body = WORK / f'{name}-body.mp4'
    proc = subprocess.Popen([FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17',
                             '-pix_fmt', 'yuv420p', str(body)], stdin=subprocess.PIPE)
    total = 0
    for secs, draw in scenes:
        n = round(secs * FPS)
        for i in range(n):
            frame = draw(i / FPS, i / max(1, n - 1))
            proc.stdin.write((np.clip(frame, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())
        total += secs
    proc.stdin.close()
    proc.wait()
    out = OUT / f'{name}.mp4'
    subprocess.run([FFMPEG, '-y', '-loglevel', 'error', '-i', str(body), '-i', str(END), '-filter_complex',
                    '[0:v]setsar=1,fps=30[a];[1:v]setsar=1,fps=30[b];[a][b]concat=n=2:v=1[v]', '-map', '[v]',
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M',
                    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(out)], check=True)
    print(f'{out.name}: {total + 3.6:.1f} s')


if __name__ == '__main__':
    WORK.mkdir(parents=True, exist_ok=True)
    for name in (sys.argv[1:] or FORMATS):
        render(name)
