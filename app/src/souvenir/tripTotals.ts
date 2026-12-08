/**
 * A trip's totals, the only thing the app sends to us, and only when the user
 * taps Share (D-116, T-358). The pure half; `sendTotals.ts` is the impure one.
 *
 * ⚠ **The key list is the promise.** The privacy policy says this holds no
 * position, no route, no place, no date finer than the month and nothing that
 * links two reports. The way that stops being true is somebody adding a helpful
 * field, so `tripTotals.test.ts` asserts the exact keys and fails on a new one.
 */

import { CATEGORIES, type Category } from '../content/contentPack.ts';

/** Bumped when a field changes meaning, so old reports stay readable. */
export const TRIP_TOTALS_FORMAT = 1;

/** Ended longer ago than this, a trip is not asked about: the moment has passed. */
export const ASK_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

export type TripTotals = {
  v: number;
  app: string;
  /** The month the trip ended, `YYYY-MM`, in UTC. Never the day. */
  month: string;
  /** Days with something recorded. */
  days: number;
  /** Road lit on the trip, kilometres, one decimal: the viewer's figure. */
  litKm: number;
  /** Stamps collected on the trip. */
  stamps: number;
  /** The same, by category, every category present. */
  byCategory: Record<Category, number>;
};

export type TripTotalsInput = {
  appVersion: string;
  endedTs: number;
  dayCount: number;
  litM: number;
  /** One entry per stamp collected on the trip. */
  stampCategories: readonly Category[];
};

export function buildTripTotals(input: TripTotalsInput): TripTotals {
  const byCategory = Object.fromEntries(CATEGORIES.map((category) => [category, 0])) as Record<Category, number>;
  for (const category of input.stampCategories) byCategory[category] += 1;
  const ended = new Date(input.endedTs);
  return {
    v: TRIP_TOTALS_FORMAT,
    // A version is short and public; anything longer is not a version.
    app: input.appVersion.slice(0, 20),
    month: `${ended.getUTCFullYear()}-${String(ended.getUTCMonth() + 1).padStart(2, '0')}`,
    days: Math.max(0, Math.round(input.dayCount)),
    litKm: Math.max(0, Math.round(input.litM / 100) / 10),
    stamps: input.stampCategories.length,
    byCategory,
  };
}

/** A trip with nothing lit and nothing collected is not worth a question. */
export function isWorthAsking(totals: TripTotals): boolean {
  return totals.litKm > 0 || totals.stamps > 0;
}

/** What is kept between launches (`AppStateKey.TotalsAsk`). */
export type TotalsAskState = {
  /** Trips already asked about, whatever the answer. */
  askedTripIds: number[];
  /** Totals the user agreed to send that have not reached us yet. */
  pending: TripTotals | null;
  /** Failed sends of `pending`; one retry at the next opening, then it is dropped. */
  pendingTries: number;
};

export const EMPTY_ASK_STATE: TotalsAskState = { askedTripIds: [], pending: null, pendingTries: 0 };

/** Tries before an agreed send is given up. */
export const MAX_SEND_TRIES = 2;

export function parseAskState(raw: string | null): TotalsAskState {
  if (raw === null) return EMPTY_ASK_STATE;
  try {
    const value = JSON.parse(raw) as Partial<TotalsAskState>;
    return {
      askedTripIds: Array.isArray(value.askedTripIds)
        ? value.askedTripIds.filter((id): id is number => Number.isInteger(id))
        : [],
      pending: value.pending !== null && typeof value.pending === 'object' ? (value.pending as TripTotals) : null,
      pendingTries: Number.isInteger(value.pendingTries) ? (value.pendingTries as number) : 0,
    };
  } catch {
    return EMPTY_ASK_STATE;
  }
}

/**
 * The trip to ask about: the most recently ended one, ended within the window,
 * not asked about before. Null when there is none.
 */
export function tripToAsk(
  trips: ReadonlyArray<{ id: number; ended_ts: number | null }>,
  askedTripIds: readonly number[],
  nowMs: number
): number | null {
  const asked = new Set(askedTripIds);
  let best: { id: number; ended: number } | null = null;
  for (const trip of trips) {
    if (trip.ended_ts === null || asked.has(trip.id)) continue;
    if (nowMs - trip.ended_ts > ASK_WINDOW_MS || trip.ended_ts > nowMs) continue;
    if (best === null || trip.ended_ts > best.ended) best = { id: trip.id, ended: trip.ended_ts };
  }
  return best?.id ?? null;
}
