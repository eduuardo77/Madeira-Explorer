"""Post 3, the trust carousel (11 Dec 2026): seven 1080 x 1350 slides, five questions a visitor
asks before installing, answered in the approved words only (BRAND.md §6).

    python tools/render-post3.py [cover-photo ...]

Real screens in assets/post3/: definicoes.png (P30, version 1.0.3, the app set to English for the
capture and back to automatic after) and pronto.png (the emulator, version 1.0.1, a fresh first
run in English; its data was backed up and restored). The cover is one of the lead's own photos,
from the EXIF-free copies tools/prep-photos.py makes. Every candidate named on the command line is
drawn as out/post3/cover-<photo>.png; the first is slide 1.
"""
import json, pathlib, shutil, subprocess, sys, tempfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/post3'
OUT = ROOT / 'out/post3'
CROPS = OUT / 'crops'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
OUT.mkdir(parents=True, exist_ok=True)
CROPS.mkdir(exist_ok=True)

COVERS = sys.argv[1:] or ['IMG_2627']
for photo in COVERS:
    dst = SRC / f'capa-{photo}.jpg'
    if not dst.exists():
        shutil.copy(ROOT / f'tools/out/photos/{photo}.jpg', dst)

# Crops on the 1080 x 2340 captures. Neither screen shows a count; the onboarding's "1 of 1" step
# is on an earlier card, not this one.
SCREENS = {
    'definicoes': (0, 520, 1080, 1130),  # "Automatic recording": the switch, battery, the line under them
    'pronto': (56, 700, 1024, 1515),      # "Ready to go" and its two lines
}
for name, box in SCREENS.items():
    im = Image.open(SRC / f'{name}.png').convert('RGB')
    assert im.size == (1080, 2340), (name, im.size)
    im.crop(box).save(CROPS / f'{name}.png')

kit = json.loads(subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '-e', '''
import("./tools/lib/brand-kit.mjs").then(k => process.stdout.write(JSON.stringify({p: k.PALETTE, f: k.FONTS_URL})))
'''], cwd=ROOT, check=True, capture_output=True, text=True).stdout)
P = kit['p']

QA = [
    dict(q='Do I switch it on<br>every day?', a='No. Set it up once.<br>It records by itself.', img='definicoes'),
    dict(q='No signal on the levada?', a='Recording keeps working<br>with no signal.'),
    dict(q='Does Bruma keep<br>my location?', a='No account.<br>The app never sends your trip to us.'),
    dict(q='When should I install it?', a='Before you fly, so day one<br>is on your map too.', img='pronto', h=600),
    dict(q='What does it cost?', a='The map is free, with no limit.<br>One optional payment<br>unlocks the passports.<br>No subscription, no ads.'),
]

