/**
 * Tests for accommodation detection and masking (T-103, T-104, D-016).
 *
 *     cd app && npm test
 *
 * This is the module where a bug publishes somebody's address to a public
 * feed, so the tests are written around that rather than around the happy
 * path. The one that matters most is the last section: **an export the app
 * could not check must be refused, not shipped unmasked.**
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { offsetByMetres } from '../recording/distance.ts';
import {
  CLUSTER_RADIUS_M,
  dayEnds,
  detectAccommodation,
  detectAccommodations,
  isMasked,
  isOutsideMasks,
  MASK_RADIUS_M,
  maskTrace,
  MIN_CLUSTER_FIXES,
  type OvernightFix,
} from './accommodation.ts';

const HOTEL = { lat: 32.6485, lon: -16.9095 };

/**
 * A fix at a given local hour on a given day, optionally offset from the
 * hotel. Local time on purpose — the overnight window is defined in the user's
 * own night, and Madeira sits in the machine's timezone for these tests.
 */
function fixAt(
  day: number,
  hour: number,
  offsetM = 0,
  accuracy_m: number | null = 20
): OvernightFix {
  const date = new Date(2026, 7, day, hour, 0, 0);
  const at =
    offsetM === 0 ? HOTEL : offsetByMetres(HOTEL, offsetM, 0);
  return { ts: date.getTime(), lat: at.lat, lon: at.lon, accuracy_m };
}

/** Three nights asleep in the same place. */
function threeNights(): OvernightFix[] {
  return [
    fixAt(11, 2, 10),
    fixAt(12, 3, -15),
    fixAt(13, 2, 25),
  ];
}

// ---------------------------------------------------------------------------
// finding the place
// ---------------------------------------------------------------------------

test('three nights in the same place is an accommodation', () => {
  const found = detectAccommodation(threeNights());

  assert.notEqual(found, null);
  assert.equal(found?.fixCount, 3);
  assert.equal(found?.nightCount, 3);
  // The centroid should land essentially on the hotel.
  assert.ok(isMasked(HOTEL, found!));
});

test('daytime fixes are ignored, however many there are', () => {
  // A café visited every afternoon is not where they sleep.
  const cafe: OvernightFix[] = [];
  for (let day = 11; day <= 17; day += 1) {
    cafe.push(fixAt(day, 14, 400));
    cafe.push(fixAt(day, 15, 400));
  }

  assert.equal(detectAccommodation(cafe), null);
});

test('too few overnight fixes is not enough evidence', () => {
  const found = detectAccommodation([
    fixAt(11, 2),
    fixAt(12, 2),
  ]);
  assert.equal(found, null, `needs ${MIN_CLUSTER_FIXES}`);
});

test('one wild fix does not become home', () => {
  // Two real nights plus a single 3am fix from a taxi across town.
  const found = detectAccommodation([
    fixAt(11, 2, 10),
    fixAt(12, 2, -10),
    fixAt(13, 2, 5),
    fixAt(14, 3, 4000),
  ]);

  assert.notEqual(found, null);
  assert.ok(isMasked(HOTEL, found!), 'the cluster, not the outlier, wins');
});

test('an inaccurate overnight fix cannot drag the centre', () => {
  const found = detectAccommodation([
    ...threeNights(),
    fixAt(14, 2, 2000, CLUSTER_RADIUS_M + 500),
  ]);

  assert.ok(isMasked(HOTEL, found!));
});

test('one restless night at 02:00 and 03:00 counts as one night', () => {
  // Otherwise a single bad night looks like a pattern.
  const found = detectAccommodation([
    fixAt(11, 2, 5),
    fixAt(11, 3, -5),
    fixAt(11, 4, 10),
  ]);

  assert.equal(found?.fixCount, 3);
  assert.equal(found?.nightCount, 1);
});

test('a fix just after midnight belongs to the night before', () => {
  const found = detectAccommodation([
    fixAt(11, 2, 0),
    fixAt(12, 2, 0),
    fixAt(13, 2, 0),
  ]);
  assert.equal(found?.nightCount, 3);
});

test('no fixes at all is null, not a crash', () => {
  assert.equal(detectAccommodation([]), null);
});

// ---------------------------------------------------------------------------
// masking
// ---------------------------------------------------------------------------

test('the mask hides a generous radius, not just the building', () => {
  const found = detectAccommodation(threeNights());

  // 250 m away is still hidden: the point is to make the building
  // unidentifiable, not merely to cover the GPS error.
  assert.equal(isMasked(offsetByMetres(HOTEL, 250, 0), found!), true);
  // Well beyond the radius is kept.
  assert.equal(isMasked(offsetByMetres(HOTEL, MASK_RADIUS_M + 200, 0), found!), false);
});

test('masking removes the fixes near home and keeps the rest of the trip', () => {
  const found = detectAccommodation(threeNights());
  const trace: OvernightFix[] = [
    fixAt(11, 2, 0), // in bed
    fixAt(11, 9, 50), // leaving the hotel
    fixAt(11, 11, 5000), // out for the day
    fixAt(11, 16, 8000),
    fixAt(11, 23, 30), // home again
  ];

  const result = maskTrace(trace, [found!], true);

  assert.equal(result.removedCount, 3);
  assert.equal(result.fixes.length, 2);
  for (const fix of result.fixes) {
    assert.equal(isMasked(fix, found!), false);
  }
});

// ---------------------------------------------------------------------------
// the safety property — an unchecked export must be refused
// ---------------------------------------------------------------------------

