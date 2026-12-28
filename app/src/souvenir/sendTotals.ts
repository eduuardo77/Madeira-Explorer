/**
 * Asking for a trip's totals and sending them (D-116, T-358). The impure half
 * of `tripTotals.ts`.
 *
 * ⚠ **This is the only place the app sends anything to us**, and it sends only
 * after the user tapped Share for that trip. One POST of `TripTotals`, no
 * headers of our own, no id. If you are adding a second call, you are changing
 * the privacy policy: read D-116 first.
 */

import Constants from 'expo-constants';

import { getContentPack } from '../content/poiCatalogue';
import type { Category } from '../content/contentPack';
import { finishTripRoads } from '../matching/roadNetwork';
import { STATS_INBOX_URL } from '../statsInbox';
import * as appStateDao from '../storage/dao/appStateDao';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import * as stampAwardDao from '../storage/dao/stampAwardDao';
import * as tripDao from '../storage/dao/tripDao';
import {
  buildTripTotals,
  isWorthAsking,
  MAX_SEND_TRIES,
  parseAskState,
  tripToAsk,
  type TotalsAskState,
  type TripTotals,
} from './tripTotals';
import { loadTripView } from './tripViewerData';

export type TotalsQuestion = { tripId: number; totals: TripTotals; litM: number };

const SEND_TIMEOUT_MS = 10_000;

async function readState(): Promise<TotalsAskState> {
  return parseAskState(await appStateDao.get(appStateDao.AppStateKey.TotalsAsk));
}

async function writeState(state: TotalsAskState): Promise<void> {
  await appStateDao.set(appStateDao.AppStateKey.TotalsAsk, JSON.stringify(state));
}

/** The question to put now, or null. Never throws. */
export async function pendingTotalsQuestion(nowMs: number = Date.now()): Promise<TotalsQuestion | null> {
  if (STATS_INBOX_URL === null) return null;
  try {
    const state = await readState();
    const tripId = tripToAsk(await tripDao.getTripSummaries(getContentPack().places.map((place) => place.id)), state.askedTripIds, nowMs);
    if (tripId === null) return null;

    const trip = await tripDao.getTrip(tripId);
    // ⚠ Finished first (T-381): the map is matching the trip's last stretch at
    // this same opening, and what is stored until then is short of it.
    await finishTripRoads(tripId);
    const view = await loadTripView(tripId, 'stored', nowMs);
    if (trip === null || trip.ended_ts === null || view === null) return null;

    const categories = new Map(getContentPack().places.map((place) => [place.id, place.category]));
    const stampCategories: Category[] = (await stampAwardDao.getAwards(tripId)).flatMap((award) => {
      const category = categories.get(award.place_id);
      return category === undefined ? [] : [category];
    });
    const totals = buildTripTotals({
      appVersion: Constants.expoConfig?.version ?? 'unknown',
      endedTs: trip.ended_ts,
      dayCount: view.days.length,
      litM: view.litM,
      stampCategories,
    });
    if (!isWorthAsking(totals)) {
      // Nothing to ask about; never look at this trip again.
      await writeState({ ...state, askedTripIds: [...state.askedTripIds, tripId] });
      return null;
    }
    return { tripId, totals, litM: view.litM };
  } catch (error) {
    await recordingEventDao.logError('totals question', error).catch(() => undefined);
    return null;
  }
}

/** The user's answer. Either way the trip is never asked about again. */
export async function answerTotalsQuestion(question: TotalsQuestion, share: boolean): Promise<void> {
  try {
    const state = await readState();
    const asked = [...state.askedTripIds, question.tripId].slice(-50);
    if (!share) {
      await writeState({ ...state, askedTripIds: asked });
      return;
    }
    const sent = await post(question.totals);
    await writeState({
      askedTripIds: asked,
      pending: sent ? null : question.totals,
      pendingTries: sent ? 0 : 1,
    });
  } catch (error) {
    await recordingEventDao.logError('totals answer', error).catch(() => undefined);
  }
}

/** A send the user agreed to that failed (offline): tried once more at an opening, then dropped. */
export async function retryPendingTotals(): Promise<void> {
  if (STATS_INBOX_URL === null) return;
  try {
    const state = await readState();
    if (state.pending === null) return;
    const sent = await post(state.pending);
    const tries = state.pendingTries + 1;
    await writeState({
      ...state,
      pending: sent || tries >= MAX_SEND_TRIES ? null : state.pending,
      pendingTries: sent || tries >= MAX_SEND_TRIES ? 0 : tries,
    });
  } catch (error) {
    await recordingEventDao.logError('totals retry', error).catch(() => undefined);
  }
}

async function post(totals: TripTotals): Promise<boolean> {
  if (STATS_INBOX_URL === null) return false;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), SEND_TIMEOUT_MS);
  try {
    const response = await fetch(STATS_INBOX_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(totals),
      signal: abort.signal,
    });
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