CSS = f'''
@import url('{kit['f']}');
* {{ margin: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1350px; background: {P['paper']}; color: {P['ink']}; overflow: hidden; }}
.slide {{ position: absolute; inset: 0; padding: 120px 104px 0; display: flex; flex-direction: column; }}
.kicker {{ font: 600 26px/1 Inter, sans-serif; letter-spacing: 3px; text-transform: uppercase; opacity: .5; }}
h1 {{ font: 400 108px/1.0 'Instrument Serif', serif; letter-spacing: -0.5px; margin-top: 40px; max-width: 872px; }}
.rule {{ width: 96px; height: 5px; background: {P['trace']}; border-radius: 3px; margin-top: 44px; }}
.answer {{ font: 600 44px/1.32 Inter, sans-serif; margin-top: 40px; }}
.shot {{ margin-top: auto; margin-bottom: 150px; padding-top: 48px; }}
.centered {{ justify-content: center; padding-top: 0; padding-bottom: 90px; }}
.shot img {{ display: block; max-width: 872px; max-height: var(--h, 540px); width: auto; height: auto; margin: 0 auto; border-radius: 30px;
  box-shadow: 0 2px 6px rgba(28,28,30,.08), 0 26px 64px rgba(28,28,30,.18); }}
.foot {{ position: absolute; left: 104px; right: 104px; bottom: 62px; display: flex; justify-content: space-between; align-items: baseline; }}
.brand {{ font: 400 44px/1 'Instrument Serif', serif; }}
.note {{ font: 400 24px/1 Inter, sans-serif; opacity: .55; }}
/* cover: the lead's photo full bleed, the hook in white in the top third, inside the grid's 3:4 */
.cover {{ background-size: cover; background-position: center; }}
.cover::before {{ content: ''; position: absolute; inset: 0;
  background: linear-gradient(180deg, rgba(0,0,0,.42) 0%, rgba(0,0,0,.18) 42%, rgba(0,0,0,0) 60%, rgba(0,0,0,.30) 100%); }}
.cover .hook {{ position: absolute; left: 104px; right: 104px; top: 150px; color: {P['white']};
  font: 400 104px/1.02 'Instrument Serif', serif; text-shadow: 0 0 12px rgba(0,0,0,.25); }}
.cover .rule {{ position: absolute; left: 104px; top: 390px; margin: 0; }}
.cover .foot {{ color: {P['white']}; text-shadow: 0 0 12px rgba(0,0,0,.3); }}
.cover .note {{ opacity: .85; }}
/* end */
.end {{ justify-content: center; padding-bottom: 80px; }}
.end h1 {{ font-size: 96px; margin-top: 0; }}
.end .who {{ font: 600 34px/1 Inter, sans-serif; margin-top: 40px; opacity: .6; }}
.cta {{ margin-top: 110px; padding: 48px 56px; background: {P['mist']}; border-radius: 30px; }}
.cta p {{ font: 600 44px/1.3 Inter, sans-serif; }}
'''

def page(body):
    return f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}</body></html>'

def cover(photo):
    url = (SRC / f'capa-{photo}.jpg').as_uri()
    return page(f'''<div class="slide cover" style="background-image:url('{url}')">
<p class="hook">Before you install:<br>five honest answers.</p><div class="rule"></div>
<div class="foot"><span class="brand">Bruma</span><span class="note">Swipe</span></div></div>''')

def qa(s):
    shot = f'<div class="shot"><img style="--h:{s.get('h', 540)}px" src="{(CROPS / (s["img"] + ".png")).as_uri()}"></div>' if s.get('img') else ''
    cls = 'slide' if s.get('img') else 'slide centered'
    return page(f'''<div class="{cls}"><p class="kicker">Before you install</p><h1>{s["q"]}</h1><div class="rule"></div>
<p class="answer">{s["a"]}</p>{shot}</div>
<div class="foot"><span class="brand">Bruma</span><span></span></div>''')

def end():
    return page('''<div class="slide end"><h1>I live in Madeira<br>and made the app<br>I was missing.</h1>
<div class="rule"></div><p class="who">Eduardo, who made Bruma</p>
<div class="cta"><p>Free map on Google Play,<br>for Android.<br>Link in bio.</p></div></div>
<div class="foot"><span class="brand">Bruma</span><span></span></div>''')

def shoot(html, png):
    tmp = pathlib.Path(tempfile.mkdtemp()) / 'p.html'
    tmp.write_text(html, encoding='utf-8')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                    '--window-size=1080,1350', '--virtual-time-budget=10000', f'--screenshot={png}', tmp.as_uri()],
                   check=True, capture_output=True)
    assert Image.open(png).size == (1080, 1350), png

for photo in COVERS:
    shoot(cover(photo), OUT / f'cover-{photo}.png')
shutil.copy(OUT / f'cover-{COVERS[0]}.png', OUT / 'slide-1.png')
for i, s in enumerate(QA, 2):
    shoot(qa(s), OUT / f'slide-{i}.png')
shoot(end(), OUT / 'slide-7.png')

paths = [OUT / f'slide-{i}.png' for i in range(1, 8)]
W, H, G = 360, 450, 24
sheet = Image.new('RGB', (G + len(paths) * (W + G), H + 2 * G), P['mist'])
for i, p in enumerate(paths):
    sheet.paste(Image.open(p).convert('RGB').resize((W, H), Image.LANCZOS), (G + i * (W + G), G))
sheet.save(OUT / 'contact-sheet.png')
print('\n'.join(str(p.relative_to(ROOT)) for p in paths + [OUT / 'contact-sheet.png']))
