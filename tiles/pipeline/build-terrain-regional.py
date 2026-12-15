"""T-367 - the terrain pack rebuilt from the regional government's 5 m model, at z12.

    python tiles/pipeline/build-terrain-regional.py [base.pmtiles]

Output: tiles/out/madeira-terrain.pmtiles  (gitignored - copy to app/assets/map/)

WHY
---
The shipped pack (build-terrain.py) is NASA SRTM, about 30 m, and stops at
z11 (about 64 m a point at Madeira's latitude). Raised 1.8 times under the
trip video, its smeared cliffs made the coast road loop, and the ravines read
as soft folds. The Regiao Autonoma da Madeira publishes a 5 m terrain model
of both islands (2018). Rendered at Seixal on the P30 at 64, 32, 16 and 5 m
(tools/out/t367/terrain-levels-seixal.jpg), 32 m carried most of the gain;
the lead chose 32 m (15 Dec 2026). So: z0-12, z12 being about 32 m a point.

SOURCES
-------
- Base, everywhere the regional model is not (sea, Desertas, its edges): the
  shipped SRTM pack, read tile by tile (no network). Its z12 is z11 resampled.
- Over it: Modelo Digital do Terreno da Ilha da Madeira 2018 and of Porto
  Santo 2018, 5 m, EPSG:5016, from geoservices.madeira.gov.pt (WCS), kept
  OUTSIDE the repository in ../Madeira-fieldwork/dem/ (about 104 MB):
    madeira-5m-2018-0..3.tif, portosanto-5m-2018.tif
  Each output pixel is the mean of the model over the pixel; a pixel the model
  does not fully cover (the coast) keeps its share of SRTM, blended by cover.
  ⚠ Licence not stated by the publisher (Fees and access constraints NONE);
  asked of DROTe. Field builds only until it is answered.
"""

import io
import json
import math
import sqlite3
import struct
import subprocess
import sys
import zlib
import gzip
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEM_DIR = ROOT.parent / "Madeira-fieldwork" / "dem"
SOURCES = sorted(DEM_DIR.glob("madeira-5m-2018-*.tif")) + [DEM_DIR / "portosanto-5m-2018.tif"]
BASE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "app" / "assets" / "map" / "madeira-terrain.pmtiles"
OUT_DIR = ROOT / "tiles" / "out"
MBTILES = OUT_DIR / "madeira-terrain.mbtiles"
PMTILES = OUT_DIR / "madeira-terrain.pmtiles"
PMTILES_CLI = ROOT / "tools" / "bin" / "pmtiles.exe"

WEST, SOUTH, EAST, NORTH = -17.32, 32.40, -16.20, 33.20  # as build-terrain.py (D-021)
MAX_ZOOM = 12
FINE_ZOOM = 14  # the model is resampled onto this mercator grid first (about 8 m), then averaged down
ATTRIBUTION = "Elevation: DROTe, Regiao Autonoma da Madeira (MDT 2018); Terrain Tiles (Mapzen/AWS), NASA SRTM"


# ---------------------------------------------------------------- GeoTIFF (as served: tiled, Deflate, big-endian float32)

def read_geotiff(path: Path):
    b = path.read_bytes()
    e = ">" if b[:2] == b"MM" else "<"
    off = struct.unpack(e + "I", b[4:8])[0]
    n = struct.unpack(e + "H", b[off:off + 2])[0]
    tags = {}
    for i in range(n):
        entry = b[off + 2 + 12 * i: off + 14 + 12 * i]
        tag, typ, cnt = struct.unpack(e + "HHI", entry[:8])
        size = {1: 1, 2: 1, 3: 2, 4: 4, 12: 8}.get(typ, 4)
        raw = entry[8:8 + cnt * size] if cnt * size <= 4 else b[struct.unpack(e + "I", entry[8:12])[0]:][:cnt * size]
        fmt = {3: "H", 4: "I", 12: "d"}.get(typ)
        if fmt:
            tags[tag] = struct.unpack(e + fmt * cnt, raw)
    w, h = tags[256][0], tags[257][0]
    tw, th = tags[322][0], tags[323][0]
    across = -(-w // tw)
    grid = np.full((-(-h // th) * th, across * tw), np.nan, np.float32)
    for k, (o, c) in enumerate(zip(tags[324], tags[325])):
        data = b[o:o + c]
        if tags.get(259, (1,))[0] in (8, 32946):
            data = zlib.decompress(data)
        tile = np.frombuffer(data, dtype=e + "f4").reshape(th, tw)
        r, col = divmod(k, across)
        grid[r * th:(r + 1) * th, col * tw:(col + 1) * tw] = tile
    grid = grid[:h, :w]
    grid[~(grid >= 0)] = np.nan  # nodata (-32768) and the odd negative cell at the shore
    t = tags[34264]  # ModelTransformation: x = t0*col + t3, y = t5*row + t7 (pixel corner)
    return grid, (t[3], t[0], t[7], t[5])


# ---------------------------------------------------------------- PTRA08 / UTM 28N (EPSG:5016), GRS80

def utm28(lat, lon):
    a = 6378137.0
    f = 1 / 298.257222101
    e2 = f * (2 - f)
    k0 = 0.9996
    ep2 = e2 / (1 - e2)
    phi = np.radians(lat)
    lam = np.radians(lon) - math.radians(-15.0)
    sin = np.sin(phi)
    N = a / np.sqrt(1 - e2 * sin ** 2)
    T = np.tan(phi) ** 2
    C = ep2 * np.cos(phi) ** 2
    A = np.cos(phi) * lam
    M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * phi
             - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * np.sin(2 * phi)
             + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * np.sin(4 * phi)
             - (35 * e2 ** 3 / 3072) * np.sin(6 * phi))
    x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120) + 500000
    y = k0 * (M + N * np.tan(phi) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24
                                     + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720))
    return x, y


# ---------------------------------------------------------------- mercator

def world_px(lon, lat, z):
    n = 256 * 2 ** z
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n


def px_lonlat(x, y, z):
    n = 256 * 2 ** z
    return x / n * 360 - 180, np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * y / n))))


