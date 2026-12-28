/**
 * The app's real database code on a real SQLite, for testing what writes to it
 * (tests only). Node's own SQLite stands in for `expo-sqlite`; the migrations,
 * the DAOs, `database.ts` and the recording queue are the ones that ship.
 *
 * ⚠ Every statement gives way to the event loop, as the phone's does. Without
 * that nothing here could overlap, and the tests of overlap would prove nothing.
 *
 * ⚠ It is not `expo-sqlite`: what that library does wrong on a phone (T-179's
 * released statements) shows here only when a test asks for it (`failSql`).
 */

import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { ActivityEvent } from './activityTimeline.ts';
import { installFakes } from './fakeModules.ts';
import type { CoarsePosition, GeofenceRegion, LocationProvider, PermissionLevel } from './LocationProvider.ts';
import * as admission from './recordingAdmission.ts';

const sqlite = new DatabaseSync(':memory:');

function freshWorld() {
  return {
    /** Activity transitions the native side has queued. */
    activity: [] as ActivityEvent[],
    activityFails: false,
    /** Stored fixes at the moment the island gate was told of new ones. */
    islandSaw: [] as number[],
    sensorReads: 0,
    /** Silence that ends a trip, ms. Null as shipped (D-088 amended). */
    silenceEndsAfterMs: null as number | null,
    tripEndChecks: [] as unknown[],
    /** What the OS watches for us; empty is nothing. */
    regions: [] as GeofenceRegion[],
    permission: 'always' as PermissionLevel,
    /** The OS's cached position, whatever its age; an Error is thrown. */
    systemFix: null as CoarsePosition | Error | null,
    /** Runs before the OS changes what it watches; may wait, may throw. */
    beforeRegions: async (_next: readonly GeofenceRegion[]): Promise<void> => {},
    /** Throw this instead of running a statement. Asked for every one. */
    failSql: (_sql: string): Error | null => null,
  };
}

export const world = freshWorld();

/** An empty database, as a new install's, with `changes` to the world. */
export function resetWorld(changes: Partial<ReturnType<typeof freshWorld>> = {}): void {
  Object.assign(world, freshWorld(), changes);
  for (const table of ['raw_fix', 'geofence_event', 'activity_event', 'recording_event', 'trip', 'app_state']) {
    sqlite.exec(`DELETE FROM ${table};`);
  }
}

/** Read what is stored, past every layer of the app. */
export function rows<T = Record<string, unknown>>(sql: string): T[] {
  return sqlite.prepare(sql).all().map((row) => ({ ...row })) as T[];
}

const turn = () => new Promise<void>((resolve) => setImmediate(resolve));

async function step(sql: string): Promise<void> {
  await turn();
  const error = world.failSql(sql);
  if (error !== null) throw error;
}

const connection = {
  async execAsync(sql: string) {
    await step(sql);
    sqlite.exec(sql);
  },
  async prepareAsync(sql: string) {
    await turn();
    const statement = sqlite.prepare(sql);
    return {
      async executeAsync(...params: SQLInputValue[]) {
        await step(sql);
        if (statement.columns().length > 0) {
          const found = statement.all(...params).map((row) => ({ ...row }));
          return { getAllAsync: async () => found, getFirstAsync: async () => found[0] ?? null };
        }
        const done = statement.run(...params);
        return { lastInsertRowId: Number(done.lastInsertRowid), changes: Number(done.changes) };
      },
      finalizeAsync: turn,
    };
  },
  async withTransactionAsync(task: () => Promise<void>) {
    await this.execAsync('BEGIN');
    try {
      await task();
      await this.execAsync('COMMIT');
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  },
};

installFakes({
  'expo-sqlite': { openDatabaseAsync: async () => connection },
  ExpoLocationProvider: {
    locationProvider: {
      maxSimultaneousRegions: 20,
      getPermissionLevel: async () => world.permission,
      getLastKnownPosition: async (maxAgeMs) => {
        await turn();
        if (world.systemFix instanceof Error) throw world.systemFix;
        return world.systemFix !== null && Date.now() - world.systemFix.ts <= maxAgeMs ? world.systemFix : null;
      },
      startGeofencing: async (regions) => {
        await world.beforeRegions(regions);
        world.regions = regions;
      },
      stopGeofencing: async () => {
        await world.beforeRegions([]);
        world.regions = [];
      },
      isGeofencing: async () => world.regions.length > 0,
    } satisfies Partial<LocationProvider>,
  },
  // The real rules, with the silence that ends a trip open to a test.
  recordingAdmission: {
    ...admission,
    tripHasLapsed: (trip: Parameters<typeof admission.tripHasLapsed>[0], at: number) =>
      admission.tripHasLapsed(trip, at, world.silenceEndsAfterMs),
  } satisfies typeof import('./recordingAdmission.ts'),
  tripEndDetection: {
    checkTripEnd: async (now, options) => {
      world.tripEndChecks.push(options);
      sqlite.prepare('UPDATE trip SET ended_ts = ? WHERE ended_ts IS NULL').run(now ?? 0);
      return { ended: true, method: 'inactivity', endedTs: now ?? 0, reason: 'test' };
    },
  } satisfies Partial<typeof import('../progress/tripEndDetection.ts')>,
  islandGateStore: {
    noteFixes: async () => {
      world.islandSaw.push(rows('SELECT id FROM raw_fix').length);
    },
  } satisfies Partial<typeof import('../progress/islandGateStore.ts')>,
  sensors: {
    readBarometerOnce: async () => {
      world.sensorReads += 1;
      return null;
    },
    getStepsBetween: async () => {
      world.sensorReads += 1;
      return null;
    },
  } satisfies Partial<typeof import('./sensors.ts')>,
  activityRecognition: {
    ensureActivityUpdates: async () => {
      if (world.activityFails) throw new Error('no sensors');
      return true;
    },
    drainActivityEvents: () => world.activity.splice(0),
  } satisfies Partial<typeof import('./activityRecognition.ts')>,
});
