"""Pure logic for tools/media/ingest.py: no ffmpeg, no files, so it runs under unittest.

Everything here takes plain values and returns plain values. The impure half (probing,
encoding, writing the catalogue) lives in ingest.py, the same split the app uses.
"""

from __future__ import annotations

import math
import re
import unicodedata

MATCH_LIMIT_KM = 1.5
HUMAN_FIELDS = ('rating', 'tags', 'notes', 'usableRanges')


# ----------------------------------------------------------------------------- places

def parse_iso6709(text: str | None) -> tuple[float, float] | None:
    """'+32.6725-016.9045+479.587/' -> (32.6725, -16.9045). None when absent or malformed."""
    if not text:
        return None
    m = re.match(r'^([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)', text.strip())
    if not m:
        return None
    lat, lon = float(m.group(1)), float(m.group(2))
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    return lat, lon


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def nearest_place(lat: float, lon: float, places: list[dict], limit_km: float = MATCH_LIMIT_KM) -> dict | None:
    """Nearest place by any of its geofence centres. None past limit_km."""
    best = None
    for place in places:
        for fence in place.get('geofences', []):
            d = haversine_km(lat, lon, fence['lat'], fence['lon'])
            if best is None or d < best[0]:
                best = (d, place)
    if best is None or best[0] > limit_km:
        return None
    return {'id': best[1]['id'], 'name': best[1]['name'], 'distanceKm': round(best[0], 3), 'source': 'gps'}


def fold(text: str) -> str:
    """Lower case, accents off, anything not a letter or digit becomes one space."""
    text = unicodedata.normalize('NFKD', text)
    text = ''.join(c for c in text if not unicodedata.combining(c)).lower()
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', text).split())


def place_from_text(text: str, places: list[dict]) -> dict | None:
    """The place whose name appears in a free-text description. Longest name wins, then the earliest."""
    hay = ' ' + fold(text) + ' '
    best = None
    for place in places:
        name = fold(place['name'])
        at = hay.find(' ' + name + ' ')
        if at < 0:
            continue
        key = (-len(name), at)
        if best is None or key < best[0]:
            best = (key, place)
    if best is None:
        return None
    return {'id': best[1]['id'], 'name': best[1]['name'], 'distanceKm': None, 'source': 'SOURCES.md'}


def parse_sources_table(markdown: str) -> dict[str, str]:
    """footage/SOURCES.md rows: file name -> the Place column."""
    rows = {}
    for line in markdown.splitlines():
        m = re.match(r'^\|\s*`([^`]+)`\s*\|\s*([^|]+?)\s*\|', line)
        if m:
            rows[m.group(1)] = m.group(2)
    return rows


# ----------------------------------------------------------------------------- naming

def iphone_id(filename: str) -> str:
    """'IMG_7514.MOV' -> 'iph-7514'."""
    stem = filename.rsplit('.', 1)[0]
    m = re.match(r'^IMG_(\d+)$', stem, re.I)
    return 'iph-' + (m.group(1) if m else fold(stem).replace(' ', '-'))


def stock_parts(filename: str) -> tuple[str, str]:
    """'pexels-30100487-garajau-vertical.mp4' -> ('30100487', 'garajau')."""
    stem = filename.rsplit('.', 1)[0]
    m = re.match(r'^(?:pexels|pixabay)-(\d+)-(.+)$', stem)
    if not m:
        return '', fold(stem).replace(' ', '-')
    slug = re.sub(r'-vertical$', '', m.group(2))
    return m.group(1), slug


def stock_ids(filenames: list[str]) -> dict[str, str]:
    """Stable ids: 'stk-<slug>', and the last four digits of the stock id when two share a slug."""
    parts = {f: stock_parts(f) for f in filenames}
    counts: dict[str, int] = {}
    for _, slug in parts.values():
        counts[slug] = counts.get(slug, 0) + 1
    out = {}
    for f, (num, slug) in parts.items():
        out[f] = f'stk-{slug}' + (f'-{num[-4:]}' if counts[slug] > 1 and num else '')
    return out


