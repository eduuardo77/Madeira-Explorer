/**
 * A phone in memory, for testing the recorder's glue in Node (tests only).
 *
 * `tripRecording`, `walkSession`, `recorderHealth`, `backgroundTasks` and
 * `samplingGate` decide little; what they own is *which* calls are made and in
 * what order, and that is where T-145 hid (no geofence was ever started, with
 * every part tested). So importing this replaces only what needs a phone, the
 * provider, the tables and the OS, and writes each call to `phone.calls`. The
 * pure modules, and the five files themselves, are the real ones.
 *
 * ⚠ Import it before anything it fakes, and load the module under test with
 * `await import(...)`: a static import would be resolved before the hooks exist.
 *
 * Each fake is checked by `tsc` against the module it stands for. A module
 * neither faked nor pure stops the test by name rather than being guessed at.
 */

import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type {
  GeofenceEventType, RawFix, RecordingEvent, RecordingEventKind, SensorSample, StampAward, Trip,
} from '../storage/types.ts';
import type { TraceRow } from '../storage/traceCache.ts';
import type { Gap } from '../storage/dao/rawFixDao.ts';
import type { TripProgress } from '../progress/tripProgress.ts';
import type { GeofenceStatus } from './geofenceManager.ts';
import type { CoarsePosition, GeofenceTransition, LocationSample, PermissionLevel, SamplingProfile } from './LocationProvider.ts';

type Task = (body: { data: unknown; error: { message: string } | null }) => Promise<void>;

function freshPhone() {
  return {
    permission: 'always' as PermissionLevel,
    precise: true,
    /** The user's switch for automatic recording. */
    allowed: true,
    /** `hasStartedLocationUpdatesAsync`: the task is registered. */
    recording: false,
    /** What the sampling gate has stored. */
    profile: 'stationary' as SamplingProfile,
    /** What the gate would resume on at launch. */
    launchProfile: 'stationary' as SamplingProfile,
    walk: { inProgress: false, startedTs: null as number | null },
    activeTrip: null as Trip | null,
    recentTrip: null as Trip | null,
    lastFix: null as RawFix | null,
    systemFix: null as CoarsePosition | null,
    trace: [] as TraceRow[],
    awards: [] as StampAward[],
    /** Awards the next award pass will add. */
    pendingAwards: [] as StampAward[],
    lastStart: null as RecordingEvent | null,
    recentEvents: [] as RecordingEvent[],
    gaps: [] as Gap[],
    counts: { fixes: 0, samples: 0, crossings: 0 },
    lastSample: null as SensorSample | null,
    departurePoints: new Set<string>(),
    /** Every call that changes something, in order, and whose trace was read. */
    calls: [] as string[],
    diary: [] as { kind: RecordingEventKind; detail: string }[],
    crossings: [] as GeofenceTransition[],
    /** Calls that must throw, by the name they are logged under. */
    failing: new Set<string>(),
  };
}

export const phone = freshPhone();

/** A phone as new, with `changes` on it. */
export function resetPhone(changes: Partial<ReturnType<typeof freshPhone>> = {}): void {
  Object.assign(phone, freshPhone(), changes);
}

/** The tasks defined with the OS, by name. Defined once, at import, so never reset. */
export const tasks = new Map<string, Task>();

/** The OS running a task. */
export async function runTask(name: string, data: unknown, error: { message: string } | null = null): Promise<void> {
  const task = tasks.get(name);
  if (task === undefined) throw new Error(`no task is defined as ${name}`);
  await task({ data, error });
}

function call(name: string, ...args: unknown[]): void {
  phone.calls.push([name, ...args.map((arg) => (typeof arg === 'string' ? arg : JSON.stringify(arg)))].join(' '));
  if (phone.failing.has(name)) throw new Error(`${name} failed`);
}

/** A read: not logged, but it can fail. */
function read<T>(name: string, value: T): T {
  if (phone.failing.has(name)) throw new Error(`${name} failed`);
  return value;
}

