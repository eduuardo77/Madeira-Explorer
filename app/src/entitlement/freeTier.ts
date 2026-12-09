/**
 * Who may see which stamp, before anybody has paid (T-155, D-072, D-089).
 *
 * ⚠⚠ THIS MODULE GATES A DISPLAY. IT MUST NEVER GATE AN AWARD.
 * ------------------------------------------------------------
 * The promise is that a user who buys in month three receives every stamp they
 * earned in months one and two. That promise is only true if the app keeps
 * monitoring **every** geofence and keeps **writing** awards the whole time
 * they are unpaid. The obvious optimisation (*why watch every place for a user
 * who can see six?*) breaks it **silently**: no crash, no failing test, no error
 * in the log, and the user simply receives less than they paid for.
 *
 * That is the T-145 shape, which cost this project a session: 399 passing tests
 * could not see that nothing had ever started geofence monitoring. So the rule
 * is enforced by the build rather than by memory: `freeTier.test.ts` fails if
 * `geofenceSelection`, `geofenceManager`, `stampAwards`, `stampRules` or
 * `tripProgress` so much as imports this file.
 *
 * THE RULES, WHICH ARE EXACT (D-089 rules 2 and 3)
 * ------------------------------------------------
 * - Recording, the trace and the souvenir are free forever and are not this
 *   module's business.
 * - **Five stamps are free.** Which five is the *user's* choice in the only
 *   sense that matters: they chose by going there. The app never picks a
 *   favoured five places, and it never asks the user to nominate five out of
 *   their own holiday; being asked which memories to keep is a worse screen
 *   than a paywall. So the free five are simply the first five earned.
 * - **An island with its own passport has its own allowance** (D-109):
 *   `ISLAND_FREE_ALLOWANCE` stamps, the first earned there. Its stamps never
 *   fill or use up the main five, and the levada guarantee is the main
 *   island's only. The caller passes which island each such place is on
 *   (`islandPassports.islandByPlace`).
 * - **The first levada stamp is always shown, in addition to the five**,
 *   whenever it is earned, even if it arrives at 5/5. So the free tier is at
 *   most **six** visible stamps, one of them guaranteed to be a levada.
 *
 * **Why the levada is guaranteed:** 19 of the 80 places are viewpoints and many
 * of those are roadside, so a visitor can collect five in one driving morning
 * and meet the lock **having never walked a levada**. They would be paying under
 * pressure rather than out of delight, and judging a hiking app they never hiked
 * with. At five that is more likely than it was at ten, not less.
 *
 * ⚠ **Five is a judgement, and so is the price.** D-089 set both by argument
 * after a study without field data; tunable against real trips, never to be
 * defended as measured. ⚠ **After the public release the allowance may go up and
 * never down** (D-089 rule 9): lowering it would take something from people who
 * already had it. The price is a Play Console setting and appears nowhere here.
 *
 * Pure: no database, no clock, no i18n (CONTEXT §6). `entitlementStore.ts` is
 * the impure half.
 */

import type { Category } from '../content/contentPack.ts';

/** How many stamps a user who has not paid may see. ⚠ A judgement (above). */
export const FREE_STAMP_ALLOWANCE = 5;

/**
 * Free stamps on each island with its own passport (D-109, the lead: *"we can
 * have 1 free stamp before the paywall"*). A judgement, like the five.
 */
export const ISLAND_FREE_ALLOWANCE = 1;

/**
 * The one category the free tier will not let a user miss.
 *
 * A constant rather than a literal sprinkled through the arithmetic, because the
 * reason it is `levada` is an argument about what this app is for, and an
 * argument deserves one place to be read.
 */
export const GUARANTEED_CATEGORY: Category = 'levada';

/** A stamp the user has earned. Ordering comes from `awardedTs`. */
export type EarnedStamp = {
  placeId: string;
  category: Category;
  /** Epoch ms, from `stamp_award.awarded_ts`. */
  awardedTs: number;
};

export type StampVisibility = {
  /** Place ids whose stamp may be drawn, earliest earned first. */
  visible: string[];
  /**
   * Earned, kept forever, and not drawn yet: the ones the unlock reveals.
   *
   * ⚠ **Never call this "not collected".** The user stood there. What is
   * withheld is the artwork, not the fact of the visit, and the passport must
   * say so (T-157).
   */
  locked: string[];
  /** How many stamps have actually been earned, paid or not. */
  earnedCount: number;
};

const NONE: ReadonlyMap<string, string> = new Map();

/**
 * Free stamps still to come in one passport: `null` the main island's five,
 * an island id that island's own allowance (D-105, D-109).
 */
export function freeLeftIn(
  earned: readonly EarnedStamp[],
  islands: ReadonlyMap<string, string>,
  passport: string | null
): number {
  const count = earned.filter((stamp) => (islands.get(stamp.placeId) ?? null) === passport).length;
  return Math.max(0, (passport === null ? FREE_STAMP_ALLOWANCE : ISLAND_FREE_ALLOWANCE) - count);
}

/**
 * Earliest first, ties broken by id.
 *
 * The tie-break is not cosmetic. Two stamps can share a timestamp — the award
 * pass writes a whole trip's worth in one go, and `Date.now()` is coarser than
 * that loop is fast — and without a deterministic order the fifth and sixth
 * stamps could swap on every render, so a stamp would appear and disappear as
 * the user watched.
 */
