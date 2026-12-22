import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, LogBox, Pressable, StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import type { Place } from './src/content/contentPack';
// ⚠ The platform's own map (D-057). `src/map/MapLibreScreen.tsx` is the same
// screen on our offline tile pack, kept deliberately — swapping this import
// back is the whole of the way back.
import MapScreen, { type FocusPlace } from './src/map/NativeMapScreen';
import OnboardingFlow, {
  pendingPermissionPrompt,
} from './src/onboarding/OnboardingFlow';
import { needsAndroidDisclosure, type OnboardingScreen } from './src/onboarding/OnboardingView';
import { syncRecordingWithPreferences } from './src/recording/tripRecording';
import { onReturnToFront } from './src/navigation/onReturnToFront';
import { checkTripEnd } from './src/progress/tripEndDetection';
import * as appStateDao from './src/storage/dao/appStateDao';
import { runHealthCheck } from './src/recording/healthCheck';
import { startBillingSync } from './src/entitlement/billingSync';
import * as recordingEventDao from './src/storage/dao/recordingEventDao';
import DebugScreen from './src/ui/DebugScreen';
import PassportScreen from './src/ui/PassportScreen';
import ReplayScreen from './src/souvenir/ReplayScreen';
import { BrumaVideoView } from './src/souvenir/videoExport';
import VideoScreen from './src/souvenir/VideoScreen';
import { readyVideo } from './src/souvenir/videoSource';
import { deviceLanguage } from './src/i18n';
import TripViewerScreen from './src/souvenir/TripViewerScreen';
import AnimatedSplash from './src/ui/AnimatedSplash';
import SettingsScreen from './src/ui/SettingsScreen';
import TotalsAsk from './src/ui/TotalsAsk';
import { loadLanguageChoice } from './src/i18n/languageChoice';
import { dismissUpdateNotice, writeUpdateNotice } from './src/notify/updateNoticeFile';
import {
  backTarget,
  keepsMapMounted,
  keepsPassportMounted,
  PASSPORT_PREPARE_DELAY_MS,
  type AppScreen,
} from './src/navigation/backNavigation';
import { useBackHandler } from './src/ui/useBackHandler';
import { colors, fontSize, MIN_TAP_TARGET, radius, spacing } from './src/ui/theme';

/**
 * ⚠ ONE SUPPRESSED WARNING, AND WHY IT IS NOT A SHRUG
 * ---------------------------------------------------
 * MapLibre asks for a glyph range the tile pack does not carry (**T-063b**),
 * twice per cold start, and logs it as an *error*. No visible label is broken
 * by it. In a development build React Native turns that into a LogBox toast
 * across the bottom of the screen — **directly on top of the passport button**
 * — and a tap meant for the passport opens a full-screen red error page
 * instead. That is what the project lead has been looking at every time they
 * opened this app.
 *
 * So it is silenced **by its exact text**, which means:
 *   - a *different* glyph failure still shows, because the message differs;
 *   - T-063b is not closed by this and the log is still in `adb logcat`, which
 *     is where the note in TASKS.md says to look for it;
 *   - nothing else is hidden. This is not `LogBox.ignoreAllLogs()`, and it
 *     must never become that — the next real error has to be visible.
 *
 * Development only: LogBox does not exist in a release build.
 */
LogBox.ignoreLogs([/Failed to load glyph range/]);

/**
 * Three screens: the primary map (T-075), the passport (T-074), and the Phase
 * 1 debug view (T-050 — the instrument panel, not part of the product; the
 * design brief §5 puts it behind settings eventually).
 *
 * Navigation is a state variable rather than a router. Two destinations and a
 * hidden third do not need one, and every dependency has to earn its place
 * (CONTEXT §6.4).
 */
// Android's still splash stays up until the animated one replaces it (T-257).
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * The app, with the animated splash over it until the first screen is up. The
 * screens mount underneath at once, so the map is drawing while the splash
 * plays rather than after it, and the splash is the only loading screen.
 */