def fine_grid(grid, transform):
    """The model resampled (bilinear, NaN where any corner is missing) onto the FINE_ZOOM mercator grid it covers."""
    x0, dx, y0, dy = transform
    h, w = grid.shape
    # the model's corners in lon/lat, by inverting coarsely: search the mercator box from a generous lon/lat box
    lon_w, lon_e, lat_s, lat_n = -17.4, -16.1, 32.3, 33.3
    px_w, py_n = world_px(lon_w, lat_n, FINE_ZOOM)
    px_e, py_s = world_px(lon_e, lat_s, FINE_ZOOM)
    xs = np.arange(int(px_w), int(px_e) + 1) + 0.5
    ys = np.arange(int(py_n), int(py_s) + 1) + 0.5
    # keep only the columns and rows whose centre line falls in the model's extent
    lon_c, _ = px_lonlat(xs, np.full_like(xs, ys[len(ys) // 2]), FINE_ZOOM)
    _, lat_c = px_lonlat(np.full_like(ys, xs[len(xs) // 2]), ys, FINE_ZOOM)
    ex, _ = utm28(np.full_like(lon_c, 32.8), lon_c)
    _, ny = utm28(lat_c, np.full_like(lat_c, -16.9))
    pad = 2000
    keep_x = (ex > x0 - pad) & (ex < x0 + dx * w + pad)
    keep_y = (ny < y0 + pad) & (ny > y0 + dy * h - pad)
    xs, ys = xs[keep_x], ys[keep_y]
    out = np.full((len(ys), len(xs)), np.nan, np.float32)
    for r0 in range(0, len(ys), 512):  # in bands, to keep memory flat
        yy = ys[r0:r0 + 512]
        lon, lat = px_lonlat(xs[None, :], yy[:, None], FINE_ZOOM)
        ex, ny = utm28(lat, lon)
        c = (ex - x0) / dx - 0.5
        r = (ny - y0) / dy - 0.5
        c0 = np.floor(c).astype(np.int64)
        r0_ = np.floor(r).astype(np.int64)
        inside = (c0 >= 0) & (r0_ >= 0) & (c0 < w - 1) & (r0_ < h - 1)
        c0 = np.clip(c0, 0, w - 2)
        r0_ = np.clip(r0_, 0, h - 2)
        fc = (c - c0).astype(np.float32)
        fr = (r - r0_).astype(np.float32)
        v = (grid[r0_, c0] * (1 - fc) * (1 - fr) + grid[r0_, c0 + 1] * fc * (1 - fr)
             + grid[r0_ + 1, c0] * (1 - fc) * fr + grid[r0_ + 1, c0 + 1] * fc * fr)
        out[r0:r0 + 512] = np.where(inside, v, np.nan)
    return int(xs[0] - 0.5), int(ys[0] - 0.5), out


# ---------------------------------------------------------------- PMTiles v3 (the base pack), read only

def read_varint(b, i):
    shift = result = 0
    while True:
        byte = b[i]
        i += 1
        result |= (byte & 0x7F) << shift
        if byte < 0x80:
            return result, i
        shift += 7


def pm_directory(raw):
    b = gzip.decompress(raw)
    n, i = read_varint(b, 0)
    ids, runs, lens, offs = [], [], [], []
    last = 0
    for _ in range(n):
        d, i = read_varint(b, i)
        last += d
        ids.append(last)
    for _ in range(n):
        v, i = read_varint(b, i)
        runs.append(v)
    for _ in range(n):
        v, i = read_varint(b, i)
        lens.append(v)
    for k in range(n):
        v, i = read_varint(b, i)
        offs.append(offs[k - 1] + lens[k - 1] if v == 0 and k > 0 else v - 1)
    return list(zip(ids, runs, lens, offs))


def zxy_to_id(z, x, y):
    acc = sum(4 ** k for k in range(z))
    n = 2 ** z
    d = 0
    s = n // 2
    rx = ry = 0
    xx, yy = x, y
    while s > 0:
        rx = 1 if (xx & s) > 0 else 0
        ry = 1 if (yy & s) > 0 else 0
        d += s * s * ((3 * rx) ^ ry)
        if ry == 0:
            if rx == 1:
                xx = s - 1 - xx
                yy = s - 1 - yy
            xx, yy = yy, xx
        s //= 2
    return acc + d


class PMTiles:
    def __init__(self, path: Path):
        self.b = path.read_bytes()
        h = self.b[:127]
        assert h[:7] == b"PMTiles" and h[7] == 3
        q = struct.unpack("<QQQQQQQQ", h[8:72])
        self.root = (q[0], q[1])
        self.leaf = q[4]
        self.data = q[6]
        assert h[97] == 2, "directories expected gzip"
        self.min_zoom, self.max_zoom = h[100], h[101]

    def tile(self, z, x, y):
        tid = zxy_to_id(z, x, y)
        off, length = self.root
        for _ in range(4):
            entries = pm_directory(self.b[off:off + length])
            lo, hi = 0, len(entries) - 1
            found = None
            while lo <= hi:
                mid = (lo + hi) // 2
                if entries[mid][0] <= tid:
                    found = entries[mid]
                    lo = mid + 1
                else:
                    hi = mid - 1
            if found is None:
                return None
            fid, run, ln, o = found
            if run == 0:
                off, length = self.leaf + o, ln
                continue
            if tid < fid + run:
                return self.b[self.data + o:self.data + o + ln]
            return None
        return None


# ---------------------------------------------------------------- terrarium

def decode(png):
    a = np.asarray(Image.open(io.BytesIO(png)).convert("RGB")).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def encode(h):
    v = np.clip(h + 32768, 0, 65535.996)
    r = np.floor(v / 256)
    g = np.floor(v - r * 256)
    b = np.floor((v - np.floor(v)) * 256)
    img = Image.fromarray(np.stack([r, g, b], -1).astype(np.uint8), "RGB")
    out = io.BytesIO()
    img.save(out, "PNG", optimize=True)
    return out.getvalue()


def upsample(parent, qx, qy):
    """The quarter (qx, qy) of a parent tile's heights, bilinear, as 256 px."""
    i = (np.arange(256) + 0.5) / 2 - 0.5 + qx * 128
    j = (np.arange(256) + 0.5) / 2 - 0.5 + qy * 128
    i0 = np.clip(np.floor(i).astype(int), 0, 254)
    j0 = np.clip(np.floor(j).astype(int), 0, 254)
    fi = np.clip(i - i0, 0, 1)[None, :]
    fj = np.clip(j - j0, 0, 1)[:, None]
    p = parent
    return ((p[j0][:, i0] * (1 - fi) + p[j0][:, i0 + 1] * fi) * (1 - fj)
            + (p[j0 + 1][:, i0] * (1 - fi) + p[j0 + 1][:, i0 + 1] * fi) * fj)


def main() -> None:
    missing = [p for p in SOURCES if not p.exists()]
    if missing:
        sys.exit(f"missing model files: {missing}")
    base = PMTiles(BASE)
    print(f"base {BASE.name}: z{base.min_zoom}-{base.max_zoom}")

    # The Madeira pieces share their rows and follow one another: joined, so no seam between them.
    pieces = [read_geotiff(p) for p in SOURCES if p.name.startswith("madeira-")]
    for (g, t), (g2, t2) in zip(pieces, pieces[1:]):
        assert abs(t[0] + t[1] * g.shape[1] - t2[0]) < 0.01 and t[2] == t2[2] and g.shape[0] == g2.shape[0], "pieces do not join"
    islands = [(np.hstack([g for g, _ in pieces]), pieces[0][1]), read_geotiff(DEM_DIR / "portosanto-5m-2018.tif")]
    del pieces

    # For each island, the model's sum and cover at every zoom, in world pixels, summed down from FINE_ZOOM.
    pyramids = []
    for grid, t in islands:
        fx, fy, f = fine_grid(grid, t)
        print(f"island {grid.shape[1]}x{grid.shape[0]} -> {f.shape[1]}x{f.shape[0]} at z{FINE_ZOOM}")
        ok = ~np.isnan(f)
        levels = {FINE_ZOOM: (fx, fy, np.where(ok, f, 0).astype(np.float64), ok.astype(np.float64))}
        for z in range(FINE_ZOOM - 1, -1, -1):
            ox, oy, s, c = levels[z + 1]
            px, py = ox % 2, oy % 2  # pad to an even origin and size
            h, w = s.shape
            ph, pw = (py + h + 1) // 2 * 2, (px + w + 1) // 2 * 2
            s2 = np.zeros((ph, pw)); c2 = np.zeros((ph, pw))
            s2[py:py + h, px:px + w] = s; c2[py:py + h, px:px + w] = c
            levels[z] = ((ox - px) // 2, (oy - py) // 2, s2.reshape(ph // 2, 2, pw // 2, 2).sum(axis=(1, 3)), c2.reshape(ph // 2, 2, pw // 2, 2).sum(axis=(1, 3)))
        pyramids.append(levels)
    del islands

    def model_mean(z, x, y):
        """Mean height and cover (0..1) of the model over each pixel of tile z/x/y."""
        gx, gy = x * 256, y * 256
        s = np.zeros((256, 256)); c = np.zeros((256, 256))
        for levels in pyramids:
            ox, oy, ls, lc = levels[z]
            ax0, ay0 = max(gx, ox), max(gy, oy)
            ax1, ay1 = min(gx + 256, ox + ls.shape[1]), min(gy + 256, oy + ls.shape[0])
            if ax0 >= ax1 or ay0 >= ay1:
                continue
            s[ay0 - gy:ay1 - gy, ax0 - gx:ax1 - gx] += ls[ay0 - oy:ay1 - oy, ax0 - ox:ax1 - ox]
            c[ay0 - gy:ay1 - gy, ax0 - gx:ax1 - gx] += lc[ay0 - oy:ay1 - oy, ax0 - ox:ax1 - ox]
        if not c.any():
            return None, None
        mean = np.divide(s, c, out=np.zeros_like(s), where=c > 0)
        return mean, np.minimum(1, c / 4 ** (FINE_ZOOM - z))

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if MBTILES.exists():
        MBTILES.unlink()
    db = sqlite3.connect(MBTILES)
    db.executescript(
        "CREATE TABLE metadata (name TEXT, value TEXT);"
        "CREATE TABLE tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB);"
        "CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row);"
    )
    db.executemany("INSERT INTO metadata VALUES (?, ?);", [
        ("name", "madeira-terrain"), ("format", "png"),
        ("description", "Terrarium elevation tiles: the regional 5 m model over SRTM"),
        ("minzoom", "0"), ("maxzoom", str(MAX_ZOOM)),
        ("bounds", f"{WEST},{SOUTH},{EAST},{NORTH}"), ("attribution", ATTRIBUTION),
    ])
    total = 0
    total_bytes = 0
    for z in range(0, MAX_ZOOM + 1):
        x0, y0 = (int(v // 256) for v in world_px(WEST, NORTH, z))
        x1, y1 = (int(v // 256) for v in world_px(EAST, SOUTH, z))
        changed = 0
        for x in range(x0, x1 + 1):
            for y in range(y0, y1 + 1):
                if z <= base.max_zoom:
                    png = base.tile(z, x, y)
                    h = decode(png) if png else np.zeros((256, 256), np.float32)
                else:
                    s = 2 ** (z - base.max_zoom)
                    png = base.tile(base.max_zoom, x // s, y // s)
                    p = decode(png) if png else np.zeros((256, 256), np.float32)
                    h = p
                    for _ in range(z - base.max_zoom):  # one level at a time (s is 2 at z12)
                        h = upsample(h, x % 2, y % 2)
                mean, cover = model_mean(z, x, y)
                if mean is not None:
                    h = h * (1 - cover) + mean * cover
                    png = encode(h)
                    changed += 1
                elif png is None or z > base.max_zoom:
                    png = encode(h)
                db.execute("INSERT INTO tiles VALUES (?, ?, ?, ?);", (z, x, (2 ** z - 1) - y, png))
                total += 1
                total_bytes += len(png)
        db.commit()
        print(f"z{z:>2}: {total} tiles, {total_bytes / 1e6:.1f} MB ({changed} from the model)")
    db.close()
    if PMTILES.exists():
        PMTILES.unlink()
    subprocess.run([str(PMTILES_CLI), "convert", str(MBTILES), str(PMTILES)], check=True)
    MBTILES.unlink()
    print(f"\n{PMTILES.name}: {PMTILES.stat().st_size / 1e6:.1f} MB, {total} tiles")


if __name__ == "__main__":
    sys.exit(main())
