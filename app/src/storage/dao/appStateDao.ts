/**
 * Small key/value store for flags that are not trip data.
 *
 * Lives in SQLite rather than AsyncStorage so that everything the app knows is
 * in one file — one thing to back up, one thing to wipe for T-125.
 */

import { getDatabase } from '../database';

/**
 * Known keys, spelled out rather than passed as free strings. A typo in a key
 * name is otherwise a silent "setting did not stick" bug.
 */
export const AppStateKey = {
  /**
   * The hidden islands the user has been to, a JSON array of island ids
   * (T-067a, D-024). Permanent: added to, never cleared but by erase-all. The
   * key's name predates the gate and stays, since renaming a stored key loses it;
   * which island is hidden is content (`hiddenIslands`), not this name.
   */
  PortoSantoUnlocked: 'porto_santo_unlocked',
  /** Timestamp of the day-1 health check notification, so it fires once (T-049). */
  HealthCheckSentTs: 'health_check_sent_ts',
  /**
   * Which notifications have been sent for the current trip, comma-separated
   * (T-116). D-011 caps the app at two per trip and the privacy policy
   * promises it to the user in words (D-044); this is what enforces it rather
   * than everybody remembering. Cleared when a trip starts, because the budget
   * is per trip — a repeat visitor must get their day-1 check again.
   */
  NotificationsSent: 'notifications_sent',
  /**
   * When the app first ran — as close to "installed" as the app can honestly
   * get, and what the day-1 check counts from (T-049, D-011).
   */
  InstalledTs: 'installed_ts',
  /**
   * May the app record while it is not open (T-146)? `true` / `false`.
   *
   * ⚠ Not a substitute for the OS permission, which is the real gate and is
   * asked for in words during onboarding. This is the user's answer to a
   * different question — whether the app should *use* what it was granted —
   * and it is the switch that decides whether the map screen offers a manual
   * "Start walk" instead.
   */
  BackgroundTracking: 'background_tracking',
  // `tracking_quality` held the user's recording tier until D-108 (25 Oct
  // 2026, one way of recording). Older installs keep the row; nothing reads it.
  /**
   * When the "Physical activity" permission was asked for, if ever (D-094).
   * Android cannot say whether a permission has been asked, only whether it
   * is granted, and the ask is made once: in onboarding, or once afterwards
   * for somebody who finished onboarding before it existed.
   */
  ActivityAskedTs: 'activity_asked_ts',
  /**
   * When onboarding asked for notifications (T-250). Android 13+ cannot say
   * whether it has been asked, so this is what stops it being asked twice.
   */
  NotificationsAskedTs: 'notifications_asked_ts',
  /** Last location permission state we observed, for downgrade detection (T-044). */
  LastPermissionState: 'last_permission_state',
  /**
   * Which map style the user prefers, `light` or `dark` (T-140, D-026).
   *
   * Light is the default because the everyday map is read outdoors in sunlight
   * and the light style is the one tuned for that. The souvenir always renders
   * dark regardless of this setting — the fog-of-war metaphor is the point
   * there, and it is not the user's choice to make.
   */
  MapStyle: 'map_style',
  /** Set once the user has been through onboarding, however it went (T-114). */
  OnboardingCompleted: 'onboarding_completed',
  /** The first-run tutorial was seen or skipped (T-320, D-113): it is shown before onboarding once. */
  TourSeen: 'tour_seen',
  /**
   * When the Always upgrade was offered. Its presence is what stops it being
   * offered a second time — an upgrade is never a gate, and a second ask is
   * pressure (D-008, T-043).
   */
  AlwaysOfferedTs: 'always_offered_ts',
  /** When the card asking for precise location was shown (T-343): once, whatever the answer. */
  PreciseOfferedTs: 'precise_offered_ts',
  /**
   * JSON: which places the geofence manager is currently monitoring, and the
   * anchor it will rebuild on (T-039). Persisted rather than held in memory
   * because the process is routinely killed and relaunched headless between one
   * geofence event and the next.
   */
  GeofenceWorkingSet: 'geofence_working_set',
  /**
   * The sampling profile the gate believes the provider is on (T-034). Held
   * here rather than in memory because the process is killed and relaunched
   * between batches, and a fresh module would otherwise re-assume its default
   * every time.
   */
  SamplingProfile: 'sampling_profile',
  /**
   * JSON: the synthetic places generated for a field test of the geofence
   * manager. Development only — deleted along with everything else by T-125,
   * and made redundant by the real content pack (T-040).
   */
  DevPoiFixture: 'dev_poi_fixture',
  /**
   * JSON: place ids the user has been asked about and said no to (T-149).
   *
   * ⚠ **Asking twice is the whole reason this is stored.** A levada with real
   * but partial evidence stays partial for the rest of the trip, so without
   * this the passport would put the same question up every time it opened —
   * which reads as the app not believing the answer.
   */
  ConfirmationsDeclined: 'confirmations_declined',
  /**
   * Whether the passport has been unlocked — the single non-consumable purchase
   * (T-155, D-072). `true` / `false`, absent meaning free.
   *
   * ⚠ **A cache of the store's answer, not the answer.** T-156 makes Play
   * Billing the authority and writes it here so the passport can render at
   * launch, offline, in a levada valley, without waiting on a network call.
   *
   * ⚠ **It gates a display and nothing else.** Never read it in the recorder or
   * the award pass — `freeTier.ts` explains why, and a test enforces it.
   */
  StampsUnlocked: 'stamps_unlocked',
  /**
   * JSON `{ "purchaseTimeMs": number | null }`: when the passport was bought,
   * as Google reported it (T-156c, plan §4.4). For the founder stamp, offline.
   *
   * ⚠ **Nothing else about the purchase is kept**: no token, no order ID, no
   * account, no price. The app does not need them, so it does not hold them.
   */
  PurchaseRecord: 'purchase_record',
  /**
   * Whether the user pressed *Start walk* and has not pressed *Stop* (2026-08-28).
   *
   * ⚠ **Not "is the recorder running".** The recorder starts by itself on launch
   * for anybody with background recording (D-002), and the walk button must not
   * light up because of it — `manualWalk.ts` is the whole argument, and the
   * project lead's instruction was explicit.
   *
   * Stored rather than held in memory so a walk survives the app being closed
   * half way through it, which on a levada is the normal case. Absent means no
   * walk, which is what a fresh install and a fresh launch both want.
   */
  WalkStartedByUser: 'walk_started_by_user',
  /**
   * When the current walk began, epoch ms (D-087, T-198). Read when the walk
   * stops, for its summary. Absent when no walk is running.
   */
  WalkStartedTs: 'walk_started_ts',
  /**
   * Whether the recorder's options were last applied awake for an outing's
   * first minutes, `true` or `false` (T-285). Read by the sampling gate to
   * put the recorder back to sleep when the window closes.
   */
  OutingAwakeApplied: 'outing_awake_applied',
  /**
   * The still check under way, as JSON `{ wakeMs, first }` (T-295), or empty
   * when none is. Kept here rather than in memory because its second half
   * runs from an alarm, possibly in another JavaScript run of the task.
   */
  StillCheckPending: 'still_check_pending',
  // `paused_until` was here until 2026-09-25, when the pause was removed
  // (D-087 §6 amended). A row left on a phone is read by nothing.
  /**
   * The language chosen in Settings (T-202): `en`, `pt`, `de`, or empty to
   * follow the phone. Read by `i18n/languageChoice.ts`.
   */
  Language: 'language',
  /**
   * Whether the keep-running screen has been shown once (2026-08-28, Android).
   *
   * ⚠ Shown once and never again, even if the user skips it. It is advice about
   * the phone, not a setting: repeating it would be nagging. Since T-250 first
   * run also skips it for a phone already exempt, which the battery-exemption
   * module can read (`batteryOptimisation.ts`); an OEM's own manager it cannot.
   */
  KeepRunningSeen: 'keep_running_seen',
  /**
   * The asks first run planned at its start, as a JSON list (T-250), so the
   * step count survives the app being reopened halfway ("2 de 4", not "1 de 3").
   */
  FirstRunPlan: 'first_run_plan',
  /**
   * The stamps already announced by a notification, as a JSON list of place
   * ids (D-096). Absent until the first announcement pass, which seeds it with
   * every stamp already earned, so an update never announces a backlog.
   */
  StampsNotified: 'stamps_notified',
  /** The stamps already shown in the map's pop-up (D-096), same shape and seeding. */
  StampsShown: 'stamps_shown',
  /**
   * The latest lit fix the map has shown the user, epoch ms (2026-10-04). On
   * the next showing, anything lit after it is framed with the user's position
   * (`returnFraming.ts`). Absent until the map has first been seen.
   */
  MapSeenUntilTs: 'map_seen_until_ts',
  /**
   * The roads and camera the map last showed, as JSON (`mapSnapshot.ts`), so a
   * cold start draws them at once while the real ones are worked out (T-272).
   * Private like the trip it is drawn from; absent until the map has drawn roads.
   */
  MapSnapshot: 'map_snapshot',
  /**
   * The passport's trip line and film offer as last worked out, as JSON
   * (`passportSummary.ts`), so the page opens with them in place rather than
   * shifting when they arrive (2026-10-18). Absent until first worked out.
   */
  PassportSummary: 'passport_summary',
  /**
   * When the passport's island was last opened, ms (T-325): the places earned
   * after it light last, with a burst. Absent until it is first opened, and
   * nothing bursts that time.
   */
  PassportIslandSeenTs: 'passport_island_seen_ts',
  /**
   * JSON `ReviewHistory` (`review/reviewAsk.ts`, T-326): when the app asked
   * Play for its rating sheet, and whether the user opened the store page from
   * Settings. What keeps the ask rare. Absent until the first ask.
   */
  ReviewAsks: 'review_asks',
  /**
   * The video you keep (T-329): the last choices, `{ info, camera }`, so the
   * next video opens as the last was made.
   */
  VideoChoices: 'video_choices',
  /**
   * The video saved for each trip, `{ [tripId]: contentUri }`: saving the same
   * trip again replaces that file, one video per trip in the gallery.
   */
  VideoUris: 'video_uris',
  /**
   * The trip totals question (D-116, T-358): `TotalsAskState`, the trips
   * already asked about and any agreed send that has not reached us yet.
   */
  TotalsAsk: 'totals_ask',
} as const;

