/**
 * `LocationProvider` implemented on the free `expo-location` (D-025).
 *
 * This is the ONLY file in the app allowed to import `expo-location` for
 * recording purposes. If the Phase 1 soak tests fail and we buy the Transistor
 * Soft licence, this file is replaced and nothing else moves.
 */

import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import { APP_NAME } from '../brand';
import { t } from '../i18n';
import type {
  CoarsePosition,
  GeofenceRegion,
  LocationProvider,
  PermissionLevel,
  SamplingProfile,
} from './LocationProvider';
import { forPlatform, getSamplingParameters } from './samplingPolicy';
import { motionWakeAvailable } from './activityRecognition';
import { effectiveProfile } from './recorderControls';
import { readOutingClock, setOutingAwakeApplied } from './trackingSettings';
import { GEOFENCE_TASK_NAME, LOCATION_TASK_NAME } from './taskNames';

function toExpoAccuracy(
  accuracy: 'coarse' | 'balanced' | 'high'
): Location.Accuracy {
  switch (accuracy) {
    case 'coarse':
      return Location.Accuracy.Low;
    case 'balanced':
      return Location.Accuracy.Balanced;
    case 'high':
      return Location.Accuracy.High;
  }
}

/**
 * iOS uses this to tune its own power heuristics — for example it will happily
 * pause updates for a walker who has stopped, but is more conservative for
 * automotive navigation.
 */
function toExpoActivityType(profile: SamplingProfile): Location.ActivityType {
  switch (profile) {
    case 'stationary':
      return Location.ActivityType.Other;
    case 'walking':
      return Location.ActivityType.Fitness;
    case 'driving':
      return Location.ActivityType.AutomotiveNavigation;
  }
}

/**
 * ⚠ Async, because whether an outing is running is stored.
 *
 * One way of recording since D-108: the activity profile as authored, adjusted
 * for the platform. There is no user tier any more.
 */
async function buildOptions(
  profile: SamplingProfile
): Promise<Location.LocationTaskOptions> {
  // ⚠ D-108: an outing records the same way as the rest of the day (it took
  // Preciso until 25 Oct 2026). What it keeps is that its first minutes never
  // sample as stationary (`effectiveProfile`, T-246, T-285). This is the one
  // place a walk changes the recorder; `setSamplingProfile` with the current
  // profile re-applies it in place when a walk starts or stops, and the gate
  // re-applies it when the awake window closes (`outingAwakeOver`).
  const outing = await readOutingClock(Date.now());
  const walking = outing.inProgress;
  const sampled = effectiveProfile(profile, outing);
  try {
    await setOutingAwakeApplied(sampled !== profile);
  } catch (error) {
    // T-391: a note for the gate, and never worth the recording itself. Lost,
    // the worst is an outing that samples as walking for longer than it need.
    await recordingEventDao.logError('outing note', error);
  }
  // On Android the moving profiles need the GPS and the stationary one no
  // hold; and no GPS at home when the motion wake can serve this phone
  // (`forPlatform`, D-106).
  const parameters = forPlatform(
    Platform.OS === 'android' ? 'android' : 'ios',
    sampled,
    getSamplingParameters(sampled),
    motionWakeAvailable()
  );

  return {
    accuracy: toExpoAccuracy(parameters.desiredAccuracy),
    timeInterval: parameters.minTimeMs,
    distanceInterval: parameters.minDistanceM,

    // The batching knob (ARCHITECTURE §7): fixes are held and handed over
    // every few minutes instead of one by one. ⚠ On Android the holding is
    // Expo's, in memory, and never for the stationary profile (`forPlatform`).
    deferredUpdatesInterval: parameters.deferredIntervalMs,
    deferredUpdatesDistance: parameters.deferredDistanceM,

    activityType: toExpoActivityType(sampled),

    // ⚠ WATCH THIS ONE IN THE SOAK TEST (T-051).
    //
    // iOS may pause location updates when it decides the user has stopped, and
    // it does not reliably resume on its own — historically it waits for a
    // significant location change. That is a large battery saving and a real
    // risk of silent recording death, which is precisely the failure D-011's
    // day-1 health check exists to catch.
    //
    // We accept it because the architecture already assumes this: geofences and
    // significant-location-change are the termination-survival backbone (D-005,
    // T-047), not the continuous stream. But it must be verified on a real
    // device over 72 hours before we believe it.
    pausesUpdatesAutomatically: parameters.pauseWhenStationary,

    // Keep the blue status bar off. With Always permission iOS does not require
    // it, and the product promise is that the app disappears (ghost operation).
    showsBackgroundLocationIndicator: false,

    // Android will not deliver background location without a foreground service
    // and its persistent notification. It mildly dents the ghost feeling and is
    // the honest trade — OEM battery managers kill everything else
    // (ARCHITECTURE §6.2).
    foregroundService: {
      // D-087 §5: the ongoing notification says which of the two is running.
      notificationTitle: walking ? t('notify.walk.title') : t('notify.recording.title'),
      notificationBody: walking
        ? t('notify.walk.body', { app: APP_NAME })
        : t('notify.recording.body', { app: APP_NAME }),
      notificationColor: '#1B2A33',
      killServiceOnDestroy: false,
    },
  };
}

