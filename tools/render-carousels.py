"""Render the photo carousels to marketing/carousels/<set>/ (6 Dec 2026).

    python tools/prep-photos.py        (the clean photo copies, once)
    python tools/render-carousels.py [set ...]

The design is tools/preview-carousels.mjs. Each set gets instagram-NN.jpg (1080 x 1350, the grid)
and tiktok-NN.jpg (1080 x 1920, photo mode), drawn with headless Chrome.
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
for sid, count in counts.items():
    if only and sid not in only:
        continue
    out = ROOT / 'marketing/carousels' / sid
    out.mkdir(parents=True, exist_ok=True)
    for kind, h in (('instagram', 1350), ('tiktok', 1920)):
        for n in range(count):
            png = tmp / 'shot.png'
            subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size=1080,{h}',
                            '--virtual-time-budget=5000', f'--screenshot={png}', f'{page}?set={sid}&n={n}&h={h}'],
                           check=True, capture_output=True)
            Image.open(png).convert('RGB').save(out / f'{kind}-{n + 1:02d}.jpg', quality=90)
    print(sid, count, 'slides')
