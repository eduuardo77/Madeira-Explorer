/**
 * Reads and writes for `export_match`: the masked trip's matched road (T-378).
 *
 * Derived data, like `matched_chain`: reproducible from `raw_fix` and the
 * shipped network. `matching/exportStore.ts` decides what of it still stands.
 *
 * ⚠ The write runs in `recordingQueue` (T-173): this is a child of `trip`.
 */

import { getDatabase } from '../database';
import { recordingQueue } from '../recordingQueue';
import type { KeptExport } from '../../matching/exportStore';

/** What was kept for the trip under `version`, or null. */
export async function getKept(tripId: number, version: string): Promise<KeptExport | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ whole: string; starts: string; chains: string }>(
    'SELECT whole, starts, chains FROM export_match WHERE trip_id = ? AND version = ?;',
    tripId,
    version
  );
  if (row === null) return null;
  return { version, whole: row.whole, starts: JSON.parse(row.starts), chains: JSON.parse(row.chains) };
}

/** Replace what is kept for the trip. */
export async function keep(tripId: number, kept: KeptExport): Promise<void> {
  const db = await getDatabase();
  await recordingQueue(async () => {
    await db.runAsync(
      `INSERT INTO export_match (trip_id, version, whole, starts, chains) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(trip_id) DO UPDATE SET version = excluded.version, whole = excluded.whole,
         starts = excluded.starts, chains = excluded.chains;`,
      tripId,
      kept.version,
      kept.whole,
      JSON.stringify(kept.starts),
      JSON.stringify(kept.chains)
    );
  });
}
