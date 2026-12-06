"""Quiet Reels: serif type over the lead's own photos, the @madeirafunapp way (5 Dec 2026).

    python tools/render-quiet-reels.py [name ...]   → marketing/trends/<name>.mp4

The lead asked for Tue 22 and Wed 23 Dec to be filled with formats other than the map Reels
around them (Mon 21, Thu 24) and the boxed TikTok text of the trend videos. Two formats here:

- `conduzir-na-madeira`: advice held over one shot. One photo of a coastal road, pushed in
  slowly the whole time; the headline stays, and the tips come in one at a time and stay, so
  the last frame is the whole list (people pause and screenshot it). The reference account's
  most watched posts are advice like this, with the detail in the caption.
- `inverno-na-madeira`: winter, dated. Each shot carries the day the photo itself records
  (EXIF), all in January, so the claim "this is winter here" is the photos', not ours.

Rules as for every post: no dashes, Portuguese first, no counts of the app's places (D-114),
nobody recognisable, no business names, only what the photo plainly shows. Text stays above the
bottom fifth, which the platforms' captions cover.
"""

import importlib.util
import pathlib
import subprocess
import sys

import pillow_heif
from PIL import Image, ImageDraw, ImageFont, ImageOps

pillow_heif.register_heif_opener()

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('reels', ROOT / 'tools' / 'render-reels.py')
reels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reels)

PHOTOS = ROOT / 'marketing' / 'photos'
WORK = ROOT / 'tools' / 'out' / 'quiet-reels'
OUT = ROOT / 'marketing' / 'trends'
W, H, FPS = 1080, 1920, 30
SERIF = 'C:/Windows/Fonts/SitkaVF.ttf'
ITALIC = 'C:/Windows/Fonts/georgiai.ttf'
TEXT, SOFT = (252, 250, 242), (214, 228, 232)

MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro',
          'outubro', 'novembro', 'dezembro']

REELS = {
    'inverno-na-madeira': dict(kind='dated',
        title=('Inverno na Madeira.', 'Winter in Madeira.'),
        shots=[('IMG_7338', 'Teleférico do Monte'), ('IMG_7492', 'Bananeira, Monte'),
               ('IMG_7588', 'Caniço'), ('IMG_7770', 'Calheta')],
        close=('Onde passavas o inverno?', 'Where would you spend the winter?')),
    # The 21:00 week from Mon 21 Dec (5 Dec evening). A shot may carry its own big line in place
    # of the date: (photo, place, line, English line).
    'levada-do-alecrim': dict(kind='dated', top=0.75, bottom=0.7, mid=0.18,  # brighter photos than winter's
        title=('Segue a levada.', 'Follow the levada.'),
        shots=[('IMG_1612', 'Paul da Serra', 'Rabaçal', None),
               ('IMG_1635', 'Levada do Alecrim', 'Segue a água', 'Follow the water'),
               ('IMG_1639', 'Levada do Alecrim', 'Até ao fim', 'All the way to the end')],
        close=('Já foste até ao fim?', 'Have you walked to the end?')),
    'um-dia-no-norte': dict(kind='dated', top=0.75, bottom=0.7, mid=0.18,  # brighter photos than winter's
        title=('Um dia no norte.', 'A day up north.'),
        shots=[('IMG_6207', 'Costa norte', 'Faial', None), ('IMG_6229', 'Costa norte', 'Santana', None),
               ('IMG_7637', 'Costa norte', 'Levada do Rei', None)],
        close=('Norte ou sul?', 'North or south?')),
    # The 21:00 week from Mon 28 Dec.
    'ver-o-mar': dict(kind='dated', top=0.75, bottom=0.7, mid=0.18,
        title=('Ver o mar.', 'Watching the sea.'),
        shots=[('IMG_6313', 'Caniço', 'Ponta do Garajau', None), ('IMG_6573', 'Funchal', 'Praia Formosa', None),
               ('IMG_3506', 'Caniço', 'Reis Magos', None)],
        close=('Qual destes?', 'Which one?')),
    # New Year's Eve: one photo a month, each month the one its EXIF records.
    '2026-mes-a-mes': dict(kind='dated', top=0.75, bottom=0.7, mid=0.18, each=1.15, first=2.2,
        title=('2026 na Madeira.', '2026 in Madeira.'),
        shots=[(p, place, MONTHS[i], None) for i, (p, place) in enumerate([
            ('IMG_7960', 'Ribeira da Janela'), ('IMG_8485', 'Prainha'), ('IMG_9890', 'Jardim do Mar'),
            ('IMG_0137', 'Porto Santo'), ('IMG_2387', 'Cabo Girão'), ('IMG_3681', 'Reis Magos'),
            ('IMG_1722', 'Caniço'), ('IMG_7626', 'Levada do Rei'), ('IMG_0773', 'Pico do Areeiro'),
            ('IMG_3146', 'Fanal'), ('IMG_6158', 'Paul do Mar'), ('IMG_4086', 'Funchal')])],
        close=('Feliz 2027.', 'Happy 2027.')),
    'domingo-em-porto-santo': dict(kind='dated', top=0.75, bottom=0.7, mid=0.18,
        title=('Domingo em Porto Santo.', 'Sunday on Porto Santo.'),
        shots=[('IMG_0121', 'Porto Santo', 'A praia', 'The beach'), ('IMG_0142', 'Porto Santo', 'Vila Baleira', None),
               ('IMG_0135', 'Porto Santo', 'Mais praia', 'More beach')],
        close=('Já atravessaste?', 'Have you made the crossing?')),
    # Sun 10 Jan (6 Dec). The full name ran off the frame; the photo of the Poço dos Chefes sign
    # was dropped because the words landed on the sign's own.
    'domingo-no-curral': dict(kind='dated', top=0.75, bottom=0.7, mid=0.18, each=2.4,
        title=('Domingo no Curral.', 'Sunday in Curral.'),
        shots=[('IMG_0974', 'Curral das Freiras', 'O vale', 'The valley'),
               ('IMG_0971', 'Curral das Freiras', 'A igreja', 'The church')],
        close=('Já desceste ao Curral?', 'Have you been down to Curral?')),
}
# Replaced 5 Dec: the lead found the serif driving tips too serious; the relaxed version is a
# boxed trend video in tools/preview-trends.mjs under the same name. Kept for the 'tips' kind.
RETIRED = {
    'conduzir-na-madeira': dict(kind='tips', photo_name='IMG_3119',
        title=('Conduzir na Madeira.', 'Driving in Madeira.'),
        tips=[('Túneis por todo o lado: luzes ligadas.', 'Tunnels everywhere: lights on.'),
              ('A descer, mudança baixa, não só travão.', 'Downhill, low gear, not just the brakes.'),
              ('A via rápida poupa tempo. As estradas antigas têm as vistas.',
               'The expressway saves time. The old roads have the views.'),
              ('Na serra, o nevoeiro chega em minutos.', 'In the mountains, fog rolls in within minutes.')]),
}
# Part of a photo kept, as fractions (left, top, right, bottom): a shoe at the foot of IMG_1639.
CROP = {'IMG_1639': (0, 0, 1, 0.92), 'IMG_4086': (0, 0, 1, 0.6)}  # 4086: the fireworks, not the crowd

