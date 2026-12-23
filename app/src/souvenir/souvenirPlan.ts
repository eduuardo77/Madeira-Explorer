/**
 * Assembling the souvenir's inputs from the database (T-105a).
 *
 * The film itself is planned in `composition.ts` and is pure. This is the part
 * that reads the trip: the masked trace, the stamps in the order they were
 * earned, the places they belong to, and the hero number's denominator.
 *
 * Same split as `stampRules` / `stampAwards`, and for the same reason — the
 * judgement is testable on Node and the plumbing is not.
 *
 * **The trace comes from `getExportableTrace` and nowhere else.** That is the
 * whole of D-040's enforcement: this module has no access to `rawFixDao` and
 * should never acquire one. If a future export needs something the exportable
 * trace does not carry, add it there, behind the masking.
 */

import { getContentPack } from '../content/poiCatalogue';
import { getCurrentProgress } from '../progress/currentProgress';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import * as stampAwardDao from '../storage/dao/stampAwardDao';
import * as tripDao from '../storage/dao/tripDao';
import { GAP_THRESHOLD_MS } from '../recording/recorderHealth';
import type { Composition, SouvenirStamp } from './composition';
import { composeSouvenir } from './composition';
import { exportRoadSegments } from '../matching/roadNetwork';
import { keepSimplified } from '../map/simplifyLine';
import { isOutsideMasks, MASK_RADIUS_M } from './accommodation';
import { exportedTrip, getExportableTrace, type ExportableTrace } from './exportTrace';
import { hasRoad } from './tripDays';
import { loadTripView } from './tripViewerData';

/**
 * Plan the souvenir for `tripId`, or for the trip that just ended.
 *
 * Never throws: this is called from the reveal (T-102), which the user reaches
 * at the airport with their phone at 4% — a failure here must degrade to an
 * honest "no video" rather than to a crash on the best moment in the product.
 *
 * `quiet`: plan without writing to the diary, for the passport's question
 * "is there a film to offer" (T-217), asked on every visit.
 */
/** The last film composed, and what it was composed from. */
let lastComposition: { key: string; value: Composition } | null = null;

export async function getSouvenirComposition({
  quiet = false,
  tripId,
  range,
  trace: given,
}: {
  quiet?: boolean;
  /** The trip's exportable trace when the caller has just read it (the video, T-329): not read again. */
  trace?: ExportableTrace;
  tripId?: number;
  /** One day of the trip (the viewer's "this day", 17 Oct 2026); the whole trip when absent. */
  range?: { fromTs: number; toTs: number };
} = {}): Promise<Composition> {
  try {
    // One trip for the trace and the stamps alike (T-275).
    const trip = await exportedTrip(tripId);
    if (trip === null) {
      return { renderable: false, reason: 'no trip to show' };
    }

    const trace = given ?? (await getExportableTrace({ quiet, tripId: trip.id }));
    if (!trace.safeToShare) {
      // Already the right answer, and `composeSouvenir` would reach it too.
      // Returning early keeps the reason exactly as the export phrased it.
      return { renderable: false, reason: trace.reason, refusal: trace.refusal ?? undefined };
    }

    const progress = await getCurrentProgress();
    const inRange = (ts: number) => range === undefined || (ts >= range.fromTs && ts < range.toTs);
    const awards = (await stampAwardDao.getAwards(trip.id)).filter((award) => inRange(award.awarded_ts));
    const fixes = trace.fixes.filter((fix) => inRange(fix.ts));
    // The masked export of the whole trip, then cut to the range: the guard in
    // `traceDrawn.test.ts` holds this call to the masked trace. Drawn only, as
    // on the map: fewer points per frame (`simplifyLine`), times unchanged.
    // The same trip, fixes and stamps as last time (the timelapse just made it,
    // and the video screen opened from it asks again): the same film. Composing
    // is 2.7 s of the lead's 63-day trip on the P30 (T-329, 25 Nov 2026).
    const lastFix = trace.fixes[trace.fixes.length - 1];
    const key = [trip.id, range?.fromTs ?? '', range?.toTs ?? '', trace.fixes.length, lastFix?.ts ?? '', awards.length,
      awards.reduce((latest, award) => Math.max(latest, award.awarded_ts), 0), progress.total].join(':');
    if (lastComposition !== null && lastComposition.key === key) return lastComposition.value;

    const roads = (await exportRoadSegments(trace.fixes, trace.masks, MASK_RADIUS_M, trip.id))
      .map((segment) => ({ ...segment, fixes: keepSimplified(segment.fixes.filter((fix) => inRange(fix.ts))) }))
      .filter((segment) => segment.fixes.length >= 2);

    // No road left: whether there was one to hide is the viewer's to say. The
    // masked trace cannot: a day wholly inside a mask has no fixes in it at all.
    // Only this yes or no comes back, never a position (D-040).
    const roadBeforeMasks = roads.length === 0 && hasRoad((await loadTripView(trip.id, 'stored'))?.days ?? [], range);

    const composition = composeSouvenir({
      trace: {
        fixes,
        safeToShare: trace.safeToShare,
        reason: trace.reason,
      },
      stamps: toSouvenirStamps(awards, trace.masks),
      // A day counts its own stamps, not against every place: "1 / 84" beside
      // the passport's 33 read as progress lost (T-338).
      totalPlaces: range === undefined ? progress.total : null,
      // The same threshold the map and the health check use, so a gap the app
      // has already told the user about is the same gap the video shows.
      gapThresholdMs: GAP_THRESHOLD_MS,
      // The roads, as the map draws them (D-093): from the masked trace, cut
      // at the mask circle, because the film is made to be posted.
      roads,
      roadBeforeMasks,
    });

    lastComposition = { key, value: composition };
    if (quiet) {
      return composition;
    }
    await recordingEventDao.log(
      'export',
      composition.renderable
        ? `souvenir: ${composition.durationMs} ms, ${composition.reason}`
        : `souvenir declined: ${composition.reason}` // i18n-exempt: the second branch of a diary log line
    );

    return composition;
  } catch (error) {
    await recordingEventDao.logError('souvenir composition', error);
    return { renderable: false, reason: 'could not build the souvenir' };
  }
}

/**
 * The awards the finale counts: those whose place is still in the pack. One
 * whose place a re-curation removed is not counted, as the passport does not
 * show it either.
 */
function toSouvenirStamps(
  awards: { place_id: string; awarded_ts: number }[],
  masks: ExportableTrace['masks']
): SouvenirStamp[] {
  // A place inside the mask (where a day began or ended, or the trip slept) is
  // left out: its stamp would point at what the road was cut away from (T-369).
  const known = new Set(getContentPack().places
    .filter((place) => place.geofences.every((fence) => isOutsideMasks(fence, masks)))
    .map((place) => place.id));
  return awards
    .filter((award) => known.has(award.place_id))
    .map((award) => ({ placeId: award.place_id, awardedTs: award.awarded_ts }));
}
