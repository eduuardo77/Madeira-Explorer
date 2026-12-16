/**
 * Tests for what the video you keep shows over the map (T-329).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_NAME } from '../brand.ts';
import { planPacedFilm, type TimedRoad } from './pacedFilm.ts';
import { COUNT_UP_MS, END_CARD_MS, FREE_MARK_HALF, FREE_MARK_Y, GLOW_REST, OPEN_SHADE, PILL_MS, STATS_AT_MS, STATS_Y, STAT_STAGGER_MS, TITLE_HOLD_MS, TITLE_Y, overlayAt, roadGlowAt, planOverlay, videoDurationMs, type InfoMode, type Tier } from './videoOverlay.ts';

const T0 = Date.parse('2026-10-01T09:00:00Z');
const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);

function eastward(lat: number, lon: number, metres: number, startTs: number): TimedRoad {
  const degPerM = 1 / (111_320 * Math.cos((lat * Math.PI) / 180));
  const points = [];
  for (let m = 0, i = 0; m <= metres; m += 50, i += 1) points.push({ ts: startTs + i * 5000, lat, lon: lon + m * degPerM });
  return { points };
}

const DRAW_START = 2800;
const FINALE = 16_800;
const DURATION = 22_000;
const road = eastward(40, 10, 6000, T0);
// Three awards close together (one name, "and 2 more"), one later on its own.
const awards = [road.points[20], road.points[21], road.points[22], road.points[90]].map((p, i) => ({ placeId: `p${i}`, awardedTs: p.ts }));
const paced = planPacedFilm({ roads: [road, eastward(40.05, 10, 3000, T0 + 86_400_000)], awards, drawFromMs: DRAW_START, drawMs: FINALE - DRAW_START, dayKey, tripStartKey: dayKey(T0), totalKm: 9 });
const names = new Map([['p0', 'First'], ['p1', 'Second'], ['p2', 'Third'], ['p3', 'Fourth']]);

const plan = (info: InfoMode, tier: Tier = 'free', language: 'en' | 'pt' | 'de' = 'en', total: number | null = 10) =>
  planOverlay({
    language, title: 'Somewhere', firstTs: T0, lastTs: T0 + 86_400_000, tripDays: 2, paced, placeNames: names,
    collected: 4, total, drawStartMs: DRAW_START, finaleAtMs: FINALE, durationMs: DURATION, info, tier,
  });

/** When every closing figure has risen and counted up. */
const SETTLED = FINALE + STATS_AT_MS + 3 * STAT_STAGGER_MS + COUNT_UP_MS + 100;

test('the opening: the frame lifts out of shade, the name settles in and draws together, then leaves for the header (T-368)', () => {
  const p = plan('discreet');
  const first = overlayAt(p, 0);
  assert.ok(Math.abs(first.shade - OPEN_SHADE) < 1e-9);
  assert.ok(first.title!.opacity > 0.3, 'already in on the first frame');
  assert.ok(overlayAt(p, 1800).shade < 0.01);
  assert.ok(overlayAt(p, 1500).title!.opacity > 0.99);
  assert.ok(overlayAt(p, 0).title!.spread > overlayAt(p, 2000).title!.spread);
  assert.equal(overlayAt(p, 0).header, null);
  assert.equal(overlayAt(p, DRAW_START + 600).title, null);
  assert.ok(overlayAt(p, DRAW_START + 700).header!.opacity > 0.99);
  assert.equal(overlayAt(p, DRAW_START + 700).header!.text, 'Somewhere');
});

test('discreet: the road and the stamps live under the header, no progress line; full adds it', () => {
  const live = overlayAt(plan('discreet'), 9000).live!;
  assert.match(live.km, /^\d+$/);
  assert.equal(live.unit, 'km');
  assert.match(live.stamps, /^\d+ stamps?$/);
  assert.equal(live.progress, null);
  const full = overlayAt(plan('full'), 9000).live!;
  assert.ok(full.progress! > 0 && full.progress! < 1);
  assert.equal(overlayAt(plan('discreet'), FINALE + 500).live, null);
});