def duplicate_groups(hashes: dict[str, str]) -> tuple[list[str], dict[str, str]]:
    """Paths by content hash: (keepers, {duplicate: keeper}). The shortest name is kept
    ('IMG_7514.MOV' over 'IMG_7514 2.MOV')."""
    by_hash: dict[str, list[str]] = {}
    for path, h in hashes.items():
        by_hash.setdefault(h, []).append(path)
    keep, dupes = [], {}
    for paths in by_hash.values():
        paths.sort(key=lambda p: (len(p), p))
        keep.append(paths[0])
        for p in paths[1:]:
            dupes[p] = paths[0]
    return sorted(keep), dupes


# ----------------------------------------------------------------------------- geometry

def parse_rate(rate: str) -> float:
    if '/' in rate:
        n, d = rate.split('/')
        return float(n) / float(d) if float(d) else 0.0
    return float(rate)


def output_rate(source_rate: str) -> str:
    """24 and 25 fps sources keep their rate (a 30 fps conversion judders); everything else is 30."""
    r = parse_rate(source_rate)
    if abs(r - 23.976) < 0.01 or abs(r - 24) < 0.01 or abs(r - 25) < 0.01:
        return source_rate
    return '30'


def upright_size(width: int, height: int, rotation: float | None) -> tuple[int, int]:
    if rotation is not None and round(abs(rotation)) % 180 == 90:
        return height, width
    return width, height


def even(x: float) -> int:
    return max(2, int(round(x / 2)) * 2)


def plan_geometry(width: int, height: int) -> dict:
    """Upright source size -> mezzanine size, orientation and the room left for a 9:16 crop.

    Portrait becomes 1080 wide (1080x1920 for a 9:16 source). Landscape is kept whole at up to
    2160 tall so the editor chooses the crop later; cropHeadroomPx says how far a 1080x1920 window
    can travel across it once the frame is scaled to 1920 tall, and cropScale above 1 means that
    crop is enlarged from the source.
    """
    if height > width:
        out_w, out_h = 1080, even(1080 * height / width)
        return {'orientation': 'portrait', 'width': out_w, 'height': out_h, 'crop': None}
    out_h = min(height, 2160)
    out_w = even(width * out_h / height)
    at1920 = width * 1920 / height
    return {
        'orientation': 'landscape' if width > height else 'square',
        'width': out_w, 'height': out_h,
        'crop': {
            'widthAt1920': int(round(at1920)),
            'cropHeadroomPx': int(round(at1920 - 1080)),
            'cropScale': round(1920 / height, 3),
        },
    }


def analysis_size(width: int, height: int, short: int = 216) -> tuple[int, int]:
    """A small frame for motion analysis: short side `short`, even dimensions."""
    if width <= height:
        return short, even(short * height / width)
    return even(short * width / height), short


# ----------------------------------------------------------------------------- analysis

def parse_metadata_print(text: str) -> list[dict]:
    """ffmpeg `metadata=mode=print` output -> [{'t': seconds, key: float, ...}, ...]."""
    frames: list[dict] = []
    for line in text.splitlines():
        line = line.strip()
        if line.startswith('frame:'):
            m = re.search(r'pts_time:([-\d.eE+]+)', line)
            frames.append({'t': float(m.group(1)) if m else 0.0})
        elif '=' in line and frames:
            k, v = line.split('=', 1)
            try:
                frames[-1][k.rsplit('.', 1)[-1]] = float(v)
            except ValueError:
                pass
    return frames


def shot_boundaries(frames: list[dict], threshold: float = 10.0, min_gap: float = 0.5) -> list[float]:
    """Times where scdet's score passes the threshold; cuts closer than min_gap are merged."""
    cuts: list[float] = []
    for f in frames:
        if f.get('score', 0) >= threshold and f['t'] > 0:
            if not cuts or f['t'] - cuts[-1] >= min_gap:
                cuts.append(round(f['t'], 2))
    return cuts


