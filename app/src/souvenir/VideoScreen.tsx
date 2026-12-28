/**
 * The video you keep: seen, chosen, saved (T-329, D-112).
 *
 * Drawn as four screens for the lead (`tools/lib/video-save-flow.html`) and
 * changed on their word: **the video is seen before it is saved**, and the
 * file made once; **one video per trip**, a second save of the same trip
 * writing over the first (`Gallery.kt`).
 *
 *   1. The preview plays. Since D-119 (16 Dec 2026, the lead: "Remove both")
 *      there are no choices under it, and everyone gets the same video: the
 *      words are fixed per scene and the camera is the orbit.
 *   2. *Guardar na Galeria*: the same view makes the MP4, frame by frame,
 *      with a true percentage (frames done). No time is promised: it has been
 *      measured on one phone only. *Cancelar* takes the button's place, so
 *      nothing on the page moves, and Back cancels the save before it leaves.
 *   3. Done: in the gallery before any share sheet opens (Huawei's cannot
 *      save, the reason the old share was removed). *Partilhar*, *Ver na Galeria*.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { APP_NAME } from '../brand';
import { deviceLanguage, t } from '../i18n';
import * as recordingEventDao from '../storage/dao/recordingEventDao';
import { TRIP_COLOURS } from '../map/videoPalette';
import BackBar from '../ui/BackBar';
import { colors, fontSize, MIN_TAP_TARGET, radius, spacing } from '../ui/theme';
import { useBackHandler } from '../ui/useBackHandler';
import { shareMessage } from './shareLink';
import { refusalKey } from './refusalText';
import { BrumaVideoView, openVideo, shareVideo, type BrumaVideoHandle, type ExportResult } from './videoExport';
import { buildVideoJob } from './videoJob';
import {
  forgetReadyVideo,
  readyVideo,
  rememberSavedVideo,
  savedVideoUri,
  videoFileName,
  type ReadyVideo,
  type VideoRange,
  type VideoSource,
} from './videoSource';
import { useBottomClearance } from '../ui/useBottomClearance';

type Phase =
  | { kind: 'edit' }
  | { kind: 'saving'; done: number; total: number }
  | { kind: 'done'; result: ExportResult }
  /** `unsupported`: this phone cannot make one, so trying again is not offered (T-375). */
  | { kind: 'failed'; unsupported: boolean };