test('WITHHOLD: overnight data exists but no accommodation was identified', () => {
  // Something is in there and the app cannot see what. Exporting anyway is
  // exactly the failure D-016 exists to prevent.
  const trace = [fixAt(11, 2), fixAt(11, 14, 5000)];
  const result = maskTrace(trace, [], true);

  assert.equal(result.fixes.length, 0);
  assert.equal(result.removedCount, trace.length);
  assert.match(result.reason, /withheld/);
});

// ---------------------------------------------------------------------------
// where each day began and ended (T-369, 17 Dec 2026)
// ---------------------------------------------------------------------------

/** A fix `east` metres east and `north` metres north of the hotel, on a day at an hour and minute. */
function fixNear(day: number, hour: number, minute: number, east: number, north = 0): OvernightFix {
  const at = offsetByMetres(HOTEL, north, east);
  return { ts: new Date(2026, 7, day, hour, minute, 0).getTime(), lat: at.lat, lon: at.lon, accuracy_m: 10 };
}

test('a day trip with no overnight fixes hides where it started and where it ended', () => {
  // Until 17 Dec 2026 this was exported whole, front door to front door.
  const trace: OvernightFix[] = [];
  for (let m = 0; m <= 600; m += 10) trace.push(fixNear(11, 9 + Math.floor(m / 60), m % 60, m * 20));
  const end = trace[trace.length - 1];
  const result = maskTrace(trace, [], false);

  assert.ok(result.fixes.length > 0, 'the middle of the day is kept');
  assert.equal(result.emptyBecause, null);
  for (const fix of result.fixes) {
    assert.ok(isOutsideMasks(fix, [HOTEL]), 'nothing within 300 m of where the day began');
    assert.ok(isOutsideMasks(fix, [end]), 'nothing within 300 m of where it ended');
  }
  assert.equal(result.centres.length >= 2, true);
});

test('every day of a trip has its own ends hidden', () => {
  // Two days, each from a different door: both doors hidden.
  const trace = [
    fixNear(11, 9, 0, 0), fixNear(11, 12, 0, 5000), fixNear(11, 18, 0, 9000),
    fixNear(12, 9, 0, 20000), fixNear(12, 12, 0, 25000), fixNear(12, 18, 0, 30000),
  ];
  const result = maskTrace(trace, [], false);
  assert.deepEqual(result.fixes.map((f) => f.ts), [trace[1].ts, trace[4].ts]);
});

test('a wild first fix does not leave the real door unhidden', () => {
  const wild = { ...fixNear(11, 8, 59, -2000), accuracy_m: 900 };
  const trace = [wild, fixNear(11, 9, 0, 0), fixNear(11, 12, 0, 5000), fixNear(11, 18, 0, 9000)];
  const ends = dayEnds(trace);
  assert.ok(!isOutsideMasks(HOTEL, ends), 'the first good fix, at the door, is a mask centre');
});

test('a trip with several hotels has every one of them found and hidden', () => {
  // Three nights in the first hotel, then three in a second one 15 km away.
  const second = offsetByMetres(HOTEL, 0, 15000);
  const nightAt = (day: number, at: { lat: number; lon: number }): OvernightFix => ({
    ts: new Date(2026, 7, day, 3, 0, 0).getTime(), lat: at.lat, lon: at.lon, accuracy_m: 20,
  });
  const nights = [nightAt(11, HOTEL), nightAt(12, HOTEL), nightAt(13, HOTEL), nightAt(14, second), nightAt(15, second), nightAt(16, second)];
  const found = detectAccommodations(nights);
  assert.equal(found.length, 2);

  // A day out of the second hotel, through the middle of the day, back in.
  const day: OvernightFix[] = [
    ...nights,
    nightAt(14, second),
    fixNear(14, 10, 0, 15000 + 100),
    fixNear(14, 12, 0, 8000),
    fixNear(14, 16, 0, 15000 + 50),
  ];
  const result = maskTrace(day, found, true);
  for (const fix of result.fixes) {
    assert.ok(isOutsideMasks(fix, [HOTEL]), 'the first hotel is hidden');
    assert.ok(isOutsideMasks(fix, [second]), 'and the second, which the old single-hotel search exported');
  }
  assert.equal(result.fixes.length, 1);
});

test('a very short trip, all of it near where it began and ended, leaves nothing and says why', () => {
  // A 400 m stroll round the block: every fix within 300 m of one end or the other.
  const trace = [fixNear(11, 10, 0, 0), fixNear(11, 10, 3, 150), fixNear(11, 10, 6, 250), fixNear(11, 10, 9, 400)];
  const result = maskTrace(trace, [], false);
  assert.equal(result.fixes.length, 0);
  assert.equal(result.emptyBecause, 'ends');
});

test('a trip all near the hotel is refused as hidden, not as ends', () => {
  const found = detectAccommodation(threeNights());
  const result = maskTrace([fixAt(11, 2, 0), fixAt(11, 10, 100)], [found!], true);
  assert.equal(result.emptyBecause, 'hidden');
});

test('masking is never silently skipped — every result explains itself', () => {
  const found = detectAccommodation(threeNights());
  const cases: [ReturnType<typeof detectAccommodations>, boolean][] = [
    [[found!], true],
    [[], true],
    [[], false],
  ];

  for (const [accommodations, hadOvernight] of cases) {
    const result = maskTrace([fixAt(11, 2)], accommodations, hadOvernight);
    assert.ok(result.reason.length > 0);
    // A single fix is its day's start and end: never exported, whatever else.
    assert.equal(result.fixes.length, 0);
  }
});
