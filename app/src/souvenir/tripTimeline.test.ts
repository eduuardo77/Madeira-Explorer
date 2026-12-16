/**
 * Tests for the trip video's scenes in time (T-369).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { closenessAt, DRAW_FROM_MS, DRAW_TO_MS, MAX_CLOSER, NORTH_UP_MS, roadClockAt, sceneAt, SCENES, tiltAt, TRIP_VIDEO_MS } from './tripTimeline.ts';

test('six scenes in 15 s, in order, as approved', () => {
  assert.equal(TRIP_VIDEO_MS, 15_000);
  assert.deepEqual(SCENES.map((s) => s.fromMs), [0, 2_000, 4_000, 6_000, 10_000, 13_000]);
  assert.equal(sceneAt(0), 'opening');
  assert.equal(sceneAt(1_999), 'opening');
  assert.equal(sceneAt(2_000), 'firstRoads');
  assert.equal(sceneAt(14_999), 'keepsake');
});

test('the roads: whole for the opening, then the pen from the cut', () => {
  assert.equal(roadClockAt(0), DRAW_TO_MS);
  assert.equal(roadClockAt(1_999), DRAW_TO_MS);
  assert.equal(roadClockAt(2_000), 2_000);
  assert.equal(roadClockAt(14_000), 14_000);
});

test('the tilt eases from scene to scene and lies flat to north up at the close', () => {
  assert.deepEqual(tiltAt(0), { pitch: 50 });
  assert.deepEqual(tiltAt(NORTH_UP_MS), { pitch: 38 });
  assert.deepEqual(tiltAt(TRIP_VIDEO_MS), { pitch: 38 });
  for (let t = 0; t < TRIP_VIDEO_MS; t += 50) {
    const a = tiltAt(t);
    const b = tiltAt(t + 50);
    assert.ok(Math.abs(b.pitch - a.pitch) < 1, `pitch jumps at ${t}`);
  }
});

test('the camera comes closer only while the pen draws', () => {
  assert.equal(closenessAt(0), 0);
  assert.equal(closenessAt(DRAW_FROM_MS), 0);
  assert.equal(closenessAt(7_000), MAX_CLOSER);
  assert.equal(closenessAt(NORTH_UP_MS), 0);
});
