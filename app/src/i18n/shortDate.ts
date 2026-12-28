/**
 * Short dates for tight places (T-382): *22 nov 2026* under a medal, *24 set a
 * 28 dez 2026* on a row of the trip sheet.
 *
 * ⚠ **By hand, not `toLocaleDateString`'s `month: 'short'`.** For pt-PT that
 * writes *22/11/2026* or *22 de nov. de 2026* depending on the ICU data the
 * phone's Hermes was built with, and neither is the date the lead approved. The
 * month names and their order are phrases in `strings.ts`, so German keeps its
 * full stops (*22. Nov. 2026*).
 *
 * Pure, so it takes the language. Tested in `shortDate.test.ts`.
 */

import type { Language } from './languages.ts';
import { STRINGS } from './strings.ts';
import { translate } from './translate.ts';

function parts(ts: number, language: Language) {
  const date = new Date(ts);
  return {
    day: date.getDate(),
    month: translate(STRINGS['date.monthsShort'], language).split(',')[date.getMonth()] ?? '',
    year: date.getFullYear(),
  };
}

/** "22 nov 2026", on the phone's own clock. */
export function shortDate(ts: number, language: Language): string {
  return translate(STRINGS['date.short'], language, parts(ts, language));
}

/** "24 set a 28 dez 2026": one date for a single day, the first year only when the two differ. */
export function shortDateRange(startTs: number, endTs: number, language: Language): string {
  const start = parts(startTs, language);
  const end = parts(endTs, language);
  if (start.year === end.year && start.month === end.month && start.day === end.day) {
    return shortDate(endTs, language);
  }
  return translate(STRINGS['date.range'], language, {
    start: translate(STRINGS[start.year === end.year ? 'date.shortNoYear' : 'date.short'], language, start),
    end: shortDate(endTs, language),
  });
}
