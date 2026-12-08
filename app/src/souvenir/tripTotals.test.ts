/**
 * Tests for the trip totals the user can send (D-116, T-358).
 *
 *     cd app && npm test
 *
 * ⚠ The key list test is a privacy test: a new field must fail here first.
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ASK_WINDOW_MS,
  buildTripTotals,
  isWorthAsking,
  parseAskState,
  tripToAsk,
  TRIP_TOTALS_FORMAT,
} from './tripTotals.ts';

const ENDED = Date.UTC(2026, 11, 8, 18, 30);

test('the payload has exactly these keys, and no others', () => {
  const totals = buildTripTotals({ appVersion: '1.0.2', endedTs: ENDED, dayCount: 5, litM: 0, stampCategories: [] });
  assert.deepEqual(Object.keys(totals).sort(), ['app', 'byCategory', 'days', 'litKm', 'month', 'stamps', 'v']);
  assert.deepEqual(Object.keys(totals.byCategory).sort(), ['beach', 'landmark', 'levada', 'viewpoint', 'village']);
});

test('the date is the month only', () => {
  const totals = buildTripTotals({ appVersion: '1.0.2', endedTs: ENDED, dayCount: 5, litM: 0, stampCategories: [] });
  assert.equal(totals.month, '2026-12');
  assert.equal(JSON.stringify(totals).includes('08'), false);
});

test('kilometres to one decimal, stamps counted by category', () => {
  const totals = buildTripTotals({
    appVersion: '1.0.2',
    endedTs: ENDED,
    dayCount: 4.6,
    litM: 142_349,
    stampCategories: ['levada', 'levada', 'beach'],
  });
  assert.equal(totals.v, TRIP_TOTALS_FORMAT);
  assert.equal(totals.litKm, 142.3);
  assert.equal(totals.days, 5);
  assert.equal(totals.stamps, 3);
  assert.equal(totals.byCategory.levada, 2);
  assert.equal(totals.byCategory.beach, 1);
  assert.equal(totals.byCategory.viewpoint, 0);
});

test('an empty trip is not asked about', () => {
  const empty = buildTripTotals({ appVersion: '1', endedTs: ENDED, dayCount: 1, litM: 20, stampCategories: [] });
  assert.equal(isWorthAsking(empty), false);
  assert.equal(isWorthAsking({ ...empty, stamps: 1 }), true);
});

test('the latest ended trip in the window, never one asked before', () => {
  const now = ENDED + 60_000;
  const trips = [
    { id: 1, ended_ts: ENDED - ASK_WINDOW_MS - 1 },
    { id: 2, ended_ts: ENDED - 1000 },
    { id: 3, ended_ts: ENDED },
    { id: 4, ended_ts: null },
  ];
  assert.equal(tripToAsk(trips, [], now), 3);
  assert.equal(tripToAsk(trips, [3], now), 2);
  assert.equal(tripToAsk(trips, [2, 3], now), null);
});

test('a stored state that is broken reads as empty', () => {
  assert.deepEqual(parseAskState('not json'), { askedTripIds: [], pending: null, pendingTries: 0 });
  assert.deepEqual(parseAskState(null).askedTripIds, []);
  assert.deepEqual(parseAskState('{"askedTripIds":[3,"x"],"pending":null,"pendingTries":1}'), {
    askedTripIds: [3],
    pending: null,
    pendingTries: 1,
  });
});

test('what the app builds is exactly what the inbox accepts', async () => {
  // The Worker keeps its own copy of the key list (server/stats-inbox). If the
  // two drift, the app would send reports the inbox throws away.
  const { validate } = await import('../../../server/stats-inbox/src/index.js');
  const totals = buildTripTotals({
    appVersion: '1.0.2',
    endedTs: ENDED,
    dayCount: 3,
    litM: 52_400,
    stampCategories: ['viewpoint', 'levada'],
  });
  assert.deepEqual(validate(JSON.parse(JSON.stringify(totals))), totals);
});