export default function VideoScreen({ tripId, range, onClose }: { tripId?: number; range?: VideoRange; onClose: () => void }) {
  const language = deviceLanguage();
  const [source, setSource] = useState<VideoSource | null>(null);
  const [made, setMade] = useState<ReadyVideo | null>(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: 'edit' });
  const view = useRef<BrumaVideoHandle>(null);
  const { width } = useWindowDimensions();
  const foot = useBottomClearance(spacing.lg);
  // The height left for the preview once the header and foot are laid out. A
  // share of the window was too much on the P30: the column ran 45 dp past the
  // screen and cut *Guardar na Galeria* at its foot (T-338).
  const [room, setRoom] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      // Usually made already: the film starts on it once it stops playing.
      const got = await readyVideo(tripId, language, range);
      if (!live) return;
      setMade(got);
      setSource(got.source);
    })().catch(async (error) => {
      await recordingEventDao.logError('video source', error);
      if (live) setSource({ ok: false, refusal: 'failed' });
    });
    return () => {
      live = false;
    };
  }, [tripId, language, range?.fromTs, range?.toTs]);

  // Usually made ahead (`readyVideo`); made here when it was not.
  const prepared = made?.prepared ?? null;
  const job = useMemo(() => {
    if (!source?.ok || prepared === null) return null;
    if (made !== null && made.job !== null) return made.job;
    return JSON.stringify(buildVideoJob(source.input, prepared));
  }, [made, source, prepared]);

  const save = useCallback(async () => {
    if (!source?.ok || view.current === null) return;
    setPhase({ kind: 'saving', done: 0, total: 1 });
    try {
      const result = await view.current.exportVideo({
        // No dates in the name (D-119).
        displayName: videoFileName(source.input.title),
        folder: APP_NAME,
        replaceUri: await savedVideoUri(source.tripId, range),
      });
      if (result.saved) await rememberSavedVideo(source.tripId, result.uri, range);
      await recordingEventDao.log('export', `video: ${result.frames} frames, ${result.size}, in ${result.ms} ms, saved ${result.saved}, replaced ${result.replaced}`);
      setPhase({ kind: 'done', result });
    } catch (error) {
      if (error instanceof Error && /cancel/i.test(error.message)) {
        setPhase({ kind: 'edit' });
        return;
      }
      await recordingEventDao.logError('video export', error);
      setPhase({ kind: 'failed', unsupported: error instanceof Error && /unsupported/i.test(error.message) });
    }
  }, [source, range]);

  // Back while saving stops the save, as *Cancelar* does, rather than leaving
  // the screen and losing it unsaid.
  const cancelSave = () => void view.current?.cancelExport();
  useBackHandler(phase.kind === 'saving', cancelSave);

  // --- not available ---
  if (BrumaVideoView === null || (source !== null && !source.ok)) {
    const refusal = source !== null && !source.ok ? source.refusal : 'unavailable';
    return (
      <View style={[styles.root, styles.centre]}>
        <Text style={styles.message}>{t(refusal === null ? 'replay.nothingToWatch' : refusalKey(refusal, range !== undefined))}</Text>
        <TextButton label={t('video.done')} onPress={onClose} />
      </View>
    );
  }

  // --- done ---
  if (phase.kind === 'done') {
    const { result } = phase;
    return (
      <View style={[styles.root, styles.centre]}>
        <View style={styles.check}>
          <Svg width={44} height={44} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Path d="M5 12.5 L10 17.5 L19.5 7" stroke={ON_VIDEO} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </View>
        <Text style={styles.heading}>{t(result.saved ? 'video.saved.title' : 'video.notSaved.title')}</Text>
        <Text style={styles.sub}>{result.saved ? t('video.saved.where', { app: APP_NAME }) : t('video.notSaved.hint')}</Text>
        {result.replaced ? <Text style={styles.note}>{t(range === undefined ? 'video.saved.replaced' : 'video.saved.replaced.day')}</Text> : null}
        <View style={styles.stack}>
          <PrimaryButton label={t('video.share')} onPress={() => void shareVideo(result.uri, t('video.share'), shareMessage(deviceLanguage()))} />
          {result.saved ? <SecondaryButton label={t('video.open')} onPress={() => void openVideo(result.uri)} /> : null}
          <TextButton label={t('video.done')} onPress={onClose} />
        </View>
      </View>
    );
  }

  // --- the preview and saving ---
  const previewHeight = Math.max(0, Math.min((width * PREVIEW_WIDTH * 16) / 9, (room ?? 0) - spacing.sm));
  const previewWidth = (previewHeight * 9) / 16;
  const saving = phase.kind === 'saving';
  const percent = saving ? Math.round((100 * phase.done) / Math.max(1, phase.total)) : 0;

  return (
    <View style={styles.root}>
      <BackBar title={t('video.screen.title')} accessibilityLabel={t('video.a11y.back')} onPress={saving ? cancelSave : onClose} />

      {/* The preview loops on its own; it is not a control. It takes the room
          the rest leaves, and waits for that to be measured (T-338). */}
      {/* Held while saving: the foot goes and the room grows, and the view
          should not change size under an export. */}
      <View style={styles.room} onLayout={(event) => (saving ? undefined : setRoom(event.nativeEvent.layout.height))}>
        {room === null ? null : (
          <View accessible accessibilityLabel={t('video.a11y.preview')} style={[styles.preview, { width: previewWidth, height: previewHeight }]}>
            <BrumaVideoView
              ref={view}
              style={StyleSheet.absoluteFill}
              job={job}
              mapStyle={source?.ok ? source.mapStyle : null}
              playing={!saving}
              onReady={() => setReady(true)}
              onFailed={(event) => {
                // Said, not waited on (T-370); opening it again makes it afresh.
                forgetReadyVideo();
                void recordingEventDao.logError('video preview', new Error(event.nativeEvent.message));
                setSource({ ok: false, refusal: 'failed' });
              }}
              onProgress={(event) => setPhase({ kind: 'saving', done: event.nativeEvent.done, total: event.nativeEvent.total })}
            />
            {!ready || job === null ? (
              <View style={[StyleSheet.absoluteFill, styles.centre, styles.previewLoading]}>
                <ActivityIndicator size="large" color={ON_VIDEO} />
                <Text style={styles.onVideo}>{t('video.loading')}</Text>
              </View>
            ) : null}
            {saving ? (
              <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={t('video.saving.title')}
                accessibilityValue={{ min: 0, max: 100, now: percent }}
                style={[StyleSheet.absoluteFill, styles.centre, styles.savingVeil]}
              >
                <Text style={styles.percent}>{`${percent}%`}</Text>
                <View style={styles.track}>
                  <View style={[styles.trackDone, { width: `${percent}%` }]} />
                </View>
                <Text style={styles.savingTitle}>{t('video.saving.title')}</Text>
                <Text style={styles.onVideo}>{t('video.saving.hint', { app: APP_NAME })}</Text>
              </View>
            ) : null}
          </View>
        )}
      </View>

      {phase.kind === 'failed' ? (
        <View style={styles.notice}>
          <Text accessibilityLiveRegion="polite" style={styles.failed}>{t(phase.unsupported ? 'video.unsupported' : 'video.failed')}</Text>
        </View>
      ) : null}

      <View style={[styles.foot, { paddingBottom: foot }]}>
        {saving ? (
          <SecondaryButton label={t('video.cancel')} onPress={cancelSave} />
        ) : phase.kind === 'failed' && phase.unsupported ? (
          <SecondaryButton label={t('video.done')} onPress={onClose} />
        ) : (
          <PrimaryButton label={t('video.save')} disabled={!ready || job === null} onPress={() => void save()} />
        )}
      </View>
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, (pressed || disabled) && styles.pressed]}
    >
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

