/**
 * Which sentence tells the person why there is nothing to show or share.
 *
 * Pure: codes in, string keys out. Tested in `refusalText.test.ts`.
 */

import type { ExportRefusal } from './exportTrace.ts';

/**
 * Why a share did not happen, for the screen to translate (T-190).
 * `unavailable` is a phone with no share sheet.
 */
export type ShareRefusal = ExportRefusal | 'unavailable';

/** `share.refusal.*`, one per code. The screens say this; the diary says `reason`. */
export const REFUSAL_KEYS = {
  nothing: 'share.refusal.nothing',
  withheld: 'share.refusal.withheld',
  hidden: 'share.refusal.hidden',
  ends: 'share.refusal.ends',
  unavailable: 'share.refusal.unavailable',
  failed: 'share.refusal.failed',
} as const satisfies Record<ShareRefusal, string>;

/** The sentence for `refusal`: a day hidden whole is told about that day, not the trip (T-373). */
export function refusalKey(refusal: ShareRefusal, oneDay: boolean) {
  return refusal === 'ends' && oneDay ? 'share.refusal.ends.day' : REFUSAL_KEYS[refusal];
}
