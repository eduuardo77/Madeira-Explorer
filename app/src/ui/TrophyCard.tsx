/**
 * A collected stamp, shown as a trophy (T-251, T1 layout A, picked 2026-10-05
 * from `tools/preview-trophy-options.mjs`).
 *
 * Opened by tapping a stamp in the passport that is collected and not locked;
 * a locked or uncollected one still opens the place card. The passport's cream
 * paper (T-397, D-121; a black stage until then): a golden glow comes up, the
 * stamp rises over its shadow and floats there, and under it is
 * what the stamp means (`places/trophy.ts`): the medal of its municipality,
 * with that set's stamps lighting in turn, and the nearest stamp not yet
 * collected. *Partilhar* sends a picture of the trophy through the phone's
 * own share sheet, with a caption and the site's link (T-359); hidden from
 * 24 Nov to 9 Dec 2026 (`SHOW_SHARE`, T-327, T-361).
 *
 * With the phone's "remove animations" on, it all appears at once, still.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { setStatusBarStyle } from 'expo-status-bar';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';
import { APP_NAME } from '../brand';
import { t } from '../i18n';
import type { Category } from '../content/contentPack';
import { placeDesign } from './placeDesign';
import { REFUSAL_KEYS } from '../souvenir/refusalText';
import { shareCardImage } from '../souvenir/shareTrip';
import StampSheen from './StampSheen';
import StampArt from './StampArt';
import ChevronMark from './ChevronMark';
import Padlock from './Padlock';
import { LOCK_SHARE, LOCKED_BLUR } from './PassportView';
import { postmarkFor } from './postmark';
import { album, fontSize, MIN_TAP_TARGET, radius, reward, spacing } from './theme';
import { useReduceMotion } from './useReduceMotion';

/**
 * T-327 hid the trophy's Partilhar (the lead, 24 Nov 2026: "I don't really see
 * the purpose of sharing that"). T-361 brought it back (the lead, 9 Dec): since
 * T-359 a shared picture carries a caption with the app's site, so a friend
 * who sees it can get the app. `false` hides it again.
 */
const SHOW_SHARE = true;

/** 200 since T-364: the set and the next stamp gave back the room. */
const STAMP_SIZE = 200;
/**
 * The set's stamps, in one row (T-364, the lead: the set took far too much
 * room and the stamp shrank for it). A set too long for the row overlaps its
 * stamps like a fanned hand rather than wrapping onto more rows.
 */
const MINI = 30;
/** The gap between minis when the row has room for gaps. */
const MINI_GAP = 4;
/** The next stamp, beside its name. */
const NEXT_MINI = 22;

/**
 * The glow's box inside the photographed view: centred on the stamp, whose
 * middle is the ribbon's line (`styles.top`) plus the stamp's gap and half of
 * it, and tall enough to have faded out by the medal card.
 */
const GLOW_HEIGHT = 340;
const GLOW_TOP = spacing.md + 28 + spacing.sm + STAMP_SIZE / 2 - GLOW_HEIGHT / 2;

export interface TrophyStamp {
  placeId: string;
  name: string;
  category: Category;
}