export class ExpoLocationProvider implements LocationProvider {
  readonly name = 'expo-location';

  /**
   * iOS 20, Android ~100. The dynamic geofence manager (T-039) sizes its
   * working set from this; iOS is the binding constraint everywhere.
   */
  readonly maxSimultaneousRegions = Platform.OS === 'ios' ? 20 : 100;

  async getPermissionLevel(): Promise<PermissionLevel> {
    const foreground = await Location.getForegroundPermissionsAsync();
    if (foreground.status === 'undetermined') {
      return 'undetermined';
    }
    if (foreground.status !== 'granted') {
      return 'denied';
    }

    const background = await Location.getBackgroundPermissionsAsync();
    return background.status === 'granted' ? 'always' : 'while_using';
  }

  async isLocationPrecise(): Promise<boolean> {
    const foreground = await Location.getForegroundPermissionsAsync();
    return foreground.status !== 'granted' || foreground.android?.accuracy !== 'coarse';
  }

  async requestPreciseLocation(): Promise<boolean> {
    const before = await Location.getForegroundPermissionsAsync();
    if (before.status !== 'granted' || before.android?.accuracy !== 'coarse') return true;
    // Android 12+: asked again with only approximate granted, it offers the
    // change to precise in a dialog. Where it will not ask, only the app's
    // page can (the switch *Use precise location*).
    if (before.canAskAgain) {
      await Location.requestForegroundPermissionsAsync();
    } else {
      await Linking.openSettings();
    }
    const precise = await this.isLocationPrecise();
    await recordingEventDao.log('permission_change', `precise -> ${precise}`);
    return precise;
  }

  async requestWhileUsingPermission(): Promise<PermissionLevel> {
    // E5: refused in the first run, the phone may no longer ask (Android 11+
    // after two refusals, or "don't ask again"), and the map's notice promised
    // the choice. Then only the app's settings page can give it.
    const before = await Location.getForegroundPermissionsAsync();
    if (before.status !== 'granted' && !before.canAskAgain) {
      await Linking.openSettings();
    } else {
      await Location.requestForegroundPermissionsAsync();
    }
    const level = await this.getPermissionLevel();
    await recordingEventDao.log('permission_change', `while_using -> ${level}`);
    return level;
  }

  async requestAlwaysPermission(): Promise<PermissionLevel> {
    // Android 11+ cannot grant this inline — the OS opens a settings screen —
    // and a prominent-disclosure screen is required before we get here (T-121).
    // On iOS this is the escalation that shows the user a map of everywhere we
    // have tracked them, which is why it is timed for ~day 2 rather than
    // onboarding (D-008).
    // ⚠ D-095: a phone that will no longer ask (refused twice, or "don't ask
    // again") returns at once and shows nothing, and the map's notice promised
    // the choice. Then the app's settings page is the only way left, and it is
    // where WalkNYC's banner always goes.
    const before = await Location.getBackgroundPermissionsAsync();
    if (before.status !== 'granted' && !before.canAskAgain) {
      await Linking.openSettings();
    } else {
      await Location.requestBackgroundPermissionsAsync();
    }
    const level = await this.getPermissionLevel();
    await recordingEventDao.log('permission_change', `always -> ${level}`);
    return level;
  }

