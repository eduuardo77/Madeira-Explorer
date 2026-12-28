/**
 * The recorder of this process, joined to its real tables: each thing
 * `recorderCore` asks for must reach the right row, sensor or alarm.
 *
 *     cd app && npm test
 *
 * `recorderCore.test.ts` replays real days through the decisions, with the
 * world passed in. Here the world is the one `recorder.ts` passes: the shipped
 * DAOs, sink and settings on a real SQLite (`fakeDatabase.ts`), and a new
 * process is a fresh copy of the module on the same database.
 */

import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import type { LocationObject } from 'expo-location';
import { offsetByMetres } from './distance.ts';
import type { LocationSample, SamplingProfile } from './LocationProvider.ts';
import { resetWorld, rows } from './fakeDatabase.ts';
import { installFakes } from './fakeModules.ts';

const MIN = 60_000;
const T0 = Date.UTC(2026, 11, 28, 9);
const HOME = { lat: 32.7, lon: -17 };

const freshOs = () => ({
  recording: true,
  onScreen: 'background',
  /** Whether the native side can book an alarm. */
  alarms: true,
  refuses: false,
  /** What the GPS answers when asked for one position. */
  position: async (): Promise<unknown> => null,
  calls: [] as string[],
  /** Fixes stored when each step after storage ran. */
  storedAt: {} as Record<string, number>,
});
const os = freshOs();
const stored = () => rows('SELECT id FROM raw_fix').length;

installFakes({
  'expo-location': {
    Accuracy: { High: 'high' },
    getCurrentPositionAsync: ({ accuracy }: { accuracy: string }) => {
      os.calls.push(`position ${accuracy}`);
      return os.position();
    },
  },
  'react-native': { AppState: { get currentState() { return os.onScreen; } } },
  ExpoLocationProvider: {
    locationProvider: {
      isRecording: async () => os.recording,
      setSamplingProfile: async (profile: SamplingProfile) => {
        os.calls.push(`profile ${profile}`);
        if (os.refuses) throw new Error('refused');
      },
    },
  },
  activityRecognition: {
    ensureActivityUpdates: async () => true,
    drainActivityEvents: () => [],
    scheduleMotionFollowUp: (delayMs: number, step: string) => {
      os.calls.push(`alarm ${step} in ${delayMs / 1000} s`);
      return os.alarms;
    },
  } satisfies Partial<typeof import('./activityRecognition.ts')>,
  geofenceManager: {
    noteRecordedPosition: async (at) => {
      os.storedAt.backstop = stored();
      os.calls.push(`backstop ${JSON.stringify(at)}`);
    },
  } satisfies Partial<typeof import('./geofenceManager.ts')>,
  stampAnnouncer: {
    announceNewStamps: async (nowMs, onScreen) => {
      os.storedAt.stamps = stored();
      os.calls.push(`stamps ${(nowMs - T0) / MIN} ${onScreen}`);
    },
  } satisfies Partial<typeof import('../progress/stampAnnouncer.ts')>,
});

const appState = await import('../storage/dao/appStateDao.ts');
const { insertEvents } = await import('../storage/dao/activityEventDao.ts');
const { setWalkInProgress } = await import('./trackingSettings.ts');
const { getDatabase } = await import('../storage/database.ts');
await getDatabase(); // the tables exist before the first reset

mock.timers.enable({ apis: ['Date', 'setTimeout'], now: T0 });

type Module = typeof import('./recorder.ts');
let processes = 0;
async function launch(): Promise<Module['recorder']> {
  processes += 1;
  return ((await import(`./recorder.ts?process=${processes}`)) as Module).recorder;
}
const { toLocationSample } = (await import('./recorder.ts')) as Module;

const { SamplingProfile: PROFILE, StillCheckPending: PENDING, OutingAwakeApplied } = appState.AppStateKey;

