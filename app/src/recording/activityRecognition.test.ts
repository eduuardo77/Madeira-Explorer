/**
 * The motion sensors as the app asks for them (D-094, D-106).
 *
 *     cd app && npm test
 *
 * `activityTimeline.test.ts` holds what is made of the answers. Here the
 * native module is a stand-in that can be missing, old, refusing or broken, and
 * the diary is the real one (`fakeDatabase.ts`). Registration is remembered per
 * process, so each launch is a fresh copy of the module.
 */

import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVITY_REFRESH_MS } from './activityTimeline.ts';
import { resetWorld, rows, world } from './fakeDatabase.ts';
import { installFakes } from './fakeModules.ts';

const T0 = Date.UTC(2026, 11, 28, 9);
const TASK = 'motion-task';

const freshPhone = () => ({
  os: 'android',
  available: true,
  permitted: true,
  sensor: true,
  /** Play services' answer to a registration, and the task manager's. */
  accepts: true,
  arms: true,
  dialog: 'granted',
  queue: [] as unknown[],
  /** Native calls that throw. */
  broken: [] as string[],
  calls: [] as string[],
});
const phone = freshPhone();

/** A native call: written down, and thrown when it is broken. */
function called<T>(name: string, answer: () => T, line = name): T {
  phone.calls.push(line);
  if (phone.broken.includes(name)) throw new Error(`${name} broke`);
  return answer();
}
const whole = {
  isAvailable: () => called('isAvailable', () => phone.available),
  hasPermission: () => called('hasPermission', () => phone.permitted),
  start: async () => called('start', () => phone.accepts),
  stop: async () => called('stop', () => true),
  drain: () => called('drain', () => phone.queue.splice(0)),
  diagnostics: () => called('diagnostics', () => ({ deliveries: 3 })),
  hasSignificantMotion: () => called('hasSignificantMotion', () => phone.sensor),
  startMotionWake: async (task: string) => called('startMotionWake', () => phone.arms, `startMotionWake ${task}`),
  stopMotionWake: async (task: string) => called('stopMotionWake', () => true, `stopMotionWake ${task}`),
  scheduleFollowUp: (delayMs: number, step: string) =>
    called('scheduleFollowUp', () => phone.accepts, `scheduleFollowUp ${delayMs} ${step}`),
};
/** A build from before the motion wake: only what D-094 brought. */
const { isAvailable, hasPermission, start, stop, drain } = whole;
const old = { isAvailable, hasPermission, start, stop, drain };
let module: object | null = whole;

installFakes({
  'react-native': {
    Platform: { get OS() { return phone.os; } },
    PermissionsAndroid: {
      PERMISSIONS: { ACTIVITY_RECOGNITION: 'android.permission.ACTIVITY_RECOGNITION' },
      RESULTS: { GRANTED: 'granted', DENIED: 'denied', NEVER_ASK_AGAIN: 'never_ask_again' },
      request: async (permission: string) =>
        called('dialog', () => {
          phone.permitted = phone.dialog === 'granted';
          return phone.dialog;
        }, `dialog ${permission}`),
    },
  },
  expo: { requireOptionalNativeModule: (name: string) => (name === 'ActivityTransitions' ? module : null) },
});

const { getDatabase } = await import('../storage/database.ts');
await getDatabase(); // the tables exist before the first reset

type Module = typeof import('./activityRecognition.ts');
let processes = 0;
async function launch(native: object | null = whole, changes: Partial<ReturnType<typeof freshPhone>> = {}): Promise<Module> {
  module = native;
  Object.assign(phone, freshPhone(), changes);
  processes += 1;
  return (await import(`./activityRecognition.ts?process=${processes}`)) as Module;
}
beforeEach(() => resetWorld());

const calls = (...names: string[]) => phone.calls.filter((line) => names.includes(line.split(' ')[0]));
const diary = () =>
  rows<{ detail: string }>("SELECT detail FROM recording_event WHERE kind = 'activity' ORDER BY id").map(({ detail }) => detail);
const lockDiary = () => {
  world.failSql = (sql) => (/INSERT INTO recording_event/.test(sql) ? new Error('database is locked') : null);
};

/** Every question, asked of one phone. */
const askAll = async (it: Module) => ({
  available: it.activityAvailable(),
  permitted: it.activityPermitted(),
  asked: await it.requestActivityPermission(),
  updates: await it.ensureActivityUpdates(T0),
  wake: it.motionWakeAvailable(),
  armed: await it.ensureMotionWake(TASK),
  alarm: it.scheduleMotionFollowUp(1000, 'still'),
  diagnostics: it.activityDiagnostics(),
  events: it.drainActivityEvents(),
  stopped: await it.stopMotionWake(TASK),
});
const NOTHING = {
  available: false, permitted: false, asked: false, updates: false, wake: false, armed: false, alarm: false,
  diagnostics: null, events: [], stopped: undefined,
};

