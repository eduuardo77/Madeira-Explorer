"""Pure logic for tools/media/gemini_review.py: no network, no SDK, so it runs under unittest.

Prompts, the JSON schemas the model must answer in, parsing (including a malformed answer),
the both-orders agreement rule for compare, the key lookup and the human summary. The impure
half (upload, call, delete) lives in gemini_review.py.
"""

from __future__ import annotations

import json
import os
import pathlib
import re

KEY_ENV = 'GEMINI_API_KEY'
CATEGORIES = ('sound', 'motion', 'text', 'picture', 'idea')
SEVERITIES = ('fail', 'note')
TIE = 'tie / inconsistent'


class ParseError(ValueError):
    """The model's answer was not the JSON we asked for."""


# ----------------------------------------------------------------------------- key

def key_file(home: str | os.PathLike) -> pathlib.Path:
    return pathlib.Path(home) / '.bruma' / 'gemini.key'


def find_key(environ: dict, home: str | os.PathLike | None) -> str | None:
    """The environment variable wins; else the first line of ~/.bruma/gemini.key. None if neither."""
    value = (environ.get(KEY_ENV) or '').strip()
    if value:
        return value
    if home is None:
        return None
    path = key_file(home)
    try:
        text = path.read_text(encoding='utf-8-sig')
    except (FileNotFoundError, IsADirectoryError, PermissionError):
        return None
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    return lines[0] if lines else None


def no_key_message(home: str | os.PathLike | None) -> str:
    where = key_file(home) if home else '~/.bruma/gemini.key'
    return f'No Gemini key: set {KEY_ENV} or put the key on one line in {where}'


# ----------------------------------------------------------------------------- schemas

ISSUE_SCHEMA = {
    'type': 'object',
    'properties': {
        'time': {'type': 'number', 'description': 'Seconds from the start of the video.'},
        'category': {'type': 'string', 'enum': list(CATEGORIES)},
        'severity': {'type': 'string', 'enum': list(SEVERITIES)},
        'observation': {'type': 'string', 'description': 'What you see or hear, concretely.'},
    },
    'required': ['time', 'category', 'severity', 'observation'],
}

REVIEW_SCHEMA = {
    'type': 'object',
    'properties': {
        'first_second_sound_off': {'type': 'string'},
        'first_second_sound_on': {'type': 'string'},
        'sound_heard': {'type': 'string',
                        'description': 'Every sound you hear, in order, with times: ambience, effects, music, voice.'},
        'sound_by_shot': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {'start': {'type': 'number'}, 'end': {'type': 'number'},
                               'picture': {'type': 'string'}, 'heard': {'type': 'string'}},
                'required': ['start', 'end', 'picture', 'heard'],
            },
        },
        'would_send_to_friend': {'type': 'string', 'description': 'Yes or no, and why, in one sentence.'},
        'verdict': {'type': 'string', 'enum': ['PASS', 'FAIL']},
        'issues': {'type': 'array', 'items': ISSUE_SCHEMA},
        'top_fixes': {'type': 'array', 'items': {'type': 'string'}, 'minItems': 3, 'maxItems': 3},
    },
    'required': ['first_second_sound_off', 'first_second_sound_on', 'sound_heard',
                 'would_send_to_friend', 'verdict', 'issues', 'top_fixes'],
}

WINNER_ENUM = ['first', 'second', 'tie']

COMPARE_SCHEMA = {
    'type': 'object',
    'properties': {
        'watch_to_end': {'type': 'string', 'enum': WINNER_ENUM,
                         'description': 'Which video a stranger would watch to the end.'},
        'why': {'type': 'string'},
        'categories': {
            'type': 'array',
            'items': {
                'type': 'object',
                'properties': {
                    'category': {'type': 'string', 'enum': list(CATEGORIES)},
                    'winner': {'type': 'string', 'enum': WINNER_ENUM},
                    'why': {'type': 'string'},
                },
                'required': ['category', 'winner', 'why'],
            },
        },
    },
    'required': ['watch_to_end', 'why', 'categories'],
}


# ----------------------------------------------------------------------------- prompts

COLD = (
    'You are reviewing a short vertical video made to be posted on Instagram for Bruma, a travel '
    'app for Madeira that lights up the roads you have travelled. You did not make this video and '
    'you owe its maker nothing. Kindness is the failure here: a soft review lets weak work reach '
    'real viewers. Judge only what is on screen and what comes out of the speakers. Watch it AND '
    'listen to it: the audio track is part of what you are judging.'
)

