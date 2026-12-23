/**
 * Tests for the job the native video view plays and exports (T-329).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import type { TimedRoad } from './pacedFilm.ts';
import { verticalReach, zoomToHoldPoints } from './videoCamera.ts';
import { headAt } from './pacedFilm.ts';
import { tripDays } from './tripDays.ts';
import { DRAW_FROM_MS, DRAW_TO_MS, NORTH_UP_MS, TRIP_VIDEO_MS } from './tripTimeline.ts';
import { DAY_FLOOR, DAY_ROAD_TOP, HOLD_PADDING, KEEPSAKE_HOLD_BOTTOM, KEEPSAKE_HOLD_TOP, OPENING_ROOM, QUIET_SWEEP_MS, VIDEO_FPS, VIDEO_HEIGHT, VIDEO_WIDTH, buildVideoJob, prepareVideo, splitByTime, sweepTimes, type VideoJob, type VideoJobInput } from './videoJob.ts';

const T0 = Date.parse('2026-10-01T09:00:00Z');
const dayKey = (ts: number) => new Date(ts).toISOString().slice(0, 10);

function eastward(lat: number, lon: number, metres: number, startTs: number): TimedRoad {
  const degPerM = 1 / (111_320 * Math.cos((lat * Math.PI) / 180));
  const points = [];
  for (let m = 0, i = 0; m <= metres; m += 50, i += 1) points.push({ ts: startTs + i * 5000, lat, lon: lon + m * degPerM });
  return { points };
}

const roads = [eastward(40, 10, 6000, T0), eastward(40.05, 10, 3000, T0 + 86_400_000)];
const input = (overrides: Partial<VideoJobInput> = {}): VideoJobInput => ({
  roads,
  awards: [{ placeId: 'a', awardedTs: roads[0].points[40].ts }],
  places: new Map([['a', { name: 'A place', lon: 10.02, lat: 40, svg: '<svg/>', tiltDeg: 3 }]]),
  totalKm: 9,
  firstTs: T0,
  dayCount: 2,
  dayKey,
  language: 'pt',
  title: 'Somewhere',
  sharePercent: 13,
  ...overrides,
});

test('15 s for every trip, a frame every 1/VIDEO_FPS s, each with its overlay (T-369)', () => {
  const job = buildVideoJob(input());
  assert.equal(job.durationMs, TRIP_VIDEO_MS);
  assert.equal(job.frames.length, Math.floor(TRIP_VIDEO_MS / (1000 / VIDEO_FPS)) + 1);
  assert.equal(job.overlays.length, job.frames.length);
  for (let i = 1; i < job.frames.length; i += 1) assert.ok(job.frames[i][0] > job.frames[i - 1][0]);
  for (const f of job.frames) assert.ok(f.every(Number.isFinite));
});

test('the stamps the overlay shows travel in the job as images, with their tilt (D-119: never redrawn)', () => {
  const job = buildVideoJob(input());
  const named = new Set(job.overlays.flatMap((o) => [o.stamp?.placeId, ...(o.keepsake?.stamps ?? [])]).filter((id): id is string => id !== undefined));
  assert.deepEqual(job.stamps.map((s) => s.id).sort(), [...named].sort());
  assert.deepEqual(job.stamps, [{ id: 'a', svg: '<svg/>', tiltDeg: 3 }]);
  assert.deepEqual(buildVideoJob(input({ awards: [], places: new Map() })).stamps, []);
});

test('the days are the trip viewer\'s, on the opening and the last card: days at home between two outings are not counted', () => {
  // Out on the first day and again 89 days later, the trip open all along: the
  // video said "90 dias" where the viewer has two pages (22 Dec 2026).
  const midnight = (ts: number) => ts - (ts % 86_400_000);
  const out = [roads[0], eastward(40.05, 10, 3000, T0 + 89 * 86_400_000)];
  const pages = tripDays(out.map((road) => ({ faded: false, points: [...road.points] })), [], midnight);
  const job = buildVideoJob(input({ roads: out, dayCount: pages.length }));
  assert.equal(job.overlays[0].opening![0], '2 dias.');
  assert.match(job.overlays[job.overlays.length - 1].keepsake!.stats, / · 2 dias( · |$)/);
});

test('a video of one day says one day, on the opening and the last card', () => {
  const job = buildVideoJob(input({ dayCount: 1 }));
  assert.equal(job.overlays[0].opening![0], '1 dia.');
  assert.match(job.overlays[job.overlays.length - 1].keepsake!.stats, / · 1 dia( · |$)/);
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

test('a job built from a prepared video is the job built from scratch', () => {
  const base = input();
  assert.deepEqual(buildVideoJob(base, prepareVideo(base)), buildVideoJob(base));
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

test('the credits name who made the map, the terrain and the satellite ground, on the last card (D-119)', () => {
  const last = buildVideoJob(input({ relief: 'Someone', imagery: 'Sentinel-2 cloudless 2016, EOX' })).overlays.at(-1)!;
  const credits = last.keepsake!.credits.join('\n');
  for (const maker of ['OpenStreetMap', 'Someone', 'Sentinel-2 cloudless 2016, EOX']) assert.ok(credits.includes(maker), maker);
  assert.match(buildVideoJob(input()).overlays.at(-1)!.keepsake!.credits[0], /NASA SRTM$/);
});

test('a trip along one coast swings: the turn is judged against the island, not the trip (T-369)', () => {
  // 12 km out along the south of a 22 km island and back a little inland, as the
  // day trip did: judged against its own middle, the pen goes round it and the camera turned 360.
  const degPerM = 1 / (111_320 * Math.cos((39.96 * Math.PI) / 180));
  const points: { ts: number; lat: number; lon: number }[] = [];
  for (let m = 0, i = 0; m <= 24_000; m += 50, i += 1) {
    const east = m <= 12_000 ? m : 24_000 - m;
    points.push({ ts: T0 + i * 5000, lat: 39.96 + (m <= 12_000 ? 0 : 400) / 111_320, lon: 10.03 + east * degPerM });
  }
  const island = { west: 10, south: 39.95, east: 10.26, north: 40.15 };
  const turnOf = (withIsland: boolean) => Math.max(...buildVideoJob(input({ roads: [{ points }], awards: [], ...(withIsland ? { island } : {}) })).frames.map((f) => Math.abs(f[4])));
  assert.ok(turnOf(true) <= 30 + 1e-6, `turned to ${turnOf(true)}`);
  // The fixture is one that turns when the island is not known.
  assert.ok(turnOf(false) > 300);
});

test('with its island known, every frame holds the whole island, and the pen stays below the words (T-369)', () => {
  // A 22 by 22 km island; a walk near its north-west edge, the hardest place for the pen.
  const island = { west: 10, south: 39.95, east: 10.26, north: 40.15 };
  const walk = [eastward(40.12, 10.05, 3000, T0)];
  const made = input({ roads: walk, island, awards: [] });
  const prepared = prepareVideo(made);
  const job = buildVideoJob(made, prepared);
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };
  const ellipse = Array.from({ length: 24 }, (_, a): [number, number] => [10.13 + 0.13 * Math.cos((a / 24) * 2 * Math.PI), 40.05 + 0.1 * Math.sin((a / 24) * 2 * Math.PI)]);
  for (const [t, lon, lat, zoom, bearing, pitch, lower] of job.frames) {
    // The island: at the opening and the close, held with the room the words leave;
    // on the last card, between its figures and its "Feito com" mark (T-377).
    if (t <= 1_000 || t >= NORTH_UP_MS + 300) {
      const bottom = t <= 1_000 ? 0 : KEEPSAKE_HOLD_BOTTOM - 2;
      const top = (t <= 1_000 ? HOLD_PADDING.top : KEEPSAKE_HOLD_TOP) - 12;
      const room = zoomToHoldPoints({ lon, lat, zoom: 0 }, ellipse, viewport, { top, bottom, left: 0, right: 0 }, pitch, lower, bearing);
      assert.ok(zoom + 1 <= room + 1e-6, `island cut at ${t}`);
    }
    // The pen: always on screen, under the words.
    const pen = headAt(prepared.paced, t);
    if (pen === null) continue;
    const room = zoomToHoldPoints({ lon, lat, zoom: 0 }, [[pen.lon, pen.lat]], viewport, { top: HOLD_PADDING.top - 12, bottom: 0, left: 0, right: 0 }, pitch, lower, bearing);
    assert.ok(zoom + 1 <= room + 1e-6, `pen off at ${t}`);
  }
});

test('without its island, a walk of a few hundred metres is held as wide as one of a few km (MIN_HOLD_KM)', () => {
  const zoomOf = (metres: number) => {
    const job = buildVideoJob(input({ roads: [eastward(40, 10, metres, T0)], awards: [] }));
    return job.frames[Math.round(job.frames.length / 2)][3];
  };
  assert.ok(Math.abs(zoomOf(300) - zoomOf(1500)) < 0.05, `${zoomOf(300)} against ${zoomOf(1500)}`);
});

test('the island sits under the opening\'s title, and low in the frame while the pen draws (T-369, 17 Dec)', () => {
  // A 40 by 22 km island, wider than tall, as Madeira is; a day across its middle.
  const island = { west: 10, south: 39.95, east: 10.47, north: 40.15 };
  const made = input({ roads: [eastward(40.05, 10.05, 30000, T0)], island, awards: [] });
  const job = buildVideoJob(made);
  const viewport = { width: VIDEO_WIDTH, height: VIDEO_HEIGHT };
  const ellipse = Array.from({ length: 48 }, (_, a): [number, number] => [10.235 + 0.235 * Math.cos((a / 48) * 2 * Math.PI), 40.05 + 0.1 * Math.sin((a / 48) * 2 * Math.PI)]);
  const screenY = (f: VideoJob['frames'][number]) => {
    const [, lon, lat, zoom, bearing, pitch, lower] = f;
    const reach = verticalReach({ lon, lat, zoom: zoom + 1 }, ellipse, viewport, pitch, bearing)!;
    return { top: VIDEO_HEIGHT / 2 + lower / 2 + reach.minY, bottom: VIDEO_HEIGHT / 2 + lower / 2 + reach.maxY };
  };
  for (const f of job.frames) {
    const y = screenY(f);
    // The title ends near 245 points: the coast never above it (relief has OPENING_ROOM's margin).
    if (f[0] < DRAW_FROM_MS) assert.ok(y.top >= 250, `the island at ${y.top.toFixed(0)} under the title at ${f[0]} ms`);
    // Drawing: the island reaches into the frame's bottom 40%.
    if (f[0] >= DRAW_FROM_MS + 600 && f[0] <= DRAW_TO_MS) assert.ok(y.bottom >= 0.6 * VIDEO_HEIGHT, `the island ends at ${y.bottom.toFixed(0)} at ${f[0]} ms`);
  }
  // Turned end on (a day up to the north coast turns), an island taller than its
  // room keeps its top under the words; the frame's foot crops it instead (3 points:
  // the camera holds a 24-sided island, this test a 48-sided one).
  const up: TimedRoad = { points: Array.from({ length: 61 }, (_, k) => ({ ts: T0 + k * 20_000, lat: 39.97 + (0.16 * k) / 60, lon: 10.2 })) };
  const down: TimedRoad = { points: Array.from({ length: 61 }, (_, k) => ({ ts: T0 + 1_500_000 + k * 20_000, lat: 40.13 - (0.16 * k) / 60, lon: 10.247 })) };
  const turned = buildVideoJob(input({ roads: [up, down], island, awards: [] }));
  for (const f of turned.frames) {
    if (f[0] >= DRAW_FROM_MS + 900 && f[0] <= DRAW_TO_MS) assert.ok(screenY(f).top >= HOLD_PADDING.top - 3, `the island rises to ${screenY(f).top.toFixed(0)} at ${f[0]} ms, bearing ${f[4].toFixed(0)}`);
  }
  // The opening is bigger than the drawing's hold, and wider than the frame.
  assert.ok(job.frames[30][3] > job.frames[Math.round(job.frames.length / 2)][3] - 0.7 + 0.1);
  assert.ok(OPENING_ROOM.left < 0 && OPENING_ROOM.right < 0);
});

/** The longest the bearing stays within 2 degrees while the pen draws, ms. */
function longestHoldMs(job: VideoJob): number {
  const drawing = job.frames.filter((f) => f[0] >= DRAW_FROM_MS && f[0] <= DRAW_TO_MS);
  let longest = 0;
  for (let a = 0; a < drawing.length; a += 1) {
    let lo = drawing[a][4];
    let hi = lo;
    let b = a;
    while (b + 1 < drawing.length) {
      const next = drawing[b + 1][4];
      if (Math.max(hi, next) - Math.min(lo, next) > 2) break;
      lo = Math.min(lo, next);
      hi = Math.max(hi, next);
      b += 1;
    }
    longest = Math.max(longest, drawing[b][0] - drawing[a][0]);
  }
  return longest;
}