/** A phone recording on `profile` since T0. */
async function fresh(profile: SamplingProfile, changes: Partial<ReturnType<typeof freshOs>> = {}): Promise<void> {
  mock.timers.setTime(T0);
  resetWorld();
  Object.assign(os, freshOs(), changes);
  await setWalkInProgress(false, T0); // it is cached, and outlives the tables
  await appState.set(PROFILE, profile);
  await appState.set(OutingAwakeApplied, 'false'); // the provider writes it with every request
}
const at = (minutes: number) => mock.timers.setTime(T0 + minutes * MIN);
/** A fix `minutes` after T0, `m` metres east of home. */
const fix = (minutes: number, m = 0): LocationSample => ({
  ts: T0 + minutes * MIN, ...offsetByMetres(HOME, 0, m), accuracyM: 5, speedMps: 0, bearingDeg: null, altitudeM: null,
  activityType: 'unknown', source: 'fused',
});
/** The same, as `expo-location` hands it over. */
const located = (minutes: number, m = 0) => {
  const { lat, lon } = offsetByMetres(HOME, 0, m);
  return { timestamp: T0 + minutes * MIN, coords: { latitude: lat, longitude: lon, accuracy: 5, speed: 0, heading: 0, altitude: 0 } };
};
const calls = (start: string) => os.calls.filter((line) => line.startsWith(start));
const diary = (kind: string) =>
  rows<{ detail: string }>(`SELECT detail FROM recording_event WHERE kind = '${kind}' ORDER BY id`).map(({ detail }) => detail);
/** Lets everything that is not waiting on a timer finish. */
async function settle(): Promise<void> {
  for (let i = 0; i < 200; i += 1) await new Promise((resolve) => setImmediate(resolve));
}

test('Expo\'s location becomes ours, with its -1 for "unknown" read as unknown', () => {
  const coords = { latitude: 32.7, longitude: -17, accuracy: 6, speed: 1.5, heading: 90, altitude: 120, altitudeAccuracy: 3 };
  const whole = { timestamp: T0, coords } as LocationObject;
  assert.deepEqual(toLocationSample(whole), {
    ts: T0, lat: 32.7, lon: -17, accuracyM: 6, speedMps: 1.5, bearingDeg: 90, altitudeM: 120, activityType: 'unknown', source: 'fused',
  });
  const zero = toLocationSample({ ...whole, coords: { ...coords, speed: 0, heading: 0, altitude: 0 } });
  assert.deepEqual([zero.speedMps, zero.bearingDeg, zero.altitudeM], [0, 0, 0], 'zero is a reading');
  for (const none of [-1, null]) {
    const sample = toLocationSample({ ...whole, coords: { ...coords, speed: none, heading: none, accuracy: null, altitude: null } });
    assert.deepEqual([sample.speedMps, sample.bearingDeg, sample.accuracyM, sample.altitudeM], [null, null, null, null]);
  }
});

test('D-010: a batch is stored before anything else looks at it', async () => {
  await fresh('walking');
  at(2);
  await (await launch()).recordSamples([fix(0), fix(1, 50)]);
  assert.equal(stored(), 2);
  assert.deepEqual(os.storedAt, { backstop: 2, stamps: 2 });
  const { lat, lon } = fix(1, 50);
  assert.deepEqual(os.calls, [`backstop ${JSON.stringify({ lat, lon })}`, 'stamps 2 false'], 'the newest position, then the stamps');
});

test('D-096: the stamps are told whether the app is on screen', async () => {
  await fresh('walking', { onScreen: 'active' });
  await (await launch()).recordSamples([fix(0)]);
  assert.deepEqual(calls('stamps'), ['stamps 0 true']);
});

test('leaving home raises the profile, and a new process still knows it', async () => {
  await fresh('stationary');
  at(7);
  await (await launch()).recordSamples([fix(6), fix(7, 300)]);
  assert.deepEqual(calls('profile'), ['profile walking']);
  assert.equal(await appState.get(PROFILE), 'walking');
  assert.equal(await (await launch()).getCurrentSamplingProfile(), 'walking');
  assert.match(diary('start')[0], /^profile stationary -> walking/);
});

test('a phone home since before the drop is not woken by the drive in (T-312)', async () => {
  await fresh('stationary');
  at(1);
  await (await launch()).recordSamples([fix(-3, 5000), fix(-1)]);
  assert.deepEqual(calls('profile'), [], 'the row says when the profile began');
});

test('D-008: with recording off, a batch changes no profile and a wake asks for nothing', async () => {
  await fresh('stationary', { recording: false });
  const recorder = await launch();
  at(7);
  await recorder.recordSamples([fix(6), fix(7, 300)]);
  await recorder.onMotionWake({ source: 'sensor' });
  assert.deepEqual([...calls('profile'), ...calls('position'), ...calls('alarm')], []);
});

test('a change the OS refuses is written down, and the row says what the OS still does', async () => {
  await fresh('stationary', { refuses: true });
  at(7);
  await (await launch()).recordSamples([fix(6), fix(7, 300)]);
  assert.equal(await appState.get(PROFILE), 'stationary');
  assert.deepEqual(diary('error'), ['sampling gate: refused']);
});

