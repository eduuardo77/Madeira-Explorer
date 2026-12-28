/**
 * What the trip's trace says about each place, kept between stamp passes (T-384).
 *
 * The pass runs once a minute while recording, at every launch and at every
 * return to the map, and each time it sorted the whole trip into two grids to
 * ask about places nobody had gone near since (56,563 fixes on the P30 on
 * 28 Dec 2026). A place's evidence depends only on the fixes near it, so it is
 * measured again only when a new fix falls within reach of it.
 *
 * ⚠ **Measurements are kept, never verdicts.** `stampAwards` judges them afresh
 * every time, by the same rules as before, so nothing about how a stamp is
 * earned can depend on what was kept. `traceEvidence.test.ts` checks the kept
 * measurements equal measuring the whole trip again, after every batch.
 *
 * Pure. The one kept value lives in `stampAwards`.
 */

import type { Place } from '../content/contentPack.ts';
import type { TraceRow } from '../storage/traceCache.ts';
import { arrivalReach, findArrivals, indexArrivals, type ArrivalIndex, type TraceArrival } from './arrivalFromTrace.ts';
import {
  computeCoverage,
  CORRIDOR_PAD_DEG,
  indexTrace,
  type Coverage,
  type CoursePoint,
  type TraceIndex,
} from './levadaCoverage.ts';

/** Whose trace it is. The generation changes when rows are erased or replaced (`traceCache`). */
export type TraceOwner = { tripId: number; generation: number };

export type TraceEvidence = {
  owner: TraceOwner;
  /** The rows it was measured from: their newest id and how many. */
  maxId: number;
  count: number;
  coverage: Map<string, Coverage>;
  arrivals: Map<string, TraceArrival[]>;
};

type Course = readonly (readonly CoursePoint[])[];
type Box = { north: number; south: number; east: number; west: number };

/** Around everything whose fixes can change this levada's coverage. */
function courseBox(course: Course): Box {
  const box: Box = { north: -Infinity, south: Infinity, east: -Infinity, west: Infinity };
  for (const line of course) {
    for (const [lon, lat] of line) {
      if (lat > box.north) box.north = lat;
      if (lat < box.south) box.south = lat;
      if (lon > box.east) box.east = lon;
      if (lon < box.west) box.west = lon;
    }
  }
  return {
    north: box.north + CORRIDOR_PAD_DEG,
    south: box.south - CORRIDOR_PAD_DEG,
    east: box.east + CORRIDOR_PAD_DEG,
    west: box.west - CORRIDOR_PAD_DEG,
  };
}

const holds = (box: Box, fix: TraceRow) =>
  fix.lat >= box.south && fix.lat <= box.north && fix.lon >= box.west && fix.lon <= box.east;

/** The rows added since `kept`, or null when it cannot stand for this trace. */
function addedSince(kept: TraceEvidence | null, owner: TraceOwner, fixes: readonly TraceRow[]): TraceRow[] | null {
  if (kept === null || kept.owner.tripId !== owner.tripId || kept.owner.generation !== owner.generation) return null;
  const added = fixes.filter((fix) => fix.id > kept.maxId);
  return kept.count + added.length === fixes.length ? added : null;
}

/**
 * The evidence in `fixes`, the trip's whole trace, measured place by place as
 * it is asked for, starting from what `previous` still says.
 */
export function gatherEvidence(
  previous: TraceEvidence | null,
  owner: TraceOwner,
  fixes: readonly TraceRow[],
  courseOf: (placeId: string) => Course | null
): {
  coverageOf: (place: Place) => Coverage | null;
  arrivalsOf: (place: Place) => TraceArrival[];
  /** How many places were measured now, for the tests and the diary. */
  measured: () => number;
  kept: TraceEvidence;
} {
  const added = addedSince(previous, owner, fixes);
  const kept: TraceEvidence = {
    owner,
    maxId: fixes.reduce((max, fix) => (fix.id > max ? fix.id : max), 0),
    count: fixes.length,
    // ⚠ Empty, and filled only with readings checked against `added`: a place
    // not asked about in one pass must not carry an old reading past it.
    coverage: new Map(),
    arrivals: new Map(),
  };
  let trace: TraceIndex | null = null;
  let grid: ArrivalIndex | null = null;
  let measured = 0;

  return {
    kept,
    measured: () => measured,
    coverageOf: (place) => {
      const course = courseOf(place.id);
      if (course === null) return null;
      const already = kept.coverage.get(place.id);
      if (already !== undefined) return already;
      const before = previous?.coverage.get(place.id);
      if (before !== undefined && added !== null) {
        const box = added.length === 0 ? null : courseBox(course);
        if (box === null || !added.some((fix) => holds(box, fix))) {
          kept.coverage.set(place.id, before);
          return before;
        }
      }
      trace ??= indexTrace(fixes);
      const coverage = computeCoverage(course, trace);
      measured += 1;
      kept.coverage.set(place.id, coverage);
      return coverage;
    },
    arrivalsOf: (place) => {
      const already = kept.arrivals.get(place.id);
      if (already !== undefined) return already;
      const before = previous?.arrivals.get(place.id);
      if (before !== undefined && added !== null) {
        const near = added.some((fix) =>
          place.geofences.some((geofence) => {
            const { latReach, lonReach } = arrivalReach(geofence);
            return Math.abs(fix.lat - geofence.lat) <= latReach && Math.abs(fix.lon - geofence.lon) <= lonReach;
          })
        );
        if (!near) {
          kept.arrivals.set(place.id, before);
          return before;
        }
      }
      grid ??= indexArrivals(fixes);
      const index = grid;
      const arrivals = place.geofences.flatMap((geofence) => findArrivals(geofence, index));
      measured += 1;
      kept.arrivals.set(place.id, arrivals);
      return arrivals;
    },
  };
}
