/**
 * What the app asks of Android and iOS for location, and what it makes of the
 * answers.
 *
 *     cd app && npm test
 *
 * `samplingPolicy.test.ts` holds the figures. This holds that they reach the
 * OS, that a running recorder is never stopped to change them, and that each
 * refusal is met the way a phone once taught (T-173, T-311, D-008, D-095).
 * ⚠ `expo-location` is a stand-in: what a phone does with these options is not
 * tested here, and only a phone can say.
 */

import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import type { GeofenceRegion } from './LocationProvider.ts';
import { resetWorld, rows, world } from './fakeDatabase.ts';
import { installFakes } from './fakeModules.ts';

type Grant = { status: 'granted' | 'denied' | 'undetermined'; canAskAgain: boolean; android?: { accuracy: 'fine' | 'coarse' | 'none' } };
type Options = Record<string, unknown> & { foregroundService: Record<string, unknown> };

const YES: Grant = { status: 'granted', canAskAgain: true, android: { accuracy: 'fine' } };
const ASKABLE: Grant = { status: 'denied', canAskAgain: true };
const REFUSED: Grant = { status: 'denied', canAskAgain: false };
const COARSE: Grant = { ...YES, android: { accuracy: 'coarse' } };

const freshOs = () => ({
  platform: 'android',
  motionWake: true,
  foreground: YES,
  background: YES,
  /** What the user answers when asked, in a dialog or in Settings. */
  answer: {} as { foreground?: Grant; background?: Grant },
  updates: null as Options | null,
  fences: null as Record<string, unknown>[] | null,
  cached: null as object | null,
  cacheAge: null as number | null,
  calls: [] as string[],
  failing: new Set<string>(),
});
const os = freshOs();

function call(name: string): void {
  os.calls.push(name);
  if (os.failing.has(name)) throw new Error(`${name} refused`);
}
function ask(name: string): void {
  call(name);
  Object.assign(os, os.answer);
}

installFakes({
  // Names for values, so an assertion reads as what was asked for.
  'expo-location': {
    Accuracy: { Low: 'low', Balanced: 'balanced', High: 'high' },
    ActivityType: { Other: 'other', Fitness: 'fitness', AutomotiveNavigation: 'automotive' },
    getForegroundPermissionsAsync: async () => os.foreground,
    getBackgroundPermissionsAsync: async () => os.background,
    requestForegroundPermissionsAsync: async () => ask('askForeground'),
    requestBackgroundPermissionsAsync: async () => ask('askBackground'),
    hasStartedLocationUpdatesAsync: async (task: string) => task === 'madeira-location-updates' && os.updates !== null,
    startLocationUpdatesAsync: async (task: string, options: Options) => {
      call(`start ${task}`);
      os.updates = options;
    },
    stopLocationUpdatesAsync: async (task: string) => {
      call(`stop ${task}`);
      os.updates = null;
    },
    getLastKnownPositionAsync: async ({ maxAge }: { maxAge: number }) => {
      call('lastKnown');
      os.cacheAge = maxAge;
      return os.cached;
    },
    hasStartedGeofencingAsync: async (task: string) => {
      if (os.failing.has('hasStartedGeofencing')) throw new Error('Not authorized to use background location services');
      return task === 'madeira-geofencing' && os.fences !== null;
    },
    startGeofencingAsync: async (task: string, fences: Record<string, unknown>[]) => {
      call(`start ${task}`);
      os.fences = fences;
    },
    stopGeofencingAsync: async (task: string) => {
      call(`stop ${task}`);
      os.fences = null;
    },
  },
  'react-native': {
    Platform: { get OS() { return os.platform; } },
    Linking: { openSettings: async () => ask('openSettings') },
  },
  i18n: { t: (key: string, params?: { app: string }) => (params === undefined ? key : `${key} ${params.app}`) },
  activityRecognition: { motionWakeAvailable: () => os.motionWake },
});

type Module = typeof import('./ExpoLocationProvider.ts');
const { locationProvider: provider, ExpoLocationProvider } =
  (await import(`./ExpoLocationProvider.ts${'?real'}`)) as Module;
