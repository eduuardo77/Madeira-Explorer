/**
 * The trip video shows nothing inside the mask round the place the trip slept
 * (D-040, T-369): not the line, and not a hole in the mist.
 *
 * The renderer clears the mist along the job's strokes and nothing else
 * (`renderer.js` `clearMist` and the opening's `mist.all`, both from
 * `job.strokes`; `videoMist.clearedBetween` is the same rule). So a line kept
 * out of the circle keeps the mist's holes centred off it as well: a hole with
 * no road would point at the hotel, and there is none.
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { MASK_RADIUS_M } from './accommodation.ts';
import { clipOutsideCircle, type TimedPoint } from '../matching/roadTrace.ts';
import { clearedBetween } from './videoMist.ts';
import { buildVideoJob, type VideoJob, type VideoJobInput } from './videoJob.ts';
import { videoRoads } from './videoRoads.ts';

const HOTEL = { lat: 32.65, lon: -16.91 };
const T0 = Date.parse('2026-10-01T09:00:00Z');
const KX = 111_320 * Math.cos((HOTEL.lat * Math.PI) / 180);
const KY = 110_540;
const toXY = (lon: number, lat: number): [number, number] => [(lon - HOTEL.lon) * KX, (lat - HOTEL.lat) * KY];
const fromXY = (x: number, y: number) => ({ lon: HOTEL.lon + x / KX, lat: HOTEL.lat + y / KY });

/**
 * A trip that starts at the hotel's door, drives away east, comes back round
 * the hotel on a bend just outside the mask (where simplifying cuts corners),
 * and goes back in to the door.
 */
function tripThroughTheHotel(): TimedPoint[][] {
  const pts: TimedPoint[] = [];
  let ts = T0;
  const push = (x: number, y: number) => pts.push({ ...fromXY(x, y), ts: (ts += 4000) });
  for (let x = 0; x <= 3000; x += 40) push(x, 0);
  for (let a = 0; a <= Math.PI; a += Math.PI / 90) push(Math.cos(a) * 3000, Math.sin(a) * 3000);
  for (let x = -3000; x <= -330; x += 40) push(x, 0);
  // The bend: a lane hugging the mask, 300.2 to 302.7 m from the hotel, half way
  // round, every metre or so: the 3 m simplifier keeps 17 of its 400 points
  // and its chords cut about a metre inside (measured 16 Dec 2026).
  for (let a = Math.PI; a <= 2 * Math.PI; a += Math.PI / 400) {
    const r = 300.2 + 2.5 * Math.abs(Math.sin(3 * a));
    push(Math.cos(a) * r, Math.sin(a) * r);
  }
  for (let x = 330; x >= 0; x -= 20) push(x, 0);
  // As the export masks it: clipped round the hotel.
  return clipOutsideCircle(pts, HOTEL, MASK_RADIUS_M);
}

/** The closest a segment from a to b comes to the hotel, metres. */
function closest(a: readonly [number, number], b: readonly [number, number]): number {
  const [ax, ay] = toXY(a[0], a[1]);
  const [bx, by] = toXY(b[0], b[1]);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const u = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2));
  return Math.hypot(ax + u * dx, ay + u * dy);
}

/** The job's points are whole 1e-5 degrees: at most about 0.72 m off the line they stand for here. */
const ROUNDING_M = 0.75;

function jobFor(roads: VideoJobInput['roads']): VideoJob {
  const all = roads.flatMap((r) => r.points);
  return buildVideoJob({
    roads,
    awards: [],
    places: new Map(),
    totalKm: 20,
    firstTs: all[0].ts,
    lastTs: all[all.length - 1].ts,
    dayKey: (ts) => new Date(ts).toISOString().slice(0, 10),
    language: 'pt',
    title: 'Somewhere',
    sharePercent: null,
    mist: { box: { west: -16.99, south: 32.6, east: -16.85, north: 32.7 }, width: 400, height: 300 },
  });
}

test('the masked trip really does reach the hotel and bend round it (the test can fail)', () => {
  const raw = tripThroughTheHotel();
  const near = Math.min(...raw.flatMap((line) => line.map((p) => Math.hypot(...toXY(p.lon, p.lat)))));
  assert.ok(near < MASK_RADIUS_M + 1, `the export reaches the mask's edge: ${near.toFixed(1)} m`);
});

