/**
 * Which places the phone watches, and that it never quietly stops watching.
 *
 *     cd app && npm test
 *
 * `geofenceSelection.test.ts` holds how the places are chosen. This holds what
 * is done with the choice: when it is made again, what survives a failure, and
 * what a new process remembers, on the real tables (`fakeDatabase.ts`). A
 * fault here is a stamp that never comes, with nothing on screen to say so.
 */

import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import type { GeofencePlace } from './geofenceSelection.ts';
import { offsetByMetres } from './distance.ts';
import { resetWorld, rows, world } from './fakeDatabase.ts';

const { databaseSink } = await import('./recordingSink.ts');
const { getDatabase } = await import('../storage/database.ts');
await getDatabase(); // the tables exist before the first reset

const T0 = Date.UTC(2026, 11, 28, 9);
const MIN = 60_000;
mock.timers.enable({ apis: ['Date'], now: T0 });

const HOME = { lat: 32.7, lon: -17 };
/** `m` metres east of HOME. */
const east = (m: number) => offsetByMetres(HOME, 0, m);
/** Places every 500 m going east: `p0` at HOME, `p1` at 500 m... */
const line = (n: number): GeofencePlace[] =>
  Array.from({ length: n }, (_, i) => ({ poiId: `p${i}`, ...east(i * 500), radiusM: 100 }));
const systemFix = (at: { lat: number; lon: number }, ageMs = 0) => ({ ts: Date.now() - ageMs, ...at, accuracyM: 20 });

type Manager = typeof import('./geofenceManager.ts');
let processes = 0;
/** The app's process started again: nothing in memory, the same database. */
async function launch(places: GeofencePlace[] | Error | null = line(60)): Promise<Manager> {
  processes += 1;
  const manager = (await import(`./geofenceManager.ts?process=${processes}`)) as Manager;
  if (places !== null) {
    manager.setPoiCatalogue(async () => {
      if (places instanceof Error) throw places;
      return places;
    });
  }
  return manager;
}

function fresh(changes: Parameters<typeof resetWorld>[0] = {}): void {
  mock.timers.setTime(T0);
  resetWorld({ systemFix: { ts: T0, ...HOME, accuracyM: 20 }, ...changes });
}

const watched = () => world.regions.map((region) => region.poiId);
const diary = (kind = 'geofence') =>
  rows<{ detail: string }>(`SELECT detail FROM recording_event WHERE kind = '${kind}' ORDER BY id`).map(({ detail }) => detail);
const ids = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `p${from + i}`);

test('the nearest places are watched, with the anchor last, inside the OS limit', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  assert.deepEqual(watched(), [...ids(0, 18), '__anchor__']);
  assert.match(diary()[0], /^watching 19, 41 out of range, anchor \d+m \(test\)$/);
});

test('a catalogue that fits is watched whole, and no movement rebuilds it', async () => {
  fresh();
  const manager = await launch(line(5));
  await manager.refreshGeofences('test');
  assert.deepEqual(watched(), ids(0, 4));
  mock.timers.setTime(T0 + 60 * MIN);
  await manager.noteRecordedPosition(east(50_000));
  assert.equal(diary().length, 1);
});

test('the OS\'s position is used up to ten minutes old, then our own last fix', async () => {
  fresh({ systemFix: { ts: T0 - 9 * MIN, ...east(10_000), accuracyM: 20 } });
  const manager = await launch();
  await databaseSink.onLocations([
    { ts: T0, ...east(20_000), accuracyM: 5, speedMps: 1, bearingDeg: null, altitudeM: null, activityType: 'unknown', source: 'fused' },
  ]);
  await manager.refreshGeofences('test');
  assert.equal(watched()[0], 'p20', 'around the OS\'s position');

  for (const stale of [systemFix(east(10_000), 11 * MIN), new Error('no permission')]) {
    world.systemFix = stale;
    await manager.refreshGeofences('test');
    assert.equal(watched()[0], 'p40', 'around our last fix');
  }
  assert.deepEqual(diary('error'), ['geofence last-known position: no permission']);
});

test('T-145: with no position yet the build waits, and the first recorded fix does it', async () => {
  fresh({ systemFix: null });
  const manager = await launch();
  await manager.refreshGeofences('recording started');
  assert.deepEqual(watched(), []);
  assert.deepEqual(diary(), ['rebuild deferred: no position available yet (recording started)']);
  await manager.noteRecordedPosition(HOME);
  assert.equal(watched().length, 20);
});

