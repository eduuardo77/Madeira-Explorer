/**
 * Tests for the trip viewer's days (T-253, D-099).
 *
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import type { TimedRun } from '../matching/roadTrace.ts';
import { dayStampsLine, dayTitle, formatClock, hasRoad, openingDay, sameDays, tripDayCount, tripDays, type ViewerStamp } from './tripDays.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Midnight of the first day, on a fixed clock: no timezone in the tests. */
const D0 = 1_790_000_000_000 - (1_790_000_000_000 % DAY);
const startOfDay = (ts: number) => ts - (ts % DAY);

/** A run heading east along the Funchal seafront, one point a minute. */
function run(fromTs: number, count: number, faded = false): TimedRun {
  return {
    faded,
    points: Array.from({ length: count }, (_, i) => ({
      lat: 32.64,
      lon: -16.93 + i * 0.001,
      ts: fromTs + i * 60_000,
    })),
  };
}

const stamp = (placeId: string, awardedTs: number): ViewerStamp => ({
  placeId,
  name: placeId,
  lat: 32.65,
  lon: -16.9,
  awardedTs,
});

test('roads and stamps fall on the day they happened, oldest day first', () => {
  const days = tripDays(
    [run(D0 + 2 * DAY + 10 * HOUR, 5), run(D0 + 10 * HOUR, 5)],
    [stamp('camacha', D0 + 2 * DAY + 11 * HOUR)],
    startOfDay,
  );

  assert.deepEqual(
    days.map((d) => d.startTs),
    [D0, D0 + 2 * DAY],
  );
  assert.equal(days[0].stamps.length, 0);
  assert.deepEqual(
    days[1].stamps.map((s) => s.placeId),
    ['camacha'],
  );
});

test('whether a trip, or one day of it, has a road: a day of stamps alone has none', () => {
  const days = tripDays([run(D0 + 9 * HOUR, 3)], [stamp('camacha', D0 + 2 * DAY + 11 * HOUR)], startOfDay);
  const day = (n: number) => ({ fromTs: D0 + n * DAY, toTs: D0 + (n + 1) * DAY });
  assert.equal(hasRoad(days), true);
  assert.equal(hasRoad(days, day(0)), true);
  assert.equal(hasRoad(days, day(1)), false, 'not a page');
  assert.equal(hasRoad(days, day(2)), false, 'a stamp and no road');
  assert.equal(hasRoad([]), false);
});

test('a day with neither a road nor a stamp is not a page', () => {
  const days = tripDays([run(D0 + 9 * HOUR, 3), run(D0 + 3 * DAY + 9 * HOUR, 3)], [], startOfDay);
  assert.equal(days.length, 2, 'the two empty days between are skipped');
});

test('a day of stamps alone is a page, framed on its stamps', () => {
  const days = tripDays([], [stamp('a', D0 + 12 * HOUR)], startOfDay);
  assert.equal(days.length, 1);
  assert.deepEqual(days[0].bounds, [-16.9, 32.65, -16.9, 32.65]);
});

test("each day's road lit is its own, each road once", () => {
  const morning = run(D0 + 9 * HOUR, 11);
  const nextDay = run(D0 + DAY + 9 * HOUR, 6);
  const days = tripDays([morning, nextDay], [], startOfDay);

  // 0.001° of longitude at 32.64° N is about 93.8 m.
  assert.ok(Math.abs(days[0].litM - 10 * 93.8) < 5, `${days[0].litM}`);
  assert.ok(Math.abs(days[1].litM - 5 * 93.8) < 5, `${days[1].litM}`);
});

test('a road driven there and back on one day is lit once that day, and again the next (L6)', () => {
  const out = run(D0 + 9 * HOUR, 6);
  const back: TimedRun = { faded: false, points: [...out.points].reverse().map((p, i) => ({ ...p, ts: D0 + 10 * HOUR + i * 60_000 })) };
  const tomorrow = run(D0 + DAY + 9 * HOUR, 6);
  const days = tripDays([out, back, tomorrow], [], startOfDay);
  assert.ok(Math.abs(days[0].litM - 5 * 93.8) < 5, `${days[0].litM}`);
  assert.ok(Math.abs(days[1].litM - 5 * 93.8) < 5, `${days[1].litM}`);
});

test('a run across midnight is split onto two pages, and they still meet', () => {
  const late = run(D0 + DAY - 3 * 60_000, 6); // 23:57 to 00:02
  const days = tripDays([late], [], startOfDay);

  assert.equal(days.length, 2);
  const lastOfFirst = days[0].runs[0].points.at(-1);
  const firstOfSecond = days[1].runs[0].points[0];
  assert.deepEqual(lastOfFirst, firstOfSecond, 'the line must not break at midnight');
});

