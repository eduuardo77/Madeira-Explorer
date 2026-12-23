/**
 * Tests for where a stamp lands in the trip video (T-377).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import type { TimedRoad } from './pacedFilm.ts';
import { labelBelow, stampSide, stampSpot } from './videoStampSpot.ts';

const START = { lat: 10, lon: 20, radiusM: 250 };
const END = { lat: 10, lon: 20.1, radiusM: 250 };
/** Along the parallel from one end to the other, 1,000 s for the whole way, simplified to its two ends. */
const ROAD: TimedRoad = { points: [{ ts: 0, lat: 10, lon: 20 }, { ts: 1_000_000, lat: 10, lon: 20.1 }] };

test('earned midway along a levada, the stamp lands midway, not on its start', () => {
  const at = stampSpot([START, END], 500_000, [ROAD])!;
  assert.ok(Math.abs(at.lon - 20.05) < 1e-9 && at.lat === 10);
});

test('earned inside a geofence, it lands on that one, the far end too', () => {
  assert.deepEqual(stampSpot([START, END], 10_000, [ROAD]), { lat: 10, lon: 20 });
  assert.deepEqual(stampSpot([START, END], 995_000, [ROAD]), { lat: 10, lon: 20.1 });
});

test('earned just outside a geofence, it still lands on the place', () => {
  // 6% of 11 km: about 650 m from the start, under 250 + 500.
  assert.deepEqual(stampSpot([START], 60_000, [ROAD]), { lat: 10, lon: 20 });
});

test('earned where the road is hidden, it lands on the nearest geofence, never on the cut', () => {
  assert.deepEqual(stampSpot([START, END], 1_000_000 + 16 * 60_000, [ROAD]), { lat: 10, lon: 20.1 });
});

test('no road falls back to the first geofence, and no geofence to nothing', () => {
  assert.deepEqual(stampSpot([START, END], 5, []), { lat: 10, lon: 20 });
  assert.equal(stampSpot([], 5, [ROAD]), null);
});

test('with no room above, the stamp goes to the side with less road, as the camera is turned', () => {
  const at = { lat: 0, lon: 0 };
  const camera = { lon: 0, lat: 0, zoom: 12, bearing: 0, pitch: 50 };
  const east = [{ coordinates: [[0, 0], [0.05, 0]] as [number, number][] }];
  assert.equal(stampSide(at, camera, east, 360), -1);
  assert.equal(stampSide(at, { ...camera, bearing: 180 }, east, 360), 1);
});

test('the frame edge outranks the road', () => {
  const camera = { lon: 0, lat: 0, zoom: 12, bearing: 0, pitch: 50 };
  const at = { lat: 0, lon: 0.04 }; // about 116 points right of the middle
  assert.equal(stampSide(at, camera, [{ coordinates: [[0, 0], [0.04, 0]] }], 360), -1);
});

test('a name goes under its place only when a ring lies where it would be written', () => {
  const camera = { lon: 0, lat: 0, zoom: 12, bearing: 0, pitch: 0 };
  const at = { lat: 0, lon: 0, name: 'Village' };
  const up = (points: number) => (points * 360) / (256 * 2 ** 12);
  assert.equal(labelBelow(at, [], camera), false);
  assert.equal(labelBelow(at, [{ lat: up(18), lon: up(-10) }], camera), true);
  assert.equal(labelBelow(at, [{ lat: up(-40), lon: 0 }], camera), false);
  assert.equal(labelBelow(at, [{ lat: up(18), lon: up(120) }], camera), false);
  // The same ring, seen from the other side, is under the place.
  assert.equal(labelBelow(at, [{ lat: up(30), lon: 0 }], { ...camera, bearing: 180 }), false);
});
