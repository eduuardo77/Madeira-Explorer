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
import { DRIFT_ZOOM, zoomToHold } from './videoCamera.ts';
import { END_CARD_MS, FREE_MARK_HALF, FREE_MARK_Y } from './videoOverlay.ts';
import { cameraSetup, islandCentre, TURNED_LOWER, TURNED_PITCH, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH, buildVideoJob, islandGlyph, keepPadding, prepareVideo, splitByTime, streetKey, streetPairs, sweepTimes, VIDEO_TIMING, videoFilm, type VideoJobInput } from './videoJob.ts';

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

test('a frame for every 1/VIDEO_FPS s of the video, the free end card included, each with its overlay', () => {
  const job = buildVideoJob(input());
  assert.equal(job.durationMs, videoFilm(film).durationMs + END_CARD_MS);
  assert.equal(job.frames.length, Math.floor(job.durationMs / (1000 / VIDEO_FPS)) + 1);
  assert.equal(job.overlays.length, job.frames.length);
  for (let i = 1; i < job.frames.length; i += 1) assert.ok(job.frames[i][0] > job.frames[i - 1][0]);
  for (const [, lon, lat, zoom] of job.frames) assert.ok(Number.isFinite(lon) && Number.isFinite(lat) && Number.isFinite(zoom));
});

test('paid: no end card, so the video is the film as the video times it', () => {
  const job = buildVideoJob(input({ tier: 'paid' }));
  assert.equal(job.durationMs, videoFilm(film).durationMs);
  assert.ok(job.overlays.every((o) => o.endCard === null));
});

test('the camera is MapLibre zoom (one less than the film planner\'s) holds its place through the end card and only drifts in', () => {
  const job = buildVideoJob(input());
  const last = job.frames[job.frames.length - 1];
  const atFilmEnd = job.frames.find(([t]) => t >= film.durationMs)!;
  assert.deepEqual(last.slice(1, 3), atFilmEnd.slice(1, 3));
  assert.ok(last[3] >= atFilmEnd[3] && last[3] - atFilmEnd[3] <= DRIFT_ZOOM);
  assert.ok(job.frames.every(([, , , zoom]) => zoom > 0 && zoom < 16));
});

