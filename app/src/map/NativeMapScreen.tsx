/**
 * The primary screen, on the platform's own map (T-075, D-057).
 *
 * ⚠ THIS REPLACED A WORKING MAPLIBRE SCREEN, ON PURPOSE
 * ------------------------------------------------------
 * `MapLibreScreen.tsx` is the same screen drawn on our own offline tile pack,
 * and it still works. The project lead chose the platform map on 2026-08-13 —
 * D-057 has the reasoning and the costs. **The old screen is kept, not
 * deleted**, at their instruction: if this trade goes badly, the way back is a
 * one-line change in `App.tsx`.
 *
 * WHAT IS THE SAME AND WHAT IS NOT
 * --------------------------------
 * Everything above the map is unchanged: the passport, the card, the controls,
 * the stamps, the recorder. The map itself is now Google's on Android — and
 * Apple's on iOS the day an iOS build exists (`expo-maps` splits exactly that
 * way, which is the split the project lead wants).
 *
 * The trace and the levada course are **polylines** rather than styled layers.
 * That is the whole of the porting work, and it is why the colours still come
 * from `traceStyle.ts` and `levadaHighlight.ts`: the palette was measured
 * against real ground (D-015, D-056) and none of that reasoning changed
 * because the renderer did.
 *
 * ⚠ **`expo-maps` is alpha and says so.** It is pinned, its API surface here
 * is deliberately small — a basemap, two polylines, one marker, a camera — and
 * the fallback is a file away.
 *
 * ⚠ **The Android map needs a Google Maps API key** in `app.json` under
 * `android.config.googleMaps.apiKey`. Without one the map renders as a grey
 * grid with the Google logo and no tiles, which looks like a bug in this file
 * and is not. See `docs/dev-build.md`.
 */

import { GoogleMaps } from 'expo-maps';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import {
  GoogleMapsColorScheme,
  GoogleMapsMapType,
} from 'expo-maps/build/google/GoogleMaps.types';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  PixelRatio,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { APP_NAME } from '../brand';
import type { Category, Place } from '../content/contentPack';
import { getLevadaCourse } from '../content/levadaCourses';
import { getContentPack } from '../content/poiCatalogue';
import { getRegionName } from '../content/regionCatalogue';
import type { PlaceCard } from '../places/placeCard';
import { buildPlaceCard, formatDistance } from '../places/placeCard';
import { cardPosition } from '../places/cardPosition';
import { showsMyLocation } from './myLocation';
import { getCurrentProgress } from '../progress/currentProgress';
import { runAwardPass } from '../progress/stampAwards';
import type { StampPopup } from '../progress/stampAnnouncer';
import { markStampShown, pendingStampPopups } from '../progress/stampAnnouncer';
import StampNewsCard from '../ui/StampNewsCard';
import { BETA_BUILD } from '../entitlement/entitlementStore';
import { earnedStamps } from '../progress/stampAnnouncer';
import type { PassportStamp } from '../ui/PassportView';
import UnlockSheet from '../ui/UnlockSheet';
import { buttonStamp, STAMP_BUTTON_SIZE, type ButtonStamp } from '../passport/passportButton';
import type { TripProgress } from '../progress/tripProgress';
import { locationProvider } from '../recording/ExpoLocationProvider';
import {
  endOuting,
  readControlInput,
  restartRecording,
  startOuting,
} from '../recording/walkSession';
import { setAutomaticRecording } from '../recording/automaticRecording';
import { readOutingClock } from '../recording/trackingSettings';
import {
  endNeedsConfirm,
  formatDuration,
  offerAutomatic,
  primaryControl,
  recorderNotice,
  recordingStatus,
  type ControlInput,
  permissionNoticeLines,
  type RecorderNotice,
} from '../recording/recorderControls';
import * as appStateDao from '../storage/dao/appStateDao';
import * as rawFixDao from '../storage/dao/rawFixDao';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import * as tripDao from '../storage/dao/tripDao';
import ChoiceDialog from '../ui/ChoiceDialog';
import MapPlaceCard from '../ui/MapPlaceCard';
import { unlessSame } from '../ui/unlessSame';
import { useBackHandler } from '../ui/useBackHandler';
import PrimaryOverlay, {
  PROGRESS_STRIP_HEIGHT,
  WALK_HEIGHT,
  type MapNotice,
} from '../ui/PrimaryOverlay';
import { colors, fontSize, mapChrome, MIN_TAP_TARGET, spacing } from '../ui/theme';
import { centreOn, fitBounds, openingBounds, type Bounds, type CameraFit } from './cameraFit';
import { offerRecentre, recentreTarget, zoomFloor } from './mapFence';
import { ARCHIPELAGO_BOUNDS } from '../content/archipelagoBounds';
import { COURSE_PAINT, courseBounds, hasCourse } from './levadaHighlight';
import { effectiveMapStyle, parseMapStyle } from './mapStylePreference';
import type { MapStyleName } from './mapStyle';
import { representativeGeofence } from './placeMarkers';
import { getIslandByPlace, visiblePlacesNow } from '../progress/islandGateStore';
import { FAINT_PIN_PNG_BASE64, PLACE_PIN_PNG_BASE64 } from './placePinPng';
import { placeIdFromPin, placePins, pinsVisible } from './placePins';
import { darkMapPropsFor } from './darkMode';
import { supportsNativeDarkMap } from './mapsRenderer';
import { traceBounds } from './traceGeoJson';
import { networkTimings, roadLinesFor, routeSince } from '../matching/roadNetwork';
import type { VisitedLine } from '../matching/visitedRoads';
import { decodeMapSnapshot, encodeMapSnapshot } from './mapSnapshot';
import { onReturnToFront } from '../navigation/onReturnToFront';
import { nextSeenTs, returnFraming } from './returnFraming';
import { TRACE_PAINT } from './traceStyle';
import { litRoadLines } from './mergedTrace';
import { withOpacity } from './collectedMarks';
import { maybeAskForReview } from '../review/reviewPrompt';
import { nativeWidthSteps, traceWidthDp } from './traceWidth';

import lightTemplate from '../../assets/map/light.json';
import { deviceLanguage, t } from '../i18n';
import { useBottomClearance } from '../ui/useBottomClearance';

/**
 * The island, for a user who has recorded nothing yet.
 *
 * Still read from the shipped style's metadata rather than written here, even
 * though the style no longer draws anything: D-017 says the app knows nothing
 * about where its content is until the content tells it, and that rule did not
 * change with the renderer.
 */
const HOME_BOUNDS = lightTemplate.metadata['madeira:home'] as Bounds;

