/**
 * The trips worth offering, read from the phone (T-382): the impure half of
 * `tripChoices.ts`. The passport reads them with everything else and leaves
 * them here, so the viewer's sheet opens with its days already counted.
 */

import { getContentPack } from '../content/poiCatalogue';
import { storedRoadsFor, type StoredRoads } from '../matching/roadNetwork';
import * as stampAwardDao from '../storage/dao/stampAwardDao';
import * as tripDao from '../storage/dao/tripDao';
import type { TripChoice } from './tripChoices';
import { localStartOfDay, tripDayCount } from './tripDays';
import { listedTrips, withSomethingToShow } from './tripList';

let remembered: TripChoice[] | null = null;

/** The trips as last read, or null when nothing has read them since the app started. */
export function rememberedTripChoices(): TripChoice[] | null {
  return remembered;
}

/** One trip's days in the viewer: with road lit, or a stamp of a place still in the pack. */
export async function viewerDaysOf(tripId: number, roads: StoredRoads): Promise<number> {
  const known = new Set(getContentPack().places.map((place) => place.id));
  const stampTs = (await stampAwardDao.getAwards(tripId))
    .filter((award) => known.has(award.place_id))
    .map((award) => award.awarded_ts);
  return tripDayCount(roads.runs.get(tripId) ?? [], stampTs, localStartOfDay);
}

/**
 * The trips with something to open, newest first. The trip on show is one of
 * them however little it recorded: from an older trip's page the sheet is the
 * way back to it. `roads` when the caller has just read them.
 */
export async function readTripChoices(roads?: StoredRoads): Promise<TripChoice[]> {
  const summaries = await tripDao.getTripSummaries(getContentPack().places.map((place) => place.id));
  const onShow = await tripDao.getTripOnShow();
  const listed = listedTrips(summaries, onShow?.id);
  const stored = roads ?? (await storedRoadsFor(listed.map((trip) => trip.id)));
  const days = new Map<number, number>();
  for (const trip of listed) days.set(trip.id, await viewerDaysOf(trip.id, stored));
  remembered = withSomethingToShow(listed, days).map((trip) => ({
    id: trip.id,
    startedTs: trip.started_ts,
    endedTs: trip.ended_ts,
    days: days.get(trip.id) ?? 0,
    stamps: trip.stamp_count,
  }));
  return remembered;
}