test('the close camera is a different, closer path', () => {
  const normal = buildVideoJob(input());
  const close = buildVideoJob(input({ choices: { info: 'discreet', camera: 'close' } }));
  // Closest where the pen is slow; where it races, it pulls back rather than slide (T-367).
  const closest = (job: typeof normal) => Math.max(...job.frames.map((f) => f[3]));
  assert.ok(closest(close) > closest(normal));
  assert.ok(close.frames.some((f, i) => Math.abs(f[1] - normal.frames[i][1]) > 1e-4));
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

test('free: the day camera keeps the road above the mark; paid keeps the old frame (T-338)', () => {
  for (const info of ['full', 'discreet', 'none'] as const) {
    const roadFoot = VIDEO_HEIGHT - keepPadding(info, 'free').bottom;
    assert.ok(roadFoot < FREE_MARK_Y[info] - FREE_MARK_HALF, `${info}: road above the mark`);
    assert.ok(keepPadding(info, 'paid').bottom <= keepPadding(info, 'free').bottom);
  }
  assert.equal(keepPadding('discreet', 'paid').bottom, 28);
});

test('the close holds the whole trip clear of the sides as seen tilted, the drift included (T-339)', () => {
  const lons = roads.flatMap((r) => r.points.map((p) => p.lon));
  const lats = roads.flatMap((r) => r.points.map((p) => p.lat));
  const whole: [number, number, number, number] = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
  for (const info of ['full', 'discreet', 'none'] as const) {
    const job = buildVideoJob(input({ choices: { info, camera: 'normal' } }));
    for (const [t, lon, lat, zoom] of job.frames) {
      if (t < film.durationMs - 1) continue;
      // MapLibre zoom is one less than Google's.
      const room = zoomToHold({ lon, lat, zoom: zoom + 1 }, whole, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, { left: 27, right: 27 }, cameraSetup('normal', 2).pitch, cameraSetup('normal', 2).lower);
      assert.ok(zoom + 1 <= room + 1e-6, `${info}: cut at ${t}`);
    }
  }
});

test('the whole trip is framed flatter and lower (option C, T-340); a day and the close camera are lowered their own way', () => {
  const trip = buildVideoJob(input());
  assert.ok(trip.frames.every((f) => f[5] === 35 && f[6] === 120));
  assert.deepEqual(cameraSetup('normal', 1), { ...cameraSetup('normal', 1), pitch: TURNED_PITCH, lower: TURNED_LOWER, turned: true });
  const close = buildVideoJob(input({ choices: { info: 'discreet', camera: 'close' } }));
  assert.ok(close.frames.every((f) => f[5] === 60 && f[6] === 150));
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

test('a day on Normal: the turned camera faces in from the sea, turning slowly (T-367)', () => {
  // One day: the first road only, on the south side of an island whose middle is north of it.
  const day = buildVideoJob(input({ roads: [roads[0]], lastTs: T0 + 3_600_000, islandOutlines: [[[9.9, 39.95], [10.3, 39.95], [10.3, 40.3], [9.9, 40.3]]] }));
  assert.ok(day.frames.every((f) => f[5] === TURNED_PITCH && f[6] === TURNED_LOWER));
  // The road is south of the middle, so the camera looks north, in from the sea.
  const mid = day.frames[Math.floor(day.frames.length / 2)];
  assert.ok(Math.abs(((mid[4] % 360) + 360) % 360) < 30 || Math.abs(((mid[4] % 360) + 360) % 360 - 360) < 30, String(mid[4]));
  for (let i = 1; i < day.frames.length; i += 1) assert.ok(Math.abs(day.frames[i][4] - day.frames[i - 1][4]) <= 30 / VIDEO_FPS + 1e-6);
  // The whole trip stays north up.
  assert.ok(buildVideoJob(input()).frames.every((f) => f[4] === 0));
});

test('the island the trip is on joins up from its outlines; one across the sea does not (T-367)', () => {
  const west = [[0, 0], [1, 0], [1, 1], [0, 1]] as [number, number][];
  const east = [[0.9, 0], [2, 0], [2, 1], [0.9, 1]] as [number, number][];
  const far = [[5, 5], [6, 5], [6, 6], [5, 6]] as [number, number][];
  assert.deepEqual(islandCentre([west, east, far], [0.2, 0.2, 0.4, 0.4]), { lon: 1, lat: 0.5 });
  assert.deepEqual(islandCentre([], [0, 0, 2, 2]), { lon: 1, lat: 1 });
});

test('the credit names who made the terrain, from the caller; the old pack\'s source when none is given (T-367)', () => {
  assert.match(buildVideoJob(input({ relief: 'Someone' })).overlays[0].credit, /Someone/);
  assert.match(buildVideoJob(input()).overlays[0].credit, /NASA SRTM/);
});

test('a town street\'s stretches reach the job as `s`, kept through the cut by time (T-367)', () => {
  const cut = splitByTime([[0, 0], [1, 0], [2, 0]], [0, 100, 110], 30, [1, 0]);
  assert.deepEqual(cut.flags, [1, 1, 1, 1, 0]);
  assert.equal(cut.coordinates.length, cut.flags!.length + 1);
  // The first road's second half a street: its stretches carry s = 1, the rest 0.
  const pts = roads[0].points.map((p, i) => (i > roads[0].points.length / 2 ? { ...p, street: true as const } : p));
  const keys = streetPairs([{ points: pts }, roads[1]]);
  assert.ok(keys.has(streetKey([pts[pts.length - 2].lon, pts[pts.length - 2].lat], [pts[pts.length - 1].lon, pts[pts.length - 1].lat])));
  const job = buildVideoJob(input({ roads: [{ points: pts }, roads[1]], streets: keys }));
  const flags = job.strokes.flatMap((s) => s.s ?? []);
  assert.ok(flags.includes(1) && flags.includes(0));
  assert.ok(job.strokes.every((s) => s.s === undefined || s.s.length === s.c.length - 1));
  assert.ok(buildVideoJob(input()).strokes.every((s) => s.s === undefined));
});

test('the video is its own length: opens on the pen, draws in 10 s at most, closes in 3.2 s (T-367)', () => {
  const long = { ...film, scenes: film.scenes.map((s) => (s.kind === 'draw' ? { ...s, durationMs: 14_000 } : s)) };
  const timed = videoFilm(long);
  const [open, draw, close] = timed.scenes;
  assert.equal(open.durationMs, VIDEO_TIMING.openMs);
  assert.equal(draw.startMs, VIDEO_TIMING.openMs);
  assert.equal(draw.durationMs, VIDEO_TIMING.drawMaxMs);
  assert.equal(close.startMs, VIDEO_TIMING.openMs + VIDEO_TIMING.drawMaxMs);
  assert.equal(timed.durationMs, VIDEO_TIMING.openMs + VIDEO_TIMING.drawMaxMs + VIDEO_TIMING.closeMs);
  // A short one keeps its drawing.
  const shortDraw = film.scenes.find((s) => s.kind === 'draw')!.durationMs;
  assert.equal(videoFilm(film).scenes[1].durationMs, Math.min(shortDraw, VIDEO_TIMING.drawMaxMs));
});
