/**
 * An outing started and ended by hand, through the real `tripRecording`,
 * `manualWalk` and `recorderControls` on a phone in memory.
 *
 *     cd app && npm test
 *
 * The rule under most of these is D-010: a running recorder is retuned in
 * place, never stopped and started, or one outing becomes two trips.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { RawFix, StampAward, Trip } from '../storage/types.ts';
import { phone, resetPhone } from './fakePhone.ts';

const { endOuting, readControlInput, restartRecording, retuneRecorder, startOuting } =
  await import('./walkSession.ts');

const WAKE = 'madeira-motion-wake';
const MIN = 60_000;
const NOW = Date.UTC(2026, 11, 28, 12);
const TRIP = { id: 7, started_ts: NOW - 600 * MIN, ended_ts: null } as Trip;
const fix = (minutesAgo: number, lat = 30) =>
  ({ id: 1, trip_id: 7, ts: NOW - minutesAgo * MIN, lat, lon: -20, accuracy_m: 5, speed_mps: 1 }) as RawFix;
const award = (place_id: string, minutesAgo: number, trip_id = 7) =>
  ({ trip_id, place_id, awarded_ts: NOW - minutesAgo * MIN }) as StampAward;

test('an outing from a stopped recorder: flag first, then the trip with its places, then the wake', async () => {
  resetPhone({ allowed: false });
  await startOuting(NOW);
  assert.deepEqual(phone.calls, [
    'setWalkInProgress true',
    'startRecording walking',
    'refreshGeofences recording started',
    `ensureMotionWake ${WAKE}`,
  ]);
  assert.deepEqual(phone.walk, { inProgress: true, startedTs: NOW });
  assert.deepEqual(phone.diary, [{ kind: 'outing', detail: 'outing started (start)' }]);
});

test('D-010: an outing over a running recorder retunes it in place, on its own profile', async () => {
  resetPhone({ recording: true, profile: 'driving' });
  await startOuting(NOW);
  assert.deepEqual(phone.calls, ['setWalkInProgress true', 'setSamplingProfile driving', `ensureMotionWake ${WAKE}`]);
  assert.deepEqual(phone.diary, [{ kind: 'outing', detail: 'outing started (retune)' }]);
});

test('ending an outing with automatic off stops everything, after the stamps are judged', async () => {
  resetPhone({ allowed: false, recording: true, activeTrip: TRIP, walk: { inProgress: true, startedTs: NOW - 30 * MIN } });
  await endOuting(NOW);
  assert.deepEqual(phone.calls, [
    'runAwardPass',
    'getTraceFixes 7',
    'setWalkInProgress false',
    `stopMotionWake ${WAKE}`,
    'stopRecording',
    'stopGeofences',
  ]);
  assert.deepEqual(phone.diary, [{ kind: 'outing', detail: 'outing ended (stop)' }]);
});

test('switched on but without Always, automatic recording is not live, so the outing stops', async () => {
  resetPhone({ permission: 'while_using', recording: true, activeTrip: TRIP });
  await endOuting(NOW);
  assert.ok(phone.calls.includes('stopRecording'));
});

test('ending an outing with automatic on keeps recording: the flag comes off, then the retune', async () => {
  resetPhone({ recording: true, activeTrip: TRIP, walk: { inProgress: true, startedTs: NOW - 30 * MIN } });
  await endOuting(NOW);
  assert.deepEqual(phone.calls, ['runAwardPass', 'getTraceFixes 7', 'setWalkInProgress false', 'setSamplingProfile stationary']);
  assert.equal(phone.recording, true);
  assert.equal(phone.walk.inProgress, false);
});

test('ending an outing whose recorder already died only clears the flag', async () => {
  resetPhone({ allowed: false, activeTrip: TRIP });
  await endOuting(NOW);
  assert.deepEqual(phone.calls, ['runAwardPass', 'getTraceFixes 7', 'setWalkInProgress false']);
  assert.deepEqual(phone.diary, [{ kind: 'outing', detail: 'outing ended (leave-alone)' }]);
});

test('the summary counts the outing only, with a stamp judged as it ends', async () => {
  resetPhone({
    recording: true,
    activeTrip: TRIP,
    walk: { inProgress: true, startedTs: NOW - 30 * MIN },
    trace: [fix(300, 31), fix(20), fix(10, 30.001)],
    awards: [award('b', 300)],
    pendingAwards: [award('a', 5)],
  });
  const { lines } = await endOuting(NOW);
  assert.match(lines[0], /^30 min · 111 m$|^30 min · 110 m$/);
  assert.match(lines[1], /Place A/);
  assert.doesNotMatch(lines[1], /Place B/);
});

test('the summary comes from the last trip when it ended before the outing did', async () => {
  resetPhone({ recentTrip: { ...TRIP, ended_ts: NOW - MIN }, walk: { inProgress: true, startedTs: NOW - 30 * MIN }, awards: [award('b', 5)] });
  const { lines } = await endOuting(NOW);
  assert.ok(phone.calls.includes('getTraceFixes 7'));
  assert.match(lines[1], /Place B/);
});

test('ending an outing with no trip and no start time still ends it, with an empty summary', async () => {
  resetPhone();
  const { lines } = await endOuting(NOW);
  assert.match(lines[0], /^< 1 min · /);
  assert.ok(phone.calls.includes('setWalkInProgress false'));
});

test('T-198: a changed tier reaches a running recorder, and never starts a stopped one', async () => {
  resetPhone({ recording: true, profile: 'walking' });
  await retuneRecorder();
  assert.deepEqual(phone.calls, ['setSamplingProfile walking']);
  assert.equal(phone.diary.length, 1);

  resetPhone();
  await retuneRecorder();
  assert.deepEqual(phone.calls, []);
  assert.deepEqual(phone.diary, []);
});

test('T-174: restarting from the silence notice asserts the recorder, though the task looks registered', async () => {
  resetPhone({ recording: true });
  await restartRecording();
  assert.ok(phone.calls.includes('startRecording stationary'));
  assert.deepEqual(phone.diary.at(-1), { kind: 'outing', detail: 'restarted from the silence notice' });
});

const started = (minutesAgo: number) => ({ id: 1, ts: NOW - minutesAgo * MIN, kind: 'start' as const, detail: null });

test('the home screen\'s input is what the phone says', async () => {
  resetPhone({
    allowed: false, permission: 'while_using', precise: false, recording: true, profile: 'walking',
    walk: { inProgress: true, startedTs: NOW }, activeTrip: TRIP, lastFix: fix(1), lastStart: started(60),
  });
  assert.deepEqual(await readControlInput(NOW), {
    input: { permission: 'while_using', automaticAllowed: false, walkInProgress: true, silence: 'receiving', precise: false },
    silentForMs: MIN,
  });
});

test('hours of quiet are rest while the phone stays put, and silence once it has moved', async () => {
  const quiet = { recording: true, activeTrip: TRIP, lastFix: fix(300), lastStart: started(600) };
  resetPhone(quiet);
  assert.equal((await readControlInput(NOW)).input.silence, 'resting');
  resetPhone({ ...quiet, systemFix: { lat: 30.05, lon: -20, ts: NOW, accuracyM: 20 } });
  assert.equal((await readControlInput(NOW)).input.silence, 'silent');
});

test('with no trip, a recorder that never got a fix is silent, not merely new', async () => {
  resetPhone({ recording: true, lastStart: started(600) });
  assert.deepEqual(await readControlInput(NOW).then(({ input, silentForMs }) => [input.silence, silentForMs]), ['silent', 600 * MIN]);
});
