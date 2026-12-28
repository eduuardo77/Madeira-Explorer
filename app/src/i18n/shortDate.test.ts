/**
 *     cd app && npm test
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { LANGUAGES } from './languages.ts';
import { shortDate, shortDateRange } from './shortDate.ts';
import { STRINGS } from './strings.ts';
import { translate } from './translate.ts';

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).getTime();

test('T-382: a short date reads naturally in each language', () => {
  const day = at(2026, 11, 22);
  assert.equal(shortDate(day, 'en'), '22 Nov 2026');
  assert.equal(shortDate(day, 'pt'), '22 nov 2026');
  assert.equal(shortDate(day, 'de'), '22. Nov. 2026');
  // Months German does not cut short take no full stop.
  assert.equal(shortDate(at(2026, 5, 3), 'de'), '3. Mai 2026');
});

test('T-382: a range says the year once', () => {
  const from = at(2026, 9, 24);
  const to = at(2026, 12, 28);
  assert.equal(shortDateRange(from, to, 'en'), '24 Sep to 28 Dec 2026');
  assert.equal(shortDateRange(from, to, 'pt'), '24 set a 28 dez 2026');
  assert.equal(shortDateRange(from, to, 'de'), '24. Sept. bis 28. Dez. 2026');
});

test('T-382: a range over New Year says both years; one day is one date', () => {
  assert.equal(shortDateRange(at(2026, 12, 30), at(2027, 1, 4), 'pt'), '30 dez 2026 a 4 jan 2027');
  assert.equal(shortDateRange(at(2026, 8, 28, 9), at(2026, 8, 28, 20), 'pt'), '28 ago 2026');
  // The same day of the year, a year apart, is not one day.
  assert.equal(shortDateRange(at(2026, 8, 28), at(2027, 8, 28), 'en'), '28 Aug 2026 to 28 Aug 2027');
});

test('T-382: twelve months in every language', () => {
  for (const language of LANGUAGES) {
    const months = translate(STRINGS['date.monthsShort'], language).split(',');
    assert.equal(new Set(months).size, 12, language);
  }
});
