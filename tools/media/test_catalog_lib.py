"""python -m unittest discover -s tools/media"""

import math
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import catalog_lib as lib  # noqa: E402

PLACES = [
    {'id': 'camara-de-lobos', 'name': 'Câmara de Lobos', 'geofences': [{'lat': 32.6487, 'lon': -16.9775}]},
    {'id': 'cabo-girao', 'name': 'Cabo Girão', 'geofences': [{'lat': 32.6560, 'lon': -17.0044}]},
    {'id': 'calheta', 'name': 'Calheta', 'geofences': [{'lat': 32.7200, 'lon': -17.1730}]},
    {'id': 'ponta-da-calheta', 'name': 'Ponta da Calheta', 'geofences': [{'lat': 33.0090, 'lon': -16.3870}]},
]


class Places(unittest.TestCase):
    def test_iso6709(self):
        self.assertEqual(lib.parse_iso6709('+32.6725-016.9045+479.587/'), (32.6725, -16.9045))
        self.assertIsNone(lib.parse_iso6709(None))
        self.assertIsNone(lib.parse_iso6709('nowhere'))

    def test_haversine(self):
        # One degree of latitude is about 111.2 km anywhere.
        self.assertAlmostEqual(lib.haversine_km(32, -17, 33, -17), 111.2, delta=0.2)

    def test_nearest_place_and_limit(self):
        near = lib.nearest_place(32.6490, -16.9770, PLACES)
        self.assertEqual(near['id'], 'camara-de-lobos')
        self.assertLess(near['distanceKm'], 0.1)
        self.assertIsNone(lib.nearest_place(32.75, -16.90, PLACES))  # middle of the island, far from all

    def test_place_from_text_prefers_longest_name(self):
        self.assertEqual(lib.place_from_text('Câmara de Lobos harbour and Cabo Girão', PLACES)['id'], 'camara-de-lobos')
        self.assertEqual(lib.place_from_text('Porto Santo: Ponta da Calheta and the beach', PLACES)['id'],
                         'ponta-da-calheta')
        self.assertIsNone(lib.place_from_text('North coast cliffs at São Jorge', PLACES))

    def test_sources_table(self):
        md = '| File | Place |\n| --- | --- |\n| `pexels-1-x.mp4` | Calheta, drone | https://p |\n'
        self.assertEqual(lib.parse_sources_table(md), {'pexels-1-x.mp4': 'Calheta, drone'})


class Naming(unittest.TestCase):
    def test_iphone_id(self):
        self.assertEqual(lib.iphone_id('IMG_7514.MOV'), 'iph-7514')

    def test_stock_ids_disambiguate_shared_slugs(self):
        ids = lib.stock_ids(['pexels-30100487-garajau-vertical.mp4', 'pexels-19951416-porto-da-cruz.mp4',
                             'pexels-19951453-porto-da-cruz.mp4'])
        self.assertEqual(ids['pexels-30100487-garajau-vertical.mp4'], 'stk-garajau')
        self.assertEqual(ids['pexels-19951416-porto-da-cruz.mp4'], 'stk-porto-da-cruz-1416')

    def test_duplicates_keep_the_plain_name(self):
        keep, dupes = lib.duplicate_groups({'p/IMG_7514 2.MOV': 'a', 'p/IMG_7514.MOV': 'a', 'p/IMG_1.MOV': 'b'})
        self.assertEqual(keep, ['p/IMG_1.MOV', 'p/IMG_7514.MOV'])
        self.assertEqual(dupes, {'p/IMG_7514 2.MOV': 'p/IMG_7514.MOV'})


class Geometry(unittest.TestCase):
    def test_rates(self):
        self.assertEqual(lib.output_rate('30000/1001'), '30')
        self.assertEqual(lib.output_rate('60/1'), '30')
        self.assertEqual(lib.output_rate('25/1'), '25/1')
        self.assertEqual(lib.output_rate('24000/1001'), '24000/1001')

    def test_iphone_portrait_is_rotated(self):
        self.assertEqual(lib.upright_size(3840, 2160, -90), (2160, 3840))
        self.assertEqual(lib.upright_size(3840, 2160, 180), (3840, 2160))

    def test_portrait_plan(self):
        g = lib.plan_geometry(2160, 3840)
        self.assertEqual((g['orientation'], g['width'], g['height'], g['crop']), ('portrait', 1080, 1920, None))

    def test_landscape_keeps_the_frame_and_reports_crop_room(self):
        g = lib.plan_geometry(3840, 2160)
        self.assertEqual((g['width'], g['height']), (3840, 2160))
        self.assertEqual(g['crop']['widthAt1920'], 3413)
        self.assertEqual(g['crop']['cropHeadroomPx'], 2333)
        self.assertLess(g['crop']['cropScale'], 1)
        self.assertGreater(lib.plan_geometry(1920, 1080)['crop']['cropScale'], 1.7)  # 1080p crops are enlarged


class Analysis(unittest.TestCase):
    def test_metadata_print(self):
        text = 'frame:0    pts:0       pts_time:0\nlavfi.scd.score=0.000\nframe:1    pts:1       pts_time:0.25\n' \
               'lavfi.scd.score=42.5\nlavfi.blur=3.75\n'
        frames = lib.parse_metadata_print(text)
        self.assertEqual(frames[1], {'t': 0.25, 'score': 42.5, 'blur': 3.75})
        self.assertEqual(lib.shot_boundaries(frames), [0.25])

    def test_smooth_pan_has_no_shake(self):
        m = lib.motion_stats([(2.0, 0.0)] * 90, fps=30, scale=5)
        self.assertLess(m['shake'], 0.5)
        self.assertAlmostEqual(m['panSpeed'], 2.0 * 5 * 30, delta=1)

    def test_jitter_is_shake(self):
        jitter = [((-1) ** i * 3.0, 0.0) for i in range(90)]
        self.assertGreater(lib.motion_stats(jitter, fps=30, scale=5)['shake'], 5)

    def test_steady_ranges(self):
        self.assertEqual(lib.steady_ranges([1, 1, 9, 1, 1, 1], 5.5), [[0.0, 2.0], [3.0, 5.5]])
        self.assertEqual(lib.steady_ranges([9, 1, 9], 3), [])  # one steady second is too short

    def test_audio_classes(self):
        self.assertEqual(lib.classify_audio(False, None, None), 'none')
        self.assertEqual(lib.classify_audio(True, -60, 0.2), 'silent')
        self.assertEqual(lib.classify_audio(True, -25, 0.9), 'wind')
        self.assertEqual(lib.classify_audio(True, -25, 0.3), 'ambient')


class Catalogue(unittest.TestCase):
    def test_human_fields_survive_a_rerun(self):
        old = {'id': 'iph-1', 'durationS': 3, 'rating': 3, 'tags': ['sea'], 'notes': 'opener',
               'usableRanges': [[0, 2]]}
        fresh = {'id': 'iph-1', 'durationS': 4}
        merged = lib.merge_entry(fresh, old)
        self.assertEqual((merged['durationS'], merged['rating'], merged['tags'], merged['notes'],
                          merged['usableRanges']), (4, 3, ['sea'], 'opener', [[0, 2]]))
        self.assertEqual(lib.merge_entry(fresh, None)['tags'], [])


if __name__ == '__main__':
    unittest.main()
