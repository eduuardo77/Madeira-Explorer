"""A second critic for Bruma's videos: Google Gemini watches AND hears a finished render.

The qc-reviewer agent (Claude) sees still frames only. This one uploads the mp4 with its audio,
so it can judge the sound bed, cuts against sound, and motion.

    python tools/media/gemini_review.py review <video> [--edit <edit.json>] [--script <script.md>]
    python tools/media/gemini_review.py compare <a.mp4> <b.mp4>
    add --dry-run to print the prompts and the request without a key or a network call
    add --model <name> to change the model (default below)

Writes <video stem>.gemini.json next to the video (compare: <a stem>.vs.<b stem>.gemini.json).
Exit 0 PASS, 1 FAIL, 2 no key, 3 the call or the answer failed.

Key: GEMINI_API_KEY, else the first line of %USERPROFILE%\\.bruma\\gemini.key (outside the repo).
The key is never printed, logged or written.

What was verified, 14 Dec 2026, from Google's own docs (ai.google.dev now redirects to
aistudio.google.com/docs):
- SDK: google-genai 3.9.0 from PyPI. `genai.Client(api_key=...)`, `client.files.upload`,
  poll `client.files.get` until `state.name == "ACTIVE"`, `client.files.delete(name=...)`.
  https://aistudio.google.com/docs/video-understanding
- Video with audio: audio is processed by default with the frames (1 Kbps mono), 1 frame/s by
  default, about 300 tokens per second at default resolution. Files API limit 2 GB on the free
  tier. The docs' examples now use the Interactions API (`client.interactions.create`); this
  script uses `client.models.generate_content`, which the same SDK still carries, with
  `response_mime_type="application/json"` and `response_json_schema`. Same page.
- Models: https://aistudio.google.com/docs/models . Free of charge on the free tier, per
  https://aistudio.google.com/docs/pricing : gemini-4-hydrogen, gemini-3.8-flash, gemini-3.6-flash,
  gemini-3.5-flash-lite and others; not free: gemini-4-carbon, gemini-4-neon, gemini-omni-1.2-flash
  (a video generator). gemini-2.5-flash is retired and routes to gemini-3.5-flash-lite.
  The account's key lists gemini-3.8-flash but not gemini-4-hydrogen, so the default is
  gemini-3.8-flash: stable, free tier, listed for this key. That it takes video with sound was
  confirmed by a real call on our own render, not by the models page, which does not list its
  inputs.
- Free tier limits: https://aistudio.google.com/docs/rate-limits gives no numbers for these
  models; it says to read them in AI Studio. Limits are per project, requests per day reset at
  midnight Pacific. Not verified: the RPM and RPD for gemini-3.8-flash.
- EEA terms: https://aistudio.google.com/docs/terms . On unpaid use Google may use prompts and
  answers to improve its products and human reviewers may read them, BUT for users in the EEA,
  Switzerland and the UK the paid-service data terms apply to all services including the free
  quota. Users must be 18 or over; do not send sensitive or personal information to unpaid
  services. So: only our own renders, never footage with identifiable strangers' private data.
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import gemini_lib as lib  # noqa: E402

DEFAULT_MODEL = 'gemini-3.8-flash'
ACTIVE_TIMEOUT_S = 300
RETRY_WAITS_S = (15, 45, 90)


def read_opt(path: str | None) -> str | None:
    return pathlib.Path(path).read_text(encoding='utf-8-sig') if path else None


def request_shape(model: str, prompt: str, videos: list[str], schema: dict) -> dict:
    return {
        'model': model,
        'contents': [*({'file': v, 'mime_type': 'video/mp4', 'upload': 'Files API, wait ACTIVE'}
                       for v in videos), {'text': f'<prompt, {len(prompt)} chars>'}],
        'config': {'response_mime_type': 'application/json',
                   'response_json_schema': f'<{len(json.dumps(schema))} chars>'},
        'after': 'files.delete for every upload',
    }


# ----------------------------------------------------------------------------- network

def upload(client, path: str):
    f = client.files.upload(file=path, config={'mime_type': 'video/mp4'})
    start = time.monotonic()
    while not f.state or f.state.name != 'ACTIVE':
        if f.state and f.state.name == 'FAILED':
            raise RuntimeError(f'Google could not process {path}')
        if time.monotonic() - start > ACTIVE_TIMEOUT_S:
            raise RuntimeError(f'{path} not ACTIVE after {ACTIVE_TIMEOUT_S} s')
        time.sleep(3)
        f = client.files.get(name=f.name)
    return f


def ask(client, model: str, files: list, prompt: str, schema: dict) -> str:
    from google.genai import types
    contents = []
    for i, f in enumerate(files):
        if len(files) > 1:
            contents.append(types.Part.from_text(text='first video:' if i == 0 else 'second video:'))
        contents.append(types.Part.from_uri(file_uri=f.uri, mime_type=f.mime_type))
    contents.append(types.Part.from_text(text=prompt))
    from google.genai import errors
    config = types.GenerateContentConfig(response_mime_type='application/json',
                                         response_json_schema=schema)
    for wait in (*RETRY_WAITS_S, None):
        try:
            resp = client.models.generate_content(model=model, contents=contents, config=config)
            return resp.text or ''
        except errors.APIError as e:
            # 503 "high demand" and 429 rate limit are worth waiting for; anything else is not.
            if wait is None or getattr(e, 'code', None) not in (429, 503):
                raise
            print(f'Gemini busy ({e.code}), retrying in {wait} s', file=sys.stderr)
            time.sleep(wait)


def with_uploads(paths: list[str], fn):
    """Upload each path, run fn(client, files), delete every upload whatever happens."""
    from google import genai
    key = lib.find_key(os.environ, os.environ.get('USERPROFILE') or pathlib.Path.home())
    client = genai.Client(api_key=key)
    files = []
    try:
        for p in paths:
            files.append(upload(client, p))
        return fn(client, files)
    finally:
        for f in files:
            try:
                client.files.delete(name=f.name)
            except Exception as e:  # noqa: BLE001  a failed delete expires on its own in 48 h
                print(f'warning: could not delete {f.name}: {type(e).__name__}', file=sys.stderr)


# ----------------------------------------------------------------------------- modes

def run_review(args) -> int:
    prompt = lib.build_review_prompt(read_opt(args.edit), read_opt(args.script))
    if args.dry_run:
        print(prompt)
        print(json.dumps(request_shape(args.model, prompt, [args.video], lib.REVIEW_SCHEMA), indent=2))
        return 0
    raw = with_uploads([args.video], lambda c, fs: ask(c, args.model, fs, prompt, lib.REVIEW_SCHEMA))
    out = lib.output_path(args.video)
    try:
        result = lib.parse_review(raw)
    except lib.ParseError as e:
        out.write_text(json.dumps({'model': args.model, 'error': str(e), 'raw': raw}, indent=2,
                                  ensure_ascii=False), encoding='utf-8')
        print(f'Gemini answer unusable ({e}); raw answer kept in {out}', file=sys.stderr)
        return 3
    result = {'model': args.model, 'video': str(args.video), **result}
    out.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
    print('\n'.join(lib.summary_review(result)))
    print(f'Wrote {out}')
    return 1 if result['verdict'] == 'FAIL' else 0


def run_compare(args) -> int:
    prompt = lib.build_compare_prompt()
    if args.dry_run:
        print(prompt)
        for order in ([args.a, args.b], [args.b, args.a]):
            print(json.dumps(request_shape(args.model, prompt, order, lib.COMPARE_SCHEMA), indent=2))
        return 0

    def both(client, files):
        fa, fb = files
        return (ask(client, args.model, [fa, fb], prompt, lib.COMPARE_SCHEMA),
                ask(client, args.model, [fb, fa], prompt, lib.COMPARE_SCHEMA))

    raw_ab, raw_ba = with_uploads([args.a, args.b], both)
    out = lib.output_path(args.a, f'.vs.{pathlib.Path(args.b).stem}.gemini.json')
    try:
        ab, ba = lib.parse_compare(raw_ab), lib.parse_compare(raw_ba)
    except lib.ParseError as e:
        out.write_text(json.dumps({'error': str(e), 'raw': [raw_ab, raw_ba]}, indent=2,
                                  ensure_ascii=False), encoding='utf-8')
        print(f'Gemini answer unusable ({e}); raw answers kept in {out}', file=sys.stderr)
        return 3
    a, b = pathlib.Path(args.a).name, pathlib.Path(args.b).name
    combined = lib.agree(ab, ba, a, b)
    result = {'model': args.model, 'a': str(args.a), 'b': str(args.b), **combined,
              'runs': {'a_first': ab, 'b_first': ba}}
    out.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
    print('\n'.join(lib.summary_compare(combined)))
    print(f'  why ({a} first): {ab["why"]}')
    print(f'  why ({b} first): {ba["why"]}')
    print(f'Wrote {out}')
    return 0


def main(argv=None) -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    ap.add_argument('--model', default=DEFAULT_MODEL)
    ap.add_argument('--dry-run', action='store_true')
    sub = ap.add_subparsers(dest='mode', required=True)
    r = sub.add_parser('review')
    r.add_argument('video')
    r.add_argument('--edit')
    r.add_argument('--script')
    c = sub.add_parser('compare')
    c.add_argument('a')
    c.add_argument('b')
    for p in (r, c):  # accept the flags after the mode too
        p.add_argument('--model', default=argparse.SUPPRESS)
        p.add_argument('--dry-run', action='store_true', default=argparse.SUPPRESS)
    args = ap.parse_args(argv)

    for v in ([args.video] if args.mode == 'review' else [args.a, args.b]):
        if not pathlib.Path(v).is_file():
            print(f'No such video: {v}', file=sys.stderr)
            return 3
    if not args.dry_run:
        home = os.environ.get('USERPROFILE') or pathlib.Path.home()
        if not lib.find_key(os.environ, home):
            print(lib.no_key_message(home))
            return 2
    try:
        return run_review(args) if args.mode == 'review' else run_compare(args)
    except Exception as e:  # noqa: BLE001  never let a traceback carry request details
        print(f'Gemini call failed: {type(e).__name__}: {str(e)[:300]}', file=sys.stderr)
        return 3


if __name__ == '__main__':
    sys.exit(main())
