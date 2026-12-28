/**
 * Android's activity transitions, from JavaScript (D-094).
 *
 * The native half is `app/modules/activity-transitions` (a local Expo module):
 * it registers with Play services, and its receiver queues every transition to
 * a file whether or not this code is running. This file asks for the
 * permission, registers once per process, and drains the queue.
 *
 * ⚠ **Optional everywhere.** No Play services, no permission, iOS, an old
 * build without the module: every function here answers "no" or "nothing" and
 * never throws, and the app works as it did before D-094 (the speed-only motion
 * gate). The permission is a benefit, never a gate (D-008's rule).
 */

import { PermissionsAndroid, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

import * as recordingEventDao from '../storage/dao/recordingEventDao';
import { parseEvent, registrationDue, type ActivityEvent } from './activityTimeline';

type NativeActivityTransitions = {
  isAvailable(): boolean;
  hasPermission(): boolean;
  start(): Promise<boolean>;
  stop(): Promise<boolean>;
  drain(): unknown[];
  diagnostics?(): Record<string, unknown>;
  startMotionWake?(taskName: string): Promise<boolean>;
  hasSignificantMotion?(): boolean;
  stopMotionWake?(taskName: string): Promise<boolean>;
  scheduleFollowUp?(delayMs: number, step: string): boolean;
};

const native: NativeActivityTransitions | null =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeActivityTransitions>('ActivityTransitions')
    : null;

/** Whether this phone can report activities at all. */
export function activityAvailable(): boolean {
  try {
    return native !== null && native.isAvailable();
  } catch {
    return false;
  }
}

export function activityPermitted(): boolean {
  try {
    return native !== null && native.hasPermission();
  } catch {
    return false;
  }
}

/** Show the system dialog. True when granted. */
export async function requestActivityPermission(): Promise<boolean> {
  if (!activityAvailable()) {
    return false;
  }
  if (activityPermitted()) {
    return true;
  }
  try {
    const answer = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION
    );
    if (answer === PermissionsAndroid.RESULTS.GRANTED) {
      started = false; // register with the new permission
      await ensureActivityUpdates();
      // T-395: a wake armed before the answer listens to the sensor alone.
      if (armedTask !== null) await ensureMotionWake(armedTask);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

let started = false;
let registeredMs: number | null = null;

/**
 * Register for transitions, and again every `ACTIVITY_REFRESH_MS`.
 * Registration does not survive a reboot or an update, so every process
 * registers again; Play services replaces the earlier request rather than
 * adding one.
 *
 * ⚠ **Again, and not once, since 2026-10-04:** on the P30 live transitions
 * never arrive, and each registration is what makes Play services say the
 * current activity (`registrationDue`). Removed first, so the request is new
 * rather than an unchanged one Play services might leave alone. The replay
 * lands in the queue a few milliseconds later and the next batch drains it.
 */
export async function ensureActivityUpdates(nowMs: number = Date.now()): Promise<boolean> {
  if (started && !registrationDue(registeredMs, nowMs)) {
    return true;
  }
  if (!activityAvailable() || !activityPermitted() || native === null) {
    return false;
  }
  try {
    if (started) {
      await native.stop();
    }
    started = await native.start();
  } catch {
    started = false;
  }
  registeredMs = started ? nowMs : null;
  // Whether the phone agreed to report transitions, written when the answer
  // changes: a refusal is retried every batch and must not flood the diary.
  // The native side keeps the same fact across processes (`activityDiagnostics`).
  if (lastLogged !== started) {
    lastLogged = started;
    const detail = started ? 'transitions registered' : 'transitions refused'; // i18n-exempt: written to the recording diary, never shown on a screen
    await note(detail);
  }
  return started;
}

/** A line in the diary, and never worth the answer it is about (T-394). */
async function note(detail: string): Promise<void> {
  try {
    await recordingEventDao.log('activity', detail);
  } catch (error) {
    await recordingEventDao.logError('activity note', error);
  }
}

let lastLogged: boolean | null = null;

/** The task the motion wake runs, once armed in this process; null when it is not. */
let armedTask: string | null = null;
/** Whether Google's activity updates were asked for with it: they need the permission. */
let armedWithLabels = false;

/**
 * Whether the motion wake can tell this phone has started to move (D-106): it
 * has the significant-motion sensor, or the motion permission for Google's
 * activity updates. When it cannot, the stationary profile keeps polling the
 * GPS (`samplingPolicy.forPlatform`).
 */
export function motionWakeAvailable(): boolean {
  try {
    return native !== null && (native.hasSignificantMotion?.() === true || activityPermitted());
  } catch {
    return false;
  }
}

/**
 * Arm the motion wake (D-106, `MotionWakeTaskConsumer`), once per process: the
 * significant-motion sensor always, Google's activity updates when the motion
 * permission is given. Registering again is harmless; the native side also
 * re-arms on its own whenever the process starts. Logged when it is done.
 *
 * ⚠ T-395: and once more when the permission came after the first arming. A
 * first install arms on the way back from the *always* screen, before the
 * motion permission is asked, and Google's labels then never came.
 */
export async function ensureMotionWake(taskName: string): Promise<boolean> {
  if (native?.startMotionWake === undefined) {
    return false;
  }
  const labels = activityPermitted();
  if (armedTask !== null && (armedWithLabels || !labels)) {
    return true;
  }
  let armed = false;
  try {
    armed = await native.startMotionWake(taskName);
  } catch {
    // Refused, as below. An earlier arming still stands.
  }
  if (armed) {
    armedTask = taskName;
    armedWithLabels = labels;
  }
  await note(armed ? 'motion wake armed' : 'motion wake refused'); // i18n-exempt: written to the recording diary, never shown on a screen
  return armedTask !== null;
}

/** Disarm the motion wake: automatic recording was switched off. */
export async function stopMotionWake(taskName: string): Promise<void> {
  armedTask = null;
  try {
    await native?.stopMotionWake?.(taskName);
  } catch {
    // Nothing to undo: a wake that fires finds the recorder off and does nothing.
  }
}

/**
 * Ask Android to run the motion task again in `delayMs` with `step` (T-295).
 * False when there is no native side for it (iOS, an older build): the caller
 * then falls back to a JavaScript timer, which keeps time only while the app
 * is open.
 */
export function scheduleMotionFollowUp(delayMs: number, step: string): boolean {
  try {
    return native?.scheduleFollowUp?.(delayMs, step) === true;
  } catch {
    return false;
  }
}

/**
 * What the native side has seen since install: deliveries, the events in
 * them, drains, registrations. For the diary and for a field check; null
 * when there is no native side.
 */
export function activityDiagnostics(): Record<string, unknown> | null {
  try {
    return native?.diagnostics?.() ?? null;
  } catch {
    return null;
  }
}

/** Every transition queued since the last drain; the queue is then empty. */
export function drainActivityEvents(): ActivityEvent[] {
  if (native === null) {
    return [];
  }
  try {
    return native
      .drain()
      .map(parseEvent)
      .filter((event): event is ActivityEvent => event !== null);
  } catch {
    return [];
  }
}