export default function TrophyCard({
  stamp,
  awardedTs,
  subtitle,
  ribbon,
  medal,
  next,
  onShowOnMap,
  onShowNext,
  onClose,
}: {
  stamp: TrophyStamp;
  /** When it was earned, for its postmark. */
  awardedTs: number | null;
  /** "Aldeia · 4 de outubro de 2026" */
  subtitle: string;
  /** "2.º CARIMBO DA VIAGEM", or null when the order is unknown. */
  ribbon: string | null;
  /** The municipality's medal set, or null when it has none (OQ-3). */
  medal: {
    title: string;
    progress: string;
    /** `locked`: earned on a passport not yet unlocked, frosted as the passport draws it. */
    stamps: Array<TrophyStamp & { collected: boolean; locked: boolean }>;
  } | null;
  /** The nearest stamp not collected yet, or null with everything collected. */
  next: TrophyStamp & { distance: string; countsForMedal: boolean } | null;
  onShowOnMap: () => void;
  onShowNext: () => void;
  onClose: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const design = placeDesign(stamp.placeId, stamp.category);
  const anim = useEntrance(reduceMotion, medal?.stamps.length ?? 0);
  const shareRef = useRef<View>(null);
  const [rowWidth, setRowWidth] = useState(0);
  // T-364: the card never scrolls (the lead, 11 Dec). A screen too short for
  // the stamp, its medal and the next stamp shrinks the lot to fit instead.
  const [boxHeight, setBoxHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const fit = boxHeight > 0 && contentHeight > boxHeight ? boxHeight / contentHeight : 1;

  const share = () => {
    void (async () => {
      const shared = await shareCardImage(shareRef);
      if (!shared.ok && shared.refusal !== 'unavailable') {
        Alert.alert(t('passport.share.failedTitle'), t(REFUSAL_KEYS[shared.refusal]));
      }
    })();
  };

  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      // ⚠ A Modal is an Android window of its own, and it opens with white
      // status bar icons whatever the page behind says: nothing to see on the
      // black page, invisible on cream (emulator, Android 14, 30 Dec 2026).
      // Said again once the window is up, it reaches that window too.
      onShow={() => setStatusBarStyle('dark')}
    >
      <View style={styles.screen} accessibilityViewIsModal>
        {/* N11: never under the buttons on a short screen. It scrolled until
            T-364; now it shrinks to fit, so the page stays still. */}
        <View style={styles.middle} onLayout={(e) => setBoxHeight(e.nativeEvent.layout.height)}>
        <View
          style={[styles.middleContent, fit < 1 && { transform: [{ scale: fit }] }]}
          onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}
        >
          {/* What Partilhar photographs: the stamp, its name and its medal. */}
          <View ref={shareRef} collapsable={false} style={styles.shareable}>
            <Animated.View style={[styles.glow, { opacity: anim.glow }]} pointerEvents="none">
              {/* ⚠ Its gradient is defined here, in the same drawing: a fill that
                  names a gradient in another Svg is black on Android (seen on the
                  emulator, 2026-10-05). */}
              <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
                <Defs>
                  <RadialGradient id="trophy-glow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={album.glow} />
                    <Stop offset="0.45" stopColor={album.glow} stopOpacity={0.85} />
                    <Stop offset="1" stopColor={album.glow} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Rect width="100" height="100" fill="url(#trophy-glow)" />
              </Svg>
            </Animated.View>

            <View style={styles.top}>
              {ribbon === null ? <View /> : (
                <Animated.Text style={[styles.ribbon, { opacity: anim.text }]}>{ribbon}</Animated.Text>
              )}
            </View>

            <Animated.View
              style={[
                styles.stamp,
                { opacity: anim.rise, transform: [{ translateY: anim.riseY }, { scale: anim.riseScale }, { translateY: anim.float }] },
              ]}
              // Drawn once into a texture and moved as a picture: the float
              // otherwise redraws the whole SVG stamp every frame.
              renderToHardwareTextureAndroid
            >
              {/* T-236: a still band of light, the stamp's gloss (D-089 rule 7). */}
              <View>
                <StampArt
                  placeId={`trophy-${stamp.placeId}`}
                  design={design}
                  name={stamp.name}
                  collected
                  postmark={postmarkFor(awardedTs)}
                  size={STAMP_SIZE}
                />
                <StampSheen id={`trophy-${stamp.placeId}`} design={design} size={STAMP_SIZE} />
              </View>
            </Animated.View>
            <Animated.View style={{ opacity: anim.rise }}>
              <Svg width={190} height={22} viewBox="0 0 190 22">
                <Defs>
                  <RadialGradient id="trophy-shadow" cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={album.shadow} stopOpacity={0.3} />
                    <Stop offset="1" stopColor={album.shadow} stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Ellipse cx={95} cy={11} rx={95} ry={11} fill="url(#trophy-shadow)" />
              </Svg>
            </Animated.View>

            <Animated.Text style={[styles.name, { opacity: anim.text }]} accessibilityRole="header">
              {stamp.name}
            </Animated.Text>
            <Animated.Text style={[styles.subtitle, { opacity: anim.text }]}>{subtitle}</Animated.Text>

            {medal === null ? null : (
              <Animated.View style={[styles.medalCard, { opacity: anim.medal, transform: [{ scale: anim.medalScale }] }]}>
                <View style={styles.medalHead}>
                  <View style={styles.sealMini} />
                  <View style={styles.medalText}>
                    <Text style={styles.medalTitle}>{medal.title}</Text>
                    <Text style={styles.medalProgress}>{medal.progress}</Text>
                  </View>
                </View>
                <View
                  // Hidden for the one frame before it is measured, when every
                  // mini would sit on the first.
                  style={[styles.setRow, rowWidth === 0 && styles.unmeasured]}
                  onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {medal.stamps.map((each, i) => {
                    const size = MINI;
                    const step = miniStep(rowWidth, medal.stamps.length);
                    const rowLength = size + step * (medal.stamps.length - 1);
                    return (
                      <Animated.View
                        key={each.placeId}
                        style={[
                          styles.mini,
                          { left: (rowWidth - rowLength) / 2 + step * i },
                          each.collected
                            ? { opacity: anim.lit[i], transform: [{ scale: anim.litScale[i] }] }
                            : styles.miniDim,
                        ]}
                      >
                        <StampArt
                          placeId={`trophy-set-${each.placeId}`}
                          design={placeDesign(each.placeId, each.category)}
                          name={each.name}
                          collected={each.collected}
                          blur={each.locked ? LOCKED_BLUR : undefined}
                          postmark={null}
                          size={size}
                        />
                        {each.locked ? (
                          <View style={styles.lockOver} pointerEvents="none">
                            <Padlock size={Math.round(size * LOCK_SHARE)} />
                          </View>
                        ) : null}
                      </Animated.View>
                    );
                  })}
                </View>
              </Animated.View>
            )}

            {/* T-362: the app's name, so a shared picture says where it came
                from even without its caption (a repost, a saved image). Set
                like the video's mark: capitals, spaced, quiet. */}
            <Animated.Text style={[styles.mark, { opacity: anim.text }]} accessibilityElementsHidden importantForAccessibility="no">
              {APP_NAME.toUpperCase()}
            </Animated.Text>
          </View>

          {next === null ? null : (
            <Animated.View style={{ alignSelf: 'stretch', opacity: anim.next }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('trophy.a11y.next', { name: next.name, distance: next.distance })}
                onPress={onShowNext}
                style={({ pressed }) => [styles.nextCard, pressed && styles.pressed]}
              >
                <View style={styles.nextStamp}>
                  <StampArt
                    placeId={`trophy-next-${next.placeId}`}
                    design={placeDesign(next.placeId, next.category)}
                    name={next.name}
                    collected={false}
                    postmark={null}
                    size={NEXT_MINI}
                  />
                </View>
                {/* T-364: the label and the name, not four lines. The full
                    sentence, "from this place, in a straight line", is in the
                    accessibility label; "counts for the medal" is the set's
                    card just above. */}
                <View style={styles.nextText}>
                  <Text style={styles.nextLabel} numberOfLines={1}>{t('trophy.next.label')}</Text>
                  <Text style={styles.nextName} numberOfLines={1}>{next.name}</Text>
                </View>
                <Text style={styles.nextDistance}>{next.distance}</Text>
                <View style={styles.nextGo}>
                  <ChevronMark size={16} color={album.tint} />
                </View>
              </Pressable>
            </Animated.View>
          )}
        </View>
        </View>

        <Animated.View style={[styles.buttons, { opacity: anim.buttons }]}>
          <Pressable
            accessibilityRole="button"
            onPress={onShowOnMap}
            style={({ pressed }) => [
              styles.primary,
              !SHOW_SHARE && styles.primaryAlone,
              pressed && styles.pressed,
            ]}
          >
            {/* One line, a little smaller when a language's label is long (T-323). */}
            <Text style={styles.primaryText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {t('placeCard.showOnMap')}
            </Text>
          </Pressable>
          {SHOW_SHARE ? (
          <Pressable
            accessibilityRole="button"
            onPress={share}
            style={({ pressed }) => [styles.ghost, pressed && styles.pressed]}
          >
            <Text style={styles.ghostText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
              {t('passport.share')}
            </Text>
          </Pressable>
          ) : null}
        </Animated.View>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <Text style={styles.closeText}>{t('common.close')}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

/** The entrance: the glow, the rise, then the words and the set in turn. */
function useEntrance(reduceMotion: boolean, setSize: number) {
  const v = useRef({
    glow: new Animated.Value(0),
    rise: new Animated.Value(0),
    float: new Animated.Value(0),
    text: new Animated.Value(0),
    medal: new Animated.Value(0),
    next: new Animated.Value(0),
    buttons: new Animated.Value(0),
    lit: Array.from({ length: Math.max(setSize, 1) }, () => new Animated.Value(0)),
  }).current;

  useEffect(() => {
    const ends = [v.glow, v.rise, v.text, v.medal, v.next, v.buttons, ...v.lit];
    if (reduceMotion) {
      for (const value of ends) value.setValue(1);
      return;
    }
    const at = (ms: number, value: Animated.Value, duration: number, easing = Easing.out(Easing.cubic)) =>
      Animated.sequence([
        Animated.delay(ms),
        Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true }),
      ]);
    const entrance = Animated.parallel([
      // As long as the stage light it replaced, so the stamp still rises into it.
      at(0, v.glow, 540),
      at(450, v.rise, 900, Easing.out(Easing.back(1.4))),
      at(1000, v.text, 400),
      at(1250, v.medal, 450, Easing.out(Easing.back(1.6))),
      ...v.lit.map((value, i) => at(1600 + i * 150, value, 500, Easing.out(Easing.back(2)))),
      at(1500, v.next, 450),
      at(1750, v.buttons, 400),
    ]);
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(v.float, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v.float, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    entrance.start(() => float.start());
    return () => {
      entrance.stop();
      float.stop();
    };
  }, [reduceMotion, v]);

  return useMemo(
    () => ({
      glow: v.glow,
      rise: v.rise,
      riseY: v.rise.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }),
      riseScale: v.rise.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }),
      float: v.float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }),
      text: v.text,
      medal: v.medal,
      medalScale: v.medal.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }),
      lit: v.lit,
      litScale: v.lit.map((value) => value.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.8, 1.12, 1] })),
      next: v.next,
      buttons: v.buttons,
    }),
    [v]
  );
}