test('the video roads stay out of the mask exactly, before any rounding', () => {
  let worst = Infinity;
  for (const road of videoRoads(tripThroughTheHotel(), [HOTEL], MASK_RADIUS_M)) {
    for (let k = 1; k < road.points.length; k += 1) {
      const a = road.points[k - 1];
      const b = road.points[k];
      worst = Math.min(worst, closest([a.lon, a.lat], [b.lon, b.lat]));
    }
  }
  // A whisker for floating point and the clip's own projection, not a metre.
  assert.ok(worst >= MASK_RADIUS_M - 0.05, `${worst.toFixed(3)} m`);
});

test('no line of the video comes inside the mask, simplified or not (D-040)', () => {
  const job = jobFor(videoRoads(tripThroughTheHotel(), [HOTEL], MASK_RADIUS_M));
  let worst = Infinity;
  for (const stroke of job.strokes) {
    for (let k = 1; k < stroke.c.length; k += 1) {
      const a: [number, number] = [stroke.c[k - 1][0] / 1e5, stroke.c[k - 1][1] / 1e5];
      const b: [number, number] = [stroke.c[k][0] / 1e5, stroke.c[k][1] / 1e5];
      worst = Math.min(worst, closest(a, b));
    }
  }
  assert.ok(worst >= MASK_RADIUS_M - ROUNDING_M, `a line ${worst.toFixed(1)} m from the hotel`);
});

test('no hole in the mist inside the mask: it clears along the strokes alone, at every frame and at the opening', () => {
  const job = jobFor(videoRoads(tripThroughTheHotel(), [HOTEL], MASK_RADIUS_M));
  // The renderer's two ways of clearing: everything at once (the opening), and frame by frame.
  const clocks = job.frames.map((f) => f[7]);
  const pieces: [number, number][][] = [...clearedBetween(job.strokes, -Infinity, Infinity)];
  for (let i = 1; i < clocks.length; i += 1) if (clocks[i] >= clocks[i - 1]) pieces.push(...clearedBetween(job.strokes, clocks[i - 1], clocks[i]));
  let worst = Infinity;
  for (const line of pieces) for (let k = 1; k < line.length; k += 1) worst = Math.min(worst, closest(line[k - 1], line[k]));
  assert.ok(Number.isFinite(worst), 'the mist was cleared somewhere');
  assert.ok(worst >= MASK_RADIUS_M - ROUNDING_M, `the mist cleared ${worst.toFixed(1)} m from the hotel`);
});

test('the pen never stands inside the mask either', () => {
  const job = jobFor(videoRoads(tripThroughTheHotel(), [HOTEL], MASK_RADIUS_M));
  for (const o of job.overlays) {
    if (o.head === null) continue;
    for (const p of [[o.head.lon, o.head.lat] as const, ...o.head.tail]) {
      assert.ok(Math.hypot(...toXY(p[0], p[1])) >= MASK_RADIUS_M - ROUNDING_M);
    }
  }
});

test('without the second clip, simplifying the masked line would cut into the mask (why videoRoads clips twice)', () => {
  // The same pipeline with the clip after simplifying left out.
  const once = videoRoads(tripThroughTheHotel(), [], MASK_RADIUS_M);
  let worst = Infinity;
  for (const road of once) for (let k = 1; k < road.points.length; k += 1) {
    const a = road.points[k - 1];
    const b = road.points[k];
    worst = Math.min(worst, closest([a.lon, a.lat], [b.lon, b.lat]));
  }
  assert.ok(worst < MASK_RADIUS_M - ROUNDING_M, `simplified alone: ${worst.toFixed(2)} m`);
});

test('a day trip with no night recorded: the video roads keep 300 m off where it began and where it ended (T-369)', () => {
  // Out of the door, 6 km east, back west to a second door: the masks are both ends.
  const pts: TimedPoint[] = [];
  let ts = T0;
  for (let x = 0; x <= 6000; x += 25) pts.push({ ...fromXY(x, 0), ts: (ts += 3000) });
  for (let x = 6000; x >= 2000; x -= 25) pts.push({ ...fromXY(x, 400), ts: (ts += 3000) });
  const start = pts[0];
  const end = pts[pts.length - 1];
  const roads = videoRoads([pts], [start, end], MASK_RADIUS_M);
  assert.ok(roads.length > 0, 'the middle of the day is drawn');
  for (const road of roads) {
    for (const p of road.points) {
      for (const door of [start, end]) {
        const [x, y] = toXY(p.lon - door.lon + HOTEL.lon, p.lat - door.lat + HOTEL.lat);
        assert.ok(Math.hypot(x, y) >= MASK_RADIUS_M - 1e-6, `a point ${Math.hypot(x, y).toFixed(1)} m from a day's end`);
      }
    }
  }
});
