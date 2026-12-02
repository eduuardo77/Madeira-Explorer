"""Print-ready partner cards for Bruma, one per partner in marketing/partners/partners.json.

    pip install segno          (once: the QR codes)
    python tools/render-partner-cards.py

Each card is A6 (105 x 148 mm) with 3 mm bleed on every side, so the PDF page is 111 x 154 mm:
front and back, ready for a print shop. Writes marketing/partners/card-<tag>.pdf and PNG
previews of both sides. The QR opens bruma.lol/get?p=<tag> (site/get.html), which carries the
tag into Google Play's install referrer.

Stamps come from the app's own renderer (tools/lib/svg-render.mjs). Same rules as every public
piece: no counts (D-114), no price on print (it changes on 1 March), no dashes.
"""

import json
import pathlib
import re
import subprocess

import segno

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'marketing' / 'partners'
WORK = ROOT / 'tools' / 'out' / 'partner-cards'
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
ICON = (ROOT / 'app' / 'assets' / 'icon.png').as_uri()
STAMPS = ['levada-das-25-fontes', 'pico-do-areeiro', 'ponta-de-sao-lourenco']
EXAMPLES = {'exemplo'}  # sample partners: previews only, never sent to print

C = {'green': '#1f6f4a', 'ink': '#13202b', 'sand': '#f3ede2'}

STAMP_JS = """
import { readFileSync } from 'node:fs';
import { stampSvg } from './tools/lib/svg-render.mjs';
const by = new Map(JSON.parse(readFileSync('content/pois.json', 'utf8')).places.map((p) => [p.id, p]));
const ids = JSON.parse(process.argv[1]);
console.log(JSON.stringify(ids.map((id) => { const p = by.get(id); return stampSvg(p.id, p.name, p.category, true); })));
"""


def stamps():
    done = subprocess.run(['node', '--input-type=module', '-e', STAMP_JS, json.dumps(STAMPS)],
                          cwd=ROOT, capture_output=True, text=True, encoding='utf8', check=True)
    return json.loads(done.stdout)


def qr(url):
    return segno.make(url, error='m').svg_inline(scale=1, border=0, dark=C['ink'], omitsize=True)


LINES = [
    ('Cada estrada e levada que percorres fica desenhada no teu mapa.',
     'Every road and levada you travel is drawn on your map.',
     'Jede Straße und Levada, die du zurücklegst, erscheint auf deiner Karte.'),
    ('Um carimbo em cada lugar que vale a visita.',
     'A stamp at every place worth going to.',
     'Ein Stempel an jedem Ort, der den Besuch wert ist.'),
    ('Sem rede, continua a gravar.',
     'No signal? It keeps recording.',
     'Kein Netz? Die Aufnahme läuft weiter.'),
    ('Sem conta. A tua viagem nunca nos é enviada.',
     'No account. Your trip is never sent to us.',
     'Kein Konto. Deine Reise wird nie an uns gesendet.'),
]

CSS = """
@page { size: 111mm 154mm; margin: 0; }
* { box-sizing: border-box; margin: 0; }
html, body { background: #fff; font-family: Inter, system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.side { position: relative; width: 111mm; height: 154mm; overflow: hidden; break-after: page; }
/* Everything that matters stays 5 mm inside the trim, so 8 mm inside the page edge. */
.front { background: GREEN; color: #fff; }
.front .top { position: absolute; left: 8mm; right: 8mm; top: 9mm; display: flex; align-items: center; gap: 2.6mm; font: 800 6.2mm Inter, sans-serif; letter-spacing: -.15mm; }
.front .top img { width: 9mm; height: 9mm; border-radius: 2.2mm; }
.front h1 { position: absolute; left: 8mm; right: 8mm; top: 24mm; font: 800 8.6mm/1.04 Inter, sans-serif; letter-spacing: -.25mm; }
.front h1 em { font-style: normal; opacity: .72; }
.front .tr { position: absolute; left: 8mm; right: 8mm; top: 45mm; font: 600 3.3mm/1.4 Inter, sans-serif; opacity: .85; }
.front .stamps { position: absolute; left: 0; right: 0; top: 59mm; height: 34mm; }
.front .stamps svg { position: absolute; width: 30mm; height: 30mm; filter: drop-shadow(0 1.2mm 1.6mm rgba(0,0,0,.35)); }
.front .stamps svg:nth-child(1) { left: 14mm; top: 3mm; transform: rotate(-9deg); }
.front .stamps svg:nth-child(2) { left: 40.5mm; top: 0; z-index: 1; }
.front .stamps svg:nth-child(3) { left: 67mm; top: 3mm; transform: rotate(8deg); }
.front .panel { position: absolute; left: 8mm; right: 8mm; bottom: 8mm; height: 46mm; border-radius: 4mm; background: #fff; color: INK;
                display: flex; align-items: center; gap: 5mm; padding: 5mm; }
.front .qr { flex: none; width: 36mm; height: 36mm; }
.front .qr svg { width: 100%; height: 100%; display: block; }
.front .scan { font: 800 4.6mm/1.15 Inter, sans-serif; letter-spacing: -.1mm; }
.front .scan span { display: block; margin-top: 1mm; font: 600 3mm/1.35 Inter, sans-serif; opacity: .7; letter-spacing: 0; }
.front .free { margin-top: 3mm; font: 700 2.8mm/1.35 Inter, sans-serif; color: GREEN; }
.back { background: SAND; color: INK; }
.back .list { position: absolute; left: 10mm; right: 10mm; top: 11mm; }
.back .item { display: flex; gap: 3.2mm; margin-bottom: 5.4mm; }
.back .dot { flex: none; width: 2.4mm; height: 2.4mm; margin-top: 1.3mm; border-radius: 50%; background: GREEN; }
.back .pt { font: 800 3.9mm/1.25 Inter, sans-serif; letter-spacing: -.05mm; }
.back .en, .back .de { margin-top: .7mm; font: 600 2.9mm/1.35 Inter, sans-serif; opacity: .72; }
.back .foot { position: absolute; left: 10mm; right: 10mm; bottom: 10mm; display: flex; align-items: flex-end; justify-content: space-between; }
.back .brand { display: flex; align-items: center; gap: 2.4mm; font: 800 5.2mm Inter, sans-serif; }
.back .brand img { width: 8mm; height: 8mm; border-radius: 2mm; }
.back .links { text-align: right; font: 600 2.9mm/1.5 Inter, sans-serif; opacity: .8; }
.back .by { position: absolute; left: 10mm; right: 10mm; bottom: 25mm; font: 600 2.9mm/1.4 Inter, sans-serif; opacity: .8; }
.back .by b { display: block; font: 800 3.9mm Inter, sans-serif; }
""".replace('GREEN', C['green']).replace('INK', C['ink']).replace('SAND', C['sand'])


