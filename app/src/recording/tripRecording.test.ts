/**
 * Starting, stopping and re-asserting the recorder: which calls, in what order.
 *
 *     cd app && npm test
 *
 * Every rule here was once a silent failure on a real phone (T-145, T-173,
 * T-174), and none was visible to a test of the parts.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { phone, resetPhone } from './fakePhone.ts';

const { applyBackgroundTrackingChange, startTrip, stopTrip, syncRecordingWithPreferences } =
  await import('./tripRecording.ts');

const WAKE = 'madeira-motion-wake';

test('T-145: starting a trip records, then watches the places around the user', async () => {
  resetPhone();
  await startTrip('walking');
  assert.deepEqual(phone.calls, ['startRecording walking', 'refreshGeofences recording started']);
});

test('a trip that did not start watches no places, and the caller hears of it', async () => {
  resetPhone({ failing: new Set(['startRecording']) });
  await assert.rejects(startTrip('walking'), /startRecording failed/);
  assert.deepEqual(phone.calls, ['startRecording walking']);
});

test('stopping a trip stops the places too, so no stamp comes from an unrecorded walk', async () => {
  resetPhone({ recording: true });
  await stopTrip();
  assert.deepEqual(phone.calls, ['stopRecording', 'stopGeofences']);
});

for (const recording of [true, false]) {
  test(`T-174: on screen and allowed, the recorder is asserted with the task ${recording ? 'already' : 'not'} registered`, async () => {
    resetPhone({ recording, launchProfile: 'stationary' });
    await syncRecordingWithPreferences('active');
    assert.deepEqual(phone.calls, [
      'settleLaunchProfile number',
      'startRecording stationary',
      'refreshGeofences recording started',
      `ensureMotionWake ${WAKE}`,
    ]);
    assert.deepEqual(phone.diary, [
      {
        kind: 'start',
        detail: recording
          ? 'recording re-asserted on launch: the task was registered'
          : 'recording started automatically: background tracking is on',
      },
    ]);
  });
}

test('a launch resumes the profile the gate settled on, never a fixed one', async () => {
  resetPhone({ recording: true, launchProfile: 'driving' });
  await syncRecordingWithPreferences('active');
  assert.ok(phone.calls.includes('startRecording driving'));
});

for (const visibility of ['background', 'inactive', 'unknown'] as const) {
  test(`T-173: ${visibility}, no foreground service is tried, but the places are registered again`, async () => {
    resetPhone({ recording: true });
    await syncRecordingWithPreferences(visibility);
    assert.deepEqual(phone.calls, ['refreshGeofences app launch']);
    assert.equal(phone.diary.length, 1);
    assert.match(phone.diary[0].detail, new RegExp(`^recording deferred: app is ${visibility}`));
  });
}

test('with no word on visibility, the app is taken to be off screen', async () => {
  resetPhone();
  await syncRecordingWithPreferences();
  assert.deepEqual(phone.calls, ['refreshGeofences app launch']);
});

for (const [why, change] of [
  ['switched off', { allowed: false }],
  ['without Always', { permission: 'while_using' }],
] as const) {
  test(`D-010: automatic ${why}, a walk started by hand is left running and its places refreshed`, async () => {
    resetPhone({ ...change, recording: true });
    await syncRecordingWithPreferences('active');
    assert.deepEqual(phone.calls, ['refreshGeofences app launch']);
    assert.equal(phone.recording, true);
  });

  test(`automatic ${why} and nothing running: nothing at all happens`, async () => {
    resetPhone({ ...change });
    await syncRecordingWithPreferences('active');
    assert.deepEqual(phone.calls, []);
    assert.deepEqual(phone.diary, []);
  });
}

for (const step of ['getPermissionLevel', 'startRecording', 'refreshGeofences', 'ensureMotionWake']) {
  test(`a launch survives ${step} failing, and the diary says so`, async () => {
    resetPhone({ failing: new Set([step]) });
    await syncRecordingWithPreferences('active');
    assert.deepEqual(phone.diary.at(-1), { kind: 'error', detail: `recording launch sync: ${step} failed` });
  });
}

test('the switch turned off disarms the wake, then stops recording and the places', async () => {
  resetPhone({ recording: true });
  await applyBackgroundTrackingChange(false);
  assert.deepEqual(phone.calls, [`stopMotionWake ${WAKE}`, 'stopRecording', 'stopGeofences']);
  assert.deepEqual(phone.diary, [{ kind: 'stop', detail: 'recording stopped: background tracking turned off' }]);
});

test('the switch turned on starts recording at once: the app is on screen', async () => {
  resetPhone();
  await applyBackgroundTrackingChange(true);
  assert.ok(phone.calls.includes('startRecording stationary'));
});

test('the switch turned on without Always starts nothing', async () => {
  resetPhone({ permission: 'while_using' });
  await applyBackgroundTrackingChange(true);
  assert.deepEqual(phone.calls, []);
});
