/**
 * What is recorded reaches the database, once, whole, and in the right trip.
 *
 *     cd app && npm test
 *
 * The real sink, DAOs, queue and migrations on a real SQLite
 * (`fakeDatabase.ts`). A lost batch is the one failure this app cannot repair
 * (D-010), so most of these are about what must not cost one.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { LocationSample } from './LocationProvider.ts';
import { resetWorld, rows, world } from './fakeDatabase.ts';

const { databaseSink: sink } = await import('./recordingSink.ts');
const { deleteAllUserData, getDatabase } = await import('../storage/database.ts');
await getDatabase(); // the tables exist before the first reset

const T0 = Date.UTC(2026, 11, 28, 9);
const DAY = 86_400_000;
const IN = { lat: 32.75, lon: -17 };
const AWAY = { lat: 38.7, lon: -9.1 };

const sample = (s: number, change: Partial<LocationSample> = {}): LocationSample => ({
  ts: T0 + s * 1000, ...IN, accuracyM: 6, speedMps: 1.2, bearingDeg: 90, altitudeM: 120,
  activityType: 'unknown', source: 'fused', ...change,
});
const cross = (poiId: string, eventType: 'enter' | 'exit' | 'dwell', s: number) =>
  sink.onGeofenceTransition({ poiId, eventType, ts: T0 + s * 1000, accuracyM: null });
const seconds = () => rows<{ ts: number }>('SELECT ts FROM raw_fix ORDER BY id').map(({ ts }) => (ts - T0) / 1000);
const count = (table: string) => rows(`SELECT 1 FROM ${table}`).length;
const diary = (kind: string) =>
  rows<{ detail: string }>(`SELECT detail FROM recording_event WHERE kind = '${kind}' ORDER BY id`).map(({ detail }) => detail);

/** Fail the first statement that matches, once. */
function failOnce(match: RegExp, message: string) {
  let left = 1;
  return (sql: string) => (match.test(sql) && left-- > 0 ? new Error(message) : null);
}

test('a first batch opens a trip and stores every field as it came', async () => {
  resetWorld();
  await sink.onLocations([sample(0), sample(5, { accuracyM: null, speedMps: null, bearingDeg: null, altitudeM: null, source: 'gps' })]);
  const [{ id }] = rows<{ id: number }>('SELECT id FROM trip WHERE ended_ts IS NULL');
  assert.deepEqual(
    rows('SELECT trip_id, ts, lat, lon, accuracy_m, speed_mps, bearing_deg, altitude_m, activity_type, source FROM raw_fix ORDER BY id'),
    [
      { trip_id: id, ts: T0, ...IN, accuracy_m: 6, speed_mps: 1.2, bearing_deg: 90, altitude_m: 120, activity_type: 'unknown', source: 'fused' },
      { trip_id: id, ts: T0 + 5000, ...IN, accuracy_m: null, speed_mps: null, bearing_deg: null, altitude_m: null, activity_type: 'unknown', source: 'gps' },
    ]
  );
  assert.deepEqual(diary('batch'), ['2 fixes']);
});

test('later batches join the open trip', async () => {
  resetWorld();
  await sink.onLocations([sample(0)]);
  await sink.onLocations([sample(60)]);
  assert.equal(count('trip'), 1);
  assert.deepEqual(seconds(), [0, 60]);
});

test('an empty batch writes nothing at all', async () => {
  resetWorld();
  await sink.onLocations([]);
  assert.equal(count('trip') + count('recording_event'), 0);
});

test('fixes delivered twice are stored once, and new ones beside them are kept', async () => {
  resetWorld();
  await sink.onLocations([sample(0), sample(5)]);
  await sink.onLocations([sample(0), sample(5)]);
  await sink.onLocations([sample(5), sample(10), sample(10)]);
  assert.deepEqual(seconds(), [0, 5, 10]);
  assert.deepEqual(diary('batch'), ['2 fixes', '0 fixes (2 already stored)', '1 fixes']);
});

test('two positions at one instant are two fixes', async () => {
  resetWorld();
  await sink.onLocations([sample(0), sample(0, { lat: 32.76 })]);
  assert.equal(count('raw_fix'), 2);
});