REVIEW_ASKS = """Give timed observations (seconds from the start) on each of these:
1. The first second with the sound off: does it move, and does it say what this is?
2. The first second with the sound on: what do you hear, and does it pull you in?
3. Sound, shot by shot. You are the only reviewer who can hear this video, so listen closely and
   fill sound_by_shot: for every shot, its start and end in seconds and exactly what you hear
   (sea, wind, traffic, an engine, a jet, birds, a tap or click, music, a voice, silence).
   Then check, and report as sound issues with times:
   - Does each sound match its picture? Does the sea sound like sea, a plane like a plane? Is
     there a sound with nothing on screen to make it, or a picture that should sound and does not?
   - Stray voices: any speech, shouting, laughter or a cough in the background, in any language.
   - Music where none seems intended, or music that fights the words or the ambience.
   - Hiss, hum, wind rumble or handling noise on the microphone.
   - Clipping, distortion, pumping, or a level that jumps between shots.
   - An audio cut that jars: sound that stops dead, restarts, or changes at a cut with no fade.
   If the whole video is silent, say so plainly. Do not invent sounds you did not hear; when
   unsure, say "unsure" in the observation and make it a note.
4. Motion: judder, shaky handheld, a jarring cut, a cut that lands off the beat.
5. Text: can each line be read in the time it is on screen, at phone size? Quote any that cannot.
6. Words that say what the picture already shows. Quote them.
7. Anything that reads as AI-made or as an advert.
8. Would a stranger send this to a friend? Yes or no, and why.

Rules for the answer:
- Every issue has a time in seconds, a category (sound, motion, text, picture, idea), a severity
  (fail or note) and what you see or hear, concretely.
- Severity is fail for any sound problem you are sure of. Do not invent sounds you did not hear.
- The verdict is FAIL if any issue is a fail. PASS only if you would post it as it is.
- top_fixes: the three changes that matter most, most important first.
Answer only in the JSON schema given."""


def build_review_prompt(edit_text: str | None = None, script_text: str | None = None) -> str:
    parts = [COLD, '', REVIEW_ASKS]
    if edit_text:
        parts += ['', 'The edit list it was rendered from follows, ONLY so you can check timings and '
                  'the words on screen. Do not trust it over what you see and hear:',
                  '```json', edit_text.strip(), '```']
    if script_text:
        parts += ['', 'The script the words were meant to come from follows. If the words on screen '
                  'differ from it, that is a text fail:', '```markdown', script_text.strip(), '```']
    return '\n'.join(parts)


def build_compare_prompt() -> str:
    return '\n'.join([
        COLD.replace('a short vertical video', 'two short vertical videos'),
        '',
        'The first video attached is called "first", the second "second". They may be two cuts of '
        'the same idea. Position means nothing: do not prefer one for coming first or last.',
        'Which one would a stranger scrolling past watch to the end, and why? Then, for each '
        'category (sound, motion, text, picture, idea), say which is better and why, citing times '
        'and what you see or hear. Use tie only when you truly cannot separate them.',
        'Answer only in the JSON schema given.',
    ])


# ----------------------------------------------------------------------------- parsing

_FENCE = re.compile(r'^\s*```(?:json)?\s*(.*?)\s*```\s*$', re.S)


def _load_json(text: str | None) -> dict:
    if not text or not text.strip():
        raise ParseError('empty answer')
    m = _FENCE.match(text)
    body = m.group(1) if m else text
    try:
        data = json.loads(body)
    except json.JSONDecodeError as e:
        raise ParseError(f'not JSON: {e.msg} at {e.pos}') from None
    if not isinstance(data, dict):
        raise ParseError('JSON is not an object')
    return data


