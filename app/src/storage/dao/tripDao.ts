/**
 * Trip lifecycle.
 *
 * A trip is opened lazily on the first recorded fix and closed by trip-end
 * detection (Phase 5, D-012). For Phase 1 we only need "get or create the
 * active trip", which is what the recorder calls on every batch.
 */

import { getDatabase } from '../database';
import { mayRearmNotifications } from '../../recording/recordingAdmission';
import * as appStateDao from './appStateDao';
import type { EndDetectionMethod, Trip, TripSummary } from '../types';

export async function getActiveTrip(): Promise<Trip | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Trip>(
    'SELECT * FROM trip WHERE ended_ts IS NULL ORDER BY started_ts DESC LIMIT 1;'
  );
  return row ?? null;
}

/**
 * Return the active trip, creating one if there is none.
 *
 * Called from the background task on every batch, so it must be cheap and must
 * never throw — a failure here means we drop a batch of fixes, which is the one
 * thing we cannot recover (D-010).
 */
export async function getOrCreateActiveTrip(): Promise<Trip> {
  const existing = await getActiveTrip();
  if (existing !== null) {
    return existing;
  }

  const db = await getDatabase();
  const startedTs = Date.now();
  const result = await db.runAsync(
    'INSERT INTO trip (started_ts) VALUES (?);',
    startedTs
  );

  // A new trip gets a full notification budget (T-116, D-011). Per trip and
  // not per install, because Madeira has an unusual number of repeat visitors
  // (CONTEXT §4.10) and counting per install would silently mute the app on
  // their second holiday — the one they are most likely to care about.
  //
  // ⚠⚠ T-171 — BUT ONLY IF A TRIP ROW MEANS A NEW HOLIDAY. On the P30 it did
  // not: trip churn re-armed this twenty-five times in one afternoon and sent
  // **twenty-six** "your trip has ended" notifications. The cap was correct and
  // the thing underneath it was not, which is why the guard lives here rather
  // than in the notifier.
  if (mayRearmNotifications(await lastEndedTs(db), startedTs)) {
    await appStateDao.set(appStateDao.AppStateKey.NotificationsSent, '');
  }

  return {
    id: result.lastInsertRowId,
    started_ts: startedTs,
    ended_ts: null,
    end_detection_method: null,
    home_mask_lat: null,
    home_mask_lon: null,
    home_mask_radius_m: null,
  };
}

/**
 * The trip the screens show: the open one, or else the last one (T-204).
 *
 * ⚠ **The passport went blank the moment a trip ended.** The map's progress and
 * the passport read only the *active* trip, so after an airport end, the
 * three-day silence or a manual finish they showed 0 / 80 — at exactly the
 * moment the reveal had just sent the user in to look. The souvenir modules
 * already fell back to the most recent trip; this names that rule once.
 *
 * ⚠ **For showing only.** Anything that *writes* — the recorder, the award
 * pass, a confirmed stamp — must keep using `getActiveTrip`, or it would write
 * into a trip that is over.
 */
export async function getTripOnShow(): Promise<Trip | null> {
  return (await getActiveTrip()) ?? (await getMostRecentTrip());
}

/**
 * The latest trip, ended or not.
 *
 * The souvenir is exported *after* trip end (D-012), when there is no active
 * trip by definition — so `getActiveTrip` alone would find nothing at exactly
 * the moment the product matters most.
 */
export async function getMostRecentTrip(): Promise<Trip | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Trip>(
    'SELECT * FROM trip ORDER BY started_ts DESC LIMIT 1;'
  );
  return row ?? null;
}

/** Every trip's id, oldest first (T-314 C: the map lights them all). */
export async function getTripIds(): Promise<number[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: number }>('SELECT id FROM trip ORDER BY started_ts, id;');
  return rows.map((row) => row.id);
}

/** One trip by its id, or null when there is no such trip (T-261). */
export async function getTrip(tripId: number): Promise<Trip | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Trip>('SELECT * FROM trip WHERE id = ?;', tripId);
  return row ?? null;
}

/**
 * Every trip with its counts, newest first (T-261). Its days are not here: the
 * list says the viewer's days, which come from the lit roads (T-262).
 */
export async function getTripSummaries(placeIds: readonly string[]): Promise<TripSummary[]> {
  const db = await getDatabase();
  // ⚠ T-322: only stamps of places still in the pack. Abra and Cais do Sardinha
  // were cut on 23 Nov; a phone that earned one keeps its stamp_award row, and
  // the passport (which walks the pack) ignores it, so the trip list must too.
  const inPack = placeIds.map(() => '?').join(', ');
  return db.getAllAsync<TripSummary>(
    `SELECT t.id, t.started_ts, t.ended_ts,
       (SELECT COUNT(*) FROM raw_fix f WHERE f.trip_id = t.id) AS fix_count,
       (SELECT COUNT(*) FROM stamp_award s WHERE s.trip_id = t.id AND s.place_id IN (${inPack})) AS stamp_count
     FROM trip t
     ORDER BY t.started_ts DESC;`,
    ...placeIds
  );
}

export async function endTrip(
  tripId: number,
  method: EndDetectionMethod
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE trip SET ended_ts = ?, end_detection_method = ? WHERE id = ? AND ended_ts IS NULL;',
    Date.now(),
    method,
    tripId
  );
}

/**
 * When the most recently finished trip ended, or null if none has.
 *
 * Private to the re-arm decision above. It asks for the largest `ended_ts`
 * rather than the newest row, because the churn T-171 fixes produced trips
 * whose start and end were the same millisecond.
 */
async function lastEndedTs(
  db: Awaited<ReturnType<typeof getDatabase>>
): Promise<number | null> {
  const row = await db.getFirstAsync<{ ended: number | null }>(
    'SELECT MAX(ended_ts) AS ended FROM trip;'
  );
  return row?.ended ?? null;
}