/**
 * What the card and the controls cover, in points.
 *
 * MapLibre took this as `fitBounds` padding; here it is fed to `cameraFit`,
 * which does the same arithmetic by hand (D-057).
 *
 * ⚠ **THE BOTTOM VALUE WAS 220 AND THAT WAS THE FRAMING BUG** (found by looking,
 * 2026-08-17). `fitBounds` centres the trace in the area chrome does *not* cover,
 * which is correct — but 220 pt overstated the chrome by a wide margin, so the
 * "centre" sat high and the trace was drawn at 43% of screen height with the
 * whole lower half left empty. On a coastal walk that half is featureless sea,
 * and it read as the app failing to fill the screen.
 *
 * Measured against `PrimaryOverlay` instead of guessed: the passport pill is
 * `MIN_TAP_TARGET` (60) plus `spacing.xl` (32) of bottom inset; the recording
 * control, when shown, adds another 60 and a `spacing.sm` (8) gap. So the real
 * numbers are 92 and 160 — and which one applies depends on whether the user
 * granted Always, which is why this is a function now rather than a constant.
 *
 * ⚠ Since 2026-09-24 the passport row is `STAMP_BUTTON_SIZE` tall, not 60, and
 * *Re-centre* sits in that row rather than above it. And the progress strip
 * (D-090) sits between that row and the walk button, with its own `spacing.sm`
 * gap.
 *
 * ⚠ Since D-095 the walk button draws `WALK_HEIGHT` (52), its target still 60.
 * The framing wants what is drawn.
 */
/** `foot`: how far up the controls start, as `PrimaryOverlay` places them (T-376). */
function cameraPadding(hasRecordingControl: boolean, foot: number) {
  const strip = PROGRESS_STRIP_HEIGHT + spacing.sm;
  const bottomChrome = hasRecordingControl
    ? STAMP_BUTTON_SIZE + strip + WALK_HEIGHT + spacing.sm + foot
    : STAMP_BUTTON_SIZE + strip + foot;
  return {
    // The settings control plus the status bar it sits below.
    top: MIN_TAP_TARGET + spacing.xl + (StatusBar.currentHeight ?? 0),
    right: spacing.lg,
    bottom: bottomChrome + spacing.md,
    left: spacing.lg,
  };
}

const EMPTY_PROGRESS: TripProgress = {
  collected: 0,
  total: 0,
  byCategory: [],
  byRegion: [],
  lockedRegionCount: 0,
};

export type FocusPlace = {
  place: Place;
  collected: boolean;
  /** Collected but withheld by a free passport (D-097): its stamp is drawn muted. */
  locked?: boolean;
};

/** A polyline as `expo-maps` wants it. */
type Polyline = {
  id: string;
  coordinates: { latitude: number; longitude: number }[];
  color: string;
  width: number;
  gaps?: number[];
  widthSteps?: { fromZoom: number; width: number }[];
  /** Drawn dashed: tunnels and cable cars. */
  dashed?: boolean;
  /** Painted into map tiles on the phone rather than drawn as a polyline (T-355). */
  tiled?: boolean;
  /** A tiled line's edge, under it at `edgeScale` times its width. */
  edgeColor?: string;
  edgeScale?: number;
};

/**
 * THE EDGE UNDER THE LIT ROADS is back with T-355, painted into the tiles
 * with the line. It was dropped on 14 Aug as two polylines (rendered wrong,
 * suspected binding by position) and again on 7 Dec (T-351: as polylines it
 * held the island view to 19 fps).
 *
 * ⚠ **Widths are in PIXELS here; the style constants are in points.** MapLibre
 * scaled them itself. A width of 4 on a 2.75× screen is four physical pixels —
 * a hairline, which is exactly how the first build looked.
 */
function px(points: number): number {
  return points * PixelRatio.get();
}

/**
 * The screen is allowed three controls (design brief §3), and none of Google's
 * chrome is one of them. A module constant so its identity never changes
 * (T-254: an inline object was resent to the native map on every render).
 */
const MAP_UI_SETTINGS = {
  compassEnabled: false,
  myLocationButtonEnabled: false,
  zoomControlsEnabled: false,
  scaleBarEnabled: false,
  togglePitchEnabled: false,
  mapToolbarEnabled: false,
};

/**
 * The user answered no to "Record in the background?" (`offerAutomatic`).
 * Module state on purpose: the map is mounted again after the trip viewer, and
 * the answer holds until the app is closed.
 */
let automaticOfferDeclined = false;

