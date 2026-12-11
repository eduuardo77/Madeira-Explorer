"""Post 2, the passport carousel (11 Dec 2026): seven 1080 x 1350 slides in the brand look.

    python tools/render-post2.py

Reads the real app screens in assets/post2/ (captured on the P30 with the demo week from
make-demo-db.mjs, DEMO_WEEK=7 DEMO_BASE=1 DEMO_EXTRA=1, nobody's movements, D-016), crops them
and covers every count (BRAND.md §6, D-114) here, in code, so each render is the same. Draws the
slides as HTML with headless Chrome and writes out/post2/slide-N.png and contact-sheet.png.
"""
import json, pathlib, subprocess, tempfile
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/post2'
OUT = ROOT / 'out/post2'
CROPS = OUT / 'crops'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
OUT.mkdir(parents=True, exist_ok=True)
CROPS.mkdir(exist_ok=True)

# Crop boxes (x0, y0, x1, y1) on the 1080 x 2340 captures, and boxes to cover inside them, in the
# capture's coordinates. Positions come from `uiautomator dump` of the same screens.
STAMP_CARD = (80, 280, 1000, 1175)   # the stamp, its name and date; not "N.º carimbo", not the medal's "x de y"
SCREENS = {
    'passaporte': ((24, 985, 905, 1475), [(640, 995, 1080, 1068)]),  # the viewpoints row; "6 de 20" and "Ver tudo" covered, the half stamp at the edge left out
    'miradouro': (STAMP_CARD, []),
    'levada': (STAMP_CARD, []),
    'aldeia': (STAMP_CARD, []),
    'mapa': ((30, 760, 1080, 1360), []),  # one zoom in; starts below the cut 'Porto Moniz' and 'MADEIRA' labels and right of a cut one
    'porto-santo': ((0, 870, 1080, 1810), []),
}

for name, (box, covers) in SCREENS.items():
    im = Image.open(SRC / f'{name}.png').convert('RGB')
    assert im.size == (1080, 2340), (name, im.size)
    draw = ImageDraw.Draw(im)
    for c in covers:
        # The colour just left of the box: the panel the count sits on.
        draw.rectangle(c, fill=im.getpixel((c[0] - 8, (c[1] + c[3]) // 2)))
    im.crop(box).save(CROPS / f'{name}.png')

kit = json.loads(subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '-e', '''
import("./tools/lib/brand-kit.mjs").then(k => process.stdout.write(JSON.stringify({p: k.PALETTE, f: k.FONTS_URL, svg: k.islandSvg(600, 300, {stroke: 2, trace: 7})})))
'''], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
P = kit['p']

SLIDES = [
    dict(title='A Madeira inteira,<br>em modo coleção.', sub='The whole of Madeira, as a collection.', img='passaporte', note=True, maxH=680),
    dict(title='Miradouros que viram carimbos.', img='miradouro'),
    dict(title='Cada levada que fazes<br>fica desenhada.', img='levada'),
    dict(title='Aldeias, praias e recantos.', img='aldeia'),
    dict(title='Vês o que já conheces.<br>E o que falta.', img='mapa', inkRule=True),  # never our orange beside the map's (BRAND §7)
    dict(title='Porto Santo também<br>tem passaporte.', img='porto-santo'),
    dict(end=True),
]

CSS = f'''
@import url('{kit['f']}');
* {{ margin: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1350px; background: {P['paper']}; color: {P['ink']}; overflow: hidden; }}
.slide {{ position: absolute; inset: 0; padding: 104px 104px 0; display: flex; flex-direction: column; }}
h1 {{ font: 400 92px/1.04 'Instrument Serif', serif; letter-spacing: -0.5px; max-width: 872px; }}
.rule {{ width: 96px; height: 5px; background: {P['trace']}; border-radius: 3px; margin-top: 34px; }}
.sub {{ font: 600 36px/1.3 Inter, sans-serif; margin-top: 26px; opacity: .72; }}
.shot {{ flex: 1; display: flex; align-items: center; justify-content: center; padding: 48px 0 120px; min-height: 0; }}
.shot img {{ height: auto; border-radius: 34px;
  box-shadow: 0 2px 6px rgba(28,28,30,.08), 0 26px 64px rgba(28,28,30,.20); }}
.foot {{ position: absolute; left: 104px; right: 104px; bottom: 62px; display: flex; justify-content: space-between; align-items: baseline; }}
.brand {{ font: 400 44px/1 'Instrument Serif', serif; }}
.note {{ font: 400 24px/1 Inter, sans-serif; opacity: .55; }}
.end {{ align-items: center; justify-content: center; text-align: center; padding: 0 104px 60px; }}
.end h1 {{ font-size: 104px; }}
.end .rule {{ margin: 38px auto 0; }}
.end .island {{ margin-bottom: 72px; }}
.end .cta {{ font: 600 40px/1.35 Inter, sans-serif; margin-top: 44px; }}
.end .brand {{ font-size: 64px; margin-top: 70px; }}
'''

MAX_W, MAX_H = 872, 760  # the box a screen may fill under a two-line title

def shot_width(name, max_h=MAX_H):
    w, h = Image.open(CROPS / f'{name}.png').size
    return round(min(MAX_W, max_h * w / h))  # scaled by width alone, so never stretched

def slide_html(s):
    if s.get('end'):
        body = f'''<div class="slide end"><div class="island">{kit['svg']}</div>
<h1>Começa a tua coleção.</h1><div class="rule"></div>
<p class="cta">Mapa grátis no Google Play, para Android.<br>Link na bio.</p>
<p class="brand">Bruma</p></div>'''
    else:
        rule = f' style="background:{P["ink"]}"' if s.get('inkRule') else ''
        sub = f'<p class="sub">{s["sub"]}</p>' if s.get('sub') else ''
        note = '<span class="note">Ecrãs da app, dados de demonstração</span>' if s.get('note') else '<span></span>'
        body = f'''<div class="slide"><h1>{s["title"]}</h1><div class="rule"{rule}></div>{sub}
<div class="shot"><img style="width:{shot_width(s["img"], s.get("maxH", MAX_H))}px" src="{(CROPS / (s["img"] + ".png")).as_uri()}"></div></div>
<div class="foot"><span class="brand">Bruma</span>{note}</div>'''
    return f'<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>'

tmp = pathlib.Path(tempfile.mkdtemp())
paths = []
for i, s in enumerate(SLIDES, 1):
    page = tmp / f'slide-{i}.html'
    page.write_text(slide_html(s), encoding='utf-8')
    png = OUT / f'slide-{i}.png'
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                    '--window-size=1080,1350', '--virtual-time-budget=10000', f'--screenshot={png}', page.as_uri()],
                   check=True, capture_output=True)
    im = Image.open(png)
    assert im.size == (1080, 1350), im.size
    paths.append(png)

# Contact sheet: the seven side by side at a third, on Mist.
W, H, G = 360, 450, 24
sheet = Image.new('RGB', (G + len(paths) * (W + G), H + 2 * G), P['mist'])
for i, p in enumerate(paths):
    sheet.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (G + i * (W + G), G))
sheet.save(OUT / 'contact-sheet.png')
print('\n'.join(str(p.relative_to(ROOT)) for p in paths + [OUT / 'contact-sheet.png']))