const { setWalkInProgress } = await import('./trackingSettings.ts');
const { getDatabase } = await import('../storage/database.ts');
await getDatabase(); // the tables exist before the first reset

const T0 = Date.UTC(2026, 11, 28, 9);
const MIN = 60_000;
mock.timers.enable({ apis: ['Date'], now: T0 });

const UPDATES = 'madeira-location-updates';
const FENCES = 'madeira-geofencing';

async function fresh(changes: Partial<ReturnType<typeof freshOs>> = {}): Promise<void> {
  mock.timers.setTime(T0);
  resetWorld();
  Object.assign(os, freshOs(), changes);
  await setWalkInProgress(false, T0); // it is cached, and outlives the tables
}
const diary = () =>
  rows<{ kind: string; detail: string | null }>('SELECT kind, detail FROM recording_event ORDER BY id').map(({ kind, detail }) => `${kind}: ${detail}`);
const awakeApplied = () =>
  rows<{ value: string }>("SELECT value FROM app_state WHERE key LIKE '%awake%'").map(({ value }) => value);

/** The figures of a request, short: accuracy, every, metres, held for, held over, activity, pause. */
const asked = () => {
  const o = os.updates;
  assert.ok(o);
  return [o.accuracy, Number(o.timeInterval) / 1000, o.distanceInterval, Number(o.deferredUpdatesInterval) / MIN, o.deferredUpdatesDistance, o.activityType, o.pausesUpdatesAutomatically];
};

test('each profile reaches Android whole, with the GPS for the moving two', async () => {
  await fresh();
  for (const [profile, expected] of [
    ['stationary', ['balanced', 300, 100, 0, 0, 'other', true]],
    ['walking', ['high', 30, 20, 5, 150, 'fitness', true]],
    ['driving', ['high', 15, 50, 3, 1000, 'automotive', false]],
  ] as const) {
    await provider.setSamplingProfile(profile);
    assert.deepEqual(asked(), expected, profile);
  }
});

test('D-106: at rest without a motion wake, Android uses the GPS, but only every ten minutes', async () => {
  await fresh({ motionWake: false });
  await provider.setSamplingProfile('stationary');
  assert.deepEqual(asked(), ['high', 600, 100, 0, 0, 'other', true]);
});

test('an iPhone gets the profiles as written', async () => {
  await fresh({ platform: 'ios' });
  await provider.setSamplingProfile('stationary');
  assert.deepEqual(asked(), ['low', 300, 100, 15, 500, 'other', true]);
  await provider.setSamplingProfile('walking');
  assert.deepEqual(asked(), ['balanced', 30, 20, 5, 150, 'fitness', true]);
});

test('the recorder runs as a foreground service that outlives the app, and says which it is', async () => {
  await fresh();
  await provider.startRecording('walking');
  assert.equal(os.updates?.foregroundService.killServiceOnDestroy, false);
  assert.equal(os.updates?.showsBackgroundLocationIndicator, false);
  assert.equal(os.updates?.foregroundService.notificationTitle, 'notify.recording.title');
  assert.match(String(os.updates?.foregroundService.notificationBody), /^notify\.recording\.body \w+/);
  await setWalkInProgress(true, T0);
  await provider.setSamplingProfile('walking');
  assert.equal(os.updates?.foregroundService.notificationTitle, 'notify.walk.title');
  assert.match(String(os.updates?.foregroundService.notificationBody), /^notify\.walk\.body \w+/);
});

test('T-285: an outing\'s first ten minutes never sample as at rest, and the gate is told', async () => {
  await fresh();
  await setWalkInProgress(true, T0);
  mock.timers.setTime(T0 + 10 * MIN - 1);
  await provider.setSamplingProfile('stationary');
  assert.deepEqual(asked(), ['high', 30, 20, 5, 150, 'fitness', true]);
  assert.deepEqual(awakeApplied(), ['true']);
  mock.timers.setTime(T0 + 10 * MIN);
  await provider.setSamplingProfile('stationary');
  assert.equal(asked()[5], 'other');
  assert.deepEqual(awakeApplied(), ['false']);
});