def font(size, style='Subheading'):
    f = ImageFont.truetype(SERIF, size)
    f.set_variation_by_name(style)
    return f


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def photo(name, zoom=0.08):
    path = next(PHOTOS.glob(f'{name}.*'))
    im = Image.open(path)
    taken = im.getexif().get_ifd(0x8769).get(36867)
    im = ImageOps.exif_transpose(im).convert('RGB')
    if name in CROP:
        l, t, r, b = CROP[name]
        im = im.crop((round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height)))
    return ImageOps.fit(im, (round(W * (1 + zoom)), round(H * (1 + zoom))), Image.LANCZOS), taken


def pushed(img, t, zoom=0.08):
    z = 1 + zoom * t
    cw, ch = img.width / z, img.height / z
    l, tp = (img.width - cw) / 2, (img.height - ch) / 2
    return img.resize((W, H), Image.BICUBIC, box=(l, tp, l + cw, tp + ch))


def shade(top=0.0, bottom=0.0, mid=0.0):
    """Dark at the top for the headline and at the foot for the date, so white type reads on any
    photo; mid darkens the whole photo a little, for text over sky. The first cut went fully black
    at the foot, a dead band (5 Dec)."""
    m = Image.new('L', (1, H))
    for y in range(H):
        a = mid + top * max(0.0, 1 - y / (H * 0.45)) ** 1.1 + bottom * max(0.0, (y / H - 0.5) / 0.5) ** 1.5
        m.putpixel((0, y), round(255 * min(1.0, a)))
    return m.resize((W, H))


def wrap(draw, text, f, width):
    words, lines = text.split(), ['']
    for w in words:
        trial = f'{lines[-1]} {w}'.strip()
        if draw.textlength(trial, font=f) <= width:
            lines[-1] = trial
        else:
            lines.append(w)
    return lines


def encoder(name):
    WORK.mkdir(parents=True, exist_ok=True)
    film = WORK / f'{name}-film.mp4'
    proc = subprocess.Popen([reels.FFMPEG, '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
                             '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium',
                             '-crf', '16', '-pix_fmt', 'yuv420p', str(film)], stdin=subprocess.PIPE)
    return proc, film


def finish(name, proc, film, seconds):
    proc.stdin.close()
    if proc.wait() != 0:
        raise SystemExit('encoding failed')
    listing = WORK / f'{name}.txt'
    listing.write_text(f"file '{film.as_posix()}'\nfile '{reels.END_SHOT.as_posix()}'\n", encoding='utf-8')
    out = OUT / f'{name}.mp4'
    reels.run([reels.FFMPEG, '-y', '-f', 'concat', '-safe', '0', '-i', str(listing), '-an', '-c:v', 'libx264',
               '-preset', 'slow', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p', '-r', '30',
               '-movflags', '+faststart', str(out)])
    print(f'{out.name}: {seconds + 3.6:.1f} s')


