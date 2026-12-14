"""python -m unittest discover -s tools/media"""

import json
import pathlib
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import gemini_lib as lib  # noqa: E402

GOOD = {
    'first_second_sound_off': 'A plane crosses, it moves.',
    'first_second_sound_on': 'Sea and a jet rising.',
    'sound_heard': '0 s sea; 2.1 s jet',
    'sound_by_shot': [{'start': 0, 'end': 2.1, 'picture': 'sea', 'heard': 'waves'}, 'junk'],
    'would_send_to_friend': 'No, it is pretty but says nothing new.',
    'verdict': 'PASS',
    'issues': [
        {'time': 4.2, 'category': 'text', 'severity': 'note', 'observation': 'Line is long.'},
        {'time': 1.0, 'category': 'sound', 'severity': 'note', 'observation': 'Faint hiss.'},
    ],
    'top_fixes': ['one', 'two', 'three'],
}


def compare(watch, **cats):
    return {'watch_to_end': watch, 'why': '', 'categories': {c: {'winner': w, 'why': ''} for c, w in cats.items()}}


class Key(unittest.TestCase):
    def test_env_wins_and_is_stripped(self):
        with tempfile.TemporaryDirectory() as home:
            self.assertEqual(lib.find_key({'GEMINI_API_KEY': '  abc \n'}, home), 'abc')

    def test_file_with_bom_and_blank_lines(self):
        with tempfile.TemporaryDirectory() as home:
            p = lib.key_file(home)
            p.parent.mkdir()
            p.write_bytes('﻿\n  k3y  \r\n'.encode('utf-8'))
            self.assertEqual(lib.find_key({}, home), 'k3y')

    def test_missing_or_empty(self):
        with tempfile.TemporaryDirectory() as home:
            self.assertIsNone(lib.find_key({'GEMINI_API_KEY': '  '}, home))
            lib.key_file(home).parent.mkdir()
            lib.key_file(home).write_text('\n', encoding='utf-8')
            self.assertIsNone(lib.find_key({}, home))
            self.assertIn('gemini.key', lib.no_key_message(home))
        self.assertIsNone(lib.find_key({}, None))


class Prompts(unittest.TestCase):
    def test_review_prompt_is_cold_and_asks_for_sound(self):
        p = lib.build_review_prompt()
        for s in ('did not make this video', 'Kindness is the failure', 'sound off', 'Hiss',
                  'Clipping', 'send this to a friend', 'AI-made', 'Stray voices', 'wind rumble',
                  'Music where none', 'audio cut that jars', 'sound_by_shot', 'Do not invent'):
            self.assertIn(s, p)
        self.assertNotIn('edit list', p)

    def test_review_prompt_carries_edit_and_script(self):
        p = lib.build_review_prompt('{"shots": []}', '# Script\nLine one')
        self.assertIn('{"shots": []}', p)
        self.assertIn('Line one', p)

    def test_compare_prompt_names_positions(self):
        p = lib.build_compare_prompt()
        self.assertIn('two short vertical videos', p)
        self.assertIn('Position means nothing', p)

    def test_no_dashes_in_prompts(self):
        for p in (lib.build_review_prompt(), lib.build_compare_prompt()):
            self.assertNotIn('\u2014', p)
            self.assertNotIn('\u2013', p)


class ParseReview(unittest.TestCase):
    def test_good_sorted(self):
        r = lib.parse_review(json.dumps(GOOD))
        self.assertEqual(r['verdict'], 'PASS')
        self.assertEqual([x['time'] for x in r['issues']], [1.0, 4.2])
        self.assertEqual(r['sound_by_shot'], [{'start': 0, 'end': 2.1, 'picture': 'sea', 'heard': 'waves'}])

    def test_fenced(self):
        self.assertEqual(lib.parse_review('```json\n' + json.dumps(GOOD) + '\n```')['verdict'], 'PASS')

    def test_fail_issue_forces_fail(self):
        bad = dict(GOOD, issues=GOOD['issues'] + [
            {'time': 6, 'category': 'sound', 'severity': 'fail', 'observation': 'Audio cuts dead.'}])
        r = lib.parse_review(json.dumps(bad))
        self.assertEqual((r['model_verdict'], r['verdict']), ('PASS', 'FAIL'))

    def test_malformed(self):
        for text in ('', None, '{"verdict": "PASS", "issues": [', '[1, 2]',
                     json.dumps(dict(GOOD, verdict='MAYBE')),
                     json.dumps(dict(GOOD, issues=[{'time': 'soon', 'category': 'sound',
                                                    'severity': 'fail', 'observation': ''}])),
                     json.dumps(dict(GOOD, issues=[{'time': 1, 'category': 'vibes',
                                                    'severity': 'fail', 'observation': ''}]))):
            with self.assertRaises(lib.ParseError):
                lib.parse_review(text)


class Agreement(unittest.TestCase):
    def test_both_orders_agree(self):
        ab = compare('first', sound='first', text='second')
        ba = compare('second', sound='second', text='first')  # B was first here
        r = lib.agree(ab, ba, 'A', 'B')
        self.assertEqual(r['winner'], 'A')
        self.assertEqual(r['categories']['sound'], 'A')
        self.assertEqual(r['categories']['text'], 'B')

    def test_position_bias_is_a_tie(self):
        # Both runs pick whichever came first: that is the position, not the video.
        r = lib.agree(compare('first', sound='first'), compare('first', sound='first'))
        self.assertEqual(r['winner'], lib.TIE)
        self.assertEqual(r['categories']['sound'], lib.TIE)

    def test_tie_and_missing(self):
        r = lib.agree(compare('tie'), compare('tie'))
        self.assertEqual(r['winner'], lib.TIE)
        self.assertEqual(set(r['categories']), set(lib.CATEGORIES))

    def test_parse_compare(self):
        r = lib.parse_compare(json.dumps({'watch_to_end': 'Second', 'why': 'x', 'categories': [
            {'category': 'sound', 'winner': 'first', 'why': 'y'},
            {'category': 'nonsense', 'winner': 'first', 'why': ''}]}))
        self.assertEqual(r['watch_to_end'], 'second')
        self.assertEqual(list(r['categories']), ['sound'])
        with self.assertRaises(lib.ParseError):
            lib.parse_compare('{"watch_to_end": "both"}')


class Output(unittest.TestCase):
    def test_paths_and_summary(self):
        self.assertEqual(lib.output_path('out/v2.mp4').name, 'v2.gemini.json')
        lines = lib.summary_review(lib.parse_review(json.dumps(GOOD)))
        self.assertTrue(lines[0].startswith('VERDICT: PASS (0 fail, 2 note)'))


if __name__ == '__main__':
    unittest.main()
