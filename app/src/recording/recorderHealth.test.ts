/**
 * The recorder's own account of itself: gathered from the right places, and
 * never healthier than the truth.
 *
 *     cd app && npm test
 */

import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import type { RawFix, SensorSample, Trip } from '../storage/types.ts';
import { GEOFENCE_STATUS, phone, PROGRESS, resetPhone } from './fakePhone.ts';

const { GAP_THRESHOLD_MS, getRecorderHealth } = await import('./recorderHealth.ts');

const MIN = 60_000;
const NOW = Date.UTC(2026, 11, 28, 12);
mock.timers.enable({ apis: ['Date'], now: NOW });

const TRIP = { id: 7, started_ts: NOW - 600 * MIN, ended_ts: null } as Trip;
const lastStart = { id: 1, ts: NOW - 600 * MIN, kind: 'start' as const, detail: null };
const lastFix = (minutesAgo: number) =>
  ({ id: 1, trip_id: 7, ts: NOW - minutesAgo * MIN, lat: 30, lon: -20, accuracy_m: 8 }) as RawFix;
const gap = (minutes: number) => ({ fromTs: 0, toTs: minutes * MIN, durationMs: minutes * MIN });

test('D-047: registered for hours with no trip and no fix ever is silent, not empty', async () => {
  resetPhone({ recording: true, lastStart });
  const health = await getRecorderHealth();
  assert.equal(health.isRecording, true);
  assert.equal(health.tripId, null);
  assert.equal(health.fixCount, 0);
  assert.equal(health.longestGapMs, null);
  assert.equal(health.silence.state, 'silent');
  assert.equal(health.silence.silentForMs, 600 * MIN);
});

test('every figure comes from its own source', async () => {
  const sample = { pressure_hpa: 1013, relative_altitude_m: 4, step_count_delta: 12 } as SensorSample;
  resetPhone({
    recording: true, profile: 'walking', activeTrip: TRIP, lastFix: lastFix(1), lastStart, lastSample: sample,
    counts: { fixes: 40, samples: 50, crossings: 60 }, gaps: [gap(45), gap(90), gap(31)], recentEvents: [lastStart],
  });
  const { silence, ...health } = await getRecorderHealth();
  assert.deepEqual(health, {
    providerName: 'fake', permission: 'always', isRecording: true, samplingProfile: 'walking',
    tripId: 7, tripStartedTs: TRIP.started_ts,
    fixCount: 40, lastFixTs: NOW - MIN, lastFixAccuracyM: 8,
    sensorSampleCount: 50, lastPressureHpa: 1013, lastRelativeAltitudeM: 4, lastStepDelta: 12,
    geofenceEventCount: 60, geofence: GEOFENCE_STATUS, progress: PROGRESS,
    gapCount: 3, longestGapMs: 90 * MIN, recentEvents: [lastStart],
  });
  assert.equal(silence.state, 'receiving');
});

test('a gap is longer than the stationary profile\'s 15 minutes of normal quiet', async () => {
  assert.equal(GAP_THRESHOLD_MS, 30 * MIN);
  resetPhone({ recording: true, activeTrip: TRIP, lastFix: lastFix(1), lastStart, gaps: [gap(15), gap(30)] });
  const health = await getRecorderHealth();
  assert.equal(health.gapCount, 0);
  assert.equal(health.longestGapMs, null);
});

test('a trip with no fix or sample yet says null, not zero', async () => {
  resetPhone({ recording: true, activeTrip: TRIP, lastStart });
  const health = await getRecorderHealth();
  assert.equal(health.lastFixTs, null);
  assert.equal(health.lastPressureHpa, null);
  assert.equal(health.lastStepDelta, null);
});

test('quiet for hours: rest while the phone stays put, silence once it has moved', async () => {
  const quiet = { recording: true, activeTrip: TRIP, lastFix: lastFix(300), lastStart };
  resetPhone(quiet);
  assert.equal((await getRecorderHealth()).silence.state, 'resting');
  resetPhone({ ...quiet, systemFix: { lat: 30.05, lon: -20, ts: NOW, accuracyM: 20 } });
  assert.equal((await getRecorderHealth()).silence.state, 'silent');
});

test('asking changes nothing', async () => {
  resetPhone({ recording: true, activeTrip: TRIP, lastFix: lastFix(1), lastStart });
  await getRecorderHealth();
  assert.deepEqual(phone.calls, []);
  assert.deepEqual(phone.diary, []);
});