export default function App() {
  const [appShown, setAppShown] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const onShown = useCallback(() => setAppShown(true), []);
  const onSplashDone = useCallback(() => setSplashDone(true), []);
  return (
    // Measured before the first frame, so nothing moves once it is drawn (T-376).
    <SafeAreaProvider initialMetrics={initialWindowMetrics} style={styles.root}>
      <AppScreens onShown={onShown} />
      {splashDone ? null : <AnimatedSplash appShown={appShown} onDone={onSplashDone} />}
    </SafeAreaProvider>
  );
}

/** `onShown`: the first screen is on screen, so the splash may go (T-257). */
function AppScreens({ onShown }: { onShown: () => void }) {
  const [screen, setScreen] = useState<AppScreen>('map');
  /** The passport, once prepared or opened, stays mounted underneath (`keepsPassportMounted`). */
  const [passportPrepared, setPassportPrepared] = useState(false);
  useEffect(() => {
    if (screen === 'passport') setPassportPrepared(true);
  }, [screen]);

  // T-211: Back walks the screens instead of leaving the app. Screens with
  // something open inside them (a card, the licences) register their own,
  // newer handler, which runs first.
  const back = backTarget(screen);
  useBackHandler(back !== null, () => {
    if (back !== null) setScreen(back);
  });
  /** null until checked; false once onboarding is behind us. */
  const [onboarding, setOnboarding] = useState<boolean | null>(null);
  // T-320, D-113: the tutorial, on a fresh install only; since T-345 it comes
  // right after the welcome card, inside the first run.
  const [tour, setTour] = useState(false);
  /** The Always upgrade or downgrade prompt, when one is due (T-043, T-044). */
  const [prompt, setPrompt] = useState<OnboardingScreen | null>(null);
  /**
   * A place the passport asked the map to show (T-115, D-052 revised).
   *
   * Held here rather than in either screen because it is a *handover*: the
   * passport is hidden by the time the map acts on it. The map clears it
   * once consumed, so returning to the map later does not fly the camera at a
   * place the user has forgotten about.
   */
  const [focusPlace, setFocusPlace] = useState<FocusPlace | null>(null);
  /** The trip the viewer shows: one from the passport's list, or null for the trip on show (T-261). */
  const [viewedTripId, setViewedTripId] = useState<number | null>(null);
  /** The timelapse's day, when the viewer asked for one (17 Oct 2026); the whole trip when null. */
  const [replayRange, setReplayRange] = useState<{ fromTs: number; toTs: number } | null>(null);
  /** The viewer's day when a film was opened from it, for closing the film to come back to (T-375). */
  const [viewerDay, setViewerDay] = useState<number | undefined>(undefined);
  // Stable, so the kept passport does not draw its page again each time the
  // screen changes (`PassportView` is memoised).
  const watchTrip = useCallback(() => {
    setViewedTripId(null);
    setViewerDay(undefined);
    setScreen('replay');
  }, []);
  const openTrip = useCallback((tripId: number) => {
    setViewedTripId(tripId);
    setViewerDay(undefined);
    setScreen('replay');
  }, []);
  const closePassport = useCallback(() => setScreen('map'), []);
  // T-329: the video for the trip (or day) on show, made while the person looks at the stopped film.
  const prepareVideoAhead = useCallback(() => {
    void readyVideo(viewedTripId ?? undefined, deviceLanguage(), replayRange ?? undefined).catch(() => undefined);
  }, [viewedTripId, replayRange]);
  const showOnMap = useCallback((place: Place, collected: boolean, locked?: boolean) => {
    setFocusPlace({ place, collected, locked });
    setScreen('map');
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        // T-202: the chosen language before the first screen, which waits on
        // this effect (onboarding is null until it finishes) and so never
        // renders in the wrong language first.
        await loadLanguageChoice();
        // T-210: the note the native update receiver reads, and its message
        // cleared now that the app is open. Neither throws.
        void writeUpdateNotice();
        void dismissUpdateNotice();
        const done = await appStateDao.getFlag(
          appStateDao.AppStateKey.OnboardingCompleted
        );
        if (!done) {
          setTour(!(await appStateDao.getFlag(appStateDao.AppStateKey.TourSeen)));
        }
        setOnboarding(!done);
        if (done) {
          // Only once onboarding is behind them. Two asks in one launch is
          // how both get refused.
          setPrompt(await pendingPermissionPrompt());
        }
      } catch {
        // Never trap the user behind a failed check.
        setOnboarding(false);
      }
    })();
  }, []);

  useEffect(() => {
    // Recorded so that "the user opened the app" can be told apart from "the OS
    // woke us to deliver a batch" when reading the diary later. Opening the app
    // is the rare event here, not the common one.
    void recordingEventDao.log('app_launch');

    // The day-1 check (T-049, D-011). A no-op before the window and once per
    // install after it, so running it on every launch is the simplest correct
    // trigger — and the launch itself is evidence the user is still around to
    // act on what it says.
    void runHealthCheck();

    // A trip can end while the app is closed — a fallback signal, or a
    // departure-point crossing the OS never delivered. Checking on launch
    // means it is finalised the next time anybody looks (T-099).
    void checkTripEnd();

    // Start recording if the user has allowed it and has not already been
    // started (T-146), and re-register the regions if they have — ⚠ Android
    // forgets every geofence when the phone reboots and says nothing, which
    // would otherwise stop a holiday's collecting silently (T-145).
    // ⚠ T-173: the visibility is passed, not assumed. Android refuses a
    // foreground service started from the background, and this effect also runs
    // when the OS has woken us with nothing on screen — on the P30 that failure
    // left the recorder stopped. `AppState` is the only thing that actually
    // knows, so it is what gets asked.
    void syncRecordingWithPreferences(
      AppState.currentState === 'active' ? 'active' : 'background'
    );
  }, []);

  // Google Play's answer on what this account owns, at launch and on every
  // return to the front (T-156c). Nothing in a beta build or for a pack that
  // sells nothing; offline it changes nothing and tries again on resume.
  useEffect(() => startBillingSync(), []);

  // ⚠ T-212: AND AGAIN EVERY TIME THE APP COMES TO THE FRONT. The comment above
  // promised that a deferred start is "retried on the next resume"; nothing
  // did it. Found on the P30 2026-09-24: an update had started the process in
  // the background, so at mount `AppState` said background, the start was
  // deferred, and the recorder's foreground service never came back, through
  // two relaunches, until the Settings switch was flipped. Re-asserting on
  // each resume re-applies the options, which restarts location updates for a
  // moment; a recorder that stays off is the loss that cannot be recovered.
  // ⚠ T-273: a return, not every "active". Android reports one as the app
  // starts, and acting on it started the recorder a second time at each
  // launch, re-registering every geofence and setting off a second burst of
  // crossings. A process started in the background and then opened still
  // counts (`returnToFront.ts`).
  useEffect(
    () =>
      onReturnToFront(() => {
        void syncRecordingWithPreferences('active');
        void dismissUpdateNotice();
      }),
    []
  );

  // The passport, prepared behind the map once the main screens are up, so its
  // first opening is instant too. On a timer from here rather than from the
  // map's "drawn", which does not always come (the diary's "not drawn" lines).
  const mainScreens = onboarding === false && prompt === null;
  useEffect(() => {
    if (!mainScreens) return undefined;
    const timer = setTimeout(() => setPassportPrepared(true), PASSPORT_PREPARE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [mainScreens]);

  // Onboarding and the permission prompts are on screen as soon as they
  // render; the map says so itself, once its tiles are drawn.
  const showingOnboarding = onboarding === true || prompt !== null;
  useEffect(() => {
    if (showingOnboarding) onShown();
  }, [showingOnboarding, onShown]);

  if (onboarding === null) {
    // One frame at most, while the flag is read.
    return <View style={styles.root} />;
  }

  if (onboarding) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <OnboardingFlow
          tour={tour}
          onTourSeen={() => {
            // Seen or skipped, it is not shown again on its own; Settings has it.
            void appStateDao.setFlag(appStateDao.AppStateKey.TourSeen, true).catch(() => undefined);
          }}
          onFinished={() => setOnboarding(false)}
        />
      </View>
    );
  }

  if (prompt !== null) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <OnboardingFlow
          initialScreen={prompt}
          onFinished={() => setPrompt(null)}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {/* The map and the passport are hidden, not unmounted, under the
          screens that keep them (`keepsMapMounted`, `keepsPassportMounted`),
          so coming back is instant. `display: none` stops Google's view
          drawing while it is covered. */}
      {keepsMapMounted(screen) ? (
        <View style={screen === 'map' ? styles.root : styles.hidden}>
          <MapScreen
            active={screen === 'map'}
            focusPlace={focusPlace}
            onFocusHandled={() => setFocusPlace(null)}
            onShown={onShown}
            onOpenPassport={() => setScreen('passport')}
            onOpenSettings={() => setScreen('settings')}
            // D-095: the notice's tap. The same screens the day-2 offer uses,
            // disclosure first on Android (T-121); the map is mounted again
            // when they finish and reads the new permission.
            onAskAlways={() =>
              setPrompt(needsAndroidDisclosure() ? 'android-disclosure' : 'always-upgrade')
            }
            // T-311: the location disclosure, then Android's dialog.
            onAskLocation={() => setPrompt('location')}
          />
        </View>
      ) : null}
      {keepsPassportMounted(screen, passportPrepared) ? (
        <View style={screen === 'passport' ? styles.root : styles.hidden}>
          <PassportScreen
            active={screen === 'passport'}
            onWatch={watchTrip}
            onOpenTrip={openTrip}
            onClose={closePassport}
            onShowOnMap={showOnMap}
          />
        </View>
      ) : null}
      {screen === 'replay' ? (
        // Back to the passport, not to the map: the trip viewer was reached
        // from the passport and that is where the user was looking.
        <TripViewerScreen
          tripId={viewedTripId ?? undefined}
          leftOn={viewerDay}
          onClose={() => setScreen('passport')}
          onReplay={(tripId, dayTs, range) => {
            setViewedTripId(tripId);
            setViewerDay(dayTs);
            setReplayRange(range ?? null);
            setScreen('timelapse');
          }}
        />
      ) : screen === 'timelapse' ? (
        // WalkNYC's Replay: the whole trip as a timelapse, back to the viewer.
        <ReplayScreen
          tripId={viewedTripId ?? undefined}
          range={replayRange ?? undefined}
          onClose={() => setScreen('replay')}
          // T-329: the whole trip or the day on show, where the video can be made;
          // made ready once the film stops, so the screen opens on it.
          onMakeVideo={BrumaVideoView !== null ? () => setScreen('video') : undefined}
          onIdle={BrumaVideoView !== null ? prepareVideoAhead : undefined}
        />
      ) : screen === 'video' ? (
        <VideoScreen tripId={viewedTripId ?? undefined} range={replayRange ?? undefined} onClose={() => setScreen('timelapse')} />
      ) : screen === 'settings' ? (
        <SettingsScreen
          onClose={() => setScreen('map')}
          // ⚠ T-189: development builds only. The review found this screen,
          // headed "Phase 1 debug view. Not the product.", reachable from
          // Settings in the release build on the P30. `releaseSurface.test.ts`
          // fails if a debug route loses its guard.
          onOpenDebug={__DEV__ ? () => setScreen('debug') : undefined}
        />
      ) : __DEV__ && screen === 'debug' ? <DebugScreen /> : null}
      {/* D-116: once per ended trip, the totals question over the map. */}
      <TotalsAsk active={screen === 'map'} />
      {/* ⚠ **Only on the debug screen**, where it is the way back.
          It used to float over every screen, including the map and the
          passport, and a screenshot showed what that costs: a stray developer
          control in the corner of the product, overlapping the dev client's
          own floating bubble. The debug screen is reached from Settings (its
          row was always there) — which is also where design brief §5 says it
          belongs. */}
      {__DEV__ && screen === 'debug' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to the map" // i18n-exempt: development builds only (T-189)
          onPress={() => setScreen('map')}
          style={styles.switcher}
        >
          <Text style={styles.switcherText}>Map</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  hidden: { display: 'none' },
  switcher: {
    position: 'absolute',
    top: spacing.xl + spacing.md,
    right: spacing.md,
    minHeight: MIN_TAP_TARGET,
    minWidth: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  switcherText: {
    color: colors.text,
    fontSize: fontSize.body,
    fontWeight: '700',
  },
});
