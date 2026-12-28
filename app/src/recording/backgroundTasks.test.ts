/**
 * The three tasks Android and iOS wake: defined at import, and each event sent
 * to the right place or dropped on purpose.
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phone, resetPhone, runTask, tasks } from './fakePhone.ts';

await import('./backgroundTasks.ts');

const LOCATION = 'madeira-location-updates';
const GEOFENCE = 'madeira-geofencing';
const MOTION = 'madeira-motion-wake';
const ENTER = 1;
const EXIT = 2;
const crossing = (identifier: string | undefined, eventType: number) => ({ eventType, region: { identifier } });

test('importing the module defines all three tasks, under the names the OS remembers', () => {
  assert.deepEqual([...tasks.keys()].sort(), [GEOFENCE, LOCATION, MOTION]);
});

test('the bundle imports the tasks before the app, or a headless wake finds none', () => {
  const index = readFileSync(new URL('../../index.ts', import.meta.url), 'utf8');
  const at = index.indexOf("import './src/recording/backgroundTasks'");
  assert.ok(at >= 0 && at < index.indexOf("from './App'"));
});

test('a batch of locations is recorded whole and in order, in the user\'s language', async () => {
  resetPhone();
  await runTask(LOCATION, { locations: [{ timestamp: 10 }, { timestamp: 20 }] });
  assert.deepEqual(phone.calls, ['loadLanguageChoice', 'recordSamples [10,20]']);
});

test('an empty or malformed batch records nothing', async () => {
  for (const data of [null, {}, { locations: [] }]) {
    resetPhone();
    await runTask(LOCATION, data);
    assert.deepEqual(phone.calls, ['loadLanguageChoice'], JSON.stringify(data));
  }
});

test('an error from the OS is written down, and its data is not used', async () => {
  const error = { message: 'boom' };
  for (const [task, data, label] of [
    [LOCATION, { locations: [{ timestamp: 10 }] }, 'location task'],
    [GEOFENCE, crossing('a', ENTER), 'geofence task'],
    [MOTION, { reason: 'motion' }, 'motion wake'],
  ] as const) {
    resetPhone();
    await runTask(task, data, error);
    assert.deepEqual(phone.calls, ['loadLanguageChoice', `onError ${label}: boom`]);
  }
});

test('a motion wake is handed on, with or without data', async () => {
  resetPhone();
  await runTask(MOTION, { source: 'sensor' });
  await runTask(MOTION, undefined);
  assert.deepEqual(phone.calls.filter((line) => line.startsWith('onMotionWake')), [
    'onMotionWake {"source":"sensor"}',
    'onMotionWake null',
  ]);
});

test('arriving and leaving are stored as such, at the time they came', async () => {
  resetPhone();
  const before = Date.now();
  await runTask(GEOFENCE, crossing('a', ENTER));
  await runTask(GEOFENCE, crossing('a', EXIT));
  assert.deepEqual(phone.crossings.map(({ poiId, eventType, accuracyM }) => [poiId, eventType, accuracyM]), [
    ['a', 'enter', null],
    ['a', 'exit', null],
  ]);
  assert.ok(phone.crossings.every(({ ts }) => ts >= before && ts <= Date.now()));
});

test('T-254: only a departure point asks whether the trip ended, and after it is stored', async () => {
  resetPhone({ departurePoints: new Set(['airport']) });
  await runTask(GEOFENCE, crossing('a', EXIT));
  assert.ok(!phone.calls.includes('checkTripEnd'));

  resetPhone({ departurePoints: new Set(['airport']) });
  await runTask(GEOFENCE, crossing('airport', ENTER));
  assert.deepEqual(phone.calls, ['loadLanguageChoice', 'onGeofenceTransition airport enter', 'checkTripEnd']);
});

test('T-039: leaving the anchor rebuilds the places watched, and is never stored as a visit', async () => {
  resetPhone();
  await runTask(GEOFENCE, crossing('__anchor__', EXIT));
  assert.deepEqual(phone.calls, ['loadLanguageChoice', 'handleAnchorExit']);
});

test('any other event from a region of ours is dropped', async () => {
  for (const event of [crossing('__anchor__', ENTER), crossing('__other__', EXIT)]) {
    resetPhone();
    await runTask(GEOFENCE, event);
    assert.deepEqual(phone.calls, ['loadLanguageChoice']);
  }
});

test('a crossing with no place is reported, not guessed at', async () => {
  resetPhone();
  await runTask(GEOFENCE, crossing(undefined, ENTER));
  assert.deepEqual(phone.calls, ['loadLanguageChoice', 'onError geofence event with no region identifier']);
  resetPhone();
  await runTask(GEOFENCE, null);
  assert.deepEqual(phone.calls, ['loadLanguageChoice']);
});
