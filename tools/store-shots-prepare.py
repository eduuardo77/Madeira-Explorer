"""Store screenshots, step 1 (T-317): the raw phone captures, with every place total taken out.

    python tools/store-shots-prepare.py

Reads tools/out/store-shots/raw/<lang>/1..5.png (1080 x 2340, the P30 with a demo week,
DEMO_WEEK=7 DEMO_BASE=1, nobody's movements, D-016) and 3.xml, `uiautomator dump` of the passport,
which says where its texts are. Writes marketing/app-screens/v20/<lang>/1..5.png.

2.png is the English capture in every language: its map has no translated words, and the bar that
has them is below the panel's edge.

Totals change with every content update, so none may be in a store image (D-114): "/ 83", "6 of 20",
"40 to visit" and the medal's "4 of 12" are painted over in the colour beside them. What the
person has collected (43) stays. 1.png also loses 350 px of empty sea (`shorter`).
"""
import pathlib, re, shutil
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / 'tools/out/store-shots/raw'
OUT = ROOT / 'marketing/app-screens/v20'


def nodes(path):
    for n in re.findall(r'<node [^>]*>', path.read_text(encoding='utf-8')):
        text = re.search(r' text="([^"]*)"', n)[1]
        if text:
            yield text, tuple(map(int, re.findall(r'\d+', re.search(r' bounds="([^"]*)"', n)[1])))


def erase(im, box):
    """Each row runs from the colour left of the box to the one right of it, so a gradient stays one."""
    x0, y0, x1, y1 = box
    for y in range(y0, y1):
        a = im.getpixel((x0 - 2, y))
        b = im.getpixel((x1 + 1, y)) if x1 + 1 < im.width else a
        for x in range(x0, x1):
            k = (x - x0) / (x1 - x0)
            im.putpixel((x, y), tuple(round(p + (q - p) * k) for p, q in zip(a, b)))


def runs(im, box, join=1):
    """Column ranges with ink in them; ranges fewer than `join` empty columns apart are one."""
    x0, y0, x1, y1 = box
    bg, out = im.getpixel((x0, (y0 + y1) // 2)), []
    for x in range(x0, x1):
        if any(max(abs(a - b) for a, b in zip(im.getpixel((x, y)), bg)) > 40 for y in range(y0, y1)):
            if out and x - out[-1][1] <= join:
                out[-1][1] = x + 1
            else:
                out.append([x, x + 1])
    return out


def badge(im):
    """The map's 43/83 becomes 43, centred in its pill."""
    box = (216, 1868, 342, 1910)
    chars = runs(im, box)
    assert len(chars) == 5, chars
    own = im.crop((chars[0][0], box[1], chars[1][1], box[3]))
    erase(im, box)
    im.paste(own, (279 - own.width // 2, box[1]))


def shorter(im):
    """The first map, 350 px of empty sea shorter, as on a phone with a shorter screen: in the
    same frame as the other panels the green button would fall below the edge."""
    for y0, y1 in ((1300, 1520), (400, 530)):
        for x in range(0, 1080, 4):  # only ever plain sea
            for y in range(y0, y1, 4):
                assert max(abs(a - b) for a, b in zip(im.getpixel((x, y)), im.getpixel((540, y0)))) < 8, (x, y)
        rest = im.crop((0, y1, 1080, im.height))
        im.paste(rest, (0, y0))
        im = im.crop((0, 0, 1080, im.height - (y1 - y0)))
    return im


def passport(im, xml):
    for text, (x0, y0, x1, y1) in nodes(xml):
        if re.fullmatch(r'\d+ / \d+', text):
            big = runs(im, (x0 - 6, y0 + 50, x1 + 8, y1 - 10), join=14)
            assert len(big) >= 2, big
            erase(im, (big[0][1] + 6, y0 + 20, x1 + 8, y1))
        elif re.fullmatch(r'\d+ (of|de|von) \d+', text):
            erase(im, (x0 - 4, y0, x1 + 4, y1))
        elif re.fullmatch(r'\d+ (to visit|por visitar|noch offen)', text):
            erase(im, (x0 - 48, y0, x1 + 4, y1))
        elif re.fullmatch(r'\D+ \d+/\d+', text):
            # The last chip runs off the screen, past the bounds the dump gives it.
            cut = x1 >= 1032
            right = 1080 if cut else x1 + 4
            # The space before the count: the first gap wider than any between letters.
            ink = runs(im, (x0 - 4, y0 + 4, right, y1 - 4))
            gap = next(i for i in range(1, len(ink)) if ink[i][0] - ink[i - 1][1] >= 12)
            label = im.crop((ink[0][0], y0, ink[gap - 1][1] + 1, y1))
            erase(im, (x0 - 4, y0, right, y1))
            im.paste(label, (ink[0][0] if cut else (x0 + x1 - label.width) // 2, y0))


for lang in ('en', 'pt', 'de'):
    (OUT / lang).mkdir(parents=True, exist_ok=True)
    for n in range(1, 6):
        im = Image.open(RAW / lang / f'{n}.png').convert('RGB')
        assert im.size == (1080, 2340)
        if n in (1, 2):
            badge(im)
        if n == 1:
            im = shorter(im)
        if n == 3:
            passport(im, RAW / lang / '3.xml')
        if n == 4:
            erase(im, (206, 1304, 760, 1354))  # the medal's "4 of 12 places, 8 to go"
        im.save(OUT / lang / f'{n}.png', optimize=True)
    card = ROOT / f'tools/out/demo-db/shots/{lang}/2-card.png'
    if card.exists():
        shutil.copy(card, OUT / lang / '2-card.png')
print('prepared', OUT)
