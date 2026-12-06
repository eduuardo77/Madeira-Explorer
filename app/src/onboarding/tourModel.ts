/**
 * What the first-run tutorial says, page by page (T-320, D-113).
 *
 * Three pages always: the roads lighting up, a place giving a stamp, the
 * passport and its free stamps. A fourth, the founder stamp, only while buying
 * would still earn it. It shows and never sells: no price, no button to buy,
 * one date, and the words are the unlock sheet's own where they say the same
 * thing (the launch price stays on the sheet: two deadlines on a first look
 * was one too many, first-run review 2026-12-05).
 *
 * The first run splits it (2026-12-06, the lead): the three pages after the
 * welcome card (`part: 'tutorial'`), the founder page alone after *Ready*
 * (`part: 'founder'`). Settings shows all of it.
 *
 * Every number comes in: the place count from content, the free count from
 * `FREE_STAMP_ALLOWANCE`, the dates from the content pack. Pure: takes the
 * language, as `unlockSheet.ts` does, and never imports `i18n/index.ts`.
 */

import { APP_NAME } from '../brand.ts';
import { lastDay } from '../entitlement/unlockSheet.ts';
import type { Language } from '../i18n/languages.ts';
import { STRINGS } from '../i18n/strings.ts';
import { translate } from '../i18n/translate.ts';

export type TourPictureName = 'roads' | 'stamp' | 'passport' | 'founder';

export type TourPage = {
  kind: TourPictureName;
  title: string;
  line: string;
};

export type TourInput = {
  language: Language;
  /** The places of the main passport, from content. */
  placeCount: number;
  /** `FREE_STAMP_ALLOWANCE`. */
  freeCount: number;
  /** Whether buying now would still earn the founder stamp (`founderWindowOpen`). */
  founderOpen: boolean;
  /** The first millisecond after the founder window, for its date. */
  founderEndMs: number | null;
  nowMs: number;
  /** Which pages: all (Settings), the three (first run), or the founder page alone. */
  part?: TourPart;
};

export type TourPart = 'all' | 'tutorial' | 'founder';

export type TourModel = {
  pages: TourPage[];
  skip: string;
  next: string;
  /** The last page's button: on to the Android questions, into the map, or back to Settings. */
  done: string;
  /** "Page 2 of 4", for the screen reader on each page. */
  position: (step: number) => string;
};

export function tourModel(input: TourInput): TourModel {
  const { language } = input;
  const say = (key: keyof typeof STRINGS, values?: Record<string, string>) =>
    translate(STRINGS[key], language, values);

  const part = input.part ?? 'all';
  const tutorial: TourPage[] = [
    {
      kind: 'roads',
      title: say('tour.roads.title'),
      line: say('tour.roads.line', { app: APP_NAME }),
    },
    {
      kind: 'stamp',
      title: say('tour.stamp.title', { count: String(input.placeCount) }),
      line: say('tour.stamp.line'),
    },
    {
      kind: 'passport',
      title: say('tour.passport.title'),
      line: say('tour.passport.line', { free: String(input.freeCount) }),
    },
  ];
  const pages: TourPage[] = part === 'founder' ? [] : tutorial;

  if (part !== 'tutorial' && input.founderOpen && input.founderEndMs !== null && input.nowMs < input.founderEndMs) {
    pages.push({
      kind: 'founder',
      title: say('unlock.page.founder', { date: lastDay(input.founderEndMs, language) }),
      line: say('unlock.page.founderSub'),
    });
  }

  const of = String(pages.length);
  return {
    pages,
    skip: say('tour.skip'),
    next: say('tour.next'),
    done: say(part === 'tutorial' ? 'onboarding.action.continue' : part === 'founder' ? 'onboarding.ready.open' : 'onboarding.action.start'),
    position: (step: number) => say('tour.page', { step: String(step), of }),
  };
}
