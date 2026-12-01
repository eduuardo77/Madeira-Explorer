/**
 * What the first-run tutorial says, page by page (T-320, D-113).
 *
 * Three pages always: the roads lighting up, a place giving a stamp, the
 * passport and its free stamps. A fourth, the founder stamp, only while buying
 * would still earn it, with the launch price under it while that lasts. It
 * shows and never sells: no price, no button to buy, and the words are the
 * unlock sheet's own where they say the same thing.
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
  /** A second, smaller line: the launch price on the founder page, else null. */
  note: string | null;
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
  /** The first millisecond after the launch price, from content (D-110). */
  launchPriceEndMs: number | null;
  nowMs: number;
};

export type TourModel = {
  pages: TourPage[];
  skip: string;
  next: string;
  /** The last page's button: on into the first run, or back to Settings. */
  done: string;
  /** "Page 2 of 4", for the screen reader on each page. */
  position: (step: number) => string;
};

export function tourModel(input: TourInput): TourModel {
  const { language } = input;
  const say = (key: keyof typeof STRINGS, values?: Record<string, string>) =>
    translate(STRINGS[key], language, values);

  const pages: TourPage[] = [
    {
      kind: 'roads',
      title: say('tour.roads.title'),
      line: say('tour.roads.line', { app: APP_NAME }),
      note: null,
    },
    {
      kind: 'stamp',
      title: say('tour.stamp.title'),
      line: say('tour.stamp.line', { count: String(input.placeCount) }),
      note: null,
    },
    {
      kind: 'passport',
      title: say('tour.passport.title'),
      line: say('tour.passport.line', { free: String(input.freeCount) }),
      note: null,
    },
  ];

  if (input.founderOpen && input.founderEndMs !== null && input.nowMs < input.founderEndMs) {
    const launch = input.launchPriceEndMs;
    pages.push({
      kind: 'founder',
      title: say('unlock.page.founder', { date: lastDay(input.founderEndMs, language) }),
      line: say('unlock.page.founderSub'),
      note:
        launch !== null && input.nowMs < launch ? say('unlock.launchPrice', { date: lastDay(launch, language) }) : null,
    });
  }

  const of = String(pages.length);
  return {
    pages,
    skip: say('tour.skip'),
    next: say('tour.next'),
    done: say('onboarding.action.start'),
    position: (step: number) => say('tour.page', { step: String(step), of }),
  };
}
