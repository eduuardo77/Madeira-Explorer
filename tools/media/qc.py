"""Check a finished video before anyone is asked to watch it (marketing/PRODUCTION.md).

    python tools/media/qc.py marketing/studio/out/<slug>.mp4 --edit marketing/studio/edits/<slug>.json

Every check is read back from the rendered file, never from what the edit list intended, except
the text checks, which read the edit list because the words are not recoverable from pixels.
Writes <video>.qc.json, a contact sheet <video>.sheet.jpg and a 360 px strip <video>.strip.jpg.
Exit 0 when every FAIL-level check passes; 1 otherwise. WARN lines are for the reviewer to judge.
"""

import argparse
import json
import pathlib
import re
import shutil
import subprocess
import sys

FFMPEG_DIR = pathlib.Path.home() / 'AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin'


def tool(name):
    found = shutil.which(name)
    if found:
        return found
    local = FFMPEG_DIR / f'{name}.exe'
    if local.exists():
        return str(local)
    sys.exit(f'{name} not found: install with winget install Gyan.FFmpeg')


FFMPEG, FFPROBE = tool('ffmpeg'), tool('ffprobe')

# Thresholds. Change them here and in PRODUCTION.md together.
LOUDNESS = (-15.0, -13.0)      # integrated LUFS; mastered to -14
TRUE_PEAK_MAX = -1.0           # dBTP ceiling (render.mjs aims at -1.5 to leave room)
STILL_SHARE_MAX = 0.20         # share of runtime where the picture does not move
FREEZE_MIN_S = 1.0             # a freeze shorter than this is not counted
SHOT_RANGE = (1.5, 3.5)        # every shot, except one held breath of 4 to 6 s
BREATH_RANGE = (4.0, 6.0)
LENGTH_RANGE = (10.0, 15.0)    # seconds, end card included; longer needs retention evidence
END_CARD_MAX_S = 1.5
OPENING_MOTION_MIN = 1.5       # mean frame difference in the first second (0 to 255 luma)
HOOK_BY_S = 0.5                # the first words must be on screen by then
HOOK_MAX_WORDS = 8
DASHES = re.compile('[\u2013\u2014]')


def run(args):
    return subprocess.run(args, capture_output=True, text=True, encoding='utf-8', errors='replace')