def parse_review(text: str | None) -> dict:
    """Validated, normalised review. The verdict is forced to FAIL when any issue is a fail."""
    data = _load_json(text)
    issues = []
    for i, raw in enumerate(data.get('issues') or []):
        if not isinstance(raw, dict):
            raise ParseError(f'issue {i} is not an object')
        try:
            t = float(raw['time'])
        except (KeyError, TypeError, ValueError):
            raise ParseError(f'issue {i} has no numeric time') from None
        cat = str(raw.get('category', '')).lower()
        sev = str(raw.get('severity', '')).lower()
        if cat not in CATEGORIES:
            raise ParseError(f'issue {i} has category {cat!r}')
        if sev not in SEVERITIES:
            raise ParseError(f'issue {i} has severity {sev!r}')
        issues.append({'time': round(t, 2), 'category': cat, 'severity': sev,
                       'observation': str(raw.get('observation', '')).strip()})
    issues.sort(key=lambda x: x['time'])
    said = str(data.get('verdict', '')).upper()
    if said not in ('PASS', 'FAIL'):
        raise ParseError(f'verdict {said!r}')
    forced = any(x['severity'] == 'fail' for x in issues)
    out = {k: data.get(k, '') for k in ('first_second_sound_off', 'first_second_sound_on',
                                        'sound_heard', 'would_send_to_friend')}
    out['sound_by_shot'] = [s for s in (data.get('sound_by_shot') or []) if isinstance(s, dict)]
    out['model_verdict'] = said
    out['verdict'] = 'FAIL' if (said == 'FAIL' or forced) else 'PASS'
    out['issues'] = issues
    out['top_fixes'] = [str(f) for f in (data.get('top_fixes') or [])][:3]
    return out


def parse_compare(text: str | None) -> dict:
    data = _load_json(text)
    w = str(data.get('watch_to_end', '')).lower()
    if w not in WINNER_ENUM:
        raise ParseError(f'watch_to_end {w!r}')
    cats = {}
    for c in data.get('categories') or []:
        if isinstance(c, dict) and c.get('category') in CATEGORIES:
            cw = str(c.get('winner', '')).lower()
            cats[c['category']] = {'winner': cw if cw in WINNER_ENUM else 'tie',
                                   'why': str(c.get('why', ''))}
    return {'watch_to_end': w, 'why': str(data.get('why', '')), 'categories': cats}


# ----------------------------------------------------------------------------- both orders

def _name(position: str, order: tuple[str, str]) -> str:
    """'first' or 'second' in a run whose order was (name, name) -> the name, or 'tie'."""
    if position == 'first':
        return order[0]
    if position == 'second':
        return order[1]
    return 'tie'


def agree(run_ab: dict, run_ba: dict, a: str = 'A', b: str = 'B') -> dict:
    """Combine a run with A first and a run with B first. A winner only when both name it."""
    def settle(pos_ab: str, pos_ba: str) -> str:
        x, y = _name(pos_ab, (a, b)), _name(pos_ba, (b, a))
        return x if x == y and x != 'tie' else TIE

    cats = {}
    for c in CATEGORIES:
        p = run_ab['categories'].get(c, {}).get('winner', 'tie')
        q = run_ba['categories'].get(c, {}).get('winner', 'tie')
        cats[c] = settle(p, q)
    return {'winner': settle(run_ab['watch_to_end'], run_ba['watch_to_end']), 'categories': cats}


# ----------------------------------------------------------------------------- output

def summary_review(result: dict) -> list[str]:
    fails = [x for x in result['issues'] if x['severity'] == 'fail']
    lines = [f"VERDICT: {result['verdict']} ({len(fails)} fail, "
             f"{len(result['issues']) - len(fails)} note)",
             f"Heard: {result.get('sound_heard', '')}"]
    for s in result.get('sound_by_shot', []):
        lines.append(f"  {s.get('start', 0):5.1f}-{s.get('end', 0):4.1f}s {s.get('picture', '')}: "
                     f"{s.get('heard', '')}")
    lines.append('Issues:')
    for x in result['issues']:
        lines.append(f"  {x['time']:5.1f}s {x['severity']:4} {x['category']:7} {x['observation']}")
    lines.append('Fixes:')
    lines += [f'  {i}. {f}' for i, f in enumerate(result['top_fixes'], 1)]
    return lines


def summary_compare(combined: dict) -> list[str]:
    lines = [f"Watch to the end: {combined['winner']}"]
    lines += [f'  {c:7} {w}' for c, w in combined['categories'].items()]
    return lines


def output_path(video: str | os.PathLike, suffix: str = '.gemini.json') -> pathlib.Path:
    p = pathlib.Path(video)
    return p.with_name(p.stem + suffix)
