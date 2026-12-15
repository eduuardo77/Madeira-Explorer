"""The video's satellite ground (T-367): Sentinel-2 cloudless 2016 by EOX, packed as PMTiles.

The lead chose the satellite look for the video (15 Dec 2026: "I prefer this old version",
the frame with satellite ground, tools/out/t367/satellite-try.jpg). The 2016 mosaic is
CC BY 4.0, so a commercial app may ship it with the credit; the 2018 and later mosaics are
non-commercial, so do not move this to a later year.

Credit: "Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains
modified Copernicus Sentinel data 2016)". The video names it short (the style's
`madeira:imagery`); the licences screen in full.

Tiles z7 to z13 (about 19 m a pixel at z13: the video's camera never comes closer than
map zoom 12) over Madeira, Porto Santo and the Desertas: 303 tiles, 2.5 MB. Downloaded
once into ../Madeira-fieldwork/satellite/tiles (outside the repo), then packed:

    python tiles/pipeline/build-satellite.py
    -> app/assets/map/madeira-satellite.pmtiles
"""

import io
import math
import os
import sqlite3
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = os.path.join(os.path.dirname(ROOT), 'Madeira-fieldwork', 'satellite', 'tiles')
MBTILES = os.path.join(ROOT, 'tiles', 'out', 'madeira-satellite.mbtiles')
OUT = os.path.join(ROOT, 'app', 'assets', 'map', 'madeira-satellite.pmtiles')
PMTILES = os.path.join(ROOT, 'tools', 'bin', 'pmtiles.exe')

URL = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'
# Madeira, Porto Santo, the Desertas: west, south, east, north.
BOXES = [(-17.30, 32.60, -16.62, 32.90), (-16.45, 32.98, -16.25, 33.12), (-16.60, 32.38, -16.45, 32.60)]
ZOOMS = range(7, 14)


def tile(lon, lat, z):
    n = 2 ** z
    r = math.radians(lat)
    return int((lon + 180) / 360 * n), int((1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * n)


def wanted():
    out = set()
    for z in ZOOMS:
        for w, s, e, n in BOXES:
            x0, y0 = tile(w, n, z)
            x1, y1 = tile(e, s, z)
            out.update((z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1))
    return sorted(out)


def main():
    tiles = wanted()
    for z, x, y in tiles:
        path = os.path.join(CACHE, str(z), str(x), f'{y}.jpg')
        if os.path.exists(path):
            continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        request = urllib.request.Request(URL.format(z=z, x=x, y=y), headers={'User-Agent': 'map-tile-fetch/1.0'})
        with urllib.request.urlopen(request, timeout=30) as response:
            data = response.read()
        with open(path, 'wb') as f:
            f.write(data)
        time.sleep(0.05)

    os.makedirs(os.path.dirname(MBTILES), exist_ok=True)
    if os.path.exists(MBTILES):
        os.remove(MBTILES)
    db = sqlite3.connect(MBTILES)
    db.execute('CREATE TABLE metadata (name TEXT, value TEXT)')
    db.execute('CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)')
    w = min(b[0] for b in BOXES); s = min(b[1] for b in BOXES); e = max(b[2] for b in BOXES); n = max(b[3] for b in BOXES)
    for name, value in [
        ('name', 'madeira-satellite'), ('format', 'jpg'), ('type', 'baselayer'),
        ('minzoom', str(min(ZOOMS))), ('maxzoom', str(max(ZOOMS))), ('bounds', f'{w},{s},{e},{n}'),
        ('attribution', 'Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)'),
    ]:
        db.execute('INSERT INTO metadata VALUES (?, ?)', (name, value))
    for z, x, y in tiles:
        with open(os.path.join(CACHE, str(z), str(x), f'{y}.jpg'), 'rb') as f:
            db.execute('INSERT INTO tiles VALUES (?, ?, ?, ?)', (z, x, (2 ** z - 1) - y, f.read()))
    # ⚠ Every tile inside the pack's bounds must exist. MapLibre asks for any tile in
    # the bounds; one missing comes back empty, and the P30's WebView never finishes
    # decoding an empty image, so the map never loaded (T-367, 15 Dec 2026). The gaps
    # between the islands are open sea, which the video paints over: one plain sea
    # tile, stored once however often it is used.
    from PIL import Image
    buffer = io.BytesIO()
    Image.new('RGB', (256, 256), (0x26, 0x87, 0xC2)).save(buffer, 'JPEG', quality=80)
    sea = buffer.getvalue()
    have = set(tiles)
    filled = 0
    for z in ZOOMS:
        x0, y0 = tile(w, n, z)
        x1, y1 = tile(e, s, z)
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                if (z, x, y) not in have:
                    db.execute('INSERT INTO tiles VALUES (?, ?, ?, ?)', (z, x, (2 ** z - 1) - y, sea))
                    filled += 1
    print(filled, 'sea tiles fill the gaps')
    db.commit()
    db.close()
    if os.path.exists(OUT):
        os.remove(OUT)
    subprocess.run([PMTILES, 'convert', MBTILES, OUT], check=True)
    print(len(tiles), 'tiles ->', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    sys.exit(main())