  async startRecording(profile: SamplingProfile): Promise<void> {
    if (await this.isRecording()) {
      // Already running: treat as a profile change rather than restarting, so
      // we do not open a gap in the trace.
      await this.setSamplingProfile(profile);
      return;
    }

    await Location.startLocationUpdatesAsync(
      LOCATION_TASK_NAME,
      await buildOptions(profile)
    );
    await recordingEventDao.log('start', `profile=${profile}`);
  }

  async stopRecording(): Promise<void> {
    if (!(await this.isRecording())) {
      return;
    }
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    await recordingEventDao.log('stop');
  }

  async isRecording(): Promise<boolean> {
    return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  }

  async setSamplingProfile(profile: SamplingProfile): Promise<void> {
    // Calling start again with the same task name replaces the options in
    // place. Deliberately not stop-then-start: that would drop fixes during the
    // switch, and activity transitions are exactly when movement is happening.
    await Location.startLocationUpdatesAsync(
      LOCATION_TASK_NAME,
      await buildOptions(profile)
    );
  }

  async getLastKnownPosition(
    maxAgeMs: number
  ): Promise<CoarsePosition | null> {
    // T-311: without permission Android throws rather than answering null, and
    // the map's open framing let that through: "Não foi possível iniciar o
    // mapa" on the P30 with location refused and a trip on the phone.
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      return null;
    }
    const position = await Location.getLastKnownPositionAsync({
      maxAge: maxAgeMs,
    });
    if (position === null) {
      return null;
    }
    return {
      ts: position.timestamp,
      lat: position.coords.latitude,
      lon: position.coords.longitude,
      accuracyM: position.coords.accuracy ?? null,
    };
  }

  async startGeofencing(regions: GeofenceRegion[]): Promise<void> {
    if (regions.length === 0) {
      await this.stopGeofencing();
      return;
    }

    let effective = regions;
    if (regions.length > this.maxSimultaneousRegions) {
      // The caller (T-039) is supposed to have sized this already. Trim rather
      // than throw — dropping the far ones still leaves a working set — but
      // record it, because silently monitoring fewer places than we think we
      // are would show up much later as mysteriously missing stamps.
      effective = regions.slice(0, this.maxSimultaneousRegions);
      await recordingEventDao.log(
        'error',
        `geofence set of ${regions.length} exceeds cap ${this.maxSimultaneousRegions}; trimmed`
      );
    }

    await Location.startGeofencingAsync(
      GEOFENCE_TASK_NAME,
      effective.map((region) => ({
        identifier: region.poiId,
        latitude: region.lat,
        longitude: region.lon,
        radius: region.radiusM,
        notifyOnEnter: region.notifyOnEnter,
        notifyOnExit: region.notifyOnExit,
      }))
    );
  }

  async stopGeofencing(): Promise<void> {
    if (!(await this.isGeofencing())) {
      return;
    }
    await Location.stopGeofencingAsync(GEOFENCE_TASK_NAME);
  }

  async isGeofencing(): Promise<boolean> {
    try {
      return await Location.hasStartedGeofencingAsync(GEOFENCE_TASK_NAME);
    } catch {
      // ⚠ FOUND ON A DEVICE, AND IT WAS A D-008 VIOLATION. With While-Using
      // permission only, Expo rejects this call — *"Not authorized to use
      // background location services"* — rather than returning false. The
      // rejection travelled up through `getGeofenceStatus` and
      // `getRecorderHealth` and killed the entire debug screen, for precisely
      // the permission level D-008 says the app must be fully functional on.
      //
      // `false` is the honest answer: if we are not authorized to geofence,
      // then nothing is being monitored for us. Swallowing it here rather than
      // at each call site is deliberate — this is the platform boundary
      // (D-025), and "not authorized" is a platform detail the recorder, the
      // health check and the debug screen should not each have to know.
      return false;
    }
  }
}

/**
 * The single provider instance the app uses.
 *
 * Swapping backends (D-025) means changing this one line.
 */
export const locationProvider: LocationProvider = new ExpoLocationProvider();