test('starting a stopped recorder starts it once and writes it down', async () => {
  await fresh();
  assert.equal(await provider.isRecording(), false);
  await provider.startRecording('driving');
  assert.equal(await provider.isRecording(), true);
  assert.deepEqual(os.calls, [`start ${UPDATES}`]);
  assert.deepEqual(diary(), ['start: profile=driving']);
});

test('⚠ starting or changing a running recorder replaces its options and never stops it', async () => {
  await fresh();
  await provider.startRecording('walking');
  await provider.startRecording('driving');
  assert.equal(asked()[5], 'automotive', 'T-174: asked again even though it looks started');
  await provider.setSamplingProfile('walking');
  assert.deepEqual(os.calls, Array(3).fill(`start ${UPDATES}`));
  assert.deepEqual(diary(), ['start: profile=walking'], 'one start, or the silence would be measured from the wrong one');
});

test('T-173: a start Android refuses reaches the caller, and the diary does not claim it', async () => {
  await fresh({ failing: new Set([`start ${UPDATES}`]) });
  await assert.rejects(provider.startRecording('walking'), /refused/);
  assert.deepEqual(diary(), []);
});

test('T-391: recording starts, and changes, even when the outing\'s note cannot be stored', async () => {
  await fresh();
  world.failSql = (sql) => (/INSERT INTO app_state/.test(sql) ? new Error('database is locked') : null);
  await provider.startRecording('walking');
  assert.equal(await provider.isRecording(), true);
  await provider.setSamplingProfile('driving');
  assert.equal(asked()[5], 'automotive');
  assert.deepEqual(diary(), ['error: outing note: database is locked', 'start: profile=walking', 'error: outing note: database is locked']);
});

test('T-391: with no write possible at all, Android is still asked to record', async () => {
  await fresh();
  world.failSql = (sql) => (/^\s*INSERT/.test(sql) ? new Error('disk full') : null);
  await provider.startRecording('walking').catch(() => {}); // the diary's own line still throws
  assert.equal(await provider.isRecording(), true);
});

test('stopping stops once, and a recorder already stopped is left alone', async () => {
  await fresh();
  await provider.stopRecording();
  assert.deepEqual(os.calls, []);
  await provider.startRecording('walking');
  await provider.stopRecording();
  assert.deepEqual(os.calls, [`start ${UPDATES}`, `stop ${UPDATES}`]);
  assert.deepEqual(diary(), ['start: profile=walking', 'stop: null']);
});

test('the permission is read as the user gave it', async () => {
  for (const [foreground, background, level] of [
    [{ ...ASKABLE, status: 'undetermined' as const }, ASKABLE, 'undetermined'],
    [ASKABLE, YES, 'denied'],
    [YES, ASKABLE, 'while_using'],
    [YES, YES, 'always'],
  ] as const) {
    await fresh({ foreground, background });
    assert.equal(await provider.getPermissionLevel(), level);
  }
});

test('asking for location: a dialog while the phone still shows one, else the settings page', async () => {
  await fresh({ foreground: ASKABLE, background: ASKABLE, answer: { foreground: YES } });
  assert.equal(await provider.requestWhileUsingPermission(), 'while_using');
  assert.deepEqual(os.calls, ['askForeground']);
  assert.deepEqual(diary(), ['permission_change: while_using -> while_using']);

  await fresh({ foreground: REFUSED, background: ASKABLE });
  assert.equal(await provider.requestWhileUsingPermission(), 'denied');
  assert.deepEqual(os.calls, ['openSettings']);
});

test('D-095: asking for all the time: the same', async () => {
  await fresh({ background: ASKABLE, answer: { background: YES } });
  assert.equal(await provider.requestAlwaysPermission(), 'always');
  assert.deepEqual(os.calls, ['askBackground']);
  assert.deepEqual(diary(), ['permission_change: always -> always']);

  await fresh({ background: REFUSED });
  assert.equal(await provider.requestAlwaysPermission(), 'while_using');
  assert.deepEqual(os.calls, ['openSettings']);
});

