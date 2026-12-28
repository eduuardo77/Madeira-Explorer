/**
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { sheetChoices, tripToWatch, type TripChoice } from './tripChoices.ts';

const choice = (id: number, days: number, endedTs: number | null = id * 1000 + 500): TripChoice => ({
  id,
  startedTs: id * 1000,
  endedTs,
  days,
  stamps: days,
});

test('T-382: Viagem opens the trip on show when its film can play', () => {
  assert.equal(tripToWatch(31, true, [choice(31, 26, null), choice(30, 1)]), 31);
  // Before its roads are stored the list may not have it yet.
  assert.equal(tripToWatch(31, true, [choice(30, 1)]), 31);
});

test('⚠ T-382: with nothing to play on the trip on show, Viagem still reaches the older trips', () => {
  assert.equal(tripToWatch(32, false, [choice(30, 1), choice(31, 26)]), 31);
  assert.equal(tripToWatch(32, false, [choice(32, 0, null), choice(31, 26)]), 31);
});

test('T-382: a day near home has a page and no film, and is still opened', () => {
  assert.equal(tripToWatch(32, false, [choice(32, 1, null), choice(31, 26)]), 32);
});

test('T-382: nothing recorded anywhere, no button', () => {
  assert.equal(tripToWatch(null, false, []), null);
  assert.equal(tripToWatch(1, false, [choice(1, 0, null)]), null);
});

test('T-382: the sheet always has the trip on screen, with its own figures', () => {
  const shown = { ...choice(31, 27, null), stamps: 33 };
  assert.deepEqual(
    sheetChoices([choice(30, 1), choice(31, 26, null)], shown).map((row) => [row.id, row.days, row.stamps]),
    [[31, 27, 33], [30, 1, 1]],
  );
  // Too short to be listed, and on screen.
  assert.deepEqual(sheetChoices([choice(30, 1)], choice(31, 1, null)).map((row) => row.id), [31, 30]);
  assert.deepEqual(sheetChoices([], shown).map((row) => row.id), [31]);
});

test('T-382: a trip ended from the sheet stays on screen, ended', () => {
  const rows = sheetChoices([choice(31, 26, 99_000)], choice(31, 26, null));
  assert.equal(rows[0].endedTs, 99_000);
});