test('a day that reaches the north coast turns to see it from the north; no camera holds 2 s while drawing (T-369, 17 Dec)', () => {
  // A 40 by 22 km island; a day from the south coast up to the north coast and back, a third of its width.
  const island = { west: 10, south: 39.95, east: 10.47, north: 40.15 };
  const north = (lat0: number, lat1: number, lon: number, startTs: number): TimedRoad => {
    const points = [];
    for (let k = 0; k <= 60; k += 1) points.push({ ts: startTs + k * 20_000, lat: lat0 + ((lat1 - lat0) * k) / 60, lon });
    return { points };
  };
  const upAndBack = [north(39.97, 40.13, 10.2, T0), eastward(40.13, 10.2, 4000, T0 + 1_300_000), north(40.13, 39.97, 10.247, T0 + 1_500_000)];
  const job = buildVideoJob(input({ roads: upAndBack, island, awards: [] }));
  const bearings = job.frames.map((f) => f[4]);
  assert.ok(Math.abs(Math.abs(bearings[bearings.length - 1] - bearings[0]) - 360) < 1, `a whole turn: ${bearings[0]} to ${bearings[bearings.length - 1]}`);
  // While the pen is on the north coast, the camera faces south, more or less (seen from the north).
  const prepared = prepareVideo(input({ roads: upAndBack, island, awards: [] }));
  const onNorth = job.frames.filter((f) => { const p = headAt(prepared.paced, f[0]); return p !== null && p.lat > 40.12; });
  assert.ok(onNorth.length > 0);
  assert.ok(onNorth.some((f) => Math.abs(((((f[4] % 360) + 360) % 360) - 180)) < 60), 'seen from the north');
  assert.ok(longestHoldMs(job) <= 2_000, `held ${longestHoldMs(job)} ms`);
  // A day in the south swings, and still never holds; the fixture trip turns, and never holds.
  const south = buildVideoJob(input({ roads: [eastward(39.97, 10.1, 8000, T0)], island, awards: [] }));
  assert.ok(longestHoldMs(south) <= 2_000, `the swing held ${longestHoldMs(south)} ms`);
  assert.ok(Math.max(...south.frames.map((f) => Math.abs(f[4]))) <= 30 + 1e-6);
  assert.ok(longestHoldMs(buildVideoJob(input())) <= 2_000);
  // One whole turn at most: a start a hair west of north once counted two (720 degrees).
  for (const job of [buildVideoJob(input()), buildVideoJob(input({ island }))]) {
    const b = job.frames.map((f) => f[4]);
    assert.ok(Math.abs(b[b.length - 1] - b[0]) <= 361, `turned ${b[b.length - 1] - b[0]}`);
  }
});

