"""Store screenshots, step 2 (T-317): draws tools/store-shots.html at Play size.

    python tools/render-store-shots.py [en pt de]

Writes store/screenshots/<lang>/1..5.png (1080 x 1920, 24-bit, no alpha: what Play accepts) and
tools/out/store-shots/sheet-<lang>.png, the five side by side.
"""
import pathlib, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
PAGE = (ROOT / 'tools/store-shots.html').as_uri()


def render(lang, panel=None):
    if panel:
        out, size, query, scale = ROOT / f'store/screenshots/{lang}/{panel}.png', '1080,1920', f'?panel={panel}&lang={lang}', 1
    else:
        out, size, query, scale = ROOT / f'tools/out/store-shots/sheet-{lang}.png', '1931,723', f'?lang={lang}', 2
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        shot = pathlib.Path(profile) / 'shot.png'
        subprocess.run([CHROME, '--headless=new', '--allow-file-access-from-files', '--hide-scrollbars',
                        f'--user-data-dir={profile}', f'--window-size={size}', f'--force-device-scale-factor={scale}',
                        '--virtual-time-budget=6000', f'--screenshot={shot}', PAGE + query],
                       check=True, capture_output=True, timeout=60)
        im = Image.open(shot).convert('RGB')
    if panel:
        assert im.size == (1080, 1920), im.size
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, optimize=True)
    return out


langs = sys.argv[1:] or ['en', 'pt', 'de']
with ThreadPoolExecutor(4) as pool:
    for out in pool.map(lambda job: render(*job), [(l, p) for l in langs for p in (1, 2, 3, 4, 5, None)]):
        print(out.relative_to(ROOT))
