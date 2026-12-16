"""Render the photo carousels to marketing/carousels/<set>/ (6 Dec 2026).

    python tools/prep-photos.py        (the clean photo copies, once)
    python tools/render-carousels.py [set ...]

The design is tools/preview-carousels.mjs. Each set gets instagram-NN.jpg (1080 x 1350, the grid)
and tiktok-NN.jpg (1080 x 1920, photo mode), drawn with headless Chrome. A set marked
`tiktok: false` gets only the Instagram slides (its TikTok slides were made earlier and are kept).
A set marked `frozen: true` is already posted or scheduled in an older look: without its name on the
command line it is left alone. The app posts (POSTS) go to marketing/instagram/<id>/, Instagram only.
"""
import json, pathlib, subprocess, sys, tempfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
subprocess.run(['node', '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', 'tools/preview-carousels.mjs'], cwd=ROOT, check=True)
counts = json.loads((ROOT / 'tools/out/carousels.json').read_text())
page = (ROOT / 'tools/out/carousels.html').as_uri()
only = sys.argv[1:]
tmp = pathlib.Path(tempfile.mkdtemp())
for sid, info in counts.items():
    if only and sid not in only:
        continue
    if info['frozen'] and not only:
        print(sid, 'left alone: already posted or scheduled')
        continue
    count = info['count']
    out = ROOT / info['dir']
    out.mkdir(parents=True, exist_ok=True)
    kinds = (('instagram', 1350), ('tiktok', 1920)) if info['tiktok'] else (('instagram', 1350),)
    for old in out.glob('instagram-*.jpg'):
        if int(old.stem.split('-')[1]) > count:
            old.unlink()  # a set that got shorter must not keep its old last slides
    for kind, h in kinds:
        for n in range(count):
            png = tmp / 'shot.png'
            subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size=1080,{h}',
                            '--virtual-time-budget=8000', f'--screenshot={png}', f'{page}?set={sid}&n={n}&h={h}'],
                           check=True, capture_output=True)
            Image.open(png).convert('RGB').save(out / f'{kind}-{n + 1:02d}.jpg', quality=90)
    print(sid, count, 'slides')