def mean(values: list[float]) -> float | None:
    values = [v for v in values if v is not None]
    return sum(values) / len(values) if values else None


def moving_average(values: list[float], window: int) -> list[float]:
    """Centred moving average. Near the ends the window shrinks but stays symmetric, so a
    steady pan (a straight line) passes through unchanged instead of reading as shake."""
    n, half = len(values), max(0, window // 2)
    prefix = [0.0]
    for v in values:
        prefix.append(prefix[-1] + v)
    out = []
    for i in range(n):
        k = min(half, i, n - 1 - i)
        a, b = i - k, i + k + 1
        out.append((prefix[b] - prefix[a]) / (b - a))
    return out


def motion_stats(shifts: list[tuple[float, float]], fps: float, scale: float) -> dict:
    """Frame-to-frame translations (analysis px) -> pan speed and shake in px at the 1080 reference.

    The camera path is the running sum of the shifts. Its one-second moving average is the
    intended move (a pan, a drone drift); what is left over is shake, reported as an RMS.
    shakeBySecond holds the same RMS for each second, for finding steady stretches.
    """
    if not shifts or fps <= 0:
        return {'panSpeed': None, 'shake': None, 'shakeBySecond': []}
    xs, ys, x, y = [], [], 0.0, 0.0
    for dx, dy in shifts:
        x += dx
        y += dy
        xs.append(x)
        ys.append(y)
    w = max(3, int(round(fps)))
    sx, sy = moving_average(xs, w), moving_average(ys, w)
    resid = [math.hypot(a - b, c - d) * scale for a, b, c, d in zip(xs, sx, ys, sy)]
    speeds = [math.hypot(sx[i] - sx[i - 1], sy[i] - sy[i - 1]) * scale * fps for i in range(1, len(sx))]
    per_second = []
    step = max(1, int(round(fps)))
    for i in range(0, len(resid), step):
        chunk = resid[i:i + step]
        per_second.append(round(math.sqrt(sum(r * r for r in chunk) / len(chunk)), 2))
    speeds.sort()
    return {
        'panSpeed': round(speeds[len(speeds) // 2], 1) if speeds else 0.0,
        'shake': round(math.sqrt(sum(r * r for r in resid) / len(resid)), 2),
        'shakeBySecond': per_second,
    }


def steady_ranges(shake_by_second: list[float], duration: float, limit: float = 6.0,
                  min_len: float = 1.5) -> list[list[float]]:
    """[[in, out], ...] seconds where every second's shake RMS stays under limit."""
    out, start = [], None
    for i, s in enumerate(shake_by_second + [math.inf]):
        if s < limit and start is None:
            start = i
        elif s >= limit and start is not None:
            a, b = float(start), min(float(i), duration)
            if b - a >= min_len:
                out.append([round(a, 2), round(b, 2)])
            start = None
    return out


def classify_audio(has_audio: bool, loudness_lufs: float | None, low_share: float | None) -> str:
    """'none' (no track), 'silent', 'wind' (three quarters of the energy below 250 Hz) or 'ambient'."""
    if not has_audio:
        return 'none'
    if loudness_lufs is None or loudness_lufs < -50:
        return 'silent'
    if low_share is not None and low_share > 0.75:
        return 'wind'
    return 'ambient'


# ----------------------------------------------------------------------------- catalogue

def merge_entry(fresh: dict, old: dict | None) -> dict:
    """The fresh machine fields, with whatever humans and agents wrote kept from the old entry."""
    entry = dict(fresh)
    for field, empty in (('rating', None), ('tags', []), ('notes', ''), ('usableRanges', [])):
        entry[field] = old.get(field, empty) if old else empty
    return entry