export type AppStateKeyName =
  (typeof AppStateKey)[keyof typeof AppStateKey];

export async function get(key: AppStateKeyName): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_state WHERE key = ?;',
    key
  );
  return row?.value ?? null;
}

export async function set(
  key: AppStateKeyName,
  value: string
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_state (key, value, updated_ts) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value,
                                      updated_ts = excluded.updated_ts;`,
    key,
    value,
    Date.now()
  );
}

/** When `key` was last written, epoch ms, or null when it never was. */
export async function getUpdatedTs(key: AppStateKeyName): Promise<number | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ updated_ts: number }>(
    'SELECT updated_ts FROM app_state WHERE key = ?;',
    key
  );
  return row?.updated_ts ?? null;
}

/**
 * Read a value that was stored as JSON.
 *
 * Returns null both when the key is absent and when the stored text will not
 * parse. Callers that care about the difference should say so at their own call
 * site — the two keys using this today disagree deliberately, and that policy
 * belongs with them rather than buried in here.
 *
 * The cast is unchecked, as it is for any JSON round-trip. The value came from
 * `setJson` one version of the app ago, so the risk is a schema change rather
 * than corruption, and both callers tolerate a null.
 */
export async function getJson<T>(key: AppStateKeyName): Promise<T | null> {
  const raw = await get(key);
  if (raw === null) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function setJson(
  key: AppStateKeyName,
  value: unknown
): Promise<void> {
  await set(key, JSON.stringify(value));
}

export async function getFlag(key: AppStateKeyName): Promise<boolean> {
  return (await get(key)) === 'true';
}

export async function setFlag(
  key: AppStateKeyName,
  value: boolean
): Promise<void> {
  await set(key, value ? 'true' : 'false');
}