test('an iPhone, or a build without the module, answers no to everything and is asked nothing', async () => {
  for (const [native, os] of [[whole, 'ios'], [null, 'android']] as const) {
    assert.deepEqual(await askAll(await launch(native, { os })), NOTHING);
    assert.deepEqual([phone.calls, diary()], [[], []], os);
  }
});

test('a native side that breaks at every call still answers no, and never throws', async () => {
  assert.deepEqual(await askAll(await launch(whole, { broken: [...Object.keys(whole), 'dialog'] })), NOTHING);
});

test('a build from before the motion wake keeps its transitions, and has no wake or alarm', async () => {
  const it = await launch(old);
  assert.equal(await it.ensureActivityUpdates(T0), true);
  assert.deepEqual([await it.ensureMotionWake(TASK), it.scheduleMotionFollowUp(1000, 'still'), it.activityDiagnostics()], [false, false, null]);
  assert.equal(it.motionWakeAvailable(), true, 'the permission alone still answers for it');
  assert.deepEqual(diary(), ['transitions registered'], 'nothing about a wake it never had');
});

test('D-008: the permission is asked only when it can be used and is not there', async () => {
  let it = await launch(whole, { available: false, permitted: false });
  assert.equal(await it.requestActivityPermission(), false);
  assert.deepEqual(calls('dialog'), [], 'no Play services: nothing to ask for');

  it = await launch();
  assert.equal(await it.requestActivityPermission(), true);
  assert.deepEqual(calls('dialog', 'start'), [], 'already given');

  it = await launch(whole, { permitted: false });
  assert.equal(await it.requestActivityPermission(), true);
  assert.deepEqual(calls('dialog', 'start'), ['dialog android.permission.ACTIVITY_RECOGNITION', 'start'], 'and used at once');
});

test('a permission refused, once or for good, registers nothing', async () => {
  for (const dialog of ['denied', 'never_ask_again']) {
    const it = await launch(whole, { permitted: false, dialog });
    assert.equal(await it.requestActivityPermission(), false, dialog);
    assert.deepEqual(calls('start'), []);
  }
});

test('without Play services or the permission, a batch asks for no transitions', async () => {
  for (const missing of [{ available: false }, { permitted: false }]) {
    assert.equal(await (await launch(whole, missing)).ensureActivityUpdates(T0), false);
    assert.deepEqual([calls('start'), diary()], [[], []]);
  }
});

test('2026-10-04: registered again every two minutes, the old request removed first', async () => {
  const it = await launch();
  assert.equal(await it.ensureActivityUpdates(T0), true);
  assert.equal(await it.ensureActivityUpdates(T0 + ACTIVITY_REFRESH_MS - 1), true);
  assert.deepEqual(calls('start', 'stop'), ['start']);
  assert.equal(await it.ensureActivityUpdates(T0 + ACTIVITY_REFRESH_MS), true);
  assert.equal(await it.ensureActivityUpdates(T0 + 2 * ACTIVITY_REFRESH_MS - 1), true, 'counted from the newest');
  assert.deepEqual(calls('start', 'stop'), ['start', 'stop', 'start']);
  assert.deepEqual(diary(), ['transitions registered'], 'written once, not every two minutes');
});

test('a refusal is tried again at the next batch, and written down once', async () => {
  const it = await launch(whole, { accepts: false });
  assert.equal(await it.ensureActivityUpdates(T0), false);
  assert.equal(await it.ensureActivityUpdates(T0 + 1000), false);
  phone.accepts = true;
  assert.equal(await it.ensureActivityUpdates(T0 + 2000), true);
  assert.deepEqual(calls('start', 'stop'), ['start', 'start', 'start'], 'nothing to remove in between');
  assert.deepEqual(diary(), ['transitions refused', 'transitions registered']);
});

test('a registration that breaks when renewed is started afresh at the next batch', async () => {
  const it = await launch();
  await it.ensureActivityUpdates(T0);
  phone.broken = ['stop'];
  assert.equal(await it.ensureActivityUpdates(T0 + ACTIVITY_REFRESH_MS), false);
  assert.equal(await it.ensureActivityUpdates(T0 + ACTIVITY_REFRESH_MS + 1000), true);
});

