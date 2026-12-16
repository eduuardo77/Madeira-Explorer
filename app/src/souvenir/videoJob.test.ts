/**
 * Tests for the job the native video view plays and exports (T-329).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { composeSouvenir } from './composition.ts';
import type { Film } from './frame.ts';
import type { TimedRoad } from './pacedFilm.ts';
import { zoomToHoldPoints } from './videoCamera.ts';
import { DRAW_FROM_MS, DRAW_TO_MS, NORTH_UP_MS, TRIP_VIDEO_MS } from './tripTimeline.ts';
import { HOLD_PADDING, QUIET_SWEEP_MS, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH, buildVideoJob, islandGlyph, prepareVideo, splitByTime, sweepTimes, type VideoJobInput } from './videoJob.ts';

const T0 = Date.parse('2026-10-01T09:00:00Z');
const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);

function eastward(lat: number, lon: number, metres: number, startTs: number): TimedRoad {
  const degPerM = 1 / (111_320 * Math.cos((lat * Math.PI) / 180));
  const points = [];
  for (let m = 0, i = 0; m <= metres; m += 50, i += 1) points.push({ ts: startTs + i * 5000, lat, lon: lon + m * degPerM });
  return { points };
}

const roads = [eastward(40, 10, 6000, T0), eastward(40.05, 10, 3000, T0 + 86_400_000)];
const fixes = roads.flatMap((r) => r.points.map((p) => ({ ...p, accuracy_m: 10 })));
const composition = composeSouvenir({
  trace: { fixes, safeToShare: true, reason: 'test' },
  stamps: [{ placeId: 'a', awardedTs: roads[0].points[40].ts }],
  totalPlaces: 10,
  gapThresholdMs: 30 * 60_000,
  roads: roads.map((r) => ({ fixes: r.points.map((p) => ({ ...p, accuracy_m: null })), faded: false })),
});
assert.ok(composition.renderable);
const film = composition as Film;

const input = (overrides: Partial<VideoJobInput> = {}): VideoJobInput => ({
  film,
  roads,
  awards: [{ placeId: 'a', awardedTs: roads[0].points[40].ts }],
  placeNames: new Map([['a', 'A place']]),
  totalKm: 9,
  firstTs: T0,
  lastTs: T0 + 86_400_000 + 3_600_000,
  dayKey,
  language: 'pt',
  title: 'Somewhere',
  islandOutlines: [[[10, 40], [10.2, 40], [10.2, 40.1], [10, 40.1]]],
  tier: 'free',
  choices: { info: 'discreet', camera: 'normal' },
  ...overrides,
});

test('15 s for every trip, free or paid, a frame every 1/VIDEO_FPS s, each with its overlay (T-369)', () => {
  for (const tier of ['free', 'paid'] as const) {
    const job = buildVideoJob(input({ tier }));
    assert.equal(job.durationMs, TRIP_VIDEO_MS);
    assert.equal(job.frames.length, Math.floor(TRIP_VIDEO_MS / (1000 / VIDEO_FPS)) + 1);
    assert.equal(job.overlays.length, job.frames.length);
    assert.ok(job.overlays.every((o) => o.endCard === null), `${tier}: no end card (D-119)`);
    for (let i = 1; i < job.frames.length; i += 1) assert.ok(job.frames[i][0] > job.frames[i - 1][0]);
    for (const f of job.frames) assert.ok(f.every(Number.isFinite));
  }
});

test('the camera turns one way, at most 60 degrees a second, and ends north up (T-369)', () => {
  const job = buildVideoJob(input());
  const bearings = job.frames.map((f) => f[4]);
  const steps = bearings.slice(1).map((b, i) => b - bearings[i]);
  assert.ok(steps.every((d) => d >= -1e-9) || steps.every((d) => d <= 1e-9), 'one direction');
  assert.ok(Math.max(...steps.map(Math.abs)) * VIDEO_FPS <= 60, 'speed');
  for (const f of job.frames) if (f[0] >= NORTH_UP_MS + 800) assert.ok(Math.abs(f[4] / 360 - Math.round(f[4] / 360)) < 1e-6, `north up at ${f[0]}`);
});

test('the whole trip is in frame, turned and tilted, at the opening and the close (T-369)', () => {
  const job = buildVideoJob(input());
  const points = roads.flatMap((r) => r.points.map((p): [number, number] => [p.lon, p.lat]));
  for (const [t, lon, lat, zoom, bearing, pitch, lower] of job.frames) {
    if (t > 1_000 && t < NORTH_UP_MS + 300) continue;
    const room = zoomToHoldPoints({ lon, lat, zoom: 0 }, points, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, { top: HOLD_PADDING.top - 12, bottom: 0, left: 0, right: 0 }, pitch, lower, bearing);
    // MapLibre zoom is one less than Google's.
    assert.ok(zoom + 1 <= room + 1e-6, `cut at ${t}`);
  }
});

test('the roads are whole for the opening, then the cut, then the pen\'s clock (T-369)', () => {
  const job = buildVideoJob(input());
  const clock = job.frames.map((f) => f[7]);
  assert.ok(job.frames.filter((f) => f[0] < DRAW_FROM_MS).every((f) => f[7] === DRAW_TO_MS));
  assert.equal(clock.filter((c, i) => i > 0 && c < clock[i - 1]).length, 1, 'one cut');
  // A quiet road sweeps in after its day closes, so the last can end a little after the pen.
  assert.ok(job.strokes.every((s) => s.t.every((t) => t >= DRAW_FROM_MS && t <= DRAW_TO_MS + QUIET_SWEEP_MS)));
});

test('the mist: absent without a baked texture, cut into pieces when given (T-369)', () => {
  assert.equal(buildVideoJob(input()).mist, null);
  const mist = buildVideoJob(input({ mist: { box: { west: 9.9, south: 39.9, east: 10.4, north: 40.2 }, width: 800, height: 600 } })).mist!;
  assert.ok(mist.pieces.length >= 1);
  assert.equal(mist.pieces.reduce((sum, p) => sum + (p.x1 - p.x0) * (p.y1 - p.y0), 0), 800 * 600);
});

test('strokes are whole 1e-5 degrees, times whole milliseconds', () => {
  const job = buildVideoJob(input());
  assert.ok(job.strokes.length > 0);
  for (const s of job.strokes) {
    assert.equal(s.c.length, s.t.length);
    assert.ok(s.c.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y)));
    assert.ok(s.t.every(Number.isInteger));
  }
});

test('the job survives being sent as JSON, and the same trip gives the same job', () => {
  const a = buildVideoJob(input());
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.deepEqual(buildVideoJob(input()), a);
});

test('the island glyph fits a 100-wide box', () => {
  const glyph = islandGlyph([[[10, 40], [10.5, 40], [10.5, 40.2], [10, 40.2], [10.2, 40.1], [10.1, 40.05], [10.3, 40]]]);
  assert.equal(glyph.width, 100);
  const all = glyph.rings.flat();
  assert.ok(all.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= glyph.height));
  assert.deepEqual(islandGlyph([]), { width: 100, height: 0, rings: [] });
});

test('a job built from a prepared video is the job built from scratch', () => {
  const base = input();
  const prepared = prepareVideo(base);
  for (const choices of [{ info: 'full', camera: 'close' }, { info: 'none', camera: 'normal' }] as const) {
    assert.deepEqual(buildVideoJob({ ...base, choices }, prepared), buildVideoJob({ ...base, choices }));
  }
});

test('a stroke is cut so no piece takes the pen longer than a frame (T-367)', () => {
  const step = 30;
  const out = splitByTime([[0, 0], [10, 0], [10, 10]], [0, 120, 120], step);
  // 120 ms is four pieces of 30 ms; the second piece, drawn at once, stays whole.
  assert.deepEqual(out.timesMs, [0, 30, 60, 90, 120, 120]);
  assert.deepEqual(out.coordinates, [[0, 0], [2.5, 0], [5, 0], [7.5, 0], [10, 0], [10, 10]]);
  for (let k = 1; k < out.timesMs.length; k += 1) assert.ok(out.timesMs[k] - out.timesMs[k - 1] <= step);
});

test('every piece the renderer switches on lasts a frame at most (T-367)', () => {
  const job = buildVideoJob(input());
  const step = 1000 / VIDEO_FPS;
  for (const stroke of job.strokes) for (let k = 1; k < stroke.t.length; k += 1) assert.ok(stroke.t[k] - stroke.t[k - 1] <= step + 1);
});

test('a quiet road sweeps in over QUIET_SWEEP_MS from when its day closes, by distance (T-367)', () => {
  const times = sweepTimes([[0, 0], [1, 0], [3, 0]], 1000, 600);
  assert.deepEqual(times.map(Math.round), [1000, 1200, 1600]);
  assert.deepEqual(sweepTimes([[5, 5], [5, 5]], 70, 600), [70, 70]);
});

test('the credit names who made the terrain and the satellite ground (T-367)', () => {
  const credit = buildVideoJob(input({ relief: 'Someone', imagery: 'Sentinel-2 cloudless 2016, EOX' })).overlays[0].credit;
  assert.match(credit, /Someone/);
  assert.match(credit, /\nSentinel-2 cloudless 2016, EOX$/);
  const bare = buildVideoJob(input()).overlays[0].credit;
  assert.match(bare, /NASA SRTM$/);
});