test('the close: the name returns, the figures rise one after another and count up to the trip\'s own', () => {
  const p = plan('discreet');
  assert.equal(overlayAt(p, FINALE - 100).summary, null);
  assert.ok(overlayAt(p, FINALE + 1600).title!.opacity > 0.99);
  const early = overlayAt(p, FINALE + STATS_AT_MS + 100).summary!.stats;
  assert.ok(early[0].opacity > early[1].opacity && early[1].opacity >= early[2].opacity, 'one after another');
  const done = overlayAt(p, SETTLED).summary!.stats;
  assert.deepEqual(done.map((s) => [s.value, s.label]), [['9', 'km of roads lit'], ['2', 'days'], ['4', 'places visited']]);
  assert.ok(done.every((s) => s.opacity > 0.99 && Math.abs(s.offsetY) < 0.01));
  assert.equal(overlayAt(plan('full'), FINALE + STATS_AT_MS).summary!.stats[0].value, '0', 'counts up from nothing');
});

test('none: no numbers, no day, no names, and the title leaves after its hold', () => {
  const p = plan('none');
  for (const t of [3000, 9000, FINALE + 1000, SETTLED]) {
    const f = overlayAt(p, t);
    assert.equal(f.live, null);
    assert.equal(f.header, null);
    assert.equal(f.day, null);
    assert.equal(f.place, null);
    assert.equal(f.visited, 0);
    assert.equal(f.summary, null);
  }
  assert.ok(overlayAt(p, 1000).title!.opacity > 0.9);
  assert.equal(overlayAt(p, TITLE_HOLD_MS + 800).title, null);
  assert.equal(overlayAt(p, SETTLED).title, null);
});

test('a day counts its own stamps, not against every place, and has no days figure (T-338)', () => {
  const base = plan('discreet', 'free', 'pt', null);
  // A day's video draws one day of road.
  const day = planOverlay({ ...base, lastTs: T0, tripDays: 1, paced: { ...base.paced, days: base.paced.days.slice(0, 1) } });
  assert.deepEqual(overlayAt(day, SETTLED).summary!.stats.map((s) => [s.value, s.label]), [['9', 'km de estradas acesas'], ['4', 'carimbos']]);
});

test('a close with no stamp says the road alone, not "0 places"', () => {
  const p = planOverlay({ ...plan('discreet'), collected: 0 });
  assert.deepEqual(overlayAt(p, SETTLED).summary!.stats.map((s) => s.label), ['km of roads lit', 'days']);
});

test('the free mark sits low, in a band of its own, under the closing figures (T-338, T-368)', () => {
  for (const info of ['full', 'discreet', 'none'] as const) {
    const y = overlayAt(plan(info), 9000).watermark.centreY;
    assert.equal(y, FREE_MARK_Y[info]);
    assert.ok(y > 640 * 0.66, `${info}: below where it sat on the road`);
    assert.ok(y + FREE_MARK_HALF < 640 - 7 - 9, `${info}: above the credit line`);
    // The figures' labels run two lines under their baseline.
    assert.ok(y - FREE_MARK_HALF > STATS_Y + 20 + 12 + 8, `${info}: under the figures`);
  }
  assert.ok(TITLE_Y < STATS_Y);
});

test('free ends on the end card, without the watermark; paid has neither', () => {
  const free = plan('discreet', 'free');
  assert.equal(videoDurationMs(free), DURATION + END_CARD_MS);
  const end = overlayAt(free, DURATION + 1500);
  assert.equal(end.endCard!.text, 'Get it on Google Play');
  assert.doesNotMatch(end.endCard!.text, new RegExp(APP_NAME));
  assert.equal(end.watermark.opacity, 0);
  assert.equal(end.title, null);
  assert.equal(end.summary, null);
  const paid = plan('discreet', 'paid');
  assert.equal(videoDurationMs(paid), DURATION);
  assert.equal(overlayAt(paid, DURATION).endCard, null);
  assert.equal(overlayAt(paid, DURATION).watermark.tier, 'paid');
});

test('a stamp rings where the pen passed it, one at a time, for PILL_MS, saying how many landed with it', () => {
  const p = plan('discreet');
  assert.equal(p.pills[0].name, 'First');
  assert.equal(p.pills[0].more, 2);
  for (let i = 1; i < p.pills.length; i += 1) assert.ok(p.pills[i].startMs >= p.pills[i - 1].endMs);
  for (const pill of p.pills) assert.ok(Math.abs(pill.endMs - pill.startMs - PILL_MS) < 1e-6);
  const shown = overlayAt(p, p.pills[0].startMs + PILL_MS / 2).place!;
  assert.equal(shown.more, 'and 2 more');
  assert.ok(shown.opacity > 0.99);
  assert.ok(shown.pulse > 0 && shown.pulse < 1);
  // On the road the trip took: the first award was passed at the road's 21st point.
  const award = road.points[20];
  assert.ok(Math.abs(shown.lon - award.lon) < 1e-3 && Math.abs(shown.lat - award.lat) < 1e-3);
});

