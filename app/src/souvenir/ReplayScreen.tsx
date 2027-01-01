/**
 * Watching your trip back, on the real map (T-105e, D-076, OD-12).
 *
 * ⚠⚠ **REBUILT 2026-08-18, ON THE PROJECT LEAD'S INSTRUCTION.** The first
 * version drew the trace as white lines on a black rectangle. They looked at it
 * and said: *"Some lines on a black screen? It is supposed to have a map behind
 * it to know where you've been. It should be a video of the already existing
 * map, as if someone was screen-recording while you were walking, but adding
 * some motion."*
 *
 * So the replay **is** the map screen, played back: Google's own cartography,
 * the camera following the walk, the trace growing behind it, a stamp landing
 * where each one was earned. Nothing here draws a basemap of its own, because
 * the whole point is that the basemap is the part that says *where*.
 *
 * `composition.ts` plans the film, `frame.ts` says what is on screen at time
 * *t*, `playback.ts` says what *t* is, and `replayMap.ts` turns a frame into
 * lines and the whole film into one camera path.
 *
 * ⚠ **THE APP DOES NOT MOVE THE CAMERA. THE MAP PLAYS ITS PATH.** On play the
 * map is handed the whole path and the moment to start from
 * (`playCameraPath`, in the expo-maps patch), and moves the camera on its own
 * frame clock; on pause it is told to stop (T-279). Six eased moves sent one
 * by one pulsed and lost the pen out of frame on the lead's phone, and
 * moving the camera from JavaScript every frame stuttered (2026-08-18).
 *
 * ⚠ The trace updates `FRAME_MS` apart, and only the line still growing is
 * sent to the map.
 *
 * ⚠ **The whole screen is one tap.** Tapping plays or pauses. There is no
 * scrubber, only the way back and *Fazer o vídeo*, in the trip viewer's own
 * round button and pill: they were bare words, which the map's roads and names
 * ran through (28 Dec 2026). The pill fills once the film has stopped, when it
 * is the next thing to do. The map's own gestures are off, because for these
 * ten seconds the film owns the camera.
 */

import { GoogleMaps } from 'expo-maps';
import { GoogleMapsColorScheme, GoogleMapsMapType } from 'expo-maps/build/google/GoogleMaps.types';
import Svg, { Path } from 'react-native-svg';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PixelRatio,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { deviceLanguage, n, t } from '../i18n';
import { darkMapPropsFor } from '../map/darkMode';
import type { MapStyleName } from '../map/mapStyle';
import { supportsNativeDarkMap } from '../map/mapsRenderer';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import * as tripDao from '../storage/dao/tripDao';
import type { Composition } from './composition';
import { frameAt } from './frame';
import {
  STOPPED,
  isFinished,
  isPlaying,
  pause,
  play,
  positionMs,
  restart,
  type Playback,
} from './playback';
import { cameraPath, replayMapFrame } from './replayMap';
import { formatDateRange } from './shareCard';
import { getSouvenirComposition } from './souvenirPlan';
import { refusalKey } from './refusalText';
import { colors, fontSize, mapChrome, MIN_TAP_TARGET, spacing } from '../ui/theme';

/**
 * Where the closing card sits, and how much of the map it covers.
 *
 * The card's foot is `HERO_BOTTOM` above the screen's; the number (48 sp) and
 * the caption (17 sp) stack about 80 points above that. The map frames the trip
 * into what is left, and the finale rests the trip on the card (T-253).
 */
const HERO_BOTTOM = spacing.xl * 2;
const HERO_CLEARANCE = spacing.xl * 5;

/**
 * How long the film waits for the map to report its tiles drawn (T-253).
 *
 * ⚠ A safety net, not a tuning. Google calls `onMapLoaded` once every tile in
 * view has been fetched, which with no signal may be never; the film must
 * still play then, over whatever the map has cached.
 */
const MAP_READY_FALLBACK_MS = 3_000;

