/**
 * Reads and writes for `raw_fix` — the irreplaceable table (D-010).
 *
 * Write path rule (CONTEXT §6.2): every batch goes to disk on arrival. We never
 * accumulate a day of fixes in memory. A crash costs seconds, not hours.
 */

import { getDatabase, withStatement } from '../database';
import type { RawFix, RawFixInput } from '../types';
import {
  appendedCountMatches,
  cachedTrace,
  keepTrace,
  mergeAppended,
  planRead,
  type TraceHead,
  type TraceRow,
} from '../traceCache';

/**
 * Append a batch of fixes in a single transaction.
 *
 * One transaction per batch, not per fix: the batch is the unit the OS hands us
 * (deferred updates on iOS, setMaxWaitTime on Android), and committing once per
 * batch means one disk sync per wake-up instead of one per fix. That difference
 * is the whole point of batched delivery on the battery budget
 * (ARCHITECTURE §7).
 */
export async function insertFixes(fixes: RawFixInput[]): Promise<number> {
  if (fixes.length === 0) {
    return 0;
  }

  const db = await getDatabase();
  let inserted = 0;

  await db.withTransactionAsync(async () => {
    // T-387: this runs again after a released handle, with the first try undone.
    inserted = 0;
    // T-179: `withStatement`, never `prepareAsync` — it keeps the statement
    // reachable until it is finalized (see `storage/keepAlive.ts`).
    await withStatement(
      db,
      `INSERT INTO raw_fix
         (trip_id, ts, lat, lon, accuracy_m, speed_mps, bearing_deg,
          altitude_m, activity_type, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      async (statement) => {
        for (const fix of fixes) {
          await statement.executeAsync(
            fix.trip_id,
            fix.ts,
            fix.lat,
            fix.lon,
            fix.accuracy_m,
            fix.speed_mps,
            fix.bearing_deg,
            fix.altitude_m,
            fix.activity_type,
            fix.source
          );
          inserted += 1;
        }
      }
    );
  });

  return inserted;
}

export async function countFixes(tripId: number): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM raw_fix WHERE trip_id = ?;',
    tripId
  );
  return row?.n ?? 0;
}

export async function getLastFix(tripId: number): Promise<RawFix | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<RawFix>(
    'SELECT * FROM raw_fix WHERE trip_id = ? ORDER BY ts DESC LIMIT 1;',
    tripId
  );
  return row ?? null;
}

/**
 * Just enough of the recent trace to decide whether the user is moving (T-034).
 *
 * Four columns rather than ten, and bounded by time as well as by row count, so
 * it returns the window the movement policy actually considers instead of
 * whatever the last N rows happen to be. This runs on every batch of fixes for
 * the length of a holiday, which is the only reason it is worth its own query.
 */
export async function getMovementWindow(
  tripId: number,
  sinceTs: number,
  limit: number
): Promise<
  { ts: number; lat: number; lon: number; accuracyM: number | null; activity: string }[]
> {
  const db = await getDatabase();
  return db.getAllAsync<{
    ts: number;
    lat: number;
    lon: number;
    accuracyM: number | null;
    activity: string;
  }>(
    `SELECT ts, lat, lon, accuracy_m AS accuracyM, activity_type AS activity
       FROM raw_fix
      WHERE trip_id = ? AND ts >= ?
      ORDER BY ts DESC
      LIMIT ?;`,
    tripId,
    sinceTs,
    limit
  );
}

/**
 * The whole trip's trace, oldest first, in just the columns drawing needs
 * (T-059). Backs the map, the viewer, the trip-end check and the stamp pass,
 * which reads it once a minute while recording.
 *
 * ⚠ Kept in memory between reads (T-254, `traceCache.ts`): each read asks only
 * for the trip's row count and newest id, then for the rows added since, and
 * reloads whole on anything unexpected. A copy of the list is returned, so a
 * caller cannot change what the next one reads.
 */
export async function getTraceFixes(tripId: number): Promise<TraceRow[]> {
  const db = await getDatabase();
  const head = await db.getFirstAsync<TraceHead>(
    'SELECT MAX(id) AS maxId, COUNT(*) AS count FROM raw_fix WHERE trip_id = ?;',
    tripId
  );
  const now: TraceHead = head ?? { maxId: null, count: 0 };
  const cache = cachedTrace();
  const plan = planRead(cache, tripId, now);

  if (plan.kind === 'cached' && cache !== null) {
    return cache.rows.slice();
  }
  if (plan.kind === 'append' && cache !== null) {
    const added = await traceRows(tripId, plan.afterId);
    if (appendedCountMatches(cache, added.length, now)) {
      const rows = mergeAppended(cache.rows, added);
      keepTrace({ tripId, maxId: now.maxId ?? cache.maxId, count: now.count, rows });
      return rows.slice();
    }
  }
  const rows = await traceRows(tripId, null);
  keepTrace({ tripId, maxId: rows.reduce((max, row) => Math.max(max, row.id), 0), count: rows.length, rows });
  return rows.slice();
}

/** The trip's rows, all or those after `afterId`, in (ts, id) order. */
function traceRows(tripId: number, afterId: number | null): Promise<TraceRow[]> {
  return getDatabase().then((db) =>
    // `speed_mps` since D-093: the road matcher tells a phone at rest from one
    // moving by the speed the receiver measured, not by the positions.
    db.getAllAsync<TraceRow>(
      `SELECT id, ts, lat, lon, accuracy_m, speed_mps
         FROM raw_fix
        WHERE trip_id = ? AND id > ?
        ORDER BY ts, id;`,
      tripId,
      afterId ?? -1
    )
  );
}

/** The positions stored in a trip between two times, both included: for dropping repeats. */
export async function getFixPositionsBetween(
  tripId: number,
  fromTs: number,
  toTs: number
): Promise<{ ts: number; lat: number; lon: number }[]> {
  const db = await getDatabase();
  return db.getAllAsync<{ ts: number; lat: number; lon: number }>(
    'SELECT ts, lat, lon FROM raw_fix WHERE trip_id = ? AND ts BETWEEN ? AND ?;',
    tripId,
    fromTs,
    toTs
  );
}

/**
 * Every stored fix inside a box, across every trip, no vaguer than
 * `maxAccuracyM`: the hidden island's catch-up check (T-067a). A full scan, run
 * at most once per process and only while an island is still hidden.
 */
export async function getFixesInBox(
  box: { west: number; south: number; east: number; north: number },
  maxAccuracyM: number
): Promise<{ lat: number; lon: number; accuracyM: number }[]> {
  const db = await getDatabase();
  return db.getAllAsync<{ lat: number; lon: number; accuracyM: number }>(
    `SELECT lat, lon, accuracy_m AS accuracyM FROM raw_fix
      WHERE lat BETWEEN ? AND ? AND lon BETWEEN ? AND ?
        AND accuracy_m IS NOT NULL AND accuracy_m <= ?;`,
    box.south,
    box.north,
    box.west,
    box.east,
    maxAccuracyM
  );
}

export async function getRecentFixes(
  tripId: number,
  limit: number
): Promise<RawFix[]> {
  const db = await getDatabase();
  return db.getAllAsync<RawFix>(
    'SELECT * FROM raw_fix WHERE trip_id = ? ORDER BY ts DESC LIMIT ?;',
    tripId,
    limit
  );
}

export type Gap = {
  /** Last fix before the gap. */
  fromTs: number;
  /** First fix after the gap. */
  toTs: number;
  durationMs: number;
};

/**
 * Find stretches with no fixes longer than `thresholdMs`.
 *
 * This exists because of the honesty rule in ARCHITECTURE §10: "If an OEM
 * killed the service for three days, the app must not pretend otherwise."
 * We cannot report a gap we never measured, and a gap here is not automatically
 * a bug — a stationary user at dinner produces one too. Distinguishing "nothing
 * happened" from "we were killed" is what `recording_event` is for.
 *
 * Uses a window function to compare each row with its predecessor. SQLite has
 * supported these since 3.25 and both platforms ship far newer.
 */
export async function findGaps(
  tripId: number,
  thresholdMs: number
): Promise<Gap[]> {
  const db = await getDatabase();
  return db.getAllAsync<Gap>(
    `SELECT fromTs, toTs, (toTs - fromTs) AS durationMs
       FROM (
         SELECT LAG(ts) OVER (ORDER BY ts) AS fromTs, ts AS toTs
           FROM raw_fix
          WHERE trip_id = ?
       )
      WHERE fromTs IS NOT NULL
        AND (toTs - fromTs) > ?
      ORDER BY fromTs;`,
    tripId,
    thresholdMs
  );
}