function inEarnedOrder(earned: readonly EarnedStamp[]): EarnedStamp[] {
  return [...earned].sort(
    (a, b) =>
      a.awardedTs - b.awardedTs || (a.placeId < b.placeId ? -1 : a.placeId > b.placeId ? 1 : 0)
  );
}

/**
 * Which of the earned stamps may be shown.
 *
 * `unlocked` is the whole of the entitlement: one non-consumable product, no
 * tiers, no subscription (D-089 rule 5).
 */
export function visibleStamps(
  earned: readonly EarnedStamp[],
  unlocked: boolean,
  islands: ReadonlyMap<string, string> = NONE
): StampVisibility {
  const ordered = inEarnedOrder(earned);
  const earnedCount = ordered.length;

  if (unlocked) {
    return { visible: ordered.map((stamp) => stamp.placeId), locked: [], earnedCount };
  }

  const main = ordered.filter((stamp) => !islands.has(stamp.placeId));
  const free = main.slice(0, FREE_STAMP_ALLOWANCE);
  const beyond = main.slice(FREE_STAMP_ALLOWANCE);

  const shown = new Set(free.map((stamp) => stamp.placeId));

  // Each island with its own passport: its first few, apart from the five.
  const perIsland = new Map<string, number>();
  for (const stamp of ordered) {
    const island = islands.get(stamp.placeId);
    if (island === undefined) continue;
    const used = perIsland.get(island) ?? 0;
    if (used < ISLAND_FREE_ALLOWANCE) shown.add(stamp.placeId);
    perIsland.set(island, used + 1);
  }

  // The guarantee only ever *adds*. If a levada is already among the free five
  // the user has had the experience the exemption exists to protect, and a
  // sixth stamp would be a reward for having walked one early.
  if (!free.some((stamp) => stamp.category === GUARANTEED_CATEGORY)) {
    const firstLevada = beyond.find((stamp) => stamp.category === GUARANTEED_CATEGORY);
    if (firstLevada !== undefined) {
      shown.add(firstLevada.placeId);
    }
  }

  return {
    visible: ordered.filter((s) => shown.has(s.placeId)).map((s) => s.placeId),
    locked: ordered.filter((s) => !shown.has(s.placeId)).map((s) => s.placeId),
    earnedCount,
  };
}

export type AcrossTrips = {
  /** Each place once, as first earned, earliest first. */
  earned: EarnedStamp[];
  visibility: StampVisibility;
  /**
   * The last trip's places that no earlier trip earned: what its own free
   * allowance is spent on, so what its countdown and offers count.
   */
  lastFresh: EarnedStamp[];
};

/**
 * Every trip together (T-314 C, the lead, 9 Dec: "All as recommended").
 *
 * The passport shows a place once, however many trips earned it. **Each trip
 * keeps its own free allowance** (question 4), spent on the places new in it:
 * that is what a visitor had before, when a new trip started a fresh passport,
 * and D-089 rule 9 says the allowance may only go up. A place earned and locked
 * on an earlier trip stays locked when a later trip earns it again; a later
 * trip's free stamps go to places it brings for the first time.
 *
 * `trips` oldest first, each the stamps that trip earned.
 */
export function acrossTrips(
  trips: readonly (readonly EarnedStamp[])[],
  unlocked: boolean,
  islands: ReadonlyMap<string, string> = NONE
): AcrossTrips {
  const first = new Map<string, EarnedStamp>();
  const shown = new Set<string>();
  let lastFresh: EarnedStamp[] = [];
  for (const trip of trips) {
    const fresh = inEarnedOrder(trip).filter((stamp) => !first.has(stamp.placeId));
    for (const stamp of fresh) first.set(stamp.placeId, stamp);
    for (const placeId of visibleStamps(fresh, unlocked, islands).visible) shown.add(placeId);
    lastFresh = fresh;
  }
  const earned = inEarnedOrder([...first.values()]);
  return {
    earned,
    visibility: {
      visible: earned.filter((stamp) => shown.has(stamp.placeId)).map((stamp) => stamp.placeId),
      locked: earned.filter((stamp) => !shown.has(stamp.placeId)).map((stamp) => stamp.placeId),
      earnedCount: earned.length,
    },
    lastFresh,
  };
}

/**
 * How many of the free five are still to come: the passport card's countdown
 * (D-105). Not counting the levada guarantee, which is a bonus beyond the five
 * and would make the number a promise about which places the user visits.
 */
export function freeStampsLeft(earnedCount: number): number {
  return Math.max(0, FREE_STAMP_ALLOWANCE - earnedCount);
}

/**
 * The stamps whose pop-up offers the unlock, by their place in earned order
 * (D-105, the lead's option 2): the third, halfway, and the fifth, the last
 * free one. Each pop-up is shown once, so each offer is too.
 */
export const OFFER_AT_STAMPS: readonly number[] = [3, FREE_STAMP_ALLOWANCE];

/**
 * For a stamp's pop-up: the free stamps left after it when it is one of
 * `OFFER_AT_STAMPS`, else null. Null once unlocked.
 */
export function offerWithStamp(
  placeId: string,
  earned: readonly EarnedStamp[],
  unlocked: boolean,
  islands: ReadonlyMap<string, string> = NONE
): number | null {
  // The offers count the main five; an island's own stamp brings none.
  if (unlocked || islands.has(placeId)) return null;
  const ordinal =
    inEarnedOrder(earned)
      .filter((stamp) => !islands.has(stamp.placeId))
      .findIndex((stamp) => stamp.placeId === placeId) + 1;
  return OFFER_AT_STAMPS.includes(ordinal) ? freeStampsLeft(ordinal) : null;
}