def card(tag, name, svgs):
    url = f'https://bruma.lol/get?p={tag}'
    front = f"""<div class="side front">
      <div class="top"><img src="{ICON}">Bruma</div>
      <h1>Quanto da Madeira <em>já viste mesmo?</em></h1>
      <div class="tr">How much of Madeira have you really seen?<br>Wie viel von Madeira hast du wirklich gesehen?</div>
      <div class="stamps">{''.join(svgs)}</div>
      <div class="panel"><div class="qr">{qr(url)}</div>
        <div><div class="scan">Aponta a câmara<span>Scan with your camera<br>Mit der Kamera scannen</span></div>
        <div class="free">Grátis no Google Play<br>Free on Google Play · Android</div></div></div>
    </div>"""
    items = ''.join(f'<div class="item"><div class="dot"></div><div><div class="pt">{pt}</div>'
                    f'<div class="en">{en}</div><div class="de">{de}</div></div></div>' for pt, en, de in LINES)
    by = f'<div class="by">Oferecido por · Courtesy of<b>{name}</b></div>' if name else ''
    back = f"""<div class="side back"><div class="list">{items}</div>{by}
      <div class="foot"><div class="brand"><img src="{ICON}">Bruma</div>
      <div class="links">bruma.lol<br>@bruma.madeira<br>Feito na Madeira</div></div></div>"""
    return front, back


def page(body):
    return ('<!doctype html><html lang="pt"><head><meta charset="utf-8">'
            '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap" rel="stylesheet">'
            f'<style>{CSS}</style></head><body>{body}</body></html>')


def chrome(*args):
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--virtual-time-budget=6000', *args],
                   check=True, capture_output=True)


if __name__ == '__main__':
    partners = json.loads((OUT / 'partners.json').read_text(encoding='utf8'))['partners']
    WORK.mkdir(parents=True, exist_ok=True)
    svgs = stamps()
    for p in partners:
        tag = p['tag']
        if not re.fullmatch(r'[a-z0-9-]{1,40}', tag):
            raise SystemExit(f'bad tag {tag!r}: lowercase letters, digits and hyphens only')
        front, back = card(tag, p['name'], svgs)
        visible = re.sub(r'<svg.*?</svg>', '', front + back, flags=re.S)
        if re.search('[\u2013\u2014]', visible):
            raise SystemExit(f'card {tag} has a dash character')
        both = WORK / f'card-{tag}.html'
        both.write_text(page(front + back), encoding='utf8')
        if tag not in EXAMPLES:
            chrome('--no-pdf-header-footer', f'--print-to-pdf={OUT / f"card-{tag}.pdf"}', both.as_uri())
        for side, html in (('front', front), ('back', back)):
            one = WORK / f'card-{tag}-{side}.html'
            one.write_text(page(html), encoding='utf8')
            # 111 x 154 mm at 96 px/in is 420 x 582 px; three times that for a sharp preview.
            chrome('--window-size=420,582', '--force-device-scale-factor=3',
                   f'--screenshot={OUT / f"card-{tag}-{side}.png"}', one.as_uri())
        print(f'card-{tag}: bruma.lol/get?p={tag}')