test('D-106: a motion wake books the next look, then asks the GPS once and stores what it says', async () => {
  await fresh('stationary', { position: async () => located(1) });
  at(1);
  await (await launch()).onMotionWake({ source: 'sensor' });
  assert.deepEqual(os.calls.slice(0, 2), ['alarm look:1 in 90 s', 'position high']);
  assert.equal(stored(), 1);
});

test('T-295: the alarm\'s step comes back to the look it was booked for', async () => {
  await fresh('stationary');
  void (await launch()).onMotionWake({ source: 'follow_up', step: 'look:1' });
  await settle();
  assert.deepEqual(os.calls, ['alarm look:2 in 90 s', 'position high']);
});

test('where no alarm can be booked, a timer makes the next look', async () => {
  await fresh('stationary', { alarms: false });
  await (await launch()).onMotionWake({ source: 'sensor' });
  assert.equal(calls('position').length, 1);
  mock.timers.tick(90_000 - 1);
  await settle();
  assert.equal(calls('position').length, 1);
  mock.timers.tick(1);
  await settle();
  assert.equal(calls('position').length, 2);
});

test('a GPS that refuses, or never answers in 45 s, costs the look and nothing else', async () => {
  await fresh('stationary', { position: async () => { throw new Error('no provider'); } });
  await (await launch()).onMotionWake({ source: 'sensor' });
  assert.equal(stored(), 0);

  await fresh('stationary', { position: () => new Promise(() => {}) });
  let done = false;
  void (await launch()).onMotionWake({ source: 'sensor' }).then(() => { done = true; });
  await settle();
  mock.timers.tick(45_000 - 1);
  await settle();
  assert.equal(done, false);
  mock.timers.tick(1);
  await settle();
  assert.equal(done, true);
  assert.equal(stored(), 0);
});

/** A drive that stops at T0 + 10: the sensors say still, and the check begins. */
async function stopDriving(): Promise<void> {
  await fresh('driving', { position: async () => located(10) });
  at(10);
  await (await launch()).onMotionWake({ source: 'activity', activity: 'still' });
}

test('T-286, T-295: a still check begun in one process is finished by the next', async () => {
  await stopDriving();
  assert.ok(os.calls.includes('alarm still in 300 s'));
  const pending = await appState.getJson<{ wakeMs: number; first: { ts: number } }>(PENDING);
  assert.deepEqual([pending?.wakeMs, pending?.first.ts], [T0 + 10 * MIN, T0 + 10 * MIN]);

  at(15);
  os.position = async () => located(15);
  await (await launch()).onMotionWake({ source: 'follow_up', step: 'still' });
  assert.deepEqual(calls('profile'), ['profile stationary']);
  assert.equal(await appState.get(PROFILE), 'stationary');
  assert.equal(await appState.get(PENDING), '', 'cleared, so the next check can begin');
});

test('T-315: a moving label stored while it waited keeps the phone awake', async () => {
  await stopDriving();
  await insertEvents([{ ts: T0 + 12 * MIN, activity: 'walking', transition: 'enter' }]);
  at(15);
  os.position = async () => located(15);
  await (await launch()).onMotionWake({ source: 'follow_up', step: 'still' });
  assert.deepEqual(calls('profile'), []);
  assert.match(diary('activity').at(-1) ?? '', /stay after 5 min, the motion sensors said moving/);
});

test('N15: a restart keeps driving after a recent fix, and rests after an old one', async () => {
  for (const [minutes, expected] of [[4, 'driving'], [30, 'stationary']] as const) {
    await fresh('driving');
    await (await launch()).recordSamples([fix(0)]);
    await appState.set(PROFILE, 'driving');
    at(minutes);
    assert.equal(await (await launch()).settleLaunchProfile(Date.now()), expected, `${minutes} min on`);
    assert.equal(await appState.get(PROFILE), expected);
  }
});

test('T-285: an outing\'s awake window, once over, lets a phone at rest sleep', async () => {
  await fresh('stationary');
  await setWalkInProgress(true, T0);
  await appState.set(OutingAwakeApplied, 'true');
  const recorder = await launch();
  at(9);
  await recorder.recordSamples([fix(9)]);
  assert.deepEqual(calls('profile'), []);
  at(11);
  await recorder.recordSamples([fix(11)]);
  assert.deepEqual(calls('profile'), ['profile stationary']);

  await appState.set(OutingAwakeApplied, 'false'); // what the provider writes when it is applied
  at(12);
  await recorder.recordSamples([fix(12)]);
  assert.equal(calls('profile').length, 1, 'once, not on every batch');
});
