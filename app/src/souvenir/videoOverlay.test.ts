/**
 * Tests for what the trip video shows over the map (T-369, D-119).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { APP_NAME } from '../brand.ts';
import { LANGUAGES } from '../i18n/languages.ts';
import { planPacedFilm, type TimedRoad } from './pacedFilm.ts';
import { DRAW_FROM_MS, DRAW_TO_MS, TRIP_VIDEO_MS } from './tripTimeline.ts';
import { LABEL_MS, MAX_LABELS, STAMP_MS, overlayAt, planOverlay, type OverlayFrame, type OverlayInput } from './videoOverlay.ts';

const T0 = Date.parse('2026-10-01T09:00:00Z');
const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);

function eastward(lat: number, lon: number, metres: number, startTs: number): TimedRoad {
  const degPerM = 1 / (111_320 * Math.cos((lat * Math.PI) / 180));
  const points = [];
  for (let m = 0, i = 0; m <= metres; m += 50, i += 1) points.push({ ts: startTs + i * 5000, lat, lon: lon + m * degPerM });
  return { points };
}

const road = eastward(40, 10, 6000, T0);
// Three awards close together, one later on its own.
const awards = [road.points[20], road.points[21], road.points[22], road.points[90]].map((p, i) => ({ placeId: `p${i}`, awardedTs: p.ts }));
const paced = planPacedFilm({ roads: [road, eastward(40.05, 10, 3000, T0 + 86_400_000)], awards, drawFromMs: DRAW_FROM_MS, drawMs: DRAW_TO_MS - DRAW_FROM_MS, dayKey, tripStartKey: dayKey(T0), totalKm: 9 });
const places = new Map(['First', 'Second', 'Third', 'Fourth'].map((name, i) => [`p${i}`, { name, lon: 10 + i / 100, lat: 40 }]));

const plan = (over: Partial<OverlayInput> = {}) =>
  planOverlay({ language: 'pt', paced, tripDays: 2, totalKm: 9, stampCount: 4, sharePercent: 13, places, ...over });
const frames = (over: Partial<OverlayInput> = {}): OverlayFrame[] => {
  const p = plan(over);
  return Array.from({ length: TRIP_VIDEO_MS / 50 + 1 }, (_, i) => overlayAt(p, i * 50));
};

test('the opening: days, km, one island, with singulars (D-119)', () => {
  assert.deepEqual(overlayAt(plan(), 0).opening, ['2 dias.', '9 km.', 'Uma ilha.']);
  assert.deepEqual(overlayAt(plan({ tripDays: 1 }), 500).opening, ['1 dia.', '9 km.', 'Uma ilha.']);
  assert.deepEqual(overlayAt(plan({ language: 'en' }), 0).opening, ['2 days.', '9 km.', 'One island.']);
  assert.deepEqual(overlayAt(plan({ language: 'de' }), 0).opening, ['2 Tage.', '9 km.', 'Eine Insel.']);
  // Cut, not faded: gone at the first drawing frame.
  assert.equal(overlayAt(plan(), DRAW_FROM_MS).opening, null);
});

test('while drawing: the stamps so far over the km drawn, one number on screen', () => {
  const fs = frames().filter((f) => f.scene !== 'opening' && f.scene !== 'keepsake' && f.scene !== 'percentage');
  assert.ok(fs.length > 0);
  for (const f of fs) {
    if (f.line !== null) assert.match(f.line, /^[1-9]\d* carimbos?$/);
    assert.equal(f.number?.unit, 'km');
    assert.equal(f.sub, null);
  }
  // No "0 carimbos" while none is earned; once there, the line stays and only grows.
  assert.equal(fs[0].line, null);
  assert.equal(fs[fs.length - 1].line, '4 carimbos');
  const counts = fs.map((f) => parseInt(f.line ?? '0', 10));
  for (let i = 1; i < counts.length; i += 1) assert.ok(counts[i] >= counts[i - 1], 'never goes back');
  const kms = fs.map((f) => Number(f.number!.value));
  for (let i = 1; i < kms.length; i += 1) assert.ok(kms[i] >= kms[i - 1], 'never goes back');
});

test('the percentage: rounded down already, its words, no km beside it; left out when null', () => {
  const f = overlayAt(plan(), 11_000);
  assert.equal(f.scene, 'percentage');
  assert.deepEqual(f.number, { value: '13%', unit: '' });
  assert.equal(f.sub, 'das estradas da ilha');
  assert.equal(f.line, null);
  const none = overlayAt(plan({ sharePercent: null }), 11_000);
  assert.equal(none.sub, null);
  assert.equal(none.number?.unit, 'km');
  assert.equal(overlayAt(plan({ sharePercent: null }), 12_500).number?.value, '9');
});

test('a trip with no stamps says nothing about stamps (T-369: covered and tested)', () => {
  const p = plan({ stampCount: 0, paced: { ...paced, awards: [] } });
  for (let t = 0; t <= TRIP_VIDEO_MS; t += 100) {
    const f = overlayAt(p, t);
    assert.equal(f.line, null);
    assert.equal(f.stamp, null);
    assert.deepEqual(f.labels, []);
    if (f.keepsake) {
      assert.doesNotMatch(f.keepsake.stats, /carimbo/);
      assert.deepEqual(f.keepsake.stamps, []);
    }
  }
});

test('stamps land one at a time as the pen passes; the rest get their names, two at most', () => {
  const p = plan();
  assert.ok(p.stamps.length >= 1);
  for (let k = 1; k < p.stamps.length; k += 1) assert.ok(p.stamps[k].startMs >= p.stamps[k - 1].startMs + STAMP_MS);
  for (const s of p.stamps) {
    assert.equal(s.startMs, paced.awards.find((a) => a.placeId === s.placeId)!.atMs);
    assert.ok(s.startMs >= DRAW_FROM_MS && s.startMs + STAMP_MS <= DRAW_TO_MS);
  }
  const shown = new Set([...p.stamps, ...p.labels].map((x) => x.placeId));
  assert.ok(shown.size >= 2, 'the three close together are not all lost');
  for (let t = 0; t <= TRIP_VIDEO_MS; t += 50) assert.ok(overlayAt(p, t).labels.length <= MAX_LABELS);
  const landing = overlayAt(p, p.stamps[0].startMs + 40).stamp!;
  assert.ok(landing.scale > 1, 'lands from a little large');
  assert.ok(overlayAt(p, p.stamps[0].startMs + 600).stamp!.scale === 1);
  assert.equal(overlayAt(p, p.stamps[0].startMs + STAMP_MS).stamp?.placeId === p.stamps[0].placeId, false);
  assert.ok(LABEL_MS > 0);
});

test('the keepsake: title on one line, km, days and stamps, made with, all three makers, the URL', () => {
  const f = overlayAt(plan({ relief: 'Someone', imagery: 'Sentinel-2 cloudless 2016, EOX' }), 14_000);
  assert.equal(f.scene, 'keepsake');
  assert.deepEqual(f.keepsake!.title, 'Por onde andei');
  assert.equal(f.keepsake!.stats, '9 km · 2 dias · 4 carimbos');
  assert.equal(f.keepsake!.made, `Feito com ${APP_NAME}`);
  const credits = f.keepsake!.credits.join(' ');
  for (const maker of ['OpenStreetMap', 'Someone', 'EOX', 'openstreetmap.org/copyright']) assert.ok(credits.includes(maker), maker);
  assert.deepEqual(f.keepsake!.stamps, ['p0', 'p3']);
  assert.equal(f.mark, false, 'the name moves to the card');
  assert.equal(f.number, null);
  const bare = overlayAt(plan(), 14_000).keepsake!.credits.join(' ');
  assert.match(bare, /NASA SRTM/);
});

test('the mark is on every frame before the keepsake; the map credits only on the last card (D-119)', () => {
  for (const f of frames({ relief: 'Someone', imagery: 'Sentinel-2 cloudless, EOX' })) {
    assert.equal(f.mark, f.scene !== 'keepsake');
    const words = JSON.stringify({ ...f, keepsake: null });
    assert.doesNotMatch(words, /OpenStreetMap|Someone|EOX|©/, `credit at ${f.scene}`);
  }
});

test('the compass shows while the camera turns, not at the opening or the close', () => {
  for (const f of frames()) assert.equal(f.compass, f.scene !== 'opening' && f.scene !== 'keepsake');
});

test('no dates and no dashes in any word of any frame, in any language (D-119, T-329)', () => {
  const months = /\b(jan|feb|fev|mar|apr|abr|may|mai|jun|jul|aug|ago|sep|set|oct|out|okt|nov|dec|dez)[a-zç]*\b/i;
  for (const language of LANGUAGES) {
    for (const f of frames({ language, relief: 'Someone', imagery: 'Sentinel-2 cloudless, EOX' })) {
      const words = [
        ...(f.opening ?? []), f.line, f.number?.value, f.number?.unit, f.sub,
        ...(f.keepsake ? [f.keepsake.title, f.keepsake.stats, f.keepsake.made] : []),
        ...f.labels.map((l) => l.text),
      ].filter((w): w is string => typeof w === 'string');
      for (const w of words) {
        assert.doesNotMatch(w, months, `${language}: ${w}`);
        assert.doesNotMatch(w, /\d{1,2}[./-]\d{1,2}|20\d\d/, `${language}: ${w}`);
        assert.doesNotMatch(w, /[—–]/, `${language}: ${w}`);
      }
    }
  }
});

test('every frame is a function of its time alone', () => {
  const p = plan();
  for (const t of [0, 3_000, 7_777, 11_000, 14_500]) assert.deepEqual(overlayAt(p, t), overlayAt(plan(), t));
});

test('no stamp is still showing when the percentage scene starts (T-369, 17 Dec)', () => {
  // A late award, just before the percentage: it would have landed into it.
  const late = planPacedFilm({ roads: [road], awards: [{ placeId: 'p0', awardedTs: road.points[road.points.length - 2].ts }], drawFromMs: DRAW_FROM_MS, drawMs: DRAW_TO_MS - DRAW_FROM_MS, dayKey, tripStartKey: dayKey(T0), totalKm: 6 });
  for (const over of [{}, { paced: late }]) {
    const p = plan(over);
    for (let t = 0; t <= TRIP_VIDEO_MS; t += 20) {
      const f = overlayAt(p, t);
      if (f.scene === 'percentage' || f.scene === 'keepsake') assert.equal(f.stamp, null, `a stamp at ${t}`);
    }
  }
});

test('a trip with no stamp names the best known places it passed, two at most at once (T-369)', () => {
  const passed = [
    { id: 'v', name: 'Village', lon: road.points[30].lon, lat: 40, rank: 0, fences: [{ lon: road.points[30].lon, lat: 40, radiusM: 100 }] },
    { id: 'w', name: 'Viewpoint', lon: road.points[31].lon, lat: 40, rank: 3, fences: [{ lon: road.points[31].lon, lat: 40, radiusM: 100 }] },
    { id: 'b', name: 'Beach', lon: road.points[80].lon, lat: 40, rank: 2, fences: [{ lon: road.points[80].lon, lat: 40, radiusM: 100 }] },
    { id: 'x', name: 'Far away', lon: 11, lat: 41, rank: 0, fences: [{ lon: 11, lat: 41, radiusM: 100 }] },
  ];
  const none = plan({ places: new Map(), stampCount: 0, passed });
  const names = new Set(none.labels.map((l) => none.places.get(l.placeId)!.name));
  // The village beats the viewpoint passed a moment later; the beach on its own; never a place not passed.
  assert.deepEqual([...names].sort(), ['Beach', 'Village']);
  for (let t = 0; t <= TRIP_VIDEO_MS; t += 50) assert.ok(overlayAt(none, t).labels.length <= MAX_LABELS);
  assert.ok(Array.from({ length: 300 }, (_, i) => overlayAt(none, i * 50)).some((f) => f.labels.some((l) => l.text === 'Village')));
  // With stamps, the stamps speak: no names of places merely passed.
  const withStamps = plan({ passed });
  assert.ok(withStamps.labels.every((l) => places.has(l.placeId)));
});