test('every place passed stays a dot; all of them at the close', () => {
  const p = plan('discreet');
  assert.equal(p.places.length, 4);
  assert.equal(overlayAt(p, DRAW_START - 1).visited, 0);
  const counts = [4000, 8000, 12_000, 16_000].map((t) => overlayAt(p, t).visited);
  for (let i = 1; i < counts.length; i += 1) assert.ok(counts[i] >= counts[i - 1]);
  assert.equal(overlayAt(p, SETTLED).visited, 4);
});

test('the map\'s names are there while drawing and gone at the close (T-368)', () => {
  const p = plan('discreet');
  assert.equal(overlayAt(p, 9000).mapLabels, 1);
  assert.ok(overlayAt(p, FINALE + 1000).mapLabels < 0.01);
});

test('the day shows while drawing, in the app language', () => {
  const day = overlayAt(plan('discreet', 'free', 'pt'), 4000).day!;
  assert.equal(day.text, 'Dia 1 de 2');
  assert.equal(day.date, '1 de outubro');
  assert.equal(overlayAt(plan('discreet'), FINALE + 500).day, null);
});

test('the head: none before drawing or at the close; its tail ends on it', () => {
  const p = plan('discreet');
  assert.equal(overlayAt(p, DRAW_START - 100).head, null);
  assert.equal(overlayAt(p, FINALE + 100).head, null);
  const head = overlayAt(p, 6000).head!;
  const last = head.tail[head.tail.length - 1];
  assert.deepEqual(last, [head.lon, head.lat]);
  assert.ok(head.opacity > 0 && head.scale > 0.99);
});

test('a frame depends on its time alone', () => {
  const p = plan('full');
  assert.deepEqual(overlayAt(p, 7777), overlayAt(p, 7777));
});

test('no dash in anything the video writes, in any language', () => {
  for (const language of ['en', 'pt', 'de'] as const) {
    for (const info of ['full', 'discreet'] as const) {
      const p = plan(info, 'free', language);
      for (const t of [500, 4000, 9000, SETTLED, DURATION + 1500]) {
        const text = JSON.stringify(overlayAt(p, t));
        assert.ok(!/[–—]/.test(text), `${language} ${info} ${t}: ${text}`);
      }
    }
  }
});

test('the close states the trip figure exactly, not the glide short of it', () => {
  // totalKm is 9 in the plan above.
  assert.equal(overlayAt(plan('discreet'), SETTLED).summary!.stats[0].value, '9');
});

test('the roads light up together at the close, peak, and stay lit', () => {
  assert.equal(roadGlowAt(-1), 0);
  assert.equal(roadGlowAt(0), 0);
  const peak = Math.max(...Array.from({ length: 100 }, (_, i) => roadGlowAt(i * 20)));
  assert.ok(peak > 0.99);
  assert.ok(Math.abs(roadGlowAt(10_000) - GLOW_REST) < 1e-9);
  const p = plan('discreet');
  assert.equal(overlayAt(p, FINALE - 100).roadGlow, 0);
  assert.ok(overlayAt(p, FINALE + 600).roadGlow > GLOW_REST);
});

test('a one-day video has no day chip; its date is under the title', () => {
  const p = planOverlay({ ...plan('discreet'), lastTs: T0, tripDays: 1 });
  assert.equal(overlayAt(p, (DRAW_START + FINALE) / 2).day, null);
  assert.notEqual(overlayAt(plan('discreet'), (DRAW_START + FINALE) / 2).day, null);
});

test('the days figure counts days on the road, as the trip viewer does, not the calendar span (T-368)', () => {
  // A trip spread over 84 calendar days with roads on two of them: the P30, 16 Dec 2026.
  const long = planOverlay({ ...plan('discreet'), tripDays: 84 });
  const days = overlayAt(long, SETTLED).summary!.stats.find((s) => s.label === 'days')!;
  assert.equal(days.value, '2');
});

test('the days figure is the trip viewer\'s count when given, as the km are its figure (T-368)', () => {
  const given = planOverlay({ ...plan('discreet'), dayCount: 26 });
  assert.equal(overlayAt(given, SETTLED).summary!.stats.find((s) => s.label === 'days')!.value, '26');
  const one = planOverlay({ ...plan('discreet'), dayCount: 1 });
  assert.equal(overlayAt(one, SETTLED).summary!.stats.find((s) => s.label === 'days'), undefined, 'no "1 day" figure');
});
