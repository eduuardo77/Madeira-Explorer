"""The content scoreboard: what the numbers say, per post and per pattern.

  python tools/content-scoreboard.py              the report (patterns, best and worst, the target)
  python tools/content-scoreboard.py motion FILE  how much the first second moves (0 = a still)
  python tools/content-scoreboard.py review [MONDAY]  draft the weekly review of that week
                                                  (default: the last full week) into
                                                  marketing/metrics/reviews/<MONDAY>.md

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
        sv = num(r.get('saves', ''))
        r['saves_k'] = 1000 * sv / views if views and sv is not None else None
        sh = num(r['shares'])
        r['keep_k'] = 1000 * (sh + sv) / views if views and sh is not None and sv is not None else None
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


# ---------------------------------------------------------------- the weekly review
#
# The review is a draft: the numbers and the flags are computed here, the reading of them (what
# worked, why, what changes) is written by whoever runs the review, into the sections this leaves
# open. How the review is run: marketing/metrics/README.md, "The weekly review".

METRICS = ROOT / 'marketing' / 'metrics'
WEEKLY = METRICS / 'weekly.csv'
REVIEWS = METRICS / 'reviews'

# Each pillar is judged on its own job (marketing/STRATEGY.md section 4).
PILLAR_METRIC = {
    'discovery': ('held', 'held', True),
    'experience': ('follows_k', 'follows/1k', False),
    'useful': ('keep_k', '(shares+saves)/1k', False),
    'emotional': ('shares_k', 'shares/1k', False),
    'conversion': ('follows_k', 'follows/1k', False),
}
PILLAR_SHARE = {'discovery': .35, 'experience': .25, 'useful': .15, 'emotional': .15, 'conversion': .10}

FUNNEL = [
    ('ig_reach', 'Instagram reach'), ('ig_views', 'Instagram views'),
    ('ig_profile_visits', 'Instagram profile visits'), ('ig_link_clicks', 'Instagram link clicks'),
    ('story_link_taps', 'Story link sticker taps'), ('ig_follows', 'Instagram follows'),
    ('ig_followers', 'Instagram followers'), ('ig_following', 'Instagram following'),
    ('tt_views', 'TikTok views'), ('tt_profile_views', 'TikTok profile views'),
    ('tt_followers', 'TikTok followers'), ('site_visitors', 'bruma.lol visitors'),
    ('play_listing_visitors', 'Play listing visitors'), ('play_installs', 'Play installs'),
]


def monday(iso):
    from datetime import date, timedelta
    d = date.fromisoformat(iso)
    return (d - timedelta(days=d.weekday())).isoformat()


def last_full_week():
    from datetime import date, timedelta
    today = date.today()
    return (today - timedelta(days=today.weekday() + 7)).isoformat()


def cell(r, key):
    v = r.get(key)
    if v is None:
        return '-'
    if key == 'held':
        return f'{100 * v:.0f}%'
    if isinstance(v, float):
        return f'{v:.1f}'
    return str(v) if v != '' else '-'


def stop_flags(ps, med_held):
    """Rule 3: a pattern whose last three posts all held below the platform median."""
    flags = []
    for key in ('hook', 'opener', 'pillar', 'audience'):
        groups = {}
        for r in sorted(ps, key=lambda r: r['posted']):
            groups.setdefault(r.get(key) or '?', []).append(r)
        for k, rs in groups.items():
            last3 = [r['held'] for r in rs[-3:]]
            if len(last3) == 3 and all(h < med_held for h in last3):
                flags.append(f'{key}={k}: last three posts all below the median ({", ".join(f"{100 * h:.0f}%" for h in last3)})')
    return flags


def pattern_table(ps, key):
    groups = {}
    for r in ps:
        groups.setdefault(r.get(key) or '?', []).append(r)
    out = [f'| {key} | posts | median held | shares/1k | (shares+saves)/1k | follows/1k |',
           '| --- | --- | --- | --- | --- | --- |']
    for k, rs in sorted(groups.items(), key=lambda kv: -(med([r['held'] for r in kv[1]]) or 0)):
        mh = med([r['held'] for r in rs])
        vals = [med([r[m] for r in rs]) for m in ('shares_k', 'keep_k', 'follows_k')]
        out.append(f'| {k} | {len(rs)} | {fmt(mh, True).strip()} | '
                   + ' | '.join(fmt(v).strip() for v in vals) + ' |')
    return '\n'.join(out)


def funnel_table(week):
    if not WEEKLY.exists():
        return '_No `weekly.csv` yet._'
    rows = {r['week']: r for r in csv.DictReader(WEEKLY.open(encoding='utf-8'))}
    weeks = sorted(w for w in rows if w <= week)[-5:]
    if week not in rows:
        return f'_No row for {week} in `weekly.csv`: read the week first (README, step 1)._'
    head = '| | ' + ' | '.join(weeks) + ' | change on last week |'
    out = [head, '|' + ' --- |' * (len(weeks) + 2)]
    for key, label in FUNNEL:
        vals = [num(rows[w].get(key, '')) for w in weeks]
        if all(v is None for v in vals):
            continue
        cur, prev = vals[-1], (vals[-2] if len(vals) > 1 else None)
        if cur is not None and prev:
            ch = f'{100 * (cur - prev) / prev:+.0f}%'
        else:
            ch = '-'
        out.append(f'| {label} | ' + ' | '.join('-' if v is None else f'{v:,.0f}' for v in vals) + f' | {ch} |')
    r = rows[week]
    lv, inst = num(r.get('play_listing_visitors', '')), num(r.get('play_installs', ''))
    pv, lc = num(r.get('ig_profile_visits', '')), num(r.get('ig_link_clicks', ''))
    notes = []
    if pv and lc is not None:
        notes.append(f'Instagram profile visit to link click: {100 * lc / pv:.1f}%')
    if lv and inst is not None:
        notes.append(f'Play listing visitor to install: {100 * inst / lv:.0f}%')
    if r.get('notes'):
        notes.append(f'Notes on the reading: {r["notes"]}')
    return '\n'.join(out) + ('\n\n' + '\n'.join(f'- {n}' for n in notes) if notes else '')


def review(week=None):
    from datetime import date, timedelta
    week = monday(week) if week else last_full_week()
    sunday = (date.fromisoformat(week) + timedelta(days=6)).isoformat()
    rows = load()
    this = [r for r in rows if week <= r['posted'] <= sunday]
    before4 = (date.fromisoformat(week) - timedelta(days=28)).isoformat()
    L = [f'# Weekly review, week of {week} (to {sunday})', '',
         'Drafted by `python tools/content-scoreboard.py review`. The numbers are computed; every',
         'section marked *to write* is the reviewer\'s. Procedure: `README.md`, *The weekly review*.', '',
         '## 1. Did it move towards installs?', '', funnel_table(week), '',
         '*To write: one or two sentences. Did installs, link clicks or profile visits move, and',
         'what in the week could explain it? If nothing moved, say so.*', '',
         '## 2. Each post against its own job', '',
         'Each post is judged on its pillar\'s number (`../STRATEGY.md` section 4), against the',
         'median of every post on that platform so far. Posts read less than 48 hours after',
         'posting are marked *early*.', '']
    for platform in ('tiktok', 'instagram'):
        allp = [r for r in rows if r['platform'] == platform and r['held'] is not None]
        wk = [r for r in this if r['platform'] == platform]
        if not wk:
            L += [f'**{platform}:** no posts this week.', '']
            continue
        L += [f'**{platform}**', '',
              '| post | pillar | audience | lang | hook | views | held | its number | vs median |',
              '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
        for r in sorted(wk, key=lambda r: r['posted']):
            key, label, _ = PILLAR_METRIC.get(r.get('pillar', ''), ('held', 'held', True))
            m = med([x[key] for x in allp])
            v = r.get(key)
            if v is None or m is None:
                vs = 'no data'
            else:
                vs = 'above' if v > m else ('at' if v == m else 'below')
            early = ''
            if r.get('read_on') and r['read_on'] < (date.fromisoformat(r['posted']) + timedelta(days=2)).isoformat():
                early = ' (early)'
            L.append(f'| {r["id"]}{early} | {r.get("pillar") or "?"} | {r.get("audience") or "?"} | '
                     f'{r.get("lang") or "?"} | {r["hook"]} | {int(r["views_n"] or 0)} | {cell(r, "held")} | '
                     f'{label} {cell(r, key)} | {vs} |')
        L.append('')
    L += ['*To write: the best two and the worst two of the week, and **why**, in terms of the',
          'strategy: the footage, the hook source (`STRATEGY.md` section 3), the audience, the sound.',
          'Not "it did well": what in it did the work.*', '',
          '## 3. Patterns, everything so far', '']
    for platform in ('tiktok', 'instagram'):
        ps = [r for r in rows if r['platform'] == platform and r['held'] is not None]
        if not ps:
            continue
        mh = med([r['held'] for r in ps])
        L += [f'**{platform}**: {len(ps)} posts, median held {fmt(mh, True).strip()}', '']
        for key in ('opener', 'hook', 'pillar', 'audience'):
            L += [pattern_table(ps, key), '']
        recent = [r['held'] for r in ps if week <= r['posted'] <= sunday]
        prior = [r['held'] for r in ps if before4 <= r['posted'] < week]
        if recent and prior:
            n, b = med(recent), med(prior)
            L.append(f'Rule 4: this week\'s median held {fmt(n, True).strip()} against '
                     f'{fmt(b, True).strip()} over the four weeks before: **{"better" if n > b else "NOT better"}**.')
        else:
            L.append('Rule 4: not enough weeks yet to compare.')
        flags = stop_flags(ps, mh)
        L += ['', 'Rule 3 flags (stop candidates): ' + ('; '.join(flags) if flags else 'none') + '.', '']
    mix = {}
    for r in this:
        mix[r.get('pillar') or '?'] = mix.get(r.get('pillar') or '?', 0) + 1
    total = sum(mix.values())
    if total:
        L += ['**The pillar mix this week** against `STRATEGY.md` section 4:', '',
              '| pillar | posts | share | target |', '| --- | --- | --- | --- |']
        for p, t in PILLAR_SHARE.items():
            L.append(f'| {p} | {mix.get(p, 0)} | {100 * mix.get(p, 0) / total:.0f}% | {100 * t:.0f}% |')
        L.append('')
    L += ['## 4. The ledger', '',
          '*To write: every line of `learnings.md` this week\'s numbers touch, with its new status and',
          'the evidence in counts. Then update `learnings.md` itself, and `STRATEGY.md` for any line',
          'that became confirmed or refuted.*', '',
          '## 5. Next week', '',
          '*To write, at most three decisions, each tied to a ledger line:*', '',
          '1. **Repeat:** the pattern with the best record, and the next pieces it gets.',
          '2. **Stop:** anything flagged by rule 3 or refuted.',
          '3. **Test:** one change against the best pattern, labelled so next week can read it.', '',
          'The Sunday production run (`../trends/weekly.md`) reads this section before it picks a',
          'single piece.', '',
          '## 6. For the lead', '',
          '*To write: only what needs the lead (filming, a yes, a number only they can read). Empty',
          'is fine.*', '']
    REVIEWS.mkdir(exist_ok=True)
    out = REVIEWS / f'{week}.md'
    if out.exists():
        print(f'{out} exists; not overwritten. Printing the draft instead.\n')
        print('\n'.join(L))
        return
    out.write_text('\n'.join(L), encoding='utf-8')
    print(f'wrote {out}')


def days_before(iso, n):
    from datetime import date, timedelta
    return (date.fromisoformat(iso) - timedelta(days=n)).isoformat()


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'motion':
        for f in sys.argv[2:]:
            print(f'{motion(f):6.2f}  {f}')
    elif len(sys.argv) > 1 and sys.argv[1] == 'review':
        sys.stdout.reconfigure(encoding='utf-8')
        review(sys.argv[2] if len(sys.argv) > 2 else None)
    else:
        sys.stdout.reconfigure(encoding='utf-8')
        report()