/**
 * How often the film redraws its lines, ms: thirty times a second (T-279).
 * ⚠ It was ten (17 Oct 2026), when every update handed the map every line of
 * the trip and sixty a second lagged on the lead's 534 lines. Since T-278 only
 * the line still growing is sent, and at ten a second the lead saw it grow in
 * steps.
 */
const FRAME_MS = 33;

/**
 * ⚠ Every gesture off, not just the chrome. For these ten seconds the film owns
 * the camera, and a stray thumb dragging the map mid-replay would leave the
 * walk drawing itself somewhere off screen. A constant, like `properties`
 * below memoised: written inline, both were new objects on each of the ten
 * renders a second, and the map was handed its settings again each time (T-278).
 */
const MAP_UI_SETTINGS = {
  compassEnabled: false,
  myLocationButtonEnabled: false,
  zoomControlsEnabled: false,
  scaleBarEnabled: false,
  togglePitchEnabled: false,
  mapToolbarEnabled: false,
  scrollGesturesEnabled: false,
  zoomGesturesEnabled: false,
  rotationGesturesEnabled: false,
  tiltGesturesEnabled: false,
};

export default function ReplayScreen({
  tripId,
  range,
  onClose,
  onMakeVideo,
  onIdle,
}: {
  /** The trip to play (T-275); the trip on show when absent. */
  tripId?: number;
  /** One day of it, from the trip viewer's "this day"; the whole trip when absent. */
  range?: { fromTs: number; toTs: number };
  onClose: () => void;
  /** T-329: open the video you keep. Absent where it cannot be made (not Android). */
  onMakeVideo?: () => void;
  /**
   * T-329: the film has played and stopped (finished or paused). The video is
   * made ready then, not while the film plays: its frame loop runs here, in
   * JavaScript, and would stutter.
   */
  onIdle?: () => void;
}) {
  const [composition, setComposition] = useState<Composition | null>(null);
  const [caption, setCaption] = useState('');
  /**
   * Always the light map (the lead, 2026-10-11). It was always dark from
   * T-253 (2026-10-07), after WalkNYC's Replay; the lead found the switch to
   * dark jarring, and the app has given up on a dark mode elsewhere. Not the
   * everyday map's setting, which the lead also accepted, for now.
   */
  const styleName: MapStyleName = 'light';
  const [clock, setClock] = useState<Playback>(STOPPED);
  /**
   * The wall clock, re-read once per animation frame while playing.
   *
   * ⚠ State, not a ref: the frame on screen is a function of `now`, so it has
   * to be something React re-renders on.
   */
  const [now, setNow] = useState(() => Date.now());

  const { width, height } = useWindowDimensions();
  const darkMap = darkMapPropsFor(styleName, supportsNativeDarkMap);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        // T-204: the film of a trip that has ended is the one worth watching.
        const trip =
          tripId === undefined ? await tripDao.getTripOnShow() : await tripDao.getTrip(tripId);
        // The same trip's film: the plan's own default can be a different one
        // while a trip is open and an ended one is on show.
        const plan = await getSouvenirComposition({ tripId: trip?.id, range });

        if (cancelled) {
          return;
        }

        setComposition(plan);
        if (range !== undefined) {
          setCaption(formatDateRange(range.fromTs, range.fromTs, deviceLanguage()));
        } else if (trip !== null) {
          setCaption(formatDateRange(trip.started_ts, trip.ended_ts ?? Date.now(), deviceLanguage()));
        }
      } catch (error) {
        await recordingEventDao.logError('replay', error);
        if (!cancelled) {
          setComposition({ renderable: false, reason: 'the trip could not be read' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // The range arrives as a fresh object from the viewer; its numbers are what count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, range?.fromTs, range?.toTs]);

  const durationMs =
    composition !== null && composition.renderable ? composition.durationMs : 0;

  /**
   * Whether the map has drawn its first picture (T-253).
   *
   * Until then a cover hides it, and the film's clock has not started: the
   * opening seconds of the film are the establish shot, and spending them on a
   * blank map is how the third review saw nothing at all.
   */
  const [mapReady, setMapReady] = useState(false);

  const renderable = composition !== null && composition.renderable;

  useEffect(() => {
    if (!renderable || mapReady) {
      return;
    }
    const fallback = setTimeout(() => setMapReady(true), MAP_READY_FALLBACK_MS);
    return () => clearTimeout(fallback);
  }, [renderable, mapReady]);

  // Autoplay, once the map is showing. The user pressed *Watch*; making them
  // press play as well is a step that exists only because it was easier to build.
  useEffect(() => {
    if (renderable && mapReady) {
      setClock(restart(Date.now()));
    }
  }, [renderable, mapReady]);

  const playing = isPlaying(clock);

  const hasPlayed = useRef(false);
  useEffect(() => {
    if (playing) hasPlayed.current = true;
    else if (hasPlayed.current) onIdle?.();
  }, [playing, onIdle]);

  // A frame loop while playing, and nothing at all while paused or finished — a
  // replay left on screen must not hold the CPU awake over a still picture.
  useEffect(() => {
    if (!playing) {
      return;
    }
    let raf = 0;
    let shown = 0;
    // ⚠ At most `FRAME_MS` apart, not every animation frame: each update
    // rebuilds the frame in JavaScript, and the camera is the map's own.
    const tick = () => {
      const at = Date.now();
      if (at - shown >= FRAME_MS) {
        shown = at;
        setNow(at);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Stop the loop the moment the film ends. No guard flag: pausing makes
  // `playing` false, which is what this and the loop above both key on.
  useEffect(() => {
    if (playing && durationMs > 0 && isFinished(clock, now, durationMs)) {
      setClock((state) => pause(state, Date.now(), durationMs));
    }
  }, [playing, clock, now, durationMs]);

  const frame = useMemo(() => {
    if (composition === null || !composition.renderable) {
      return null;
    }
    return frameAt(composition, positionMs(clock, now, durationMs));
  }, [composition, clock, now, durationMs]);

  const viewport = useMemo(
    () => ({
      width,
      height,
      // The finale's number sits over the bottom of the map, so the walk is
      // framed into what is left — the same reasoning as the map screen's own
      // padding for its controls.
      padding: {
        top: spacing.xl * 2,
        bottom: HERO_CLEARANCE,
        left: spacing.lg,
        right: spacing.lg,
      },
    }),
    [width, height]
  );

  const lines = useMemo(
    () => (frame === null ? [] : replayMapFrame(frame, { style: styleName, pixelRatio: PixelRatio.get() })),
    [frame, styleName]
  );

  const mapRef = useRef<GoogleMaps.MapView>(null);

  const mapProperties = useMemo(
    () => ({
      mapType: GoogleMapsMapType.NORMAL,
      mapStyleOptions:
        darkMap.mapStyleJson === undefined ? undefined : { json: darkMap.mapStyleJson },
      isMyLocationEnabled: false,
      isTrafficEnabled: false,
      isBuildingEnabled: false,
      selectionEnabled: false,
    }),
    [darkMap.mapStyleJson]
  );

  /**
   * The film's lines go to the map by id, and only those that changed
   * (`replayMap.STROKES_PER_LINE`). Passed as `polylines`, every line was
   * resent ten times a second and the whole-trip film ran at 28 fps (T-278).
   * A line that is no longer in the frame (the film started over) is removed.
   */
  const sentVersions = useRef(new Map<string, string>());
  useEffect(() => {
    const map = mapRef.current;
    if (map === null) {
      return;
    }
    const sent = sentVersions.current;
    const changed = lines.filter(({ id, version }) => sent.get(id) !== version);
    const shown = new Set(lines.map(({ id }) => id));
    const gone = [...sent.keys()].filter((id) => !shown.has(id));
    for (const { id, version } of changed) sent.set(id, version);
    for (const id of gone) sent.delete(id);
    if (changed.length > 0) void map.setLines(changed.map((line) => line.polyline()));
    if (gone.length > 0) void map.removeLines(gone);
  }, [lines]);

  /** The film's camera, the whole of it, as the map will play it. */
  const path = useMemo(
    () => (composition !== null && composition.renderable ? cameraPath(composition, viewport) : []),
    [composition, viewport]
  );
  const nativePath = useMemo(
    () =>
      path.map(({ atMs, camera }) => ({
        atMs,
        latitude: camera.coordinates.latitude,
        longitude: camera.coordinates.longitude,
        zoom: camera.zoom,
      })),
    [path]
  );

  /**
   * The map's first camera, given as a prop so the map is born on the trip:
   * born with none, it showed 0°, 0° for seconds (third review, T-253).
   *
   * ⚠ Memoised, and that is load-bearing: the native view rebuilds its camera
   * only when this value changes, so a stable value is set once and then
   * leaves the path in charge.
   */
  const initialCamera = useMemo(() => path[0]?.camera, [path]);

  // Play the camera from where the film is, or stop it where it stands. The
  // clock changes on every play, pause and restart, and only then.
  useEffect(() => {
    const map = mapRef.current;
    if (map === null || nativePath.length === 0) {
      return;
    }
    if (isPlaying(clock)) {
      void map.playCameraPath(nativePath, positionMs(clock, Date.now(), durationMs));
    } else {
      void map.stopCameraPath();
    }
  }, [clock, nativePath, durationMs]);

  /** The film ran to its end: the video is the next thing to do. */
  const stopped = durationMs > 0 && isFinished(clock, now, durationMs);

  const toggle = () => {
    const at = Date.now();
    setNow(at);
    if (isFinished(clock, at, durationMs)) {
      setClock(restart(at));
      return;
    }
    setClock(playing ? pause(clock, at, durationMs) : play(clock, at, durationMs));
  };

  if (composition === null) {
    return (
      <View style={[styles.root, styles.centre]}>
        <ActivityIndicator size="large" color={colors.action} />
      </View>
    );
  }

  if (!composition.renderable || frame === null) {
    // ⚠ Honest. `composition.reason` is written for the recorder's diary;
    // the person reads the share's sentence for the same refusal (T-275), so
    // a trip hidden for privacy does not claim nothing was recorded.
    const refusal = composition.renderable ? undefined : composition.refusal;
    return (
      <View style={[styles.root, styles.centre]}>
        <Text style={styles.empty}>
          {refusal === undefined || refusal === 'nothing'
            ? t('replay.nothingToWatch')
            : t(refusalKey(refusal, range !== undefined))}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('replay.close')}
          accessibilityHint={t('replay.a11y.close')}
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Text style={styles.closeText}>{t('replay.close')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <GoogleMaps.View
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        // The opening shot only. Every move after it goes through
        // `setCameraPosition`, so the map can animate itself.
        cameraPosition={initialCamera}
        onMapLoaded={() => setMapReady(true)}
        colorScheme={
          darkMap.dark ? GoogleMapsColorScheme.DARK : GoogleMapsColorScheme.LIGHT
        }
        properties={mapProperties}
        uiSettings={MAP_UI_SETTINGS}
      />

      {/* Hides the map until its first picture is drawn: plain background, never
          a half-loaded map or an empty grid. */}
      {mapReady ? null : (
        <View style={[StyleSheet.absoluteFill, styles.root, styles.centre]} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.action} />
        </View>
      )}

      {/* The closing card, over the map rather than instead of it — the last
          frame is the one people screenshot, and it should still show where
          they were. Fades in with the finale rather than appearing. */}
      {frame.hero === null ? null : (
        <View
          style={[styles.hero, { opacity: Math.min(1, frame.sceneProgress * 4) }]}
          pointerEvents="none"
        >
          {/* T-217: a day with no stamp ends on its dates, not on "0 / 80".
              The film is offered without a stamp now, and a zero as the last
              frame of somebody's walk reads as a verdict on it. */}
          {frame.hero.collected === 0 ? null : (
            <Text style={styles.heroNumber}>
              {frame.hero.collected}
              <Text style={styles.heroTotal}>
                {frame.hero.total === null
                  ? ` ${n('video.card.stamps', frame.hero.collected)}`
                  : ` / ${frame.hero.total}`}
              </Text>
            </Text>
          )}
          {caption === '' ? null : <Text style={styles.heroCaption}>{caption}</Text>}
        </View>
      )}

      {/* Over the whole map, so the film is one tap. It sits above the map view
          and therefore also swallows the gestures the map already refuses. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          stopped
            ? t('replay.a11y.watchAgain')
            : playing
              ? t('replay.a11y.pause')
              : t('replay.a11y.play')
        }
        onPress={toggle}
        style={StyleSheet.absoluteFill}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('replay.close')}
        accessibilityHint={t('replay.a11y.close')}
        onPress={onClose}
        hitSlop={(MIN_TAP_TARGET - ROUND) / 2}
        style={({ pressed }) => [styles.round, pressed && styles.pressed]}
      >
        <Svg width={22} height={22} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Path d="M20 12H5M11 5l-7 7 7 7" stroke={mapChrome.light.content} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Pressable>

      {/* T-329: the video you keep is made from here, seen before it is saved. */}
      {onMakeVideo === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={onMakeVideo}
          hitSlop={(MIN_TAP_TARGET - ROUND) / 2}
          style={({ pressed }) => [styles.makeVideo, stopped && styles.makeVideoNext, pressed && styles.pressed]}
        >
          <Text style={[styles.makeVideoText, stopped && styles.makeVideoNextText]}>{t('video.make')}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** The trip viewer's round button; the target is grown to 60 dp with `hitSlop` (D-015). */
const ROUND = 40;

const styles = StyleSheet.create({
  // The light map's ground, so nothing dark flashes before it draws.
  root: { flex: 1, backgroundColor: colors.background },
  centre: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  empty: { color: colors.textMuted, fontSize: fontSize.body, textAlign: 'center' },
  pressed: { opacity: 0.75 },
  hero: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: HERO_BOTTOM,
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  heroNumber: {
    // Dark on the light map (2026-10-11). White with a dark shadow, kept from
    // the dark map, left "/ 80" faint over the pale sea on the P30.
    color: colors.text,
    fontSize: fontSize.hero,
    fontWeight: '700',
    // The map underneath can be any colour at all, so the number carries its
    // own separation rather than trusting the ground — the same problem the
    // status-bar scrim solves on the map screen.
    textShadowColor: 'rgba(255, 255, 255, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  heroTotal: { color: colors.textMuted, fontSize: fontSize.title, fontWeight: '700' },
  heroCaption: {
    color: colors.text,
    fontSize: fontSize.body,
    // A trip across two years wraps to two lines, which sat on the left edge (T-399).
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  close: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.sm,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  // Where the trip viewer has its own, so nothing moves as the film opens.
  round: {
    position: 'absolute',
    top: spacing.xl + spacing.sm,
    left: spacing.md,
    width: ROUND,
    height: ROUND,
    borderRadius: ROUND / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: mapChrome.light.surface,
    elevation: mapChrome.light.elevation,
  },
  makeVideo: {
    position: 'absolute',
    top: spacing.xl + spacing.sm,
    right: spacing.md,
    minHeight: ROUND,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: ROUND / 2,
    backgroundColor: mapChrome.light.surface,
    elevation: mapChrome.light.elevation,
  },
  makeVideoNext: { backgroundColor: colors.action },
  makeVideoText: { color: mapChrome.light.link, fontSize: fontSize.small, fontWeight: '700' },
  makeVideoNextText: { color: colors.actionText },
  closeText: {
    color: colors.tint,
    fontSize: fontSize.body,
    fontWeight: '600',
    textShadowColor: 'rgba(255, 255, 255, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});