test('no position later on leaves what is watched alone', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  world.systemFix = null;
  await manager.refreshGeofences('again');
  assert.equal(watched().length, 20);
});

test('⚠ a failed rebuild never empties what is watched, and the next one works', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  const before = watched();
  world.systemFix = systemFix(east(20_000));

  manager.setPoiCatalogue(async () => { throw new Error('bad file'); });
  await manager.refreshGeofences('catalogue');
  assert.deepEqual(watched(), before);

  manager.setPoiCatalogue(async () => line(60));
  world.beforeRegions = async () => { throw new Error('refused'); };
  await manager.refreshGeofences('os');
  assert.deepEqual(watched(), before);
  assert.equal(Math.round((await manager.getGeofenceStatus()).distanceFromAnchorM ?? 0), 20_000, 'the anchor is still the old one');
  assert.deepEqual(diary('error'), ['geofence rebuild (catalogue): bad file', 'geofence rebuild (os): refused']);

  world.beforeRegions = async () => {};
  mock.timers.setTime(T0 + MIN);
  await manager.noteRecordedPosition(east(20_000));
  assert.equal(watched()[0], 'p40');
});

test('a diary that cannot be written stops neither this call nor the next', async () => {
  fresh({ systemFix: null, failSql: (sql) => (/INSERT INTO recording_event/.test(sql) ? new Error('disk full') : null) });
  const manager = await launch();
  await manager.refreshGeofences('deferred');
  world.failSql = () => null;
  world.systemFix = systemFix(HOME);
  await manager.refreshGeofences('next');
  assert.equal(watched().length, 20);
});

test('with no catalogue registered it says so and touches nothing', async () => {
  fresh();
  await (await launch()).refreshGeofences('test');
  const manager = await launch(null);
  await manager.refreshGeofences('test');
  assert.equal(watched().length, 20);
  assert.match(diary('error')[0], /no POI catalogue registered/);
  assert.equal((await manager.getGeofenceStatus()).catalogueRegistered, false);
});

test('a catalogue with nothing in it stops the watching', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  manager.setPoiCatalogue(async () => []);
  await manager.refreshGeofences('emptied');
  assert.deepEqual(watched(), []);
  assert.equal((await manager.getGeofenceStatus()).monitoredCount, 0);
});

test('D-008: without Always it is noted, and the places are watched all the same', async () => {
  fresh({ permission: 'while_using' });
  await (await launch()).refreshGeofences('test');
  assert.equal(watched().length, 20);
  assert.match(diary()[0], /^permission is "while_using"/);
});

test('bad rows and a crowd past the limit are written down, not hidden', async () => {
  fresh();
  const crowd = Array.from({ length: 30 }, (_, i) => ({ poiId: `c${i}`, ...east(i), radiusM: 50 }));
  await (await launch([...crowd, { poiId: 'bad', lat: NaN, lon: 0, radiusM: 50 }])).refreshGeofences('test');
  assert.ok(diary().some((entry) => entry.startsWith('anchor clamped')));
  assert.deepEqual(diary('error'), ['1 catalogue entries have unusable coordinates']);
});

test('the backstop rebuilds once the user nears the anchor\'s edge, and not before', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  const radius = (await manager.getGeofenceStatus()).anchorRadiusM ?? 0;
  mock.timers.setTime(T0 + 5 * MIN);
  await manager.noteRecordedPosition(east(radius * 0.7));
  assert.equal(diary().length, 1);
  await manager.noteRecordedPosition(east(radius * 0.8));
  assert.match(diary()[1], /moved away from the anchor/);
  await manager.noteRecordedPosition(east(radius * 0.8));
  assert.equal(diary().length, 2, 'the new anchor is where they are now');
});

test('the backstop waits a minute between rebuilds; leaving the anchor does not', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  mock.timers.setTime(T0 + MIN - 1);
  await manager.noteRecordedPosition(east(20_000));
  assert.equal(watched()[0], 'p0');
  world.systemFix = systemFix(east(20_000));
  await manager.handleAnchorExit();
  assert.equal(watched()[0], 'p40');
  assert.match(diary()[1], /\(anchor exit\)$/);
});

test('a new process remembers the anchor, so a missed exit is still repaired', async () => {
  fresh();
  await (await launch()).refreshGeofences('test');
  mock.timers.setTime(T0 + 5 * MIN);
  const manager = await launch();
  await manager.noteRecordedPosition(east(100));
  assert.equal(diary().length, 1, 'near the anchor nothing is rebuilt');
  await manager.noteRecordedPosition(east(20_000));
  assert.equal(watched()[0], 'p40');
});

