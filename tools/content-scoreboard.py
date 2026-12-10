"""The content scoreboard: what the numbers say, per post and per pattern.

  python tools/content-scoreboard.py              the report (patterns, best and worst, the target)
  python tools/content-scoreboard.py motion FILE  how much the first second moves (0 = a still)

Reads marketing/metrics/posts.csv, one row per post per platform, the newest reading of each.
Rows are copied by hand (or by a session) from TikTok Studio and Meta Business Suite; nothing
here opens either. How the loop uses it: marketing/metrics/README.md.

Why these measures and not views: views follow from how long people stay, and staying is the
one thing a post controls. *held* is average watch time over length; *shares* and *follows* are
per 1,000 views so a post with more reach is not counted as better for that alone.
"""
import csv
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV = ROOT / 'marketing' / 'metrics' / 'posts.csv'


def motion(path):
    """Mean change between frames in the first second, 0 to 255 on a 90 x 160 grey image.

    A still with a slow zoom scores low, real footage high. Calibrated on files with a known
    opener (marketing/metrics/README.md), not on a theory.
    """
    import subprocess
    import imageio_ffmpeg
    import numpy as np
    raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-i', str(path), '-t', '1',
                          '-vf', 'scale=90:160', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'],
                         stdin=subprocess.DEVNULL, capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.uint8).astype(float)
    frames = a[: len(a) // 14400 * 14400].reshape(-1, 160, 90)
    if len(frames) < 2:
        return 0.0
    return float(np.mean([np.abs(b - a).mean() for a, b in zip(frames, frames[1:])]))


def num(v):
    try:
        return float(str(v).replace(',', ''))
    except ValueError:
        return None


def load():
    rows = list(csv.DictReader(CSV.open(encoding='utf-8')))
    for r in rows:
        length, avg, views = num(r['length_s']), num(r['avg_watch_s']), num(r['views'])
        r['held'] = avg / length if avg and length else None
        r['shares_k'] = 1000 * num(r['shares']) / views if views and num(r['shares']) is not None else None
        r['follows_k'] = 1000 * num(r['follows']) / views if views and num(r['follows']) is not None else None
        r['views_n'] = views
    return rows


def med(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else None


def fmt(x, pct=False):
    if x is None:
        return '  -  '
    return f'{100 * x:4.0f}%' if pct else f'{x:5.1f}'


def report():
    rows = load()
    for platform in ('tiktok', 'instagram'):
        ps = [r for r in rows if r['platform'] == platform and r['held'] is not None]
        if not ps:
            continue
        ps.sort(key=lambda r: r['posted'])
        print(f'\n== {platform}: {len(ps)} posts with watch time ==')
        print(f'{"post":32} {"posted":10} {"views":>6} {"held":>5} {"sh/1k":>5} {"fo/1k":>5}  opener/hook')
        for r in sorted(ps, key=lambda r: -r['held']):
            print(f'{r["id"][:32]:32} {r["posted"]:10} {int(r["views_n"] or 0):6} {fmt(r["held"], True)} '
                  f'{fmt(r["shares_k"])} {fmt(r["follows_k"])}  {r["opener"]}/{r["hook"]}')
        print('\n  by pattern (median held, posts):')
        for key in ('opener', 'hook'):
            groups = {}
            for r in ps:
                groups.setdefault(r[key], []).append(r['held'])
            line = ', '.join(f'{k} {fmt(med(v), True).strip()} ({len(v)})'
                             for k, v in sorted(groups.items(), key=lambda kv: -med(kv[1])))
            print(f'    {key}: {line}')
        # The ratchet: the last 7 days against everything before them.
        last = ps[-1]['posted']
        cut = (lambda d: d)(last)
        recent = [r for r in ps if r['posted'] > days_before(cut, 7)]
        before = [r for r in ps if r['posted'] <= days_before(cut, 7)]
        if before:
            b, n = med([r['held'] for r in before]), med([r['held'] for r in recent])
            verdict = 'better' if n > b else 'NOT better'
            print(f'\n  target: last 7 days median held {fmt(n, True).strip()} against {fmt(b, True).strip()} before: {verdict}')


def days_before(iso, n):
    from datetime import date, timedelta
    return (date.fromisoformat(iso) - timedelta(days=n)).isoformat()


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'motion':
        for f in sys.argv[2:]:
            print(f'{motion(f):6.2f}  {f}')
    else:
        sys.stdout.reconfigure(encoding='utf-8')
        report()
