/**
 * The stamps of every trip together (T-314 C, the lead, 9 Dec: "All as
 * recommended").
 *
 * A trip used to be a fresh start: when one ended, the map, the passport and
 * the medals showed the next one from nothing, and the lead read their own
 * trip's end as all their data gone (21 Nov). Now those screens read every
 * trip, and a trip is a chapter: the trip list, its viewer, its film and the
 * totals sent (D-116) still read one trip.
 *
 * The arithmetic is `acrossTrips` in `freeTier.ts` and is pure; this reads
 * its inputs. Places cut from the pack are dropped, as the passport drops them.
 */

import { getContentPack } from '../content/poiCatalogue';
import { isUnlocked } from '../entitlement/entitlementStore';
import { acrossTrips, type EarnedStamp } from '../entitlement/freeTier';
import * as stampAwardDao from '../storage/dao/stampAwardDao';
import * as tripDao from '../storage/dao/tripDao';
import type { StampAward } from '../storage/types';
import { getIslandByPlace } from './islandGateStore';

export type EveryTrip = {
  /** One row per place, the first trip's, earliest first. */
  awards: StampAward[];
  awardedIds: Set<string>;
  /** Each place once, as first earned, earliest first. */
  earned: EarnedStamp[];
  /** Earned, and withheld by the free tier. */
  locked: Set<string>;
  /** The latest trip's places no earlier trip earned: its own free allowance. */
  lastFresh: EarnedStamp[];
  unlocked: boolean;
};

export async function everyTripStamps(): Promise<EveryTrip> {
  const categories = new Map(getContentPack().places.map((place) => [place.id, place.category]));
  const rows = (await stampAwardDao.getAllAwards()).filter((row) => categories.has(row.place_id));

  const byTrip = new Map<number, EarnedStamp[]>();
  const firstRow = new Map<string, StampAward>();
  for (const row of rows) {
    const category = categories.get(row.place_id);
    if (category === undefined) continue;
    const trip = byTrip.get(row.trip_id) ?? [];
    trip.push({ placeId: row.place_id, category, awardedTs: row.awarded_ts });
    byTrip.set(row.trip_id, trip);
    if (!firstRow.has(row.place_id)) firstRow.set(row.place_id, row);
  }

  // The trip on show is the latest (`getTripOnShow`), so it comes last; one
  // with no stamp yet still counts, or its countdown would be an older trip's.
  const onShow = await tripDao.getTripOnShow();
  if (onShow !== null && !byTrip.has(onShow.id)) byTrip.set(onShow.id, []);

  const unlocked = await isUnlocked();
  // Map keeps insertion order, and the rows come oldest trip first.
  const across = acrossTrips([...byTrip.values()], unlocked, getIslandByPlace());
  return {
    awards: across.earned.flatMap((stamp) => {
      const row = firstRow.get(stamp.placeId);
      return row === undefined ? [] : [row];
    }),
    awardedIds: new Set(across.earned.map((stamp) => stamp.placeId)),
    earned: across.earned,
    locked: new Set(across.visibility.locked),
    lastFresh: across.lastFresh,
    unlocked,
  };
}
