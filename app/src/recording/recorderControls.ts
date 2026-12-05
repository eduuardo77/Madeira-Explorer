/**
 * What the home screen says about recording, and what a walk changes (D-087,
 * T-198).
 *
 * WHY THIS EXISTS
 * ---------------
 * The review of 2026-09-22 (P1-2) found the app contradicting itself about
 * recording: Settings said *"A registar a sua viagem"*, the OS had the
 * foreground service running, and the home button said *"Começar a registar"*.
 * Pressing it did nothing: `manualWalk.actionForStartWalk` returned
 * `leave-alone`, so only a flag, a colour and a word changed.
 *
 * D-087 separates the two ideas the way WalkNYC does (reference-app-teardown
 * item 16):
 *
 *   - **Automatic recording** is the background recorder. It lives in Settings,
 *     and the home screen speaks about it only when something is wrong.
 *   - **A walk** is started from the main button and **changes the recorder**:
 *     for its duration it samples at the finest setting the app has. Stamps are
 *     awarded the same with or without one; a walk buys a finer trace.
 *
 * And two things the project lead added: **a pause**, during which nothing is
 * stored, and **a short summary** when a walk stops.
 *
 * ⚠ **The recorder's state is read from evidence, never from
 * `isRecording()`** (T-174: that flag outlived a dead service for three weeks).
 * Here the evidence is `recorderSilence`'s verdict.
 *
 * Pure: no storage, no Expo, no clock of its own. `recorderControls.test.ts`.
 */

import type { PermissionLevel, SamplingProfile } from './LocationProvider.ts';
import type { SilenceState } from './recorderSilence.ts';
import { distanceM } from './distance.ts';
import type { Language } from '../i18n/languages.ts';
import { PLURALS, STRINGS } from '../i18n/strings.ts';
import { plural, translate } from '../i18n/translate.ts';
import { formatDistance } from '../places/placeCard.ts';

/** The main button, in each of its three states (D-087 §3). */
export type PrimaryControl = 'grant-location' | 'start-walk' | 'stop-walk';

/**
 * The one thing the home screen may say about automatic recording, or null.
 *
 * Only ever about something wrong (D-087 §4). When recording works, the
 * *notice* says nothing; since D-095 the status line does (`recordingStatus`).
 *
 * ⚠ There was a `paused` notice until 2026-09-25, when the project lead removed
 * the pause (D-087 §6 amended): the Settings switch already stops recording,
 * and the pause only differed by switching itself back on.
 */
export type RecorderNotice = 'recorder-stopped' | 'needs-location' | 'needs-precise' | 'needs-always' | null;

export type ControlInput = {
  permission: PermissionLevel;
  /** The user's Settings switch for automatic recording. */
  automaticAllowed: boolean;
  /** The user pressed *Começar passeio* and has not pressed *Terminar*. */
  walkInProgress: boolean;
  /** From `recorderSilence`: evidence, not the registration flag (T-174). */
  silence: SilenceState;
  /** False when location is granted but only *Approximate* (T-343); absent reads as precise. */
  precise?: boolean;
};

/** Location is granted, but only *Approximate*: nothing useful records (T-343). */
function approximateOnly(input: ControlInput): boolean {
  return (input.permission === 'while_using' || input.permission === 'always') && input.precise === false;
}

/**
 * The main button.
 *
 * ⚠ **No location at all is the one state that takes the button over.**
 * WalkNYC does the same (teardown item 4): there is nothing else the button
 * could usefully do, and a walk that cannot record is a promise the app breaks
 * the moment it is pressed. Missing *background* permission does not take it
 * over: a walk records with the app open, which is exactly what D-008 keeps for
 * people who refuse background location.
 */
export function primaryControl(input: ControlInput): PrimaryControl {
  if (input.permission === 'denied' || input.permission === 'undetermined') {
    return 'grant-location';
  }
  return input.walkInProgress ? 'stop-walk' : 'start-walk';
}

/**
 * What to tell the user about automatic recording, most important first.
 *
 * `dismissed` holds the notices the user has closed. A dismissible notice is an
 * offer rather than a nag (teardown item 4, D-008). ⚠ **`recorder-stopped` cannot be
 * dismissed**: it is the T-174 state, a recorder the user believes is running,
 * and hiding it is how three weeks went by unnoticed.
 */
export function recorderNotice(
  input: ControlInput,
  dismissed: ReadonlySet<Exclude<RecorderNotice, null>> = new Set()
): RecorderNotice {
  // T-343: first, and with automatic recording off too: an outing started by
  // hand records nothing useful either.
  // Closed, it gives way to whatever comes next.
  if (approximateOnly(input) && !dismissed.has('needs-precise')) {
    return 'needs-precise';
  }
  if (!input.automaticAllowed) {
    // Switched off on purpose. Nothing is wrong, so nothing is said.
    return null;
  }
  // E5 (30 Oct review): with no location at all, "all the time" is the wrong
  // ask. Android needs while-in-use first, and nothing records until then.
  if (input.permission === 'denied' || input.permission === 'undetermined') {
    return dismissed.has('needs-location') ? null : 'needs-location';
  }
  if (input.permission !== 'always') {
    return dismissed.has('needs-always') ? null : 'needs-always';
  }
  if (input.silence === 'silent') {
    return 'recorder-stopped';
  }
  return null;
}