test('T-171: a batch away from the archipelago opens no trip, and is kept when one is open', async () => {
  resetWorld();
  await sink.onLocations([sample(0, AWAY)]);
  assert.equal(count('trip') + count('raw_fix'), 0);
  assert.deepEqual(diary('batch'), ['1 fixes outside the archipelago, no trip open']);

  await sink.onLocations([sample(10)]);
  await sink.onLocations([sample(20, AWAY)]);
  assert.deepEqual(seconds(), [10, 20], 'the fix that shows they left is evidence');
});

test('D-088: ten silent days do not end a trip', async () => {
  resetWorld();
  await sink.onLocations([sample(0)]);
  await sink.onLocations([sample(0, { ts: T0 + 10 * DAY })]);
  assert.equal(count('trip'), 1);
  assert.deepEqual(world.tripEndChecks, []);
});

test('T-195, T-243: should silence end trips again, the old one closes first and the queue does not stall', async () => {
  resetWorld({ silenceEndsAfterMs: 3 * DAY });
  await sink.onLocations([sample(0)]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stall = new Promise((resolve) => { timer = setTimeout(() => resolve('stalled'), 2000); });
  const late = sink.onLocations([sample(0, { ts: T0 + 4 * DAY }), sample(0, { ts: T0 + 2 * DAY })]);
  assert.notEqual(await Promise.race([late, stall]), 'stalled');
  assert.equal(count('trip'), 1, 'judged by the earliest fix, two days on: not lapsed');

  const later = sink.onLocations([sample(0, { ts: T0 + 8 * DAY })]);
  assert.notEqual(await Promise.race([later, stall]), 'stalled', 'the fold waited for its own queue');
  clearTimeout(timer);
  assert.deepEqual(world.tripEndChecks, [{ foldWal: false }]);
  assert.deepEqual(rows('SELECT COUNT(*) AS n FROM raw_fix GROUP BY trip_id ORDER BY trip_id'), [{ n: 3 }, { n: 1 }]);
  assert.equal(diary('wal_checkpoint').length, 1, 'folded once, after');

  await cross('a', 'enter', (12 * DAY) / 1000);
  assert.equal(count('trip'), 3, 'a crossing after the silence is not filed in the old trip');
});

test('T-052c: a burst of batches and crossings makes one trip and loses nothing', async () => {
  resetWorld();
  await Promise.all([
    ...Array.from({ length: 20 }, (_, i) => sink.onLocations([sample(i * 10), sample(i * 10 + 5)])),
    ...Array.from({ length: 99 }, (_, i) => cross(`p${i}`, 'enter', i)),
  ]);
  assert.equal(count('trip'), 1);
  assert.equal(count('raw_fix'), 40);
  assert.equal(count('geofence_event'), 99);
  assert.deepEqual(diary('error'), []);
});

test('T-173: erasing everything in the middle of a burst breaks no batch', async () => {
  resetWorld();
  await sink.onLocations([sample(0)]);
  const before = sink.onLocations([sample(10)]);
  const erase = deleteAllUserData();
  await new Promise((resolve) => setImmediate(resolve)); // the erase is in the queue, not yet done
  await Promise.all([before, erase, sink.onLocations([sample(20)])]);
  assert.deepEqual(seconds(), [20], 'only what came after the erase');
  assert.deepEqual(diary('error'), []);
});

test('a batch that cannot be written is all or nothing, noted, and does not stop the next', async () => {
  resetWorld();
  await sink.onLocations([sample(0)]);
  let inserts = 0;
  world.failSql = (sql) => (/INSERT INTO raw_fix/.test(sql) && ++inserts === 2 ? new Error('disk full') : null);
  await sink.onLocations([sample(10), sample(20), sample(30)]);
  assert.deepEqual(seconds(), [0]);
  assert.deepEqual(diary('error'), ['onLocations: disk full']);
  await sink.onLocations([sample(40)]);
  assert.deepEqual(seconds(), [0, 40]);
});

test('T-142: a released handle in the middle of a batch is retried, and stores each fix once', async () => {
  resetWorld();
  let inserts = 0;
  world.failSql = (sql) =>
    /INSERT INTO raw_fix/.test(sql) && ++inserts === 2 ? new Error('Cannot use shared object that was already released') : null;
  await sink.onLocations([sample(0), sample(5), sample(10)]);
  assert.deepEqual(seconds(), [0, 5, 10]);
  assert.deepEqual(diary('error'), []);
  // ⚠ Not asserted: the diary then says *4 fixes* (`insertFixes` counts the undone try too).
});

test('a failed look at the open trip costs no fix', async () => {
  resetWorld({ failSql: failOnce(/FROM trip WHERE ended_ts IS NULL/, 'busy') });
  await sink.onLocations([sample(0)]);
  assert.deepEqual(seconds(), [0]);
  assert.deepEqual(diary('error'), ['closeLapsedTrip: busy']);
});

test('nothing thrown reaches the OS, even with the database gone', async () => {
  resetWorld({ failSql: () => new Error('gone') });
  await sink.onLocations([sample(0)]);
  await cross('a', 'enter', 0);
  await sink.onError('boom');
  world.failSql = () => null;
  assert.equal(count('raw_fix') + count('geofence_event') + count('recording_event'), 0);
});

test('D-094: each fix is labelled with what the user was doing, and a replayed event is stored once', async () => {
  resetWorld({ activity: [{ ts: T0 + 4000, activity: 'walking', transition: 'enter' }] });
  await sink.onLocations([sample(0), sample(5)]);
  world.activity = [
    { ts: T0 + 5000, activity: 'walking', transition: 'enter' },
    { ts: T0 + 20_000, activity: 'driving', transition: 'enter' },
  ];
  await sink.onLocations([sample(10), sample(25)]);
  assert.deepEqual(rows('SELECT activity_type AS a FROM raw_fix ORDER BY id').map(({ a }) => a), ['unknown', 'walking', 'walking', 'driving']);
  assert.equal(count('activity_event'), 2);
  assert.deepEqual(diary('activity'), ['walking enter', 'driving enter']);
});

test('broken motion sensors cost the label, never the fix', async () => {
  resetWorld({ activityFails: true });
  await sink.onLocations([sample(0, { activityType: 'still' })]);
  assert.deepEqual(rows('SELECT activity_type FROM raw_fix'), [{ activity_type: 'still' }]);
  assert.deepEqual(diary('error'), ['activity labels: no sensors']);
});

test('the island gate is told after the fixes are safe, and D-050 reads no other sensor', async () => {
  resetWorld();
  await sink.onLocations([sample(0), sample(5)]);
  assert.deepEqual(world.islandSaw, [2]);
  assert.equal(world.sensorReads, 0);
});

test('T-171: arriving opens a trip, leaving never does', async () => {
  resetWorld();
  await cross('a', 'exit', 0);
  assert.equal(count('trip') + count('geofence_event'), 0);
  await cross('a', 'enter', 10);
  assert.equal(count('trip'), 1);
  assert.deepEqual(rows('SELECT poi_id, ts, event_type, accuracy_m FROM geofence_event'), [
    { poi_id: 'a', ts: T0 + 10_000, event_type: 'enter', accuracy_m: null },
  ]);
});

test('T-172, T-274: only a crossing that changes inside or outside is kept', async () => {
  resetWorld();
  await cross('a', 'enter', 0);
  await cross('a', 'enter', 1);
  await cross('b', 'exit', 2);
  await cross('a', 'exit', 3);
  await cross('a', 'exit', 4);
  await cross('a', 'enter', 5);
  assert.deepEqual(
    rows<{ poi_id: string; event_type: string }>('SELECT poi_id, event_type FROM geofence_event ORDER BY id').map((e) => `${e.poi_id} ${e.event_type}`),
    ['a enter', 'a exit', 'a enter']
  );
});

test('a crossing that cannot be written is noted, and does not stop the next', async () => {
  resetWorld();
  world.failSql = failOnce(/INSERT INTO geofence_event/, 'disk full');
  await cross('a', 'enter', 0);
  assert.deepEqual(diary('error'), ['onGeofenceTransition: disk full']);
  await cross('a', 'enter', 1);
  assert.equal(count('geofence_event'), 1);
});

test('an error from the phone is written in the diary', async () => {
  resetWorld();
  await sink.onError('location task: boom');
  assert.deepEqual(diary('error'), ['provider: location task: boom']);
});