test('a tunnel stays faded on its page', () => {
  const days = tripDays([run(D0 + 9 * HOUR, 3), run(D0 + 10 * HOUR, 3, true)], [], startOfDay);
  assert.deepEqual(
    days[0].runs.map((r) => r.faded),
    [false, true],
  );
});

test("points come out as [lat, lon], the map's order", () => {
  const [day] = tripDays([run(D0 + 9 * HOUR, 2)], [], startOfDay);
  const [lat, lon] = day.runs[0].points[0];
  assert.ok(lat > 32 && lat < 33 && lon < -16 && lon > -17);
});

test('the viewer opens on the latest day, as WalkNYC opens on its newest walk', () => {
  const days = tripDays([run(D0 + 9 * HOUR, 2), run(D0 + DAY + 9 * HOUR, 2)], [], startOfDay);
  assert.equal(openingDay(days), 1);
  assert.equal(openingDay([]), -1);
});

test('closing a film gives back the day it was played from (T-375)', () => {
  const days = tripDays([run(D0 + 9 * HOUR, 2), run(D0 + DAY + 9 * HOUR, 2)], [], startOfDay);
  assert.equal(openingDay(days, days[0].startTs), 0);
  // A day no longer there: the latest, as when nothing was asked.
  assert.equal(openingDay(days, D0 - 5 * DAY), 1);
  assert.equal(openingDay([], D0), -1);
});

test('a tag’s time: 24-hour in Portuguese and German, 12-hour in English', () => {
  const at = new Date(2026, 9, 4, 16, 5).getTime();
  assert.equal(formatClock(at, 'pt'), '16:05');
  assert.equal(formatClock(at, 'de'), '16:05');
  assert.equal(formatClock(at, 'en'), '4:05 PM');
  assert.equal(formatClock(new Date(2026, 9, 4, 0, 7).getTime(), 'en'), '12:07 AM');
});

test('the card’s title names the weekday and the date, capitalised', () => {
  const tuesday = new Date(2026, 9, 6).getTime();
  assert.equal(dayTitle(tuesday, 'pt'), 'Terça-feira, 6 de outubro');
  assert.equal(dayTitle(tuesday, 'en'), 'Tuesday 6 October');
});

test('T-262: the list counts exactly the pages the viewer makes', () => {
  const cases: [TimedRun[], ViewerStamp[]][] = [
    [[run(D0 + 2 * DAY + 10 * HOUR, 5), run(D0 + 10 * HOUR, 5)], [stamp('camacha', D0 + 2 * DAY + 11 * HOUR)]],
    // A run across midnight, a one-point run (no stretch), and a day of a stamp alone.
    [[run(D0 + 23 * HOUR + 58 * 60_000, 6), run(D0 + 4 * DAY, 1)], [stamp('fanal', D0 + 6 * DAY)]],
    [[], []],
  ];
  for (const [runs, stamps] of cases) {
    assert.equal(
      tripDayCount(runs, stamps.map((each) => each.awardedTs), startOfDay),
      tripDays(runs, stamps, startOfDay).length,
    );
  }
});

test('two readings of the same trip are the same; a new run or stamp is not', () => {
  const runs = [run(D0 + 10 * HOUR, 5), run(D0 + 15 * HOUR, 5)];
  const first = tripDays(runs, [], startOfDay);
  assert.equal(sameDays(first, tripDays(runs, [], startOfDay)), true);
  assert.equal(sameDays(first, tripDays([...runs, run(D0 + 17 * HOUR, 5)], [], startOfDay)), false);
  assert.equal(sameDays(first, tripDays(runs, [stamp('camacha', D0 + 11 * HOUR)], startOfDay)), false);
});

test('a day names its first stamp and counts the rest; a day without one has no line (T-342)', () => {
  const stamp = (placeId: string, name: string): ViewerStamp => ({ placeId, name, lat: 32.65, lon: -16.9, awardedTs: D0 } as ViewerStamp);
  assert.equal(dayStampsLine([]), null);
  assert.deepEqual(dayStampsLine([stamp('a', 'Levada dos Tornos')]), { first: 'Levada dos Tornos', more: 0 });
  assert.deepEqual(dayStampsLine([stamp('a', 'Fanal'), stamp('b', 'Rabaçal'), stamp('c', 'Paul da Serra')]), { first: 'Fanal', more: 2 });
});