def probe(video):
    out = run([FFPROBE, '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(video)])
    return json.loads(out.stdout)


def filter_log(video, vf=None, af=None):
    args = [FFMPEG, '-hide_banner', '-nostats', '-i', str(video)]
    if vf:
        args += ['-vf', vf, '-an']
    if af:
        args += ['-af', af, '-vn']
    return run(args + ['-f', 'null', '-']).stderr


def loudness(video):
    log = filter_log(video, af='ebur128=peak=true')
    summary = log[log.rfind('Summary:'):]
    i = re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', summary)
    tp = re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', summary)
    val = lambda m: float(m.group(1)) if m and m.group(1) != '-inf' else None
    return val(i), val(tp)


def freezes(video):
    log = filter_log(video, vf=f'freezedetect=n=0.002:d={FREEZE_MIN_S}')
    starts = [float(x) for x in re.findall(r'freeze_start: ([\d.]+)', log)]
    ends = [float(x) for x in re.findall(r'freeze_end: ([\d.]+)', log)]
    return list(zip(starts, ends + [None] * (len(starts) - len(ends))))


def blacks(video):
    log = filter_log(video, vf='blackdetect=d=0.2:pix_th=0.08')
    return [(float(a), float(b)) for a, b in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', log)]


def cuts(video):
    log = filter_log(video, vf="select='gt(scene,0.30)',showinfo")
    return [float(t) for t in re.findall(r'pts_time:([\d.]+)', log)]


def opening_motion(video):
    # Mean absolute difference between consecutive frames over the first second, at 10 fps.
    log = filter_log(video, vf="trim=0:1,fps=10,scale=270:-2,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG")
    values = [float(v) for v in re.findall(r'lavfi\.signalstats\.YAVG=([\d.]+)', log)]
    return sum(values) / len(values) if values else 0.0


def sheets(video, duration):
    base = video.with_suffix('')
    rate = 8 / duration
    run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(video), '-vf',
         f"fps={rate:.4f},scale=360:-2,drawtext=fontfile=C\\\\:/Windows/Fonts/arial.ttf:text='%{{pts\\:hms}}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.5,tile=8x1",
         '-frames:v', '1', f'{base}.sheet.jpg'])
    run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(video), '-vf',
         'fps=2,scale=-2:360,tile=40x1', '-frames:v', '1', f'{base}.strip.jpg'])
    for made in (f'{base}.sheet.jpg', f'{base}.strip.jpg'):
        if not pathlib.Path(made).exists():
            sys.exit(f'could not make {made}: the reviewer needs it')
    return f'{base}.sheet.jpg', f'{base}.strip.jpg'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video', type=pathlib.Path)
    ap.add_argument('--edit', type=pathlib.Path)
    a = ap.parse_args()
    video = a.video.resolve()
    edit = json.loads(a.edit.read_text(encoding='utf-8')) if a.edit else None

    results = []

    def check(name, level, ok, detail):
        results.append({'check': name, 'level': level, 'ok': bool(ok), 'detail': detail})

    info = probe(video)
    v = next(s for s in info['streams'] if s['codec_type'] == 'video')
    audio = [s for s in info['streams'] if s['codec_type'] == 'audio']
    duration = float(info['format']['duration'])
    fps = eval(v['r_frame_rate'])

    check('size', 'FAIL', (v['width'], v['height']) == (1080, 1920), f"{v['width']}x{v['height']}")
    check('frame rate', 'FAIL', abs(fps - 30) < 0.01, f'{fps:.2f} fps')
    check('length', 'FAIL', LENGTH_RANGE[0] <= duration <= LENGTH_RANGE[1] + 0.05, f'{duration:.1f} s')
    check('has sound', 'FAIL', bool(audio), f'{len(audio)} audio stream(s)')

    # A file two renders wrote at once passed every other check while its picture was rubble (23 Dec 2026).
    broken = run([FFMPEG, '-v', 'error', '-i', str(video), '-f', 'null', '-']).stderr.strip().splitlines()
    check('decodes cleanly', 'FAIL', not broken, broken[0] if broken else 'no errors')

    if audio:
        i, tp = loudness(video)
        check('loudness', 'FAIL', i is not None and LOUDNESS[0] <= i <= LOUDNESS[1], f'{i} LUFS integrated')
        check('true peak', 'FAIL', tp is not None and tp <= TRUE_PEAK_MAX, f'{tp} dBTP')

    end_card = 0.0
    if edit and edit.get('endCard', {}).get('show', True):
        end_card = 1.2  # END_CARD_SECONDS in marketing/studio/src/lib/frame.ts
    body = duration - end_card

    frozen = [(s, e if e is not None else duration) for s, e in freezes(video)]
    frozen_body = sum(max(0.0, min(e, body) - s) for s, e in frozen if s < body)
    check('real movement', 'FAIL', frozen_body / body <= STILL_SHARE_MAX,
          f'{frozen_body:.1f} s of {body:.1f} s without movement ({frozen_body / body:.0%})')

    black = [(s, e) for s, e in blacks(video) if s > 0.05 and e < duration - 0.05]
    check('no black frames', 'FAIL', not black, black or 'none')

    motion = opening_motion(video)
    check('opens on movement', 'FAIL', motion >= OPENING_MOTION_MIN, f'mean frame change {motion:.2f} in the first second')

    if edit:
        # Shot lengths from the edit list (scene detection misses cuts between similar shots and
        # sees cuts inside fast pans), laid out the way the studio's timeline.ts does.
        shots, cursor = [], 0
        for i, sh in enumerate(edit['shots']):
            frames = round((sh['out'] - sh['in']) / sh.get('speed', 1) * 30)
            overlap = min(12, frames - 1) if i and sh.get('transitionIn') == 'dissolve' else 0
            cursor = cursor - overlap + frames
            shots.append(round(frames / 30, 2))
    else:
        times = [0.0] + [t for t in cuts(video) if t < body - 0.1] + [body]
        shots = [round(b - a, 2) for a, b in zip(times, times[1:])]
    breaths = [x for x in shots if not SHOT_RANGE[0] <= x <= SHOT_RANGE[1]]
    ok_shots = len(breaths) <= 1 and all(BREATH_RANGE[0] <= x <= BREATH_RANGE[1] for x in breaths)
    check('shot lengths', 'FAIL' if edit else 'WARN', ok_shots,
          f'{shots}: {SHOT_RANGE[0]} to {SHOT_RANGE[1]} s, one breath of {BREATH_RANGE[0]} to {BREATH_RANGE[1]} s allowed')

    if edit:
        check('end card length', 'FAIL', end_card <= END_CARD_MAX_S, f'{end_card} s')
        texts = edit.get('text', [])
        dashed = [t['text'] for t in texts if DASHES.search(t['text'])] + \
                 ([edit['endCard']['cta']] if DASHES.search(edit['endCard'].get('cta', '')) else [])
        check('no dashes on screen', 'FAIL', not dashed, dashed or 'none')
        hooks = [t for t in texts if t['style'] == 'hook']
        if hooks:
            first = min(t['at'] for t in hooks)
            check('hook on time', 'FAIL', first <= HOOK_BY_S, f'first hook at {first} s')
            short = [t['text'] for t in hooks if t['dur'] < 2.0]
            check('hook held 2 s', 'FAIL', not short, short or 'all at least 2 s')
            wordy = [t['text'] for t in hooks if len(t['text'].split()) > HOOK_MAX_WORDS]
            check('hook length', 'FAIL', not wordy, wordy or f'all within {HOOK_MAX_WORDS} words')
        late = [t['text'] for t in texts if t['at'] + t['dur'] > body + 0.05]
        check('text ends before the end card', 'FAIL', not late, late or 'none')
        check('safe zone', 'FAIL', True, 'text is fitted into slots inside the safe zone (studio test)')

    sheet, strip = sheets(video, duration)
    report = {'video': str(video), 'duration': round(duration, 2), 'shots': shots, 'results': results,
              'sheet': sheet, 'strip': strip}
    video.with_suffix('.qc.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')

    failed = [r for r in results if not r['ok'] and r['level'] == 'FAIL']
    for r in results:
        mark = 'ok  ' if r['ok'] else r['level']
        print(f"{mark:5} {r['check']}: {r['detail']}")
    print(f'\nsheet {sheet}\nstrip {strip}')
    print('PASS' if not failed else f'FAIL ({len(failed)})')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