test('the road is whole and the km at its total before the percentage comes (T-369, 17 Dec)', () => {
  const job = buildVideoJob(input({ sharePercent: 13 }));
  const lastRoad = Math.max(...job.strokes.flatMap((s) => s.t));
  const firstPercent = job.overlays.findIndex((o) => o.number !== null && o.number.value.endsWith('%'));
  assert.ok(firstPercent > 0);
  const percentAt = job.frames[firstPercent][0];
  assert.ok(lastRoad < percentAt - 300, `road until ${lastRoad}, percentage at ${percentAt}`);
  // The frame before the percentage shows the full km, as the opening said it.
  const before = job.overlays[firstPercent - 1];
  assert.equal(before.number!.value, job.overlays[0].opening![1].replace(/\D/g, ''));
  assert.ok(job.overlays.slice(0, firstPercent).every((o) => o.stamp === null || job.frames[job.overlays.indexOf(o)][0] < percentAt));
});

// --- a day's video comes closer (T-374, D-119 amended 22 Dec 2026) ---------------------

/** An island 64 km by 30 km, about Madeira's size, at this file's made-up place. */
const ISLAND = { west: 9.7, south: 39.9, east: 10.45, north: 40.17 };
const ringOf = (box: typeof ISLAND) => Array.from({ length: 24 }, (_, a): [number, number] => [
  (box.west + box.east) / 2 + (Math.cos((a / 12) * Math.PI) * (box.east - box.west)) / 2,
  (box.south + box.north) / 2 + (Math.sin((a / 12) * Math.PI) * (box.north - box.south)) / 2,
]);
const dayInput = (metres: number, lat = 39.93, lon = 10) => {
  const road = eastward(lat, lon, metres, T0);
  return input({ roads: [road], awards: [], places: new Map(), dayCount: 1, sharePercent: null, island: ISLAND });
};
const zoomAt = (job: VideoJob, atMs: number) => job.frames[Math.round((atMs / 1000) * VIDEO_FPS)][3];