export const PROGRESS = { collected: 3, total: 83 } as TripProgress;
export const GEOFENCE_STATUS = { active: true, monitoredCount: 12 } as GeofenceStatus;

const FAKES: Record<string, object> = {
  ExpoLocationProvider: {
    locationProvider: {
      name: 'fake',
      getPermissionLevel: async () => read('getPermissionLevel', phone.permission),
      isLocationPrecise: async () => phone.precise,
      isRecording: async () => phone.recording,
      getLastKnownPosition: async () => phone.systemFix,
      startRecording: async (profile: SamplingProfile) => {
        call('startRecording', profile);
        phone.recording = true;
      },
      stopRecording: async () => {
        call('stopRecording');
        phone.recording = false;
      },
      setSamplingProfile: async (profile: SamplingProfile) => call('setSamplingProfile', profile),
    } satisfies Partial<import('./LocationProvider.ts').LocationProvider>,
  },
  geofenceManager: {
    refreshGeofences: async (reason) => call('refreshGeofences', reason),
    stopGeofences: async () => call('stopGeofences'),
    handleAnchorExit: async () => call('handleAnchorExit'),
    getGeofenceStatus: async () => GEOFENCE_STATUS,
  } satisfies Partial<typeof import('./geofenceManager.ts')>,
  activityRecognition: {
    ensureMotionWake: async (task) => {
      call('ensureMotionWake', task);
      return true;
    },
    stopMotionWake: async (task) => call('stopMotionWake', task),
  } satisfies Partial<typeof import('./activityRecognition.ts')>,
  trackingSettings: {
    isBackgroundTrackingAllowed: async () => phone.allowed,
    getWalkInProgress: async () => phone.walk.inProgress,
    getWalkStartedTs: async () => phone.walk.startedTs,
    setWalkInProgress: async (inProgress, nowMs) => {
      call('setWalkInProgress', inProgress);
      phone.walk = { inProgress, startedTs: inProgress ? nowMs : null };
    },
  } satisfies Partial<typeof import('./trackingSettings.ts')>,
  // `recorderCore.test.ts` replays the real one; here only what is asked of it.
  recorder: {
    recorder: {
      applySamplingGate: async (now: number, wall?: number) => call('applySamplingGate', now, wall),
      raiseProfile: async (to: SamplingProfile, reason: string) => call('raiseProfile', to, reason),
      lowerProfile: async (reason: string) => call('lowerProfile', reason),
      settleLaunchProfile: async (nowMs: number) => {
        call('settleLaunchProfile', typeof nowMs);
        return phone.launchProfile;
      },
      getCurrentSamplingProfile: async () => phone.profile,
      recordSamples: async (samples: LocationSample[]) => call('recordSamples', samples.map((sample) => sample.ts)),
      onMotionWake: async (data: unknown) => call('onMotionWake', data),
    } satisfies Partial<import('./recorderCore.ts').Recorder>,
    toLocationSample: (location: { timestamp: number }) => ({ ts: location.timestamp }),
  },
  recordingSink: {
    databaseSink: {
      onLocations: async () => call('onLocations'),
      onGeofenceTransition: async (transition) => {
        call('onGeofenceTransition', transition.poiId, transition.eventType satisfies GeofenceEventType);
        phone.crossings.push(transition);
      },
      onError: async (message) => call('onError', message),
    },
  } satisfies Partial<typeof import('./recordingSink.ts')>,
  recordingEventDao: {
    log: async (kind, detail) => {
      phone.diary.push({ kind, detail: detail ?? '' });
    },
    logError: async (where, error) => {
      phone.diary.push({ kind: 'error', detail: `${where}: ${(error as Error).message}` });
    },
    getLastOfKind: async (kind) => (kind === 'start' ? phone.lastStart : null),
    getRecent: async (limit) => phone.recentEvents.slice(0, limit),
  } satisfies Partial<typeof import('../storage/dao/recordingEventDao.ts')>,
  tripDao: {
    getActiveTrip: async () => phone.activeTrip,
    getMostRecentTrip: async () => phone.recentTrip,
  } satisfies Partial<typeof import('../storage/dao/tripDao.ts')>,
  rawFixDao: {
    getLastFix: async (tripId) => (phone.lastFix?.trip_id === tripId ? phone.lastFix : null),
    getTraceFixes: async (tripId) => {
      call('getTraceFixes', tripId);
      return phone.trace;
    },
    countFixes: async () => phone.counts.fixes,
    findGaps: async (_tripId, thresholdMs) => phone.gaps.filter((gap) => gap.durationMs > thresholdMs),
  } satisfies Partial<typeof import('../storage/dao/rawFixDao.ts')>,
  sensorSampleDao: {
    countSamples: async () => phone.counts.samples,
    getLastSample: async () => phone.lastSample,
  } satisfies Partial<typeof import('../storage/dao/sensorSampleDao.ts')>,
  geofenceEventDao: {
    countEvents: async () => phone.counts.crossings,
  } satisfies Partial<typeof import('../storage/dao/geofenceEventDao.ts')>,
  stampAwardDao: {
    getAwards: async (tripId) => phone.awards.filter((award) => award.trip_id === tripId),
  } satisfies Partial<typeof import('../storage/dao/stampAwardDao.ts')>,
  stampAwards: {
    runAwardPass: async () => {
      call('runAwardPass');
      phone.awards.push(...phone.pendingAwards.splice(0));
      return {} as import('../progress/stampAwards.ts').AwardPassResult;
    },
  } satisfies Partial<typeof import('../progress/stampAwards.ts')>,
  tripEndDetection: {
    isDeparturePoint: (id) => phone.departurePoints.has(id),
    checkTripEnd: (async () => call('checkTripEnd')) as unknown as typeof import('../progress/tripEndDetection.ts').checkTripEnd,
  } satisfies Partial<typeof import('../progress/tripEndDetection.ts')>,
  currentProgress: {
    getCurrentProgress: async () => PROGRESS,
  } satisfies Partial<typeof import('../progress/currentProgress.ts')>,
  poiCatalogue: {
    getContentPack: () => ({ places: [{ id: 'a', name: 'Place A' }, { id: 'b', name: 'Place B' }] }),
  },
  i18n: { deviceLanguage: () => 'en' },
  languageChoice: {
    loadLanguageChoice: async () => call('loadLanguageChoice'),
  } satisfies Partial<typeof import('../i18n/languageChoice.ts')>,
  'expo-location': { GeofencingEventType: { Enter: 1, Exit: 2 } },
  'expo-task-manager': { defineTask: (name: string, task: Task) => tasks.set(name, task) },
};
Object.assign(globalThis, { phoneFakes: FAKES });

registerHooks({
  resolve(specifier, context, next) {
    const name = path.basename(specifier).replace(/\.ts$/, '');
    if (name in FAKES) return { url: `fake:${name}`, shortCircuit: true };
    if (specifier.startsWith('node:')) return next(specifier, context);
    if (!specifier.startsWith('.')) {
      // The test runner's own entry comes with no parent; only imports are judged.
      if (context.parentURL === undefined || /^(file:|[A-Za-z]:|\/)/.test(specifier)) return next(specifier, context);
      throw new Error(`fakePhone: ${specifier} needs a phone and has no fake (from ${context.parentURL})`);
    }
    // Metro adds a missing extension and Node does not.
    const url = new URL(`${specifier}.ts`, context.parentURL).href;
    return next(existsSync(fileURLToPath(url)) ? url : specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith('fake:')) return next(url, context);
    const name = url.slice('fake:'.length);
    const source = Object.keys(FAKES[name])
      .map((key) => `export const ${key} = globalThis.phoneFakes['${name}'].${key};`) // i18n-exempt: generated code, read by Node in tests only
      .join('\n');
    return { format: 'module', source, shortCircuit: true };
  },
});