/**
 * How far apart the set's minis sit: a gap between them when the row has room,
 * overlapping evenly when it does not. 0 before the row has been measured.
 */
function miniStep(rowWidth: number, count: number): number {
  if (rowWidth <= 0 || count <= 1) return 0;
  return Math.min(MINI + MINI_GAP, (rowWidth - MINI) / (count - 1));
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: album.background,
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  middle: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  /** Its own height, never the box's, so an overflow can be measured. */
  middleContent: {
    alignSelf: 'stretch',
  },
  shareable: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingBottom: spacing.md,
    // Its own cream, not the page's: this view alone is what Partilhar
    // photographs, and without it the picture would be see-through. Square
    // corners, so nothing shows where it ends on the page.
    backgroundColor: album.background,
    overflow: 'hidden',
  },
  /** Centred on the stamp, and as wide as the page's part it lights. */
  glow: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: GLOW_TOP,
    height: GLOW_HEIGHT,
  },
  mark: {
    // textMuted at 70%: the entrance animates opacity, which would replace a
    // style opacity here.
    color: `${album.textMuted}B3`,
    fontSize: fontSize.small,
    fontWeight: '700',
    letterSpacing: 3,
    marginTop: spacing.md,
  },
  top: {
    alignSelf: 'stretch',
    alignItems: 'center',
    minHeight: 28,
    marginTop: spacing.md,
  },
  ribbon: {
    color: album.goldInk,
    fontSize: fontSize.label,
    fontWeight: '800',
    letterSpacing: 2,
  },
  stamp: {
    width: STAMP_SIZE,
    height: STAMP_SIZE,
    marginTop: spacing.sm,
  },
  name: {
    color: album.text,
    fontSize: fontSize.title + 4,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: album.textMuted,
    fontSize: fontSize.label,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  medalCard: {
    alignSelf: 'stretch',
    marginTop: spacing.md,
    marginHorizontal: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.sheet,
    borderWidth: 1,
    borderColor: album.hairline,
    backgroundColor: album.surface,
  },
  medalHead: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sealMini: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: album.goldLine,
  },
  medalText: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  medalTitle: {
    color: album.text,
    fontSize: fontSize.label,
    fontWeight: '800',
  },
  medalProgress: {
    color: album.textMuted,
    fontSize: fontSize.small,
  },
  setRow: {
    alignSelf: 'stretch',
    height: MINI,
    marginTop: spacing.sm,
  },
  unmeasured: { opacity: 0 },
  mini: {
    position: 'absolute',
    top: 0,
  },
  miniDim: {
    opacity: 0.55,
  },
  lockOver: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TAP_TARGET,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sheet,
    // T-364, the lead: subtle in size, not in colour. One tap target high,
    // the name on one line; the blue and the card stay.
    borderWidth: 1,
    borderColor: album.hairline,
    backgroundColor: album.surface,
  },
  nextStamp: {
    width: NEXT_MINI,
    height: NEXT_MINI,
  },
  nextText: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  nextLabel: {
    color: album.tint,
    fontSize: fontSize.small - 2,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  nextName: {
    color: album.text,
    fontSize: fontSize.small,
    fontWeight: '800',
  },
  nextDistance: {
    color: album.textMuted,
    fontSize: fontSize.small - 2,
    marginLeft: spacing.xs,
  },
  nextGo: { marginLeft: spacing.sm },
  // N11: the card's usual gap; the next stamp's box sat on the buttons.
  buttons: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  primary: {
    flex: 1,
    minHeight: MIN_TAP_TARGET,
    borderRadius: radius.control,
    backgroundColor: reward.goldButton,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    // T-323: the label had no room of its own, so the German "Auf der Karte
    // zeigen" wrapped onto two lines that touched the button's edges.
    paddingHorizontal: spacing.sm,
  },
  primaryText: {
    color: reward.goldButtonText,
    fontSize: fontSize.body,
    fontWeight: '800',
    textAlign: 'center',
  },
  primaryAlone: { marginRight: 0 },
  ghost: {
    flex: 1,
    minHeight: MIN_TAP_TARGET,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: album.hairline,
    backgroundColor: album.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  ghostText: {
    color: album.tint,
    fontSize: fontSize.body,
    fontWeight: '800',
    textAlign: 'center',
  },
  close: {
    alignSelf: 'stretch',
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: album.tint,
    fontSize: fontSize.body,
  },
  pressed: {
    opacity: 0.75,
  },
});