test('a short day is seen closer while it is drawn, and its opening and last card keep the whole island (T-374)', () => {
  const day = dayInput(9000);
  const today = buildVideoJob(day);
  const closer = buildVideoJob({ ...day, oneDay: true });
  assert.ok(zoomAt(closer, 7000) - zoomAt(today, 7000) > 0.6, `${zoomAt(today, 7000)} to ${zoomAt(closer, 7000)}`);
  for (const [i, f] of closer.frames.entries()) {
    if (f[0] > 1_000 && f[0] < NORTH_UP_MS) continue;
    for (let k = 0; k < f.length; k += 1) assert.ok(Math.abs(f[k] - today.frames[i][k]) < (k === 6 ? 1 : 0.02), `field ${k} at ${f[0]}`);
  }
});

test('the closer camera is back by the last card: its road comes no lower over the credits than the whole island\'s (T-374)', () => {
  const day = dayInput(9000);
  const points = day.roads[0].points.map((p): [number, number] => [p.lon, p.lat]);
  const foot = ([, lon, lat, zoom, bearing, pitch, lower]: VideoJob['frames'][number]) =>
    lower / 2 + verticalReach({ lon, lat, zoom: zoom + 1 }, points, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, pitch, bearing)!.maxY;
  const today = buildVideoJob(day).frames;
  buildVideoJob({ ...day, oneDay: true }).frames.forEach((f, i) => {
    if (f[0] >= 13_000) assert.ok(foot(f) - foot(today[i]) < 2, `${(foot(f) - foot(today[i])).toFixed(1)} points lower at ${f[0]}`);
  });
});

