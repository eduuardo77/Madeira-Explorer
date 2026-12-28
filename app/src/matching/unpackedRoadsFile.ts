/**
 * Where the unpacked road network is kept: one file in the cache (T-384).
 *
 * The impure half of `unpackedRoads.ts`. In the cache, not the documents, for
 * the reason `mapAssets.ts` gives: it can be made again, so it must never take
 * backup space from the trip. If the phone clears it, the next launch decodes.
 */

import { Directory, File, Paths } from 'expo-file-system';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import type { RoadGraph } from './roadGraph';
import { packGraph, UNPACKED_FORMAT, unpackGraph } from './unpackedRoads';

const VERSION = (require('../../../content/roads.version.json') as { version: string }).version;

/** After the launch's own work: writing 15 MB holds the thread for a moment. */
const WRITE_DELAY_MS = 8000;

const folder = () => new Directory(Paths.cache, 'roads');
const NAME = `${VERSION}-${UNPACKED_FORMAT}.bin`;

/** The network as an earlier launch left it, or null to decode it. Never throws. */
export async function readUnpacked(): Promise<RoadGraph | null> {
  try {
    const file = new File(folder(), NAME);
    if (!file.exists) return null;
    const graph = unpackGraph(await file.bytes(), VERSION);
    if (graph === null) file.delete(); // damaged: made again below
    return graph;
  } catch (error) {
    await recordingEventDao.logError('unpacked roads, read', error);
    return null;
  }
}

/** Keep a decoded network for the next launch. Never throws; losing it costs only time. */
export function keepUnpacked(graph: RoadGraph): void {
  setTimeout(() => {
    try {
      const dir = folder();
      // An older version's file, or one a killed process left half written.
      if (dir.exists) dir.delete();
      dir.create({ intermediates: true, idempotent: true });
      // Under another name until it is whole, so a kill midway leaves nothing to trust.
      const file = new File(dir, 'writing');
      file.write(packGraph(graph));
      file.rename(NAME);
    } catch (error) {
      void recordingEventDao.logError('unpacked roads, write', error);
    }
  }, WRITE_DELAY_MS);
}