export default function NativeMapScreen({
  active = true,
  focusPlace,
  onFocusHandled,
  onOpenPassport,
  onOpenSettings,
  onAskAlways,
  onAskLocation,
  onShown,
}: {
  /**
   * The screen in front. False while Settings or the passport covers the map,
   * which stays mounted underneath (`keepsMapMounted`): its polling, its Back
   * handling and its own pop-ups wait, and it reads everything again on the
   * way back, as on a return to the app.
   */
  active?: boolean;
  focusPlace: FocusPlace | null;
  onFocusHandled: () => void;
  onOpenPassport: () => void;
  onOpenSettings: () => void;
  /**
   * D-095: the notice's tap. The app shows the prominent disclosure and then
   * the phone's own choice (T-121): Play forbids going straight to the ask.
   */
  onAskAlways: () => void;
  /**
   * T-311: the main button and the notice, when location is not granted. The
   * app shows the location disclosure before Android's dialog: Play rejected
   * version 13 for asking without it.
   */
  onAskLocation: () => void;
  /**
   * The map is on screen with its tiles drawn, or has failed: the launch
   * splash covers the wait until then (T-257).
   */
  onShown?: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const foot = useBottomClearance(spacing.xl);

  const [styleName, setStyleName] = useState<MapStyleName>('light');
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [traceLines, setTraceLines] = useState<VisitedLine[]>([]);
  /** The roads on the map now, and whose snapshot is stored: the same again changes nothing (T-384). */
  const shownRoads = useRef<{ tripId: number; lines: VisitedLine[] } | null>(null);
  const [coursePolylines, setCoursePolylines] = useState<Polyline[]>([]);
  const [marker, setMarker] = useState<
    { coordinates: { latitude: number; longitude: number }; title: string; iconPng?: string }[]
  >([]);
  const [camera, setCamera] = useState<CameraFit | null>(null);
  /**
   * A6 (Q1 c): the faint pins show once the map is zoomed in to a town
   * (`placePins.ts`); the place a tap opened, and which places are collected
   * and locked, so its card says the same as the passport's.
   */
  const [pinsShown, setPinsShown] = useState(false);
  const [pinFocus, setPinFocus] = useState<FocusPlace | null>(null);
  const [focusedPlaceId, setFocusedPlaceId] = useState<string | null>(null);
  const stampSets = useRef<{ collected: Set<string>; locked: Set<string> }>({
    collected: new Set(),
    locked: new Set(),
  });
  /**
   * ⚠ A latch, not a live check — the same bug as before the renderer changed
   * (D-053). `focusPlace` is cleared the instant it is consumed, so guarding
   * the trace framing on "is a focus pending" lets the trace win a race it
   * does not know it is in, a beat later.
   */
  const cameraHeldByFocus = useRef(false);
  const [progress, setProgress] = useState<TripProgress>(EMPTY_PROGRESS);
  /** D-097, R2: the locked stamps, counted on the passport button. */
  const [waiting, setWaiting] = useState<PassportStamp[]>([]);
  /**
   * The unlock sheet, opened from that count (null when closed), and the stamp
   * that leads its fan: the one just celebrated, when E3 opened it.
   */
  const [unlocking, setUnlocking] = useState<{ first: string | null } | null>(null);
  /** What the passport button draws (D-083) — the placeholder until loaded. */
  const [passportStamp, setPassportStamp] = useState<ButtonStamp>(() =>
    buttonStamp([], [], false, t('passport.title'))
  );
  const [card, setCard] = useState<PlaceCard | null>(null);
  /** The open card's stamp: its category, and whether it is drawn in colour. */
  const [cardArt, setCardArt] = useState<{ category: Category; inColour: boolean } | null>(null);
  /**
   * Where *Ver no mapa* wants the camera, held until the card has laid out
   * and `cardTop` says how much of the map it covers (2026-10-23: centred on
   * the screen, the place sat right behind the card).
   */
  const [pendingFocus, setPendingFocus] = useState<{
    point: { latitude: number; longitude: number };
    bounds: Bounds | null;
  } | null>(null);
  /** The card's top edge, in window points; null while there is no card. */
  const [cardTop, setCardTop] = useState<number | null>(null);
  const cardWrap = useRef<View>(null);
  /**
   * The user's own walk (2026-08-28). ⚠ Starts `false` on every launch and is
   * only ever moved by the button — see `manualWalk.ts`. Never derived from
   * `isRecording`, which the app turns on by itself.
   */
  const [walkStarted, setWalkStarted] = useState(false);
  /**
   * What the recorder is doing, read from evidence (D-087, T-174). Null until
   * the first read; the button shows *start* until then, the safe default.
   */
  const [controlInput, setControlInput] = useState<ControlInput | null>(null);
  /** N21: the duration in the "end your outing?" question, while it is open. */
  const [confirmEnd, setConfirmEnd] = useState<string | null>(null);
  const [silentForMs, setSilentForMs] = useState<number | null>(null);
  /** Notices closed this session. `recorder-stopped` never lands here (T-174). */
  const [dismissedNotices, setDismissedNotices] = useState<
    ReadonlySet<Exclude<RecorderNotice, null>>
  >(new Set());
  /** A press is being handled; a second tap must not start a second outing. */
  const [busy, setBusy] = useState(false);
  /**
   * Where the camera is looking, so *Re-centre* can know whether it is worth
   * offering. Null until the first `onCameraMove`.
   *
   * ⚠ T-254: a ref, not state. `onCameraMove` fires dozens of times a second
   * during a pan, and as state it re-rendered this whole screen on each one.
   * Only the answer it feeds, `showRecentre`, is state, and React skips a
   * render when that answer has not changed.
   */
  const cameraCentre = useRef<{ latitude: number; longitude: number } | null>(null);
  /** The user's own position, for the same question. */
  const [userAt, setUserAt] =
    useState<{ latitude: number; longitude: number } | null>(null);
  const [showRecentre, setShowRecentre] = useState(false);
  /** Note where the camera is now, and offer *Centrar* if that changed the answer. */
  const noteCameraCentre = (centre: { latitude: number; longitude: number }) => {
    cameraCentre.current = centre;
    setShowRecentre(offerRecentre(centre, userAt, ARCHIPELAGO_BOUNDS));
  };
  useEffect(() => {
    setShowRecentre(offerRecentre(cameraCentre.current, userAt, ARCHIPELAGO_BOUNDS));
  }, [userAt]);

  const darkMap = darkMapPropsFor(styleName, supportsNativeDarkMap);
  const tracePaint = TRACE_PAINT[styleName];
  const coursePaint = COURSE_PAINT[styleName];


  const minZoom = zoomFloor(ARCHIPELAGO_BOUNDS, { width, height });

  /**
   * `bottom` for the lit roads: a wide, shallow trace rests just above the
   * controls instead of floating in the upper half (2026-10-04, `cameraFit.ts`).
   */
  const frame = (bounds: Bounds | null, align: 'centre' | 'bottom' = 'centre'): CameraFit | null =>
    bounds === null
      ? null
      : fitBounds(bounds, {
          width,
          height,
          // ⚠ Always true since 2026-08-28: the walk button is no longer
          // conditional, so the bottom of the map is always spoken for.
          padding: cameraPadding(true, foot),
          align,
        });

  /**
   * ⚠ Counts the returns to the front, so the load below runs again on each.
   * Found 2026-10-04 on the P30 after a motorcycle ride: the map was opened
   * before leaving, the process stayed alive, and on coming back the screen
   * was never mounted again, so 240 good fixes (14 km of road on the desk)
   * lit nothing. Mounting is not the same as being looked at.
   */
  const [resumeCount, setResumeCount] = useState(0);
  /** "14 km", for the status line; null below 100 m, which is matching noise. */
  const [travelledToday, setTravelledToday] = useState<string | null>(null);
  /** D-096: stamps earned since the map last showed one, oldest first. */
  const [stampNews, setStampNews] = useState<StampPopup[]>([]);
  /** Answered on this screen, yes or no: hidden at once, before the recorder catches up. */
  const [offerAnswered, setOfferAnswered] = useState(automaticOfferDeclined);
  /**
   * Whether the next load came from inside the app (back from Settings or the
   * passport): it reads again but leaves the camera where the user left it,
   * as the "lit since you last looked" framing is for coming back to the app.
   */
  const reloadInsideApp = useRef(false);
  // ⚠ A return, not every "active": counting the one Android reports as the
  // app starts ran the whole load twice at once (T-272, T-273).
  useEffect(
    () =>
      onReturnToFront(() => {
        reloadInsideApp.current = false;
        setResumeCount((count) => count + 1);
      }),
    []
  );
  const wasActive = useRef(active);
  useEffect(() => {
    if (active && !wasActive.current) {
      reloadInsideApp.current = true;
      setResumeCount((count) => count + 1);
    }
    wasActive.current = active;
  }, [active]);

  /**
   * The lit roads **painted into map tiles on the phone** (T-355): Google then
   * only scales images while the camera moves, the way it shows its own map,
   * so a pinch costs no line work. Drawn as polylines they cost per frame: on
   * the P30 with the lead's 393 km the zoom over Funchal ran at 56 fps with no
   * lit roads, 45.6 with T-278's 89 polylines, about 50 with one (T-354) and
   * 55 to 56 as tiles, with no stall. On a tile the look costs nothing more,
   * so it is the one T-351 chose and could not afford: round ends everywhere,
   * tunnels and cable cars dashed from street level (Calheta: a tunnel drawn
   * solid read as a road beside the real one; zoomed out, dashes read as
   * beads), and an edge in the casing colour. Thinner as
   * the camera zooms out (D-104, `traceWidth.ts`), per tile zoom. The price:
   * for about a second after a zoom the previous level's tile is stretched,
   * so the line shows thicker, then sharpens.
   */
  const tracePolylines = useMemo<Polyline[]>(() => {
    const { surface, underground } = litRoadLines(
      traceLines.map((line) => ({
        points: line.points.map(([latitude, longitude]) => ({ latitude, longitude })),
        underground: line.faded,
      }))
    );
    const tiled = (id: string, { coordinates, gaps }: NonNullable<typeof surface>, dashed: boolean): Polyline => ({
      id,
      coordinates,
      gaps,
      color: tracePaint.coreColor,
      width: px(traceWidthDp(Infinity)),
      widthSteps: nativeWidthSteps(PixelRatio.get()),
      dashed,
      tiled: true,
      edgeColor: withOpacity(tracePaint.casingColor, tracePaint.casingOpacity),
      edgeScale: tracePaint.casingWidth / tracePaint.coreWidth,
    });
    return [
      ...(underground === null ? [] : [tiled('trace-tunnel', underground, true)]),
      ...(surface === null ? [] : [tiled('trace-0', surface, false)]),
    ];
  }, [traceLines, tracePaint]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const preference = await appStateDao.get(appStateDao.AppStateKey.MapStyle);
        if (!cancelled) {
          setStyleName(effectiveMapStyle(parseMapStyle(preference)));
        }
      } catch (error) {
        await recordingEventDao.logError('map style preference', error);
      }

      try {
        const pack = getContentPack();
        // T-204: an ended trip's roads and passport button stay on the map.
        const trip = await tripDao.getTripOnShow();

        /**
         * The counts, the walk control and the passport button: cheap, so
         * read before anything slow, and again if the stamp pass awards one.
         */
        const readStamps = async () => {
          const nextProgress = await getCurrentProgress();
          // ⚠ The walk flag, read from storage and never inferred. The control
          // itself is no longer conditional: the project lead asked for it for
          // everybody, 2026-08-28. It used to appear only when
          // `permission !== 'always' || !backgroundAllowed`, i.e. only when the
          // app could not fill the map in by itself; those two are now read at
          // press time by `isBackgroundRecordingLive`, because they can change
          // while this screen is open and a stale copy decides wrongly.
          const control = await readControlInput(Date.now());
          if (!cancelled) {
            setProgress(nextProgress);
            setWalkStarted(control.input.walkInProgress);
            setControlInput(unlessSame<ControlInput | null>(control.input));
            setSilentForMs(toMinute(control.silentForMs));
          }

          if (trip === null) {
            // Nothing recorded, or erased in Settings while the map stayed
            // mounted underneath: the button goes back to its placeholder.
            if (!cancelled) {
              setPassportStamp(buttonStamp([], [], false, t('passport.title')));
              setWaiting([]);
            }
            return;
          }

          // The same earned-and-locked reading the passport and Settings use:
          // every trip (T-314 C), each trip with its own free stamps.
          const stamps = await earnedStamps();
          // ⚠ Through the free tier, like the passport: the button must never
          // show a stamp the passport is withholding (passportButton.ts). The
          // withheld ones are left out here, so it is told nothing is locked.
          const nextStamp = buttonStamp(
            (stamps?.earned ?? [])
              .filter((stamp) => stamps?.locked.has(stamp.placeId) !== true)
              .map((stamp) => ({ placeId: stamp.placeId, awardedTs: stamp.awardedTs })),
            pack.places,
            true,
            t('passport.title'),
            getIslandByPlace()
          );
          if (!cancelled) {
            setPassportStamp(nextStamp);
          }
          stampSets.current = {
            collected: new Set((stamps?.earned ?? []).map((stamp) => stamp.placeId)),
            locked: stamps?.locked ?? new Set(),
          };
          if (!cancelled) {
            setWaiting(
              (stamps?.earned ?? [])
                .filter((stamp) => stamps?.locked.has(stamp.placeId) === true)
                .map((stamp) => ({ ...stamp, collected: true, locked: true }))
            );
          }
        };
        await readStamps();
        if (trip === null && !cancelled) {
          setTraceLines([]);
          shownRoads.current = null;
        }

        // T-272: the roads and camera the map last showed, at once on a cold
        // start; the roads and the stamp pass below run behind them and
        // replace them only with what they find. Not on a return to the
        // front: the map is already showing what the user left it on.
        let shownSnapshot: string | null = null;
        if (resumeCount === 0 && trip !== null) {
          const stored = await appStateDao.get(appStateDao.AppStateKey.MapSnapshot);
          const snapshot = decodeMapSnapshot(stored, trip.id);
          if (snapshot !== null && !cancelled) {
            shownSnapshot = stored;
            setTraceLines(snapshot.lines);
            setCamera(snapshot.camera);
            noteCameraCentre(snapshot.camera.coordinates);
            setReady(true);
          }
        }

        const checkStamps = async () => {
          const pass = await runAwardPass();
          const popups = await pendingStampPopups();
          if (!cancelled) {
            setStampNews(popups);
          }
          if (pass.newlyAwarded.length > 0) {
            await readStamps();
          }
        };

        const showRoads = async () => {
          if (trip !== null) {
            const fixes = await rawFixDao.getTraceFixes(trip.id);
            if (!cancelled) {
              // ⚠ **The roads travelled, not the GPS positions (D-093).** The
              // phone's fixes are matched to the shipped network and what is
              // drawn is the road's own shape, so the line sits on the street
              // Google draws, and nothing is drawn where the phone lay still or
              // no road matched. `traceDrawn.test.ts` fails the build if this
              // screen goes back to drawing fixes.
              //
              // ⚠ T-167's lesson still applies: this is the call that decides
              // what the user sees, and a preview tool drawing something else
              // proves nothing about it.
              // T-314 C: every trip's roads, the trip on show matched as before
              // and the others as stored; a trip ending empties nothing.
              const others = (await tripDao.getTripIds()).filter((id) => id !== trip.id);
              const roads = await roadLinesFor(trip.id, fixes, others);
              if (roads.fresh) {
                // The on-device record of what matching costs: the network's
                // decode the first time, then what each visit matched (D-093).
                const network = networkTimings();
                await recordingEventDao.log(
                  'map',
                  `roads: kept ${roads.keptChains} chains, matched ${roads.newChains} ` +
                    `(${JSON.stringify(roads.stats)}) in ${roads.elapsedMs} ms, ` + // i18n-exempt: diary line, continued
                    `${Math.round(roads.lengthM)} m lit, ${roads.lines.length} lines ` + // i18n-exempt: diary line, continued
                    `${roads.drawMs === null ? 'kept' : `built in ${roads.drawMs} ms`}; ` + // i18n-exempt: diary line, continued
                    `network ${JSON.stringify(network)}` // i18n-exempt: diary line, continued
                );
              }
              setTravelledToday(
                roads.todayM >= 100 ? formatDistance(roads.todayM, deviceLanguage()) : null
              );
              // T-384: only roads the map is not already showing are sent to it
              // and stored; on a cold start the snapshot is what it shows.
              let nextSnapshot: string | null = null;
              const shown = shownRoads.current;
              if (shown === null || shown.lines !== roads.lines || shown.tripId !== trip.id) {
                // T-272: what the next cold start shows at once. The island and
                // the whole trip, centred above the controls (A11), as the map
                // opens with nothing new; anything new since is framed below, on
                // that showing too.
                const whole = frame(
                  openingBounds(
                    traceBoundsOf(
                      roads.lines.flatMap((line) =>
                        line.points.map(([lat, lon]) => [lon, lat] as [number, number])
                      )
                    ),
                    HOME_BOUNDS
                  )
                );
                if (whole !== null && roads.lines.length > 0) {
                  nextSnapshot = encodeMapSnapshot({ tripId: trip.id, camera: whole, lines: roads.lines });
                }
                if (nextSnapshot !== null && nextSnapshot === shownSnapshot) {
                  nextSnapshot = null;
                } else {
                  setTraceLines(roads.lines);
                }
                shownRoads.current = { tripId: trip.id, lines: roads.lines };
              }

              // The roads lit since the user last looked, with where they are
              // now (`returnFraming.ts`, the project lead's pick, 2026-10-04).
              // ⚠ At mount a passport focus may be on its way and wins; on a
              // return to the app nothing is pending, so the latch is not asked.
              const seenRaw = await appStateDao.get(appStateDao.AppStateKey.MapSeenUntilTs);
              const seenTs = seenRaw === null || !Number.isFinite(Number(seenRaw)) ? null : Number(seenRaw);
              const fix = await locationProvider.getLastKnownPosition(RECENTRE_MAX_AGE_MS);
              const user =
                fix !== null &&
                recentreTarget({ latitude: fix.lat, longitude: fix.lon }, ARCHIPELAGO_BOUNDS) === 'user'
                  ? ([fix.lon, fix.lat] as [number, number])
                  : null;
              const points = returnFraming({
                seenTs,
                latestTs: roads.latestTs,
                newRoute: seenTs === null ? [] : await routeSince(seenTs),
                user,
              });
              const latched = resumeCount === 0 && cameraHeldByFocus.current;
              if (!cancelled && points !== null && !latched && !reloadInsideApp.current) {
                const fit = frame(traceBoundsOf(points), 'bottom');
                if (fit !== null) {
                  setCamera(fit);
                  noteCameraCentre(fit.coordinates);
                }
              }
              if (nextSnapshot !== null) {
                await appStateDao.set(appStateDao.AppStateKey.MapSnapshot, nextSnapshot);
              }
              const nextSeen = nextSeenTs(seenTs, roads.latestTs);
              if (nextSeen !== null && nextSeen !== seenTs) {
                await appStateDao.set(appStateDao.AppStateKey.MapSeenUntilTs, String(nextSeen));
              }
            }
          }
        };

        // T-384: the roads first, they are what the map is opened for. ⚠ The
        // stamp pass runs even when the roads fail: a stamp is never lost to a map.
        try {
          await showRoads();
        } finally {
          await checkStamps();
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await recordingEventDao.logError('map screen', error);
        if (!cancelled) {
          setFailure(message);
        }
      }

      if (!cancelled) {
        setReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeCount]);

  /** Frame what was walked, or the island on day one (D-053). */
  useEffect(() => {
    if (!ready || cameraHeldByFocus.current || camera !== null) {
      return;
    }

    const drawn = tracePolylines.flatMap((line) =>
      line.coordinates.map(
        (point) => [point.longitude, point.latitude] as [number, number]
      )
    );

    // A11: the island with the roads in it, centred above the controls.
    setCamera(frame(openingBounds(drawn.length > 0 ? traceBoundsOf(drawn) : null, HOME_BOUNDS)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tracePolylines]);

  /**
   * Somebody asked for a place: the passport, via the prop (T-115, D-052,
   * D-055). A tap on a collected mark (T-112) was the other way in, until the
   * marks were removed on 2026-10-04.
   */
  const requestedPlace = focusPlace ?? pinFocus;

  useEffect(() => {
    if (requestedPlace === null || !ready) {
      return;
    }

    let cancelled = false;

    void (async () => {
      let position = null;
      try {
        position = await cardPosition();
      } catch (error) {
        await recordingEventDao.logError('place card position', error);
      }
      if (cancelled) {
        return;
      }

      const geofence = representativeGeofence(requestedPlace.place);
      const course = hasCourse(requestedPlace.place.category)
        ? getLevadaCourse(requestedPlace.place.id)
        : null;

      cameraHeldByFocus.current = true;
      setCardTop(null);

      setCoursePolylines(
        course === null
          ? []
          : course.features[0].geometry.coordinates.map((line, index) => ({
              id: `course-${index}`,
              coordinates: line.map(([lon, lat]) => ({
                latitude: lat,
                longitude: lon,
              })),
              color: coursePaint.color,
              width: px(coursePaint.width),
            }))
      );

      setMarker([
        {
          coordinates: { latitude: geofence.lat, longitude: geofence.lon },
          title: requestedPlace.place.name,
          // N12: Bruma's gold pin, not Google's red (`placePin.ts`).
          iconPng: PLACE_PIN_PNG_BASE64,
        },
      ]);
      setFocusedPlaceId(requestedPlace.place.id);

      setCardArt({
        category: requestedPlace.place.category,
        inColour: requestedPlace.collected && requestedPlace.locked !== true,
      });
      setCard(
        buildPlaceCard({
          placeId: requestedPlace.place.id,
          name: requestedPlace.place.name,
          category: requestedPlace.place.category,
          collected: requestedPlace.collected,
          regionName: getRegionName(requestedPlace.place.regionId),
          lat: geofence.lat,
          lon: geofence.lon,
          position,
          nowMs: Date.now(),
          language: deviceLanguage(),
          why: requestedPlace.place.why,
          whyPlain: requestedPlace.place.whyPlain,
          walk: requestedPlace.place.walk,
        })
      );

      // The whole walk where there is one, the trailhead where there is not.
      const bounds =
        course === null
          ? null
          : courseBounds(course.features[0].geometry.coordinates);

      // Framed by the effect below once the card's height is known.
      setPendingFocus({
        point: { latitude: geofence.lat, longitude: geofence.lon },
        bounds,
      });

      // The passport's request is cleared in App; a pin's here.
      if (requestedPlace === focusPlace) onFocusHandled();
      else setPinFocus(null);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedPlace, ready]);

  /**
   * The place, or the whole walk, in the map left visible *above* the card.
   * The card replaces the bottom controls' padding: it sits above them, so
   * whatever it covers already includes them.
   */
  useEffect(() => {
    if (pendingFocus === null || cardTop === null) {
      return;
    }
    const padding = {
      ...cameraPadding(true, foot),
      bottom: Math.max(0, height - cardTop) + spacing.md,
    };
    const viewport = { width, height, padding };
    const fit =
      pendingFocus.bounds === null
        ? centreOn(pendingFocus.point, 13, viewport)
        : fitBounds(pendingFocus.bounds, viewport);
    if (fit !== null) {
      setCamera(fit);
    }
    setPendingFocus(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingFocus, cardTop]);

  const closeCard = () => {
    setCardTop(null);
    setPendingFocus(null);
    setCard(null);
    setMarker([]);
    setFocusedPlaceId(null);
    setCoursePolylines([]);
  };
  // T-211: Back closes an open card rather than leaving the app.
  useBackHandler(active && card !== null, closeCard);

  /**
   * Keep a rough idea of where the user is, so *Re-centre* can hide when it has
   * nothing to do (2026-08-28).
   *
   * ⚠ A poll rather than a subscription, and it is cheaper than it looks:
   * `getLastKnownPosition` reads the system's cache and never powers up the GNSS
   * chip (CONTEXT §6.3). Ten seconds is far below the rate at which somebody
   * walks out of a 200 m circle, and this only runs while the map is on screen.
   */
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    let cancelled = false;

    const refresh = () => {
      void (async () => {
        const fix = await locationProvider.getLastKnownPosition(RECENTRE_MAX_AGE_MS);
        if (!cancelled && fix !== null) {
          setUserAt(unlessSame<typeof userAt>({ latitude: fix.lat, longitude: fix.lon }));
        }
      })();
      // D-096: a stamp earned while the map is on screen. The recorder's batch
      // judges it; this only picks it up.
      void (async () => {
        const popups = await pendingStampPopups();
        if (!cancelled && popups.length > 0) {
          setStampNews((showing) => (showing.length > 0 ? showing : popups));
        }
      })();
      // D-087 §4: the same poll keeps the notice honest. A recorder can stop,
      // or a pause end, while the map is on screen.
      void (async () => {
        try {
          const control = await readControlInput(Date.now());
          if (!cancelled) {
            setControlInput(unlessSame<ControlInput | null>(control.input));
            setSilentForMs(toMinute(control.silentForMs));
            setWalkStarted(control.input.walkInProgress);
          }
        } catch (error) {
          await recordingEventDao.logError('control state', error);
        }
      })();
    };

    refresh();
    const timer = setInterval(refresh, 10_000);
    // N23: location may have been granted in Android's settings while the app
    // was away; read it again at once so the blue dot does not wait 10 s.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh();
    });
    return () => {
      cancelled = true;
      clearInterval(timer);
      subscription.remove();
    };
  }, [active]);

  // `showRecentre` is kept by `noteCameraCentre` (T-254); the rule is `offerRecentre`.

  /** Re-read the recorder's state now, after something the user did. */
  const rereadControl = async () => {
    const control = await readControlInput(Date.now());
    setControlInput(unlessSame<ControlInput | null>(control.input));
    setSilentForMs(toMinute(control.silentForMs));
    setWalkStarted(control.input.walkInProgress);
  };

  /**
   * The main button (D-087 §3). What it does is decided by `primaryControl`
   * from evidence, never from what this screen last rendered.
   */
  const toggleRecording = () => {
    if (busy) {
      return;
    }
    setBusy(true);
    void (async () => {
      try {
        const now = Date.now();
        const current = (await readControlInput(now)).input;
        const control = primaryControl(current);
        if (control === 'grant-location') {
          // T-311: through the disclosure, never straight to Android's dialog.
          onAskLocation();
          return;
        } else if (control === 'start-walk') {
          await startOuting(now);
        } else {
          // N21: an outing of a few minutes asks first; a mistaken start
          // still ends with the second tap.
          const ranMs = endNeedsConfirm(await readOutingClock(now));
          if (ranMs !== null) {
            setConfirmEnd(formatDuration(ranMs));
            return;
          }
          await finishOuting(now);
        }
        await rereadControl();
      } catch (error) {
        await recordingEventDao.logError('walk toggle', error);
      } finally {
        setBusy(false);
      }
    })();
  };

  /** End the outing and show its short summary (D-087 §7). */
  const finishOuting = async (now: number) => {
    const summary = await endOuting(now);
    Alert.alert(summary.title, summary.lines.join('\n'), [{ text: t('walk.summary.ok') }]);
  };

  /** N21's answer: end now, or carry on recording. */
  const answerConfirmEnd = (end: boolean) => {
    setConfirmEnd(null);
    if (!end || busy) return;
    setBusy(true);
    void (async () => {
      try {
        await finishOuting(Date.now());
        await rereadControl();
      } catch (error) {
        await recordingEventDao.logError('walk end', error);
      } finally {
        setBusy(false);
      }
    })();
  };

  /** WalkNYC's question once automatic recording is off; never over another sheet. */
  const askAutomatic =
    active &&
    controlInput !== null &&
    stampNews.length === 0 &&
    unlocking === null &&
    offerAutomatic(controlInput, offerAnswered);
  const answerAutomatic = (allowed: boolean) => {
    setOfferAnswered(true);
    if (!allowed) {
      automaticOfferDeclined = true;
      return;
    }
    void (async () => {
      try {
        await setAutomaticRecording(true);
        await rereadControl();
      } catch (error) {
        await recordingEventDao.logError('automatic recording offer', error);
      }
    })();
  };

  /** The notice in words, and what tapping it does (D-087 §4). */
  const noticeKind =
    controlInput === null ? null : recorderNotice(controlInput, dismissedNotices);
  const dismiss = (kind: Exclude<RecorderNotice, null>) => () =>
    setDismissedNotices((closed) => new Set([...closed, kind]));
  const act = (action: () => Promise<void>) => () => {
    void (async () => {
      try {
        await action();
        await rereadControl();
      } catch (error) {
        await recordingEventDao.logError('notice action', error);
      }
    })();
  };
  const permissionLines =
    controlInput === null ? null : permissionNoticeLines(controlInput.permission, deviceLanguage());
  const notice: MapNotice | null =
    noticeKind === 'needs-precise'
      ? {
          text: t('notice.needsPrecise'),
          actionLabel: t('notice.needsPrecise.action'),
          // T-343: Android's "change to precise" dialog, or the app's page.
          onAction: act(async () => {
            await locationProvider.requestPreciseLocation();
          }),
          onDismiss: dismiss('needs-precise'),
        }
      : noticeKind === 'needs-location' && permissionLines !== null
      ? {
          text: permissionLines.text,
          actionLabel: permissionLines.action,
          // E5: the same ask as the main button in this state, while in use,
          // through the disclosure (T-311).
          onAction: onAskLocation,
          onDismiss: dismiss('needs-location'),
        }
      : noticeKind === 'needs-always' && permissionLines !== null
        ? {
            text: permissionLines.text,
            actionLabel: permissionLines.action,
            // D-095, option 8C: to the choice itself, through the disclosure,
            // where WalkNYC's opens the app's info page and leaves the user to
            // find Permissions, Location, Allow all the time.
            onAction: onAskAlways,
            onDismiss: dismiss('needs-always'),
          }
        : noticeKind === 'recorder-stopped'
          ? {
              text: t('notice.silent', { duration: formatDuration(silentForMs ?? 0) }),
              actionLabel: t('notice.silent.action'),
              onAction: act(restartRecording),
              // ⚠ No onDismiss: hiding this is how T-174 went unseen for weeks.
            }
          : null;

  /**
   * Re-centre on the user (2026-08-28).
   *
   * ⚠ `getLastKnownPosition`, not a fresh fix. It returns what the system
   * already has and never powers up the GNSS chip (CONTEXT §6.3) — and with
   * Google's own location layer on, something is keeping that cache warm. A
   * button that costs a GPS acquisition every tap is the kind of thing that
   * shows up in T-054 and nowhere else.
   */
  const recentre = () => {
    void (async () => {
      try {
        const fix = await locationProvider.getLastKnownPosition(RECENTRE_MAX_AGE_MS);
        const user = fix === null ? null : { latitude: fix.lat, longitude: fix.lon };
        // T-223: off the islands, or with no position, it brings the islands
        // back rather than doing nothing.
        const target: CameraFit | null =
          user !== null && recentreTarget(user, ARCHIPELAGO_BOUNDS) === 'user'
            ? { coordinates: user, zoom: RECENTRE_ZOOM }
            : frame(HOME_BOUNDS);
        if (target === null) {
          return;
        }
        cameraHeldByFocus.current = true;
        setCamera(target);
        noteCameraCentre(target.coordinates);
      } catch (error) {
        await recordingEventDao.logError('recentre', error);
      }
    })();
  };

  /**
   * ⚠⚠ T-254: the map's props keep their identity between renders.
   *
   * Every camera movement used to set `cameraCentre` as state (so *Centrar*
   * knew when to show), rendering this screen dozens of times a second during a
   * pan; it is a ref now, but other state can still render mid-pan.
   * Built inline, `polylines` was a new array each time, and the native view
   * was sent every lit road, every coordinate, on every one of those renders:
   * the cost grew with the trip, which is why the jank arrived with D-093.
   * Memoised, a pan sends nothing the map does not already have.
   */
  /**
   * The gold pin of the place on show, and at town zoom a faint pin for every
   * place (A6, Q1 c). Memoised for the same reason as the lines below, and
   * rebuilt only when the pins cross their zoom, not on every camera move.
   * `showCallout: false` makes the native side consume the tap: no bubble,
   * and the camera moves only where the card frames it.
   */
  const mapMarkers = useMemo(
    () =>
      pinsShown
        ? [
            ...marker,
            ...placePins(visiblePlacesNow(), focusedPlaceId).map((pin) => ({
              ...pin,
              iconPng: FAINT_PIN_PNG_BASE64,
              showCallout: false,
            })),
          ]
        : marker,
    [marker, pinsShown, focusedPlaceId]
  );

  /** A tap on a faint pin opens its place, as the passport's *Ver no mapa* does. */
  const openPinnedPlace = (markerId: string | undefined) => {
    const placeId = placeIdFromPin(markerId);
    if (placeId === null) return;
    const place = visiblePlacesNow().find((candidate) => candidate.id === placeId);
    if (place === undefined) return;
    setPinFocus({
      place,
      collected: stampSets.current.collected.has(placeId),
      locked: stampSets.current.locked.has(placeId),
    });
  };

  const mapPolylines = useMemo(
    () => [...tracePolylines, ...coursePolylines],
    [tracePolylines, coursePolylines]
  );
  const blueDot = showsMyLocation(controlInput?.permission);
  const mapProperties = useMemo(
    () => ({
      mapType: GoogleMapsMapType.NORMAL,
      // Undefined unless the authored fallback is switched on, so that
      // Google's cartography ships exactly as Google drew it.
      mapStyleOptions:
        darkMap.mapStyleJson === undefined ? undefined : { json: darkMap.mapStyleJson },
      // ⚠ Google's own blue dot, on the project lead's instruction
      // (2026-08-28). This is **data, not chrome**: the design brief's
      // three-control budget is about buttons, and no drawing of ours
      // would be the dot people already recognise, with the heading
      // wedge and the accuracy halo that come with it for free.
      // ⚠ Google's own re-centre button stays off below; ours is a
      // labelled control, because D-015 forbids an icon alone.
      // ⚠ N23 (2026-10-27): only with a location permission. Google's map
      // throws without one, and a user who refused location crashed on
      // every launch before reaching the *grant location* button.
      isMyLocationEnabled: blueDot,
      // T-223: no further out than the archipelago and a margin. The
      // default is 3, half the planet (`mapFence.ts`).
      minZoomPreference: minZoom ?? undefined,
      isTrafficEnabled: false,
      isBuildingEnabled: false,
      selectionEnabled: false,
    }),
    [darkMap.mapStyleJson, minZoom, blueDot]
  );

  // A map that failed to start never reports its tiles: lift the splash from
  // its message instead.
  useEffect(() => {
    if (failure !== null) onShown?.();
  }, [failure, onShown]);

  // T-259: whether the map drew, in the diary at every opening, so a blank
  // map (T-177) is counted over the days of a trip instead of waited for.
  // ⚠ Only time in front counts: Google's map draws only on screen. The first
  // version timed from the screen's mount, and an app put away before its map
  // drew logged "not drawn" and then "drawn 347028 ms" (P30, 2026-10-09).
  // ⚠ And only time uncovered: since the map stays mounted under the passport
  // and Settings (2026-10-18), a map mounted again under the passport on the
  // way back from the trip viewer was timed while hidden, and logged 104 false
  // "not drawn" in two days, each followed by "drawn" as the passport closed.
  const frontSince = useRef(Date.now());
  const drawn = useRef(false);
  const mapDrawn = () => {
    if (!drawn.current) {
      drawn.current = true;
      void recordingEventDao.log('map', `drawn ${Date.now() - frontSince.current} ms after the screen came to the front`); // i18n-exempt: diary line, T-259 probe
    }
    onShown?.();
  };
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const watch = () => {
      if (drawn.current) return;
      frontSince.current = Date.now();
      timer = setTimeout(() => {
        if (!drawn.current) void recordingEventDao.log('map', `not drawn ${MAP_DRAWN_WAIT_MS} ms after the screen came to the front`); // i18n-exempt: diary line, T-259 probe
      }, MAP_DRAWN_WAIT_MS);
    };
    const stop = () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
    };
    // Not `=== 'active'`: a launch may still read 'unknown', and missing the
    // opening that matters (a pre-started process, T-177) is the worse fault.
    if (AppState.currentState !== 'background') watch();
    const subscription = AppState.addEventListener('change', (next) => {
      stop();
      if (next === 'active') watch();
    });
    return () => {
      stop();
      subscription.remove();
    };
  }, [active]);

  if (failure !== null) {
    return (
      <View style={styles.centred}>
        <Text style={styles.failureTitle}>{t('map.couldNotStart')}</Text>
        <Text style={styles.failureDetail}>{failure}</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.centred}>
        <ActivityIndicator size="large" color={colors.action} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <GoogleMaps.View
        style={styles.map}
        onMapLoaded={mapDrawn}
        cameraPosition={camera ?? undefined}
        // The trace under the course: the course is only ever on screen in
        // answer to a direct question, so for those few seconds it wins.
        polylines={mapPolylines}
        markers={mapMarkers}
        // ⚠ No marks on the island view since 2026-10-04 (the lead asked for
        // the dark dots to go); since 31 Oct a faint pin for every place once
        // zoomed in to a town (A6, Q1 c, D-070 amended).
        onMarkerClick={(event) => openPinnedPlace(event.id)}
        onCameraMove={(event) => {
          // A6: the pins cross their zoom; the same value is no re-render.
          setPinsShown((shown) => pinsVisible(event.zoom, shown));
          // Where we are looking, so *Re-centre* knows whether it has a job.
          // ⚠ expo-maps types both halves as optional, so a partial coordinate is
          // dropped rather than coerced — a centre with one axis missing would
          // make the distance test below compare against zero and offer the
          // button in the middle of the Atlantic.
          const { latitude, longitude } = event.coordinates;
          if (latitude !== undefined && longitude !== undefined) {
            noteCameraCentre({ latitude, longitude });
          }
        }}
        // The dark/light choice, and which of the two dark maps it draws —
        // Google's own by default (T-147). `darkMode.ts` holds that decision
        // and the reason it is not obvious.
        // ⚠ Always explicit, never `FOLLOW_SYSTEM`: this preference was set in
        // *this* app, for reading a map outdoors in Madeiran sunlight (D-026),
        // and a phone-wide theme set for something else must not overrule it.
        colorScheme={
          darkMap.dark
            ? GoogleMapsColorScheme.DARK
            : GoogleMapsColorScheme.LIGHT
        }
        properties={mapProperties}
        uiSettings={MAP_UI_SETTINGS}
      />

      {/* ⚠ A scrim under the status bar (T-112, found by looking 2026-08-17).
          Google draws its place and road labels right to the top of the view, so
          "SÃO ROQUE" and "MONTE" collided with the clock and the battery icon —
          two sets of white text over each other, neither readable.

          Faked as stacked bands rather than a real gradient, because a gradient
          needs `expo-linear-gradient` and this app does not carry it: four steps
          over the status bar's own height read as smooth at this size, and a
          single hard-edged block would look like a title bar the app does not
          have. The colour is the map's own chrome colour, so it darkens the dark
          map and lightens the light one — the same inversion as every other
          floating control here. */}
      {/* ⚠ The status bar's own icons have to invert with the map too, and
          forgetting this made the first version of the scrim worse than no
          scrim: `App.tsx` sets `style="light"` because every screen in this app
          is dark, so on the **light** map a white clock was being laid over a
          white scrim. The map is the one screen that is not always dark, so it
          is the one screen that has to say so. Mounted here, below App's, and
          the last one mounted wins. */}
      {active ? <ExpoStatusBar style={styleName === 'dark' ? 'light' : 'dark'} /> : null}

      <View style={styles.statusScrim} pointerEvents="none">
        {SCRIM_BANDS.map((opacity, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              backgroundColor: mapChrome[styleName].surface,
              opacity,
            }}
          />
        ))}
      </View>

      <PrimaryOverlay
        progress={progress}
        passportStamp={passportStamp}
        mapStyle={styleName}
        // No chip naming the nearest place (removed 2026-09-24, D-085): the
        // map stays as quiet as WalkNYC's. A ring is named by tapping it.
        bottomSlot={
          card !== null ? (
            <View
              // A fresh view per place, so a second *Ver no mapa* over an
              // open card measures the new card rather than the old one.
              key={card.placeId}
              ref={cardWrap}
              onLayout={() =>
                cardWrap.current?.measureInWindow((_x, y) => setCardTop(y))
              }
            >
              <MapPlaceCard
                card={card}
                category={cardArt?.category ?? 'landmark'}
                inColour={cardArt?.inColour ?? false}
                onClose={closeCard}
              />
            </View>
          ) : null
        }
        onOpenPassport={onOpenPassport}
        waitingCount={waiting.length}
        waitingShown={!BETA_BUILD}
        onOpenSettings={onOpenSettings}
        isWalking={walkStarted}
        control={controlInput === null ? 'start-walk' : primaryControl(controlInput)}
        notice={notice}
        status={controlInput === null ? null : recordingStatus(controlInput)}
        travelledToday={travelledToday}
        onToggleRecording={toggleRecording}
        showRecentre={showRecentre}
        onRecentre={recentre}
      />

      {!active || unlocking === null ? null : (
        <UnlockSheet
          waiting={[
            ...waiting.filter((stamp) => stamp.placeId === unlocking.first),
            ...waiting.filter((stamp) => stamp.placeId !== unlocking.first),
          ]}
          // T-319: from the new-stamp pop-up, page 1 shows that stamp.
          focusId={unlocking.first}
          onClose={() => setUnlocking(null)}
          // Read the map again: the count goes, and the button's stamp is shown.
          onUnlocked={() => setResumeCount((count) => count + 1)}
        />
      )}

      {confirmEnd === null ? null : (
        <ChoiceDialog
          icon="recording"
          title={t('walk.confirmEnd.title')}
          lead={t('walk.confirmEnd.lead')}
          strong={confirmEnd}
          rest={t('walk.confirmEnd.rest')}
          primary={{ label: t('walk.confirmEnd.yes'), onPress: () => answerConfirmEnd(true) }}
          secondary={{ label: t('walk.confirmEnd.no'), onPress: () => answerConfirmEnd(false) }}
        />
      )}

      {askAutomatic ? (
        <ChoiceDialog
          icon="recording"
          title={t('map.offerAutomatic.title')}
          lead={t('map.offerAutomatic.lead', { app: APP_NAME })}
          strong={t('map.offerAutomatic.strong')}
          rest={t('map.offerAutomatic.rest')}
          primary={{ label: t('map.offerAutomatic.yes'), onPress: () => answerAutomatic(true) }}
          secondary={{ label: t('map.offerAutomatic.no'), onPress: () => answerAutomatic(false) }}
        />
      ) : null}

      {!active || stampNews.length === 0 ? null : (
        <StampNewsCard
          stamp={stampNews[0]}
          onClose={() => {
            const closed = stampNews[0];
            void markStampShown(closed.placeId);
            setStampNews((showing) => showing.slice(1));
            // T-326: the one moment the app may ask for a rating, and only
            // when nothing else is about to rise (another stamp, the offer).
            void maybeAskForReview({
              collected: closed.celebration?.collectedAfter ?? 0,
              locked: closed.locked,
              offeredUnlock: closed.freeLeft !== null,
              moreWaiting:
                stampNews.length > 1 ||
                (controlInput !== null && offerAutomatic(controlInput, offerAnswered)),
              beta: BETA_BUILD,
            });
          }}
          onOpenPassport={() => {
            // Every pending one is in the passport the user is about to open.
            for (const stamp of stampNews) {
              void markStampShown(stamp.placeId);
            }
            setStampNews([]);
            onOpenPassport();
          }}
          // E3 (D-097): a locked stamp's offer opens the unlock sheet here.
          onUnlock={
            BETA_BUILD
              ? undefined
              : () => {
                  const first = stampNews[0].placeId;
                  for (const stamp of stampNews) {
                    void markStampShown(stamp.placeId);
                  }
                  setStampNews([]);
                  setUnlocking({ first });
                }
          }
        />
      )}
    </View>
  );
}