test('the closer camera turns and tilts as today, and never lurches (T-374)', () => {
  const day = dayInput(9000);
  const today = buildVideoJob(day);
  const closer = buildVideoJob({ ...day, oneDay: true });
  assert.deepEqual(closer.frames.map((f) => [f[4], f[5], f[7]]), today.frames.map((f) => [f[4], f[5], f[7]]));
  const rates = closer.frames.slice(1).map((f, i) => Math.abs(f[3] - closer.frames[i][3]) * VIDEO_FPS);
  assert.ok(Math.max(...rates) <= 1.6, `${Math.max(...rates).toFixed(2)} levels a second`);
});

test('a day\'s road rests above the Reels caption, under the shade, and inside the frame\'s sides (T-377)', () => {
  for (const [metres, lat, lon] of [[3000, 39.93, 10], [9000, 39.93, 10], [20000, 39.95, 10], [9000, 40.04, 10], [6000, 40, 9.72], [45000, 39.95, 9.75]] as const) {
    const day = { ...dayInput(metres, lat, lon), oneDay: true };
    const points = day.roads[0].points.map((p): [number, number] => [p.lon, p.lat]);
    for (const [t, lon2, lat2, zoom, bearing, pitch, lower] of buildVideoJob(day).frames) {
      // The opening crops the island's ends on purpose; its room gives way over 0.9 s.
      if (t < DRAW_FROM_MS + 900 || t > 12_500) continue;
      const camera = { lon: lon2, lat: lat2, zoom: zoom + 1 };
      const reach = verticalReach(camera, points, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, pitch, bearing)!;
      const [top, foot] = [reach.minY, reach.maxY].map((y) => VIDEO_HEIGHT / 2 + lower / 2 + y);
      if (t > 5_300 && t < DRAW_TO_MS) {
        assert.ok(Math.abs(foot - DAY_FLOOR) < 1, `${metres} m: the road's foot at ${foot.toFixed(1)}, ${t} ms`);
        assert.ok(top >= DAY_ROAD_TOP - 2, `${metres} m: the road's top at ${top.toFixed(1)}, ${t} ms`);
      }
      // Never out of the sides, on the way in and out too: a day at the island's end was the risk.
      const fit = zoomToHoldPoints({ ...camera, zoom: 0 }, points, { width: VIDEO_WIDTH, height: VIDEO_HEIGHT }, { top: -400, bottom: -400, left: 0, right: 0 }, pitch, 0, bearing);
      assert.ok(camera.zoom <= fit + 1e-6, `${metres} m: the day is cut at ${t} ms`);
    }
  }
});

