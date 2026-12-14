"""Footage intake: every clip becomes a clean mezzanine copy, a contact sheet and a catalogue entry.

    python tools/media/ingest.py              # new and changed clips only
    python tools/media/ingest.py --force      # redo everything (human fields are still kept)
    python tools/media/ingest.py --only iph-7514 --jobs 2

Sources: marketing/photos/*.MOV (the lead's iPhone, HEVC 10-bit HLG) and
marketing/footage/online/*.mp4 (stock, the 4k/ copy preferred). Writes, under marketing/media/:
clips/<id>.mp4 (SDR BT.709, H.264 CRF 16, AAC 48 kHz, no metadata, so no GPS),
sheets/<id>.jpg and catalog.json. The GPS position is read once, matched to the nearest place in
content/pois.json, and never written anywhere: the catalogue holds the place, not the point.

Needs ffmpeg 8+ full build (libplacebo, zscale), numpy and Pillow. See marketing/media/README.md.
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import datetime as dt
import hashlib
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import threading

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import catalog_lib as lib  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
PHOTOS = ROOT / 'marketing' / 'photos'
ONLINE = ROOT / 'marketing' / 'footage' / 'online'
SOURCES_MD = ROOT / 'marketing' / 'footage' / 'SOURCES.md'
MEDIA = ROOT / 'marketing' / 'media'
CLIPS = MEDIA / 'clips'
SHEETS = MEDIA / 'sheets'
CATALOG = MEDIA / 'catalog.json'
LUT = MEDIA / 'look' / 'bruma.cube'
POIS = ROOT / 'content' / 'pois.json'

WINGET_FFMPEG = pathlib.Path(os.environ.get('LOCALAPPDATA', '')) / (
    'Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin')

print_lock = threading.Lock()


def log(*args):
    with print_lock:
        print(*args, flush=True)


def tool(name: str) -> str:
    found = shutil.which(name)
    if found:
        return found
    candidate = WINGET_FFMPEG / f'{name}.exe'
    if candidate.exists():
        return str(candidate)
    raise SystemExit(f'{name} not found: install the ffmpeg full build (winget install Gyan.FFmpeg)')


FFMPEG, FFPROBE = tool('ffmpeg'), tool('ffprobe')


def rel(path: pathlib.Path) -> str:
    return path.resolve().relative_to(ROOT).as_posix()


def sha256(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 22), b''):
            h.update(block)
    return h.hexdigest()


# ----------------------------------------------------------------------------- sources

def find_sources() -> list[dict]:
    """[{path, kind, id, alternate}] for every clip, duplicates not yet removed."""
    out = []
    for p in sorted(PHOTOS.glob('*')):
        if p.suffix.lower() == '.mov':
            out.append({'path': p, 'kind': 'iphone', 'id': lib.iphone_id(p.name), 'listedAs': p.name})
    stock = sorted(p for p in ONLINE.glob('*.mp4'))
    ids = lib.stock_ids([p.name for p in stock])
    for p in stock:
        num, _ = lib.stock_parts(p.name)
        big = ONLINE / '4k' / f'{num}.mp4'
        use, alt = (big, p) if num and big.exists() else (p, None)
        out.append({'path': use, 'kind': 'stock', 'id': ids[p.name], 'listedAs': p.name, 'alternate': alt})
    return out


# ----------------------------------------------------------------------------- probe

def probe(path: pathlib.Path) -> dict:
    r = subprocess.run([FFPROBE, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(path)],
                       capture_output=True, text=True, encoding='utf-8', check=True)
    info = json.loads(r.stdout)
    video = next(s for s in info['streams'] if s['codec_type'] == 'video')
    audio = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
    tags = info['format'].get('tags', {})
    rotation = None
    for sd in video.get('side_data_list', []):
        if 'rotation' in sd:
            rotation = float(sd['rotation'])
    w, h = lib.upright_size(int(video['width']), int(video['height']), rotation)
    transfer = video.get('color_transfer', 'unknown')
    return {
        'duration': round(float(info['format']['duration']), 3),
        'rate': video.get('avg_frame_rate') or video.get('r_frame_rate'),
        'width': w, 'height': h, 'rotation': rotation,
        'codec': video.get('codec_name'), 'profile': video.get('profile'), 'pixFmt': video.get('pix_fmt'),
        'transfer': transfer, 'hdr': transfer in ('arib-std-b67', 'smpte2084'),
        'hasAudio': audio is not None,
        'createdAt': tags.get('com.apple.quicktime.creationdate') or tags.get('creation_time'),
        'gps': lib.parse_iso6709(tags.get('com.apple.quicktime.location.ISO6709')),
    }


# ----------------------------------------------------------------------------- encode

def video_filters(meta: dict, geo: dict, rate: str, tonemapper: str) -> str:
    w, h = geo['width'], geo['height']
    chain = []
    if meta['hdr'] and tonemapper == 'libplacebo':
        chain.append(f'libplacebo=w={w}:h={h}:colorspace=bt709:color_primaries=bt709:color_trc=bt709'
                     ':range=tv:tonemapping=bt.2390:format=yuv420p')
    elif meta['hdr']:
        # The chain prep-photos.py used, kept as the fallback when Vulkan is not there.
        chain.append('zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,'
                     f'zscale=t=bt709:m=bt709:r=tv,format=yuv420p,scale={w}:{h}:flags=lanczos')
    elif (w, h) != (meta['width'], meta['height']):
        chain.append(f'scale={w}:{h}:flags=lanczos')
    if LUT.exists():
        chain.append(f'lut3d=file={rel(LUT)}')  # relative: ffmpeg runs from ROOT, no drive colon to escape
    chain.append('format=yuv420p')
    if rate != meta['rate']:
        chain.append(f'fps={rate}')
    chain.append('setsar=1')
    return ','.join(chain)


def encode(src: dict, meta: dict, geo: dict, rate: str, target: pathlib.Path) -> str:
    """Writes the mezzanine; returns which tone mapper ran."""
    attempts = ['libplacebo', 'zscale'] if meta['hdr'] else ['none']
    tmp = target.with_suffix('.part.mp4')
    last_err = ''
    for tm in attempts:
        cmd = [FFMPEG, '-hide_banner', '-loglevel', 'error', '-y']
        if tm == 'libplacebo':
            cmd += ['-init_hw_device', 'vulkan=vk', '-filter_hw_device', 'vk']
        cmd += ['-i', str(src['path']), '-map', '0:v:0', '-map', '0:a:0?',
                '-vf', video_filters(meta, geo, rate, tm),
                '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '16',
                '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709',
                '-colorspace', 'bt709', '-color_range', 'tv',
                '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-map_metadata', '-1', '-map_chapters', '-1', '-fflags', '+bitexact',
                '-movflags', '+faststart', str(tmp)]
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
        if r.returncode == 0:
            assert_clean(tmp)
            tmp.replace(target)
            return {'libplacebo': 'libplacebo bt.2390', 'zscale': 'zscale mobius (fallback)',
                    'none': 'none (SDR source)'}[tm]
        last_err = r.stderr.strip()[-800:]
        log(f'  {src["id"]}: {tm} failed, {"trying the fallback" if tm == "libplacebo" else "giving up"}')
    raise RuntimeError(f'{src["id"]}: encode failed: {last_err}')


def assert_clean(path: pathlib.Path) -> None:
    """No location, make or model may survive into a mezzanine."""
    r = subprocess.run([FFPROBE, '-v', 'error', '-show_entries', 'format_tags:stream_tags', '-of', 'json', str(path)],
                       capture_output=True, text=True, encoding='utf-8', check=True)
    text = r.stdout.lower()
    for word in ('location', 'iso6709', 'com.apple', 'make', 'model'):
        if word in text:
            raise RuntimeError(f'{path.name}: metadata survived ({word})')


# ----------------------------------------------------------------------------- analysis

def phase_shift(a: np.ndarray, b: np.ndarray, window: np.ndarray) -> tuple[float, float]:
    """Translation of b relative to a by phase correlation, with a parabolic sub-pixel peak."""
    fa, fb = np.fft.fft2(a * window), np.fft.fft2(b * window)
    r = fb * np.conj(fa)
    r /= np.abs(r) + 1e-9
    c = np.fft.ifft2(r).real
    iy, ix = np.unravel_index(np.argmax(c), c.shape)
    h, w = c.shape

    def sub(cm, c0, cp):
        d = cm - 2 * c0 + cp
        return 0.0 if abs(d) < 1e-12 else 0.5 * (cm - cp) / d

    dx = ix + sub(c[iy, (ix - 1) % w], c[iy, ix], c[iy, (ix + 1) % w])
    dy = iy + sub(c[(iy - 1) % h, ix], c[iy, ix], c[(iy + 1) % h, ix])
    if dx > w / 2:
        dx -= w
    if dy > h / 2:
        dy -= h
    return float(dx), float(dy)


def analyse(mezz: pathlib.Path, geo: dict, rate: str, duration: float, has_audio: bool) -> dict:
    with tempfile.TemporaryDirectory(prefix='bruma-ingest-') as tmp:
        # Pass 1, 4 fps at 1080 on the short side: luma, frame difference (motion) and blur.
        short = 'scale=-2:1080' if geo['width'] > geo['height'] else 'scale=1080:-2'
        subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-i', str(mezz), '-an',
                        '-vf', f'fps=4,{short},signalstats,blurdetect,metadata=mode=print:file=p1.txt',
                        '-f', 'null', '-'], cwd=tmp, check=True)
        p1 = lib.parse_metadata_print(pathlib.Path(tmp, 'p1.txt').read_text())

        # Pass 2, every frame at 216 px on the short side: scene cuts and camera translation.
        aw, ah = lib.analysis_size(geo['width'], geo['height'])
        proc = subprocess.Popen([FFMPEG, '-hide_banner', '-loglevel', 'error', '-i', str(mezz), '-an',
                                 '-vf', f'scale={aw}:{ah}:flags=area,scdet=t=10,metadata=mode=print:file=p2.txt,'
                                        'format=gray', '-f', 'rawvideo', '-'],
                                cwd=tmp, stdout=subprocess.PIPE)
        window = np.outer(np.hanning(ah), np.hanning(aw))
        size, prev, shifts = aw * ah, None, []
        while True:
            buf = proc.stdout.read(size)
            if len(buf) < size:
                break
            frame = np.frombuffer(buf, np.uint8).reshape(ah, aw).astype(np.float32)
            frame -= frame.mean()
            if prev is not None:
                shifts.append(phase_shift(prev, frame, window))
            prev = frame
        proc.wait()
        p2 = lib.parse_metadata_print(pathlib.Path(tmp, 'p2.txt').read_text())

    fps = lib.parse_rate(rate)
    motion = lib.motion_stats(shifts, fps, scale=1080 / min(aw, ah))
    cuts = lib.shot_boundaries(p2)
    loud, low_share = (audio_stats(mezz) if has_audio else (None, None))
    blur = lib.mean([f.get('blur') for f in p1])
    return {
        'shots': cuts,
        'meanMotion': round(lib.mean([f.get('YDIF') for f in p1[1:]]) or 0.0, 2),
        'panSpeed': motion['panSpeed'],
        'shake': motion['shake'],
        'shakeBySecond': motion['shakeBySecond'],
        'steadyRanges': lib.steady_ranges(motion['shakeBySecond'], duration),
        'blur': round(blur, 2) if blur is not None else None,
        'meanLuma': round(lib.mean([f.get('YAVG') for f in p1]) or 0.0, 1),
        'lumaLow': round(lib.mean([f.get('YLOW') for f in p1]) or 0.0, 1),
        'lumaHigh': round(lib.mean([f.get('YHIGH') for f in p1]) or 0.0, 1),
        'loudnessLufs': loud,
        'lowFreqShare': low_share,
        'audio': lib.classify_audio(has_audio, loud, low_share),
    }


def audio_stats(mezz: pathlib.Path) -> tuple[float | None, float | None]:
    """Integrated loudness (EBU R128) and the share of energy below 250 Hz (wind sits there)."""
    r = subprocess.run([FFMPEG, '-hide_banner', '-nostats', '-i', str(mezz), '-vn', '-af', 'ebur128=framelog=quiet',
                        '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace')
    loud = None
    for line in r.stderr.splitlines():
        line = line.strip()
        if line.startswith('I:') and 'LUFS' in line:
            try:
                loud = float(line.split()[1])
            except ValueError:
                pass
    if loud is not None and loud < -70:
        loud = None  # ebur128 reports -70 for digital silence
    raw = subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-i', str(mezz), '-vn', '-ac', '1',
                          '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    samples = np.frombuffer(raw, np.float32)
    if samples.size < 16000:
        return loud, None
    n = 4096
    frames = samples[: samples.size // n * n].reshape(-1, n) * np.hanning(n)
    power = (np.abs(np.fft.rfft(frames, axis=1)) ** 2).sum(axis=0)
    freqs = np.fft.rfftfreq(n, 1 / 16000)
    total = power[freqs >= 20].sum()
    low = power[(freqs >= 20) & (freqs < 250)].sum()
    return loud, (round(float(low / total), 3) if total > 0 else None)


# ----------------------------------------------------------------------------- contact sheet

def contact_sheet(mezz: pathlib.Path, geo: dict, duration: float, target: pathlib.Path) -> None:
    portrait = geo['height'] > geo['width']
    cols, tile_w = (8, 200) if portrait else (4, 400)
    tile_h = lib.even(tile_w * geo['height'] / geo['width'])
    rows = 8 // cols
    sheet = Image.new('RGB', (cols * tile_w, rows * tile_h), 'black')
    try:
        font = ImageFont.truetype('arial.ttf', 13)
    except OSError:
        font = ImageFont.load_default()
    for i in range(8):
        t = (i + 0.5) * duration / 8
        png = subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', str(mezz),
                              '-frames:v', '1', '-vf', f'scale={tile_w}:{tile_h}:flags=area', '-f', 'image2pipe',
                              '-c:v', 'png', '-'], capture_output=True, check=True).stdout
        tile = Image.open(__import__('io').BytesIO(png)).convert('RGB')
        draw = ImageDraw.Draw(tile)
        label = f'{t:.1f}s'
        box = draw.textbbox((0, 0), label, font=font)
        draw.rectangle((3, tile_h - box[3] - 9, box[2] + 9, tile_h - 3), fill=(0, 0, 0))
        draw.text((6, tile_h - box[3] - 6), label, fill=(255, 255, 255), font=font)
        sheet.paste(tile, ((i % cols) * tile_w, (i // cols) * tile_h))
    tmp = target.with_suffix('.part.jpg')
    sheet.save(tmp, quality=85)  # a fresh Image: no EXIF
    tmp.replace(target)


# ----------------------------------------------------------------------------- one clip

def place_for(src: dict, meta: dict, places: list[dict], sources: dict[str, str]) -> dict | None:
    if meta['gps']:
        return lib.nearest_place(*meta['gps'], places)
    if src['kind'] == 'stock' and src['listedAs'] in sources:
        return lib.place_from_text(sources[src['listedAs']], places)
    return None


def process(src: dict, source_hash: str, old: dict | None, places, sources, force: bool,
            reanalyse: bool = False) -> dict:
    meta = probe(src['path'])
    geo = lib.plan_geometry(meta['width'], meta['height'])
    rate = lib.output_rate(meta['rate'])
    mezz, sheet = CLIPS / f'{src["id"]}.mp4', SHEETS / f'{src["id"]}.jpg'
    reuse = (not force and old and old.get('sourceHash') == source_hash and mezz.exists() and sheet.exists()
             and old.get('analysis') and old.get('lut') == (rel(LUT) if LUT.exists() else None))

    if reuse and reanalyse:
        tone_map, duration = old['toneMap'], old['durationS']
        log(f'{src["id"]}: re-analysing')
        analysis = analyse(mezz, geo, rate, duration, meta['hasAudio'])
        contact_sheet(mezz, geo, duration, sheet)
    elif reuse:
        tone_map, analysis, duration = old['toneMap'], old['analysis'], old['durationS']
        log(f'{src["id"]}: unchanged')
    else:
        log(f'{src["id"]}: encoding {src["path"].name} ({meta["width"]}x{meta["height"]}, {meta["transfer"]})')
        tone_map = encode(src, meta, geo, rate, mezz)
        duration = round(float(subprocess.run(
            [FFPROBE, '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mezz)],
            capture_output=True, text=True, check=True).stdout), 3)
        log(f'{src["id"]}: analysing')
        analysis = analyse(mezz, geo, rate, duration, meta['hasAudio'])
        contact_sheet(mezz, geo, duration, sheet)
        log(f'{src["id"]}: done ({tone_map})')

    fresh = {
        'id': src['id'],
        'kind': src['kind'],
        'source': rel(src['path']),
        'alternateSource': rel(src['alternate']) if src.get('alternate') else None,
        'sourceHash': source_hash,
        'mezzanine': rel(mezz),
        'sheet': rel(sheet),
        'durationS': duration,
        'fps': rate,
        'fpsValue': round(lib.parse_rate(rate), 3),
        'sourceFps': meta['rate'],
        'orientation': geo['orientation'],
        'width': geo['width'], 'height': geo['height'],
        'sourceWidth': meta['width'], 'sourceHeight': meta['height'],
        'sourceCodec': f'{meta["codec"]} {meta["profile"] or ""}'.strip(),
        'sourceTransfer': meta['transfer'],
        'toneMap': tone_map,
        'lut': rel(LUT) if LUT.exists() else None,
        'crop': geo['crop'],
        'hasAudio': meta['hasAudio'],
        'createdAt': meta['createdAt'],
        'place': place_for(src, meta, places, sources),
        'analysis': analysis,
    }
    return lib.merge_entry(fresh, old)


# ----------------------------------------------------------------------------- main

def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--force', action='store_true', help='re-encode and re-analyse every clip')
    ap.add_argument('--reanalyse', action='store_true', help='redo analysis and sheets, keep the mezzanines')
    ap.add_argument('--only', nargs='*', help='clip ids to process (others keep their entries)')
    ap.add_argument('--jobs', type=int, default=3, help='clips in parallel (each ffmpeg is multithreaded)')
    args = ap.parse_args()

    CLIPS.mkdir(parents=True, exist_ok=True)
    SHEETS.mkdir(parents=True, exist_ok=True)
    places = json.loads(POIS.read_text(encoding='utf-8'))['places']
    sources = lib.parse_sources_table(SOURCES_MD.read_text(encoding='utf-8')) if SOURCES_MD.exists() else {}
    old_catalog = json.loads(CATALOG.read_text(encoding='utf-8')) if CATALOG.exists() else {'clips': []}
    old_by_id = {c['id']: c for c in old_catalog.get('clips', [])}

    found = find_sources()
    with cf.ThreadPoolExecutor(max_workers=8) as pool:
        hashes = dict(zip([rel(s['path']) for s in found], pool.map(lambda s: sha256(s['path']), found)))
    keepers, dupes = lib.duplicate_groups(hashes)
    by_path = {rel(s['path']): s for s in found}
    todo = [by_path[p] for p in keepers]

    entries: dict[str, dict] = {}
    failures = []
    with cf.ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futures = {}
        for src in todo:
            old = old_by_id.get(src['id'])
            if args.only and src['id'] not in args.only:
                if old:
                    entries[src['id']] = old
                continue
            futures[pool.submit(process, src, hashes[rel(src['path'])], old, places, sources, args.force,
                                 args.reanalyse)] = src
        for fut in cf.as_completed(futures):
            src = futures[fut]
            try:
                entries[src['id']] = fut.result()
            except Exception as e:  # one bad clip must not lose the rest of the run
                failures.append(f'{src["id"]}: {e}')
                if src['id'] in old_by_id:
                    entries[src['id']] = old_by_id[src['id']]

    # A clip whose source disappeared keeps its entry, so nobody's rating or notes are lost.
    for cid, old in old_by_id.items():
        if cid not in entries:
            entries[cid] = {**old, 'missing': True}

    catalog = {
        'version': 1,
        'generated': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'tool': 'tools/media/ingest.py',
        'clips': sorted(entries.values(), key=lambda c: (c['kind'] != 'iphone', c['id'])),
        'duplicates': [{'source': d, 'duplicateOf': by_path[k]['id']} for d, k in sorted(dupes.items())],
    }
    tmp = CATALOG.with_suffix('.part.json')
    tmp.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    tmp.replace(CATALOG)
    log(f'catalogue: {len(entries)} clips, {len(dupes)} duplicates skipped -> {rel(CATALOG)}')
    if failures:
        log('FAILED:\n  ' + '\n  '.join(failures))
        raise SystemExit(1)


if __name__ == '__main__':
    main()
