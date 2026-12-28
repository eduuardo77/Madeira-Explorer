/**
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import type { TripSummary } from '../storage/types.ts';
import { listedTrips, MIN_FIXES_TO_LIST, withSomethingToShow } from './tripList.ts';

const trip = (id: number, fixes: number, stamps = 0): TripSummary => ({
  id,
  started_ts: id * 1000,
  ended_ts: null,
  fix_count: fixes,
  stamp_count: stamps,
});

test('T-261: restarts are left out, real trips listed newest first', () => {
  // The P30's shape: tiny restarts around three real trips.
  const trips = [trip(1, 2), trip(14, 128), trip(20, 1), trip(30, 6509), trip(31, 14475)];
  assert.deepEqual(
    listedTrips(trips).map((t) => t.id),
    [31, 30, 14],
  );
});

test('T-261: a trip with a stamp is listed however little it recorded', () => {
  assert.deepEqual(
    listedTrips([trip(5, 3, 1)]).map((t) => t.id),
    [5],
  );
});

test('T-261: the threshold is inclusive', () => {
  assert.equal(listedTrips([trip(7, MIN_FIXES_TO_LIST)]).length, 1);
  assert.equal(listedTrips([trip(8, MIN_FIXES_TO_LIST - 1)]).length, 0);
});

test('F4: a listed trip that lit nothing and stamped nothing is not shown; one not yet counted stays', () => {
  const trips = [trip(30, 6509), trip(31, 14475), trip(32, 400)];
  const days = new Map([[30, 3], [32, 0]]);
  assert.deepEqual(
    withSomethingToShow(trips, days).map((t) => t.id),
    [30, 31],
  );
});

test('T-382: the trip on show is kept however little it recorded', () => {
  assert.deepEqual(
    listedTrips([trip(7, 12_000), trip(8, 40), trip(9, 12)], 8).map((t) => t.id),
    [8, 7],
  );
});