/**
 * The silence the notice reports, to the minute it is worded in
 * (`formatDuration`). Kept in milliseconds it changed on every 10 s poll and
 * redrew the whole map each time for a sentence that had not changed.
 */
function toMinute(ms: number | null): number | null {
  return ms === null ? null : Math.floor(ms / 60_000) * 60_000;
}

/**
 * How stale a cached fix may be and still be worth re-centring on (2026-08-28).
 *
 * Two minutes: long enough that the answer is almost always already there, short
 * enough that the map does not jump to where the user was before they walked
 * away from it. A miss simply leaves the camera alone.
 */
const RECENTRE_MAX_AGE_MS = 2 * 60 * 1000;

/** How long the map may take to draw before the diary calls it blank (T-259): 4 to 5 s is normal on the P30. */
const MAP_DRAWN_WAIT_MS = 20_000;

/** Street level — close enough to see which path you are standing on. */
const RECENTRE_ZOOM = 16;

/**
 * The box around drawn trace points, reusing the trace's own rule, or null for
 * no points: a new visitor's first map, recording but with nothing lit yet.
 */
function traceBoundsOf(points: [number, number][]): Bounds | null {
  return traceBounds({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: points },
      },
    ],
  });
}

/**
 * The scrim's opacity per band, densest against the top edge.
 *
 * Four bands, easing out: enough that the system clock sits on a settled ground,
 * little enough that the map still plainly continues underneath. The last band is
 * nearly clear so the scrim has no visible bottom edge.
 */
const SCRIM_BANDS = [0.55, 0.34, 0.16, 0.05];

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  statusScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    // A little past the status bar, so the fade finishes below the clock rather
    // than at it. 24 is Android's own default where the platform reports none.
    height: (StatusBar.currentHeight ?? 24) * 1.6,
  },
  map: { flex: 1 },
  centred: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  failureTitle: {
    color: colors.text,
    fontSize: fontSize.title,
    fontWeight: '700',
  },
  failureDetail: {
    color: colors.textMuted,
    fontSize: fontSize.small,
    textAlign: 'center',
  },
});
