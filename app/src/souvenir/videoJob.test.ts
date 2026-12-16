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
import { cameraSetup, HERO_PITCH, HERO_WIDTH, heroCamera, REVEAL_PITCH, VIDEO_CLOSE_MS, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_OPEN_MS, VIDEO_WIDTH, buildVideoJob, islandGlyph, keepPadding, prepareVideo, splitByTime, sweepTimes, type VideoJobInput } from './videoJob.ts';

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
  islandOutlines: island.map((ring) => ring.map(([lon, lat]) => [lon, lat] as [number, number])),
  tier: 'free',
  choices: { info: 'discreet', camera: 'normal' },
  ...overrides,
});

test('a frame for every 1/VIDEO_FPS s of the video, the free end card included, each with its overlay', () => {
  const job = buildVideoJob(input());
  assert.equal(job.durationMs, prepareVideo(input()).durationMs + END_CARD_MS);
  assert.equal(job.frames.length, Math.floor(job.durationMs / (1000 / VIDEO_FPS)) + 1);
  assert.equal(job.overlays.length, job.frames.length);
  for (let i = 1; i < job.frames.length; i += 1) assert.ok(job.frames[i][0] > job.frames[i - 1][0]);
  for (const [, lon, lat, zoom] of job.frames) assert.ok(Number.isFinite(lon) && Number.isFinite(lat) && Number.isFinite(zoom));
});

test('the video has its own opening and close around the film\'s pen (T-368)', () => {
  const drawMs = film.scenes.find((s) => s.kind === 'finale')!.startMs - film.scenes.find((s) => s.kind === 'draw')!.startMs;
  const prepared = prepareVideo(input());
  assert.equal(prepared.drawStartMs, VIDEO_OPEN_MS);
  assert.ok(Math.abs(prepared.finaleAtMs - prepared.drawStartMs - drawMs) < 1e-6, 'the pen exactly as long as the film\'s');
  assert.equal(prepared.durationMs, prepared.finaleAtMs + VIDEO_CLOSE_MS);
});

test('paid: no end card', () => {
  const job = buildVideoJob(input({ tier: 'paid' }));
  assert.equal(job.durationMs, prepareVideo(input()).durationMs);
  assert.ok(job.overlays.every((o) => o.endCard === null));
});

const island = [[[10, 40], [10.2, 40], [10.2, 40.1], [10, 40.1]]] as const;
const islandBox: [number, number, number, number] = [10, 40, 10.2, 40.1];

test('the camera is MapLibre zoom (one less than the film planner\'s), holds on the island through the end card and only drifts in', () => {
  const job = buildVideoJob(input());
  const prepared = prepareVideo(input());
  const last = job.frames[job.frames.length - 1];
  const settled = job.frames.find(([t]) => t >= prepared.finaleAtMs + 2000)!;
  assert.deepEqual(last.slice(1, 3), settled.slice(1, 3));
  assert.ok(last[3] >= settled[3] && last[3] - settled[3] <= DRIFT_ZOOM + 1e-9);
  assert.ok(job.frames.every(([, , , zoom]) => zoom > 0 && zoom < 16));
});

test('the opening comes down onto the island from above and the close returns to it, tilted HERO_PITCH (T-368)', () => {
  const job = buildVideoJob(input());
  const hero = heroCamera(islandBox);
  const first = job.frames[0];
  const last = job.frames[job.frames.length - 1];
  assert.ok(Math.abs(first[5] - REVEAL_PITCH) < 0.01, 'nearly straight down at first');
  assert.ok(first[3] < hero.zoom - 1 - 0.3, 'and further out');
  assert.ok(Math.abs(last[5] - HERO_PITCH) < 0.01 && last[6] === 0);
  assert.ok(Math.abs(last[1] - hero.lon) < 1e-9 && Math.abs(last[2] - hero.lat) < 1e-9);
  // While the pen draws, the path's own tilt and lowering.
  const mid = job.frames.find(([t]) => t >= (prepareVideo(input()).drawStartMs + prepareVideo(input()).finaleAtMs) / 2)!;
  assert.equal(mid[5], cameraSetup('normal', 2).pitch);
  assert.equal(mid[6], cameraSetup('normal', 2).lower);
});

test('the hero framing puts the island across about HERO_WIDTH of the frame, seen tilted (T-368)', () => {
  const hero = heroCamera(islandBox);
  const side = (VIDEO_WIDTH * (1 - HERO_WIDTH)) / 2;
  // It fits inside the sides at that zoom, and a little closer would not.
  const room = zoomToHold(hero, islandBox, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, { left: side, right: side }, HERO_PITCH, 0);
  assert.ok(Math.abs(hero.zoom - room) < 0.01);
  const wider = zoomToHold(hero, islandBox, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, { left: side - 18, right: side - 18 }, HERO_PITCH, 0);
  assert.ok(wider > hero.zoom, 'a frame 10% wider would hold it closer: width, not height, sets it');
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

test('while the pen draws, the whole trip is framed flatter and lower (option C, T-340); a day and the close camera are lowered their own way', () => {
  const prepared = prepareVideo(input());
  const drawing = (job: ReturnType<typeof buildVideoJob>) =>
    job.frames.filter(([t]) => t >= prepared.drawStartMs + 1500 && t <= prepared.finaleAtMs - 400);
  assert.ok(drawing(buildVideoJob(input())).every((f) => f[5] === 35 && f[6] === 120));
  assert.deepEqual(cameraSetup('normal', 1), { ...cameraSetup('normal', 1), pitch: 50, lower: 200 });
  const close = buildVideoJob(input({ choices: { info: 'discreet', camera: 'close' } }));
  assert.ok(drawing(close).every((f) => f[5] === 60 && f[6] === 150));
});

test('the job says where the pen passed each stamp, for its dots', () => {
  const job = buildVideoJob(input());
  assert.equal(job.places.length, 1);
  const award = roads[0].points[40];
  assert.ok(Math.abs(job.places[0][0] - award.lon) < 1e-3 && Math.abs(job.places[0][1] - award.lat) < 1e-3);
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