test('a stored state that cannot be read is built again', async () => {
  fresh();
  await (await launch()).refreshGeofences('test');
  const { set, AppStateKey } = await import('../storage/dao/appStateDao.ts');
  await set(AppStateKey.GeofenceWorkingSet, '{broken');
  await (await launch()).noteRecordedPosition(east(20_000));
  assert.equal(watched()[0], 'p40');
});

test('stopped stays stopped: later fixes start nothing, in this process or the next', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  await manager.stopGeofences();
  assert.deepEqual(watched(), []);
  mock.timers.setTime(T0 + 60 * MIN);
  await manager.noteRecordedPosition(east(20_000));
  await (await launch()).noteRecordedPosition(east(20_000));
  assert.deepEqual(watched(), []);
});

test('a stop the OS refuses is noted, and the state still says what is watched', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  world.beforeRegions = async () => { throw new Error('refused'); };
  await manager.stopGeofences();
  assert.deepEqual(diary('error'), ['geofence stop: refused']);
  assert.equal((await manager.getGeofenceStatus()).monitoredCount, 19);
});

/** The OS holding its first change until released. */
function holdFirst(): () => void {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  let first = true;
  world.beforeRegions = async () => {
    if (first) {
      first = false;
      await held;
    }
  };
  return release;
}
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 20));

test('of two rebuilds at once the later one wins, however slow the first', async () => {
  fresh();
  const manager = await launch();
  const release = holdFirst();
  const first = manager.refreshGeofences('first');
  await settle();
  world.systemFix = systemFix(east(20_000));
  const second = manager.refreshGeofences('second');
  await settle();
  release();
  await Promise.all([first, second]);
  assert.equal(watched()[0], 'p40');
});

test('a fix with nothing to rebuild does not wait for a rebuild under way', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  const release = holdFirst();
  const slow = manager.refreshGeofences('slow');
  await settle();
  let done = false;
  void manager.noteRecordedPosition(HOME).then(() => { done = true; });
  await settle();
  assert.ok(done);
  release();
  await slow;
});

test('T-389: a fix that arrives while recording is being stopped does not start the watching again', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  mock.timers.setTime(T0 + 5 * MIN);
  const release = holdFirst();
  const stop = manager.stopGeofences();
  await settle();
  const late = manager.noteRecordedPosition(east(20_000));
  await settle();
  release();
  await Promise.all([stop, late]);
  assert.deepEqual(watched(), []);
});

test('T-389: nor when the places had never been chosen', async () => {
  fresh({ systemFix: null });
  const manager = await launch();
  const release = holdFirst();
  const stop = manager.stopGeofences();
  await settle();
  const late = manager.noteRecordedPosition(HOME);
  await settle();
  release();
  await Promise.all([stop, late]);
  assert.deepEqual(watched(), []);
});

test('T-389: of two fixes far from the anchor at once, only the first rebuilds', async () => {
  fresh();
  const manager = await launch();
  await manager.refreshGeofences('test');
  mock.timers.setTime(T0 + 5 * MIN);
  await Promise.all([manager.noteRecordedPosition(east(20_000)), manager.noteRecordedPosition(east(20_010))]);
  assert.equal(watched()[0], 'p40');
  assert.equal(diary().length, 2);
});

test('the status says what is watched, how far the user has drifted, and nothing it does not know', async () => {
  fresh();
  const manager = await launch();
  assert.deepEqual(await manager.getGeofenceStatus(), {
    active: false, catalogueRegistered: true, monitoredCount: 0, unmonitoredCount: 0,
    anchorRadiusM: null, anchorCoversUnmonitored: true, distanceFromAnchorM: null, updatedTs: null,
  });
  await manager.refreshGeofences('test');
  world.systemFix = systemFix(east(1000));
  const { distanceFromAnchorM, anchorRadiusM, ...status } = await manager.getGeofenceStatus();
  assert.deepEqual(status, { active: true, catalogueRegistered: true, monitoredCount: 19, unmonitoredCount: 41, anchorCoversUnmonitored: true, updatedTs: T0 });
  assert.equal(Math.round(distanceFromAnchorM ?? 0), 1000);
  assert.ok((anchorRadiusM ?? 0) > 1000);
});