/** The two lines of a permission notice: the consequence, then what a tap does. */
export type NoticeLines = { text: string; action: string };

/**
 * Which lines the map's notice shows for a permission state (E5, A2 of the
 * 30 Oct fix plan), or null when the permission needs no notice.
 *
 * ⚠ The while-in-use line names no Android button: Android 10 says *Permitir
 * apenas durante a utilização da aplicação*, 11 and later *Enquanto uso a
 * app*, and a line quoting one is wrong on the other. *Permitir sempre* is
 * quoted because it reads the same on both.
 */
export function permissionNoticeLines(
  permission: PermissionLevel,
  language: Language
): NoticeLines | null {
  if (permission === 'denied' || permission === 'undetermined') {
    return {
      text: translate(STRINGS['notice.needsLocation'], language),
      action: translate(STRINGS['notice.needsLocation.action'], language),
    };
  }
  if (permission === 'while_using') {
    return {
      text: translate(STRINGS['notice.needsAlways'], language),
      action: translate(STRINGS['notice.needsAlways.action'], language),
    };
  }
  return null;
}

/**
 * What the status line says, or null for the progress line (D-095, option 6B).
 *
 * ⚠ **This is where D-087 §4 was wrong, and WalkNYC with it.** The map said
 * nothing while automatic recording worked, so the project lead, with it
 * running, asked *"do I need to click Começar passeio?"* (2026-09-27). Nothing
 * on screen answered. Now the line above the button does, in the progress
 * line's place.
 *
 * Only on evidence that it is working (T-174): `receiving`, or `warming_up`
 * just after it started. A recorder that is `not_recording` although allowed
 * says nothing here, and `silent` is the notice's to say. Never while a notice
 * is due: the two would contradict each other.
 */
export type RecordingStatus = 'automatic' | null;

export function recordingStatus(input: ControlInput): RecordingStatus {
  // T-343: approximate fixes arrive, but "Recording automatically" over them is a promise the map cannot keep.
  if (!input.automaticAllowed || input.permission !== 'always' || approximateOnly(input)) {
    return null;
  }
  return input.silence === 'receiving' || input.silence === 'warming_up' || input.silence === 'resting'
    ? 'automatic'
    : null;
}

/**
 * Whether the map asks "Record in the background?" (2026-10-18), as WalkNYC's
 * does once its *Always Gathering* is off.
 *
 * Only after the user switched automatic recording off, so it is a question
 * about their own choice and never a nag about a fault (`recorderNotice` says
 * those). Not without location at all, where the main button already asks for
 * it; not during an outing, which records anyway; and not again once they have
 * answered no, which the caller remembers until the app is closed.
 */
export function offerAutomatic(input: ControlInput, declined: boolean): boolean {
  return (
    !input.automaticAllowed &&
    !declined &&
    !input.walkInProgress &&
    input.permission !== 'denied' &&
    input.permission !== 'undetermined'
  );
}

/**
 * How long an outing keeps the recorder awake after *Começar passeio*
 * (T-285, D-108 amended). A starting point, not a measurement: long enough
 * to leave a gym or a car park, short enough that a forgotten press at home
 * costs ten minutes of GPS and not an evening.
 */
export const OUTING_AWAKE_MS = 10 * 60_000;

/** What `effectiveProfile` needs to know about the outing. */
export type OutingClock = {
  inProgress: boolean;
  /** When *Começar passeio* was pressed; null when unreadable. */
  startedTs: number | null;
  nowMs: number;
};

/**
 * Whether the outing is still in its first minutes.
 *
 * ⚠ An unreadable start time is **not** awake: the old rule, awake for the
 * whole outing, is what this replaced, and a broken row must not bring it
 * back. Without the window the outing records as automatic recording does.
 */
export function outingKeepsAwake(outing: OutingClock): boolean {
  if (!outing.inProgress || outing.startedTs === null) return false;
  const elapsed = outing.nowMs - outing.startedTs;
  return elapsed >= 0 && elapsed < OUTING_AWAKE_MS;
}

/**
 * The sampling profile the recorder should run with right now: at the start
 * of an outing, never `stationary`; after that, whatever the gate chose.
 *
 * ⚠ Found on the lead's motorcycle ride, 2026-10-08 (T-246): the outing was
 * started at home, so the profile was `stationary` (100 m between fixes, the
 * OS free to hold them 15 minutes), and the first 790 m ridden were never
 * sampled: 1 min 41 s passed between the last fix at the door and the one that
 * switched the profile. A walk is the user saying they are about to move, so
 * it samples as if they were.
 *
 * ⚠ Only for `OUTING_AWAKE_MS` since T-285. Awake for the whole outing kept
 * the GPS on through every stop, a lunch or a forgotten outing overnight,
 * where automatic recording would sleep and wait for the motion wake. The
 * 8 Oct loss was at the start, so the start is all that stays awake: after
 * it, an outing costs what automatic recording costs.
 */