/** The preview's share of the screen's width. */
const PREVIEW_WIDTH = 0.72;
/** Words over the video's own dark sea, which is what shows before it plays, and the tick on its green disc. */
const ON_VIDEO = '#FFFFFF';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  centre: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  preview: { alignSelf: 'center', borderRadius: radius.card, overflow: 'hidden', backgroundColor: TRIP_COLOURS.sea },
  previewLoading: { backgroundColor: TRIP_COLOURS.sea, gap: spacing.md, padding: spacing.md },
  // Dark enough for white words over the mist, which is nearly white itself.
  savingVeil: { backgroundColor: 'rgba(6, 28, 48, 0.78)', gap: spacing.sm, padding: spacing.md },
  percent: { color: ON_VIDEO, fontSize: fontSize.hero, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { alignSelf: 'stretch', height: 6, borderRadius: 3, marginHorizontal: spacing.md, marginBottom: spacing.sm, backgroundColor: 'rgba(255, 255, 255, 0.28)', overflow: 'hidden' },
  trackDone: { height: 6, borderRadius: 3, backgroundColor: ON_VIDEO },
  savingTitle: { color: ON_VIDEO, fontSize: fontSize.body, fontWeight: '700', textAlign: 'center' },
  onVideo: { color: ON_VIDEO, fontSize: fontSize.small, textAlign: 'center' },
  notice: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  failed: { color: colors.text, fontSize: fontSize.small, textAlign: 'center' },
  room: { flex: 1, minHeight: 0, justifyContent: 'center' },
  foot: { padding: spacing.lg, gap: spacing.sm },
  primary: { minHeight: MIN_TAP_TARGET, borderRadius: radius.card, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontSize: fontSize.body, fontWeight: '700' },
  secondary: { minHeight: MIN_TAP_TARGET, borderRadius: radius.card, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.text, fontSize: fontSize.body, fontWeight: '600' },
  textButton: { minHeight: MIN_TAP_TARGET, justifyContent: 'center', paddingHorizontal: spacing.md },
  link: { color: colors.tint, fontSize: fontSize.body, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.6 },
  message: { color: colors.textMuted, fontSize: fontSize.body, textAlign: 'center', marginBottom: spacing.md },
  heading: { color: colors.text, fontSize: fontSize.title, fontWeight: '700', marginTop: spacing.md },
  sub: { color: colors.textMuted, fontSize: fontSize.small, textAlign: 'center', marginTop: spacing.xs },
  note: { color: colors.textMuted, fontSize: fontSize.small, textAlign: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.lg },
  check: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.good, alignItems: 'center', justifyContent: 'center' },
  stack: { alignSelf: 'stretch', marginTop: spacing.xl, gap: spacing.sm, paddingHorizontal: spacing.md },
});