test('the top fades behind the words only while a day is close; a whole trip, however small, keeps the island\'s camera (T-374, T-377)', () => {
  const small = dayInput(3000);
  const trip = buildVideoJob({ ...small, oneDay: false });
  assert.deepEqual(trip.frames, buildVideoJob(small).frames);
  assert.ok(trip.overlays.every((o) => o.shade === 0));
  const day = buildVideoJob({ ...small, oneDay: true });
  day.overlays.forEach((o, i) => {
    const t = day.frames[i][0];
    if (t <= DRAW_FROM_MS || t >= 12_500) assert.equal(o.shade, 0, `shaded at ${t}`);
    if (t > 5_300 && t < DRAW_TO_MS) assert.equal(o.shade, 1);
  });
});

test('a road the mountains hide from the south is seen from the north, and the camera still ends north up (T-377)', () => {
  // A ridge along the island just south of the road, 1,200 m; the road at 200 m.
  const [width, height] = [321, 151];
  const heights = new Uint8Array(width * height);
  const latOf = (j: number) => ISLAND.south + (j / (height - 1)) * (ISLAND.north - ISLAND.south);
  for (let j = 0; j < height; j += 1) for (let i = 0; i < width; i += 1) heights[j * width + i] = Math.abs(latOf(j) - 40.02) < 0.004 ? 150 : 25;
  const relief = { ...ISLAND, width, height, stepM: 8, heights, highestM: 1200 };
  const day = { ...dayInput(6000, 40.03), oneDay: true };
  const facing = (job: VideoJob, t: number) => Math.cos((job.frames[Math.round((t / 1000) * VIDEO_FPS)][4] * Math.PI) / 180);
  const blind = buildVideoJob(day);
  const sees = buildVideoJob({ ...day, heights: relief });
  assert.ok(facing(blind, 7000) > 0.8, 'without the heights it looks from the south');
  assert.ok(facing(sees, 7000) < -0.5, `it faces ${sees.frames[420][4].toFixed(0)}`);
  assert.ok(facing(sees, 14_900) > 0.999, 'north up at the close');
  assert.ok(longestHoldMs(sees) <= 2_000);
  // The same island flat hides nothing: the camera is as it was.
  assert.deepEqual(buildVideoJob({ ...day, heights: { ...relief, heights: heights.map(() => 25) } }).frames, blind.frames);
});