test('D-106: the sensor or the permission is enough for a motion wake, and neither is not', async () => {
  for (const [sensor, permitted, expected] of [[true, false, true], [false, true, true], [false, false, false]]) {
    assert.equal((await launch(whole, { sensor, permitted })).motionWakeAvailable(), expected);
  }
});

test('the wake is armed once per process, and again after it was switched off', async () => {
  const it = await launch(whole, { permitted: false });
  assert.equal(await it.ensureMotionWake(TASK), true, 'the sensor needs no permission');
  assert.equal(await it.ensureMotionWake(TASK), true);
  await it.stopMotionWake(TASK);
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.deepEqual(calls('startMotionWake', 'stopMotionWake'), [`startMotionWake ${TASK}`, `stopMotionWake ${TASK}`, `startMotionWake ${TASK}`]);
  assert.deepEqual(diary(), ['motion wake armed', 'motion wake armed']);
});

test('a wake the phone refuses is written down and asked for again', async () => {
  const it = await launch(whole, { arms: false });
  assert.equal(await it.ensureMotionWake(TASK), false);
  phone.arms = true;
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.deepEqual(diary(), ['motion wake refused', 'motion wake armed']);
});

test('T-295: an alarm carries its wait and its step, and only a yes counts', async () => {
  const it = await launch();
  assert.equal(it.scheduleMotionFollowUp(90_000, 'look:1'), true);
  assert.deepEqual(calls('scheduleFollowUp'), ['scheduleFollowUp 90000 look:1']);
  phone.accepts = false;
  assert.equal(it.scheduleMotionFollowUp(90_000, 'look:1'), false, 'so the caller falls back to a timer');
});

test('the queue comes out in order, without what cannot be read, and then is empty', async () => {
  const walk = { ts: T0, activity: 'walking', transition: 'enter' };
  const still = { ts: T0 + 1, activity: 'still', transition: 'exit' };
  const it = await launch(whole, { queue: [walk, null, { ...walk, activity: 'tilting' }, { ...walk, ts: 'soon' }, still] });
  assert.deepEqual(it.drainActivityEvents(), [walk, still]);
  assert.deepEqual(it.drainActivityEvents(), []);
  assert.deepEqual(it.activityDiagnostics(), { deliveries: 3 });
});

test('T-394: a diary that cannot be written costs the line, never the answer', async () => {
  const it = await launch(whole, { permitted: false });
  lockDiary();
  assert.equal(await it.requestActivityPermission(), true, 'the person did give it');
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.deepEqual(calls('start', 'startMotionWake'), ['start', `startMotionWake ${TASK}`], 'and neither is asked twice');
});

test('T-395: a permission given after the wake was armed arms it again, at once and only once', async () => {
  const it = await launch(whole, { permitted: false });
  await it.ensureMotionWake(TASK);
  assert.equal(await it.requestActivityPermission(), true);
  assert.deepEqual(calls('dialog', 'startMotionWake').map((line) => line.split(' ')[0]), ['startMotionWake', 'dialog', 'startMotionWake']);
  await it.ensureMotionWake(TASK);
  assert.equal(calls('startMotionWake').length, 2);
  assert.deepEqual(calls('startMotionWake')[1], `startMotionWake ${TASK}`);
});

test('T-395: the same when it was given in the phone\'s settings, at the next launch or return', async () => {
  const it = await launch(whole, { permitted: false });
  await it.ensureMotionWake(TASK);
  phone.permitted = true;
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.equal(calls('startMotionWake').length, 2);
});

test('T-395: a permission given with the wake never armed, or switched off, arms nothing', async () => {
  let it = await launch(whole, { permitted: false });
  await it.requestActivityPermission();
  assert.deepEqual(calls('startMotionWake'), [], 'automatic recording has not started it');

  it = await launch(whole, { permitted: false });
  await it.ensureMotionWake(TASK);
  await it.stopMotionWake(TASK);
  await it.requestActivityPermission();
  assert.equal(calls('startMotionWake').length, 1);
});

test('T-395: a second arming that fails leaves the first one standing, and is tried again', async () => {
  const it = await launch(whole, { permitted: false });
  await it.ensureMotionWake(TASK);
  phone.permitted = true;
  phone.arms = false;
  assert.equal(await it.ensureMotionWake(TASK), true, 'the sensor is still armed');
  phone.arms = true;
  assert.equal(await it.ensureMotionWake(TASK), true);
  assert.equal(calls('startMotionWake').length, 3);
});