test('T-343: only a granted, approximate location counts as not precise', async () => {
  for (const [foreground, precise] of [[YES, true], [COARSE, false], [REFUSED, true], [{ ...COARSE, status: 'denied' as const }, true], [{ status: 'granted', canAskAgain: true }, true]] as const) {
    await fresh({ foreground });
    assert.equal(await provider.isLocationPrecise(), precise);
  }
});

test('T-343: asking for precise: nothing when it already is, a dialog, or the settings page', async () => {
  await fresh();
  assert.equal(await provider.requestPreciseLocation(), true);
  assert.deepEqual([os.calls, diary()], [[], []]);

  await fresh({ foreground: COARSE, answer: { foreground: YES } });
  assert.equal(await provider.requestPreciseLocation(), true);
  assert.deepEqual(os.calls, ['askForeground']);
  assert.deepEqual(diary(), ['permission_change: precise -> true']);

  await fresh({ foreground: { ...COARSE, canAskAgain: false } });
  assert.equal(await provider.requestPreciseLocation(), false);
  assert.deepEqual(os.calls, ['openSettings']);
});

test('the cached position is passed on with its age limit, or null when there is none', async () => {
  await fresh();
  assert.equal(await provider.getLastKnownPosition(5000), null);
  assert.equal(os.cacheAge, 5000);
  os.cached = { timestamp: T0, coords: { latitude: 32.7, longitude: -17, accuracy: 12 } };
  assert.deepEqual(await provider.getLastKnownPosition(5000), { ts: T0, lat: 32.7, lon: -17, accuracyM: 12 });
  os.cached = { timestamp: T0, coords: { latitude: 32.7, longitude: -17 } };
  assert.equal((await provider.getLastKnownPosition(5000))?.accuracyM, null);
});

test('T-311: without permission the cached position is null, and the OS is not asked', async () => {
  await fresh({ foreground: REFUSED });
  assert.equal(await provider.getLastKnownPosition(5000), null);
  assert.deepEqual(os.calls, []);
});

const region = (i: number): GeofenceRegion => ({ poiId: `p${i}`, lat: 32 + i / 1000, lon: -17, radiusM: 100 + i, notifyOnEnter: i > 0, notifyOnExit: true });

test('regions reach the OS field for field', async () => {
  await fresh();
  await provider.startGeofencing([region(0), region(1)]);
  assert.deepEqual(os.calls, [`start ${FENCES}`]);
  assert.deepEqual(os.fences, [
    { identifier: 'p0', latitude: 32, longitude: -17, radius: 100, notifyOnEnter: false, notifyOnExit: true },
    { identifier: 'p1', latitude: 32.001, longitude: -17, radius: 101, notifyOnEnter: true, notifyOnExit: true },
  ]);
});

test('the limit is 100 regions on Android and 20 on an iPhone; more are cut and written down', async () => {
  await fresh();
  assert.equal(provider.maxSimultaneousRegions, 100);
  os.platform = 'ios';
  const iphone = new ExpoLocationProvider();
  await iphone.startGeofencing(Array.from({ length: 21 }, (_, i) => region(i)));
  assert.equal(os.fences?.length, 20);
  assert.deepEqual(diary(), ['error: geofence set of 21 exceeds cap 20; trimmed']);
});

test('no regions means stop, and stopping nothing asks nothing', async () => {
  await fresh();
  await provider.startGeofencing([]);
  assert.deepEqual(os.calls, []);
  await provider.startGeofencing([region(0)]);
  await provider.startGeofencing([]);
  assert.deepEqual(os.calls, [`start ${FENCES}`, `stop ${FENCES}`]);
  assert.equal(await provider.isGeofencing(), false);
});

test('D-008: a phone that will not say whether it watches places is watching none', async () => {
  await fresh({ failing: new Set(['hasStartedGeofencing']) });
  assert.equal(await provider.isGeofencing(), false);
});