def tips(name, photo_name, title, tips):
    img, _ = photo(photo_name)
    lead, each, hold = 1.3, 1.7, 1.8
    total = round((lead + each * len(tips) + hold) * FPS)
    dark = shade(top=0.6, bottom=0.55, mid=0.32)
    # Lay the list out once, from the bottom of the safe area up, so it never moves.
    probe = ImageDraw.Draw(Image.new('RGB', (W, H)))
    pt_f, en_f, num_f = font(46), ImageFont.truetype(ITALIC, 30), font(46, 'Display')
    blocks, y = [], 760
    for i, (pt, en) in enumerate(tips):
        lines = wrap(probe, pt, pt_f, W - 250)
        en_lines = wrap(probe, en, en_f, W - 250)
        blocks.append((i, y, lines, en_lines))
        y += 58 * len(lines) + 40 * len(en_lines) + 46
    proc, film = encoder(name)
    for f in range(total):
        t = f / FPS
        frame = pushed(img, f / (total - 1))
        frame.paste(Image.new('RGB', (W, H), (0, 0, 0)), mask=dark)
        layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        d.text((W / 2, 330), title[0], font=font(96, 'Display'), fill=TEXT + (255,), anchor='ms')
        d.text((W / 2, 400), title[1], font=ImageFont.truetype(ITALIC, 36), fill=SOFT + (255,), anchor='ms')
        d.line((W / 2 - 60, 460, W / 2 + 60, 460), fill=TEXT + (160,), width=2)
        for i, y0, lines, en_lines in blocks:
            a = ease((t - lead - i * each) / 0.35)
            if a <= 0:
                continue
            al = round(255 * a)
            dy = round((1 - a) * 18)
            d.text((110, y0 + dy), f'{i + 1}', font=num_f, fill=(255, 190, 120, al), anchor='ls')
            for k, line in enumerate(lines):
                d.text((170, y0 + dy + 58 * k), line, font=pt_f, fill=TEXT + (al,), anchor='ls')
            for k, line in enumerate(en_lines):
                d.text((170, y0 + dy + 58 * len(lines) - 8 + 40 * k), line, font=en_f, fill=SOFT + (al,), anchor='ls')
        frame.paste(layer, mask=layer)
        proc.stdin.write(frame.tobytes())
    finish(name, proc, film, total / FPS)


def dated(name, title, shots, close, top=0.6, bottom=0.6, mid=0.0, each=1.9, first=2.4):
    proc, film = encoder(name)
    seconds = 0.0
    for n, shot in enumerate(shots):
        photo_name, place, line, line_en = (*shot, None, None)[:4]
        img, taken = photo(photo_name)
        y, m, d_ = taken[:10].split(':')
        stamp = line or f'{int(d_)} de {MONTHS[int(m) - 1]}'
        secs = first if n == 0 else each
        last = n == len(shots) - 1
        if last:
            secs += 1.6
        frames = round(secs * FPS)
        dark = shade(top=top if n == 0 or last else 0.0, bottom=bottom, mid=mid)
        for f in range(frames):
            t = f / FPS
            frame = pushed(img, f / (frames - 1))
            frame.paste(Image.new('RGB', (W, H), (0, 0, 0)), mask=dark)
            layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            dr = ImageDraw.Draw(layer)
            if n == 0:
                dr.text((W / 2, 360), title[0], font=font(100, 'Display'), fill=TEXT + (255,), anchor='ms')
                dr.text((W / 2, 432), title[1], font=ImageFont.truetype(ITALIC, 36), fill=SOFT + (255,), anchor='ms')
            if last and t > secs - 1.9:
                a = round(255 * ease((t - (secs - 1.9)) / 0.4))
                dr.text((W / 2, 380), close[0], font=font(70, 'Display'), fill=TEXT + (a,), anchor='ms')
                dr.text((W / 2, 444), close[1], font=ImageFont.truetype(ITALIC, 34), fill=SOFT + (a,), anchor='ms')
            # The date the photo records, large; the place small under it.
            dr.text((W / 2, H - (530 if line_en else 470)), stamp, font=font(88, 'Display'), fill=TEXT + (255,), anchor='ms')
            if line_en:
                dr.text((W / 2, H - 470), line_en, font=ImageFont.truetype(ITALIC, 34), fill=SOFT + (255,), anchor='ms')
            dr.text((W / 2, H - 405), place, font=font(38), fill=SOFT + (255,), anchor='ms')
            frame.paste(layer, mask=layer)
            proc.stdin.write(frame.tobytes())
        seconds += secs
    finish(name, proc, film, seconds)


if __name__ == '__main__':
    for name in sys.argv[1:] or REELS:
        r = dict(REELS[name])
        kind = r.pop('kind')
        tips(name, **r) if kind == 'tips' else dated(name, **r)
