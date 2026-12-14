"""
A sheet for holiday rental hosts: one A4 page for the house guide or the fridge, and the same
as a 1080 x 1350 picture to send guests on WhatsApp or put in a digital guide.
(marketing/archive/downloads-plan-2026-12-09.md §8: one host reaches every guest of the house.)

    python tools/render-host-sheet.py      (needs: pip install segno)

Writes marketing/partners/host-sheet.pdf and host-sheet.png. The QR opens
bruma.lol/get?p=host, which sends Android straight to Google Play with the tag "host" in the
install referrer, so installs that came through hosts show apart in Play Console. The printed
address under it is the plain bruma.lol (the lead prefers it).

BRAND.md: Paper, Ink, the orange line once, Instrument Serif and Inter only, a real photo,
no counts, no dash, Portuguese first.
"""

import pathlib
import re
import subprocess

import segno

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'marketing' / 'partners'
WORK = ROOT / 'tools' / 'out' / 'host-sheet'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
PHOTO = (ROOT / 'tools' / 'out' / 'photos' / 'IMG_2665.jpg').as_uri()  # Pico do Areeiro
FONTS = 'https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@400;600&display=block'
P = {'trace': '#FF9A3C', 'ink': '#1C1C1E', 'paper': '#F5EEDC', 'muted': '#5c5c63'}

BLOCKS = [
    ('pt', 'Cada caminho que fazes, no teu mapa.',
     'O Bruma desenha sozinho cada estrada e levada por onde passas na Madeira, e dá um carimbo em '
     'cada sítio que vale a pena. Grava mesmo sem rede. Sem conta e sem anúncios.'),
    ('en', 'Every road you take, on your map.',
     'Bruma draws every road and levada you take in Madeira onto your own map, by itself, with a '
     'stamp for each place worth going to. It keeps recording with no signal. No account, no ads.'),
    ('de', 'Jeder Weg, den Sie gehen, auf Ihrer Karte.',
     'Bruma zeichnet jede Straße und Levada auf Madeira von selbst auf Ihre eigene Karte, mit einem '
     'Stempel für jeden sehenswerten Ort. Die Aufzeichnung läuft auch ohne Netz. Kein Konto, keine Werbung.'),
]
FOOT = 'Grátis no Google Play · Free on Google Play · Kostenlos bei Google Play · Android'


def qr():
    return segno.make('https://bruma.lol/get?p=host', error='m').svg_inline(
        scale=1, border=0, dark=P['ink'], omitsize=True)


def html(w, h, unit):
    """One layout for both sizes; `unit` is how many px (or mm) one design unit is."""
    u = lambda n: f'{n * unit:.2f}{"mm" if unit < 1 else "px"}'
    blocks = ''.join(
        f'<div class="b"><h2 lang="{l}">{t}</h2><p lang="{l}">{d}</p></div>' for l, t, d in BLOCKS)
    return f"""<!doctype html><html lang="pt"><head><meta charset="utf-8">
<style>
@import url('{FONTS}');
@page {{ size: {u(w)} {u(h)}; margin: 0; }}
* {{ margin: 0; box-sizing: border-box; }}
html, body {{ width: {u(w)}; height: {u(h)}; }}
body {{ background: {P['paper']}; color: {P['ink']}; font-family: Inter, sans-serif; position: relative; overflow: hidden; }}
.photo {{ height: {u(h * 0.2)}; background: url('{PHOTO}') center 40% / cover; }}
.body {{ padding: {u(w * 0.05)} {u(w * 0.08)} 0; }}
h1 {{ font-family: 'Instrument Serif', serif; font-weight: 400; font-size: {u(w * 0.09)}; line-height: 1; }}
.rule {{ width: {u(w * 0.16)}; height: {u(w * 0.007)}; background: {P['trace']}; border-radius: 9px; margin: {u(w * 0.02)} 0 {u(w * 0.03)}; }}
.row {{ display: flex; gap: {u(w * 0.06)}; align-items: flex-start; }}
.blocks {{ flex: 1; }}
.b {{ margin-bottom: {u(w * 0.026)}; }}
.b h2 {{ font-family: 'Instrument Serif', serif; font-weight: 400; font-size: {u(w * 0.038)}; line-height: 1.1; margin-bottom: {u(w * 0.008)}; }}
.b p {{ font-size: {u(w * 0.021)}; line-height: 1.42; color: #3a3a3c; }}
.qr {{ width: {u(w * 0.25)}; text-align: center; padding-top: {u(w * 0.01)}; }}
.qr svg {{ width: 100%; height: auto; display: block; }}
.qr .url {{ font-weight: 600; font-size: {u(w * 0.026)}; margin-top: {u(w * 0.018)}; }}
.foot {{ position: absolute; left: 0; right: 0; bottom: {u(h * 0.035)}; text-align: center; font-size: {u(w * 0.018)}; color: {P['muted']}; }}
</style></head><body>
<div class="photo"></div>
<div class="body">
  <h1>Bruma</h1><div class="rule"></div>
  <div class="row"><div class="blocks">{blocks}</div>
  <div class="qr">{qr()}<p class="url">bruma.lol</p></div></div>
</div>
<p class="foot">{FOOT}</p>
</body></html>"""


def chrome(*args):
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                    '--allow-file-access-from-files', '--virtual-time-budget=8000', *args],
                   check=True, capture_output=True)


if __name__ == '__main__':
    WORK.mkdir(parents=True, exist_ok=True)
    for text in [t for b in BLOCKS for t in b[1:]] + [FOOT]:
        if re.search('[\u2013\u2014]', text):
            raise SystemExit(f'a dash in: {text}')
    a4 = WORK / 'a4.html'
    # Units below 1 are written as mm (print); 0.999 keeps the A4 at 210 x 297 mm to the eye.
    a4.write_text(html(210, 297, 0.999), encoding='utf8')
    chrome('--no-pdf-header-footer', f'--print-to-pdf={OUT / "host-sheet.pdf"}', a4.as_uri())
    pic = WORK / 'pic.html'
    pic.write_text(html(1080, 1350, 1), encoding='utf8')
    chrome('--window-size=1080,1350', f'--screenshot={OUT / "host-sheet.png"}', pic.as_uri())
    print('marketing/partners/host-sheet.pdf, marketing/partners/host-sheet.png')