export function effectiveProfile(profile: SamplingProfile, outing: OutingClock): SamplingProfile {
  return profile === 'stationary' && outingKeepsAwake(outing) ? 'walking' : profile;
}

/**
 * Whether the recorder is still on the outing's awake options after the
 * window has closed, and has to be re-applied as `stationary` (T-285).
 *
 * The gate only touches the recorder when its own profile changes. An outing
 * started standing still leaves the gate on `stationary` the whole time, so
 * nothing would re-apply the options when the window ends, and the GPS would
 * stay on exactly as before. `awakeApplied` is what the provider last applied.
 */
export function outingAwakeOver(
  current: SamplingProfile,
  outing: OutingClock,
  awakeApplied: boolean
): boolean {
  return awakeApplied && current === 'stationary' && !outingKeepsAwake(outing);
}

/** What the short summary shows when a walk stops (D-087 §7). */
export type WalkSummary = {
  durationMs: number;
  /** Along the recorded fixes, in metres. Null when fewer than two were usable. */
  distanceM: number | null;
  /** Stamps awarded between the walk's start and its end, oldest first. */
  placeIds: string[];
};

/**
 * The walk's own numbers, from what was actually recorded.
 *
 * ⚠ **The distance is the recorded path, not the walk.** Under canopy GPS
 * wanders and drops (T-018 is still unmeasured), so the number can be longer
 * or shorter than the ground covered. Fixes worse than `maxAccuracyM` are left
 * out, the same cut the drawing makes (`MAX_DRAWN_ACCURACY_M`), so the summary
 * never counts a jump the map would not draw.
 */
export function walkSummary(input: {
  startTs: number;
  endTs: number;
  fixes: readonly { ts: number; lat: number; lon: number; accuracy_m: number | null }[];
  awards: readonly { placeId: string; awardedTs: number }[];
  maxAccuracyM: number;
}): WalkSummary {
  const inWalk = input.fixes
    .filter((fix) => fix.ts >= input.startTs && fix.ts <= input.endTs)
    .filter((fix) => fix.accuracy_m === null || fix.accuracy_m <= input.maxAccuracyM)
    .sort((a, b) => a.ts - b.ts);

  let metres = 0;
  for (let i = 1; i < inWalk.length; i += 1) {
    metres += distanceM(inWalk[i - 1], inWalk[i]);
  }

  return {
    durationMs: Math.max(0, input.endTs - input.startTs),
    distanceM: inWalk.length < 2 ? null : metres,
    placeIds: input.awards
      .filter((award) => award.awardedTs >= input.startTs && award.awardedTs <= input.endTs)
      .sort((a, b) => a.awardedTs - b.awardedTs)
      .map((award) => award.placeId),
  };
}

/** `14:05`, the phone's local time. The same in all three languages. */
export function formatClock(ts: number): string {
  const at = new Date(ts);
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
}

/**
 * `25 min`, `1 h 05 min`. Written the same way in all three languages.
 *
 * Under a minute says `< 1 min` rather than `0 min`, which would read as a
 * failure to record anything.
 */
export function formatDuration(ms: number): string {
  const minutes = Math.floor(Math.max(0, ms) / 60_000);
  if (minutes < 1) {
    return '< 1 min';
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

/**
 * N21 (the lead, 2026-10-27): an outing that has run this long asks before it
 * ends. A second tap moments after *Começar passeio* still ends it at once,
 * because that is how a mistaken start is undone; later, one tap could lose
 * a whole outing's recording to a brush of the thumb.
 */
export const OUTING_CONFIRM_AFTER_MS = 3 * 60_000;

/**
 * How long the outing has run when ending it should ask first, or null when it
 * ends at once. An unreadable start time ends at once, as before N21: the
 * question has to say how long, and a made-up duration would be false.
 */
export function endNeedsConfirm(clock: OutingClock): number | null {
  if (!clock.inProgress || clock.startedTs === null) return null;
  const ranMs = clock.nowMs - clock.startedTs;
  return ranMs >= OUTING_CONFIRM_AFTER_MS ? ranMs : null;
}

/** The summary as the user reads it: a title and its lines (D-087 §7). */
export function describeWalkSummary(
  summary: WalkSummary,
  placeNames: ReadonlyMap<string, string>,
  language: Language
): { title: string; lines: string[] } {
  const distance =
    summary.distanceM === null
      ? translate(STRINGS['walk.summary.noDistance'], language)
      : formatDistance(summary.distanceM, language);
  const names = summary.placeIds.map((id) => placeNames.get(id) ?? id);
  return {
    title: translate(STRINGS['walk.summary.title'], language),
    lines: [
      `${formatDuration(summary.durationMs)} · ${distance}`,
      names.length === 0
        ? translate(STRINGS['walk.summary.noStamps'], language)
        : plural(PLURALS['walk.summary.stamps'], names.length, language, {
            names: names.join(', '),
          }),
    ],
  };
}

