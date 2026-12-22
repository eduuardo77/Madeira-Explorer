/**
 * The first-run tutorial (T-320, D-113): three pages swiped after the welcome
 * card, the founder page alone after *Ready* (`part`), and all of it again from
 * Settings.
 *
 * What it says is `tourModel.ts`; this reads the inputs (content, the founder
 * window, the launch price) and draws the pages. Nothing here asks for a
 * permission or sells: every page has *Saltar*, and the last button only moves
 * on (D-008, D-041).
 *
 * Since T-347 the three pages share one moving scene (`TourSceneView`, the
 * lead: "more interactive", not "a box with an image"): the roads draw
 * themselves, three stamps land, and they fly into a passport page as the
 * finger swipes. The founder stamp is drawn, as on the unlock sheet. The
 * pictures in `app/assets/tour/` are what shows if the scene cannot be built
 * (`content/tour.json` unreadable): the old pages, not a blank.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import rawTour from '../../../content/tour.json';
import { getContentPack } from '../content/poiCatalogue';
import { getRegions } from '../content/regionCatalogue';
import { FREE_STAMP_ALLOWANCE } from '../entitlement/freeTier';
import { founderWindowEndMs, founderWindowOpen, founderYear } from '../entitlement/founder';
import { deviceLanguage, t } from '../i18n';
import type { FounderWords } from '../passport/medalArt';
import { passportPlacesNow } from '../progress/islandGateStore';
import MedalArt from '../ui/MedalArt';
import { postmarkFor } from '../ui/postmark';
import { colors, fontSize, MIN_TAP_TARGET, spacing } from '../ui/theme';
import { tourModel, type TourInput, type TourPart, type TourPictureName } from './tourModel';
import { parseTourPack, tourScene, type LonLat } from './tourScene';
import TourSceneView, { type SceneClocks, type SceneStamp } from './TourSceneView';
import { useBottomClearance } from '../ui/useBottomClearance';

const TOUR = parseTourPack(rawTour);
/** The roads' drawing on page 1, and the pause before page 2's first stamp. */
const DRAW_MS = 2200;
const DRAW_DELAY_MS = 400;
const LAND_DELAY_MS = 250;
const LAND_STAGGER_MS = 650;

const PICTURES: Record<Exclude<TourPictureName, 'founder'>, { source: ImageSourcePropType; ratio: number }> = {
  roads: { source: require('../../assets/tour/roads.jpg'), ratio: 1080 / 742 },
  stamp: { source: require('../../assets/tour/stamp.jpg'), ratio: 720 / 606 },
  passport: { source: require('../../assets/tour/passport.jpg'), ratio: 810 / 800 },
};

const TOP = (StatusBar.currentHeight ?? 0) + spacing.lg;
/** The picture's distance from the pager's top: fixed, so the scene behind the pages lines up with every one. */
const ART_TOP = spacing.lg;

function tourInput(part: TourPart): TourInput {
  const pack = getContentPack();
  const nowMs = Date.now();
  return {
    language: deviceLanguage(),
    placeCount: passportPlacesNow(null).length,
    freeCount: FREE_STAMP_ALLOWANCE,
    founderOpen: founderWindowOpen(nowMs, pack.founderWindow),
    founderEndMs: founderWindowEndMs(pack.founderWindow),
    nowMs,
    part,
  };
}

/** Whether the first run has a founder page to end on: buying now would still earn the stamp. */
export function founderPageDue(): boolean {
  return tourModel(tourInput('founder')).pages.length > 0;
}

export default function Tour({ onDone, part = 'all' }: { onDone: () => void; part?: TourPart }) {
  const foot = useBottomClearance(spacing.lg);
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const clocks = useRef<SceneClocks>({
    draw: new Animated.Value(0),
    drops: [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)],
    heroBig: new Animated.Value(1),
  }).current;

  const { model, founder } = useMemo(() => {
    const pack = getContentPack();
    const input = tourInput(part);
    const words: FounderWords | null = input.founderOpen
      ? { title: t('medal.founder.title'), destination: pack.destination ?? null, year: founderYear(pack.founderWindow) }
      : null;
    return { model: tourModel(input), founder: words };
  }, [part]);
  // The founder page alone, at the end of the first run: one page, nothing to
  // count and nothing to skip to.
  const alone = model.pages.length === 1;

  const last = page === model.pages.length - 1;
  // The picture's box: the width less the margins, and never more than 42% of
  // the screen's height, so the words fit under it on a short phone.
  const boxWidth = width - 2 * spacing.lg;
  const boxHeight = Math.round(height * 0.42);

  // T-347: the scene, when the content has what it needs and there is more than the founder page.
  const scene = useMemo(() => {
    if (TOUR === null || !model.pages.some((p) => p.kind === 'roads')) return null;
    const pack = getContentPack();
    const byId = new Map(pack.places.map((place) => [place.id, place]));
    const places = new Map<string, LonLat>();
    for (const place of pack.places) {
      const fence = place.geofences[0];
      if (fence !== undefined) places.set(place.id, [fence.lon, fence.lat]);
    }
    const geometry = tourScene({ regions: getRegions(), pack: TOUR, places, width, height: boxHeight });
    if (geometry === null) return null;
    const stamps = (ids: string[]): SceneStamp[] =>
      ids.flatMap((id) => {
        const place = byId.get(id);
        return place === undefined ? [] : [{ id, name: place.name, category: place.category }];
      });
    const landing = stamps(TOUR.landing);
    const passport = stamps(TOUR.passport);
    if (landing.length !== clocks.drops.length) return null;
    return { geometry, landing, passport, waiting: stamps(TOUR.waiting) };
  }, [model, width, boxHeight, clocks]);
  const progress = useMemo(
    () => scrollX.interpolate({ inputRange: [0, width], outputRange: [0, 1], extrapolate: 'extend' }),
    [scrollX, width]
  );
  const founderIndex = model.pages.findIndex((p) => p.kind === 'founder');

  // Each page's own moment, once it settles. Reduced motion shows the end of each.
  const reduceMotion = useRef(false);
  const running = useRef<Animated.CompositeAnimation | null>(null);
  const arrivedAt = useRef(-1);
  const arrive = useCallback(
    (to: number, again = false) => {
      if (scene === null || (to === arrivedAt.current && !again)) return;
      arrivedAt.current = to;
      running.current?.stop();
      running.current = null;
      const { draw, drops, heroBig } = clocks;
      if (reduceMotion.current || to >= 2) {
        draw.setValue(1);
        drops.forEach((drop) => drop.setValue(1));
        heroBig.setValue(0);
        return;
      }
      if (to === 0) {
        drops.forEach((drop) => drop.setValue(0));
        heroBig.setValue(1);
        draw.setValue(0);
        // After a beat: the tutorial's first frames are spent building it.
        running.current = Animated.timing(draw, {
          delay: DRAW_DELAY_MS,
          toValue: 1,
          duration: DRAW_MS,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        });
      } else {
        draw.setValue(1);
        drops.forEach((drop) => drop.setValue(0));
        heroBig.setValue(1);
        running.current = Animated.sequence([
          Animated.delay(LAND_DELAY_MS),
          Animated.stagger(
            LAND_STAGGER_MS,
            drops.map((drop) => Animated.spring(drop, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }))
          ),
          Animated.delay(300),
          Animated.timing(heroBig, { toValue: 0, duration: 450, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]);
      }
      running.current.start();
    },
    [scene, clocks]
  );
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!live) return;
        reduceMotion.current = reduce;
        arrive(0, true);
      });
    return () => {
      live = false;
      running.current?.stop();
    };
  }, [arrive]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.max(0, Math.min(model.pages.length - 1, Math.round(event.nativeEvent.contentOffset.x / width)));
    if (next !== page) setPage(next);
    arrive(next);
  };
  const goNext = () => {
    if (last) {
      onDone();
      return;
    }
    pager.current?.scrollTo({ x: (page + 1) * width, animated: true });
    setPage(page + 1);
    // Android does not always report the end of a scroll it was told to make.
    const next = page + 1;
    setTimeout(() => arrive(next), 380);
  };

  return (
    <View style={styles.root}>
      <View
        style={[styles.top, alone && styles.hidden]}
        pointerEvents={alone ? 'none' : 'auto'}
        accessibilityElementsHidden={alone}
        importantForAccessibility={alone ? 'no-hide-descendants' : 'auto'}
      >
        <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {model.pages.map((p, i) => (
            <View key={p.kind} style={[styles.bar, i <= page && styles.barOn]} />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onDone}
          style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
        >
          <Text style={styles.skipText}>{model.skip}</Text>
        </Pressable>
      </View>

      <View style={styles.pager}>
      {scene === null ? null : (
        <View style={[styles.sceneBox, { top: ART_TOP }]} pointerEvents="none">
          <TourSceneView
            scene={scene.geometry}
            progress={progress}
            clocks={clocks}
            landing={scene.landing}
            passport={scene.passport}
            waiting={scene.waiting}
            postmark={postmarkFor(Date.now())}
            passportTitle={t('passport.title')}
            passportCount={`${scene.landing.length + scene.passport.length} / ${passportPlacesNow(null).length}`}
            fadeFrom={founderIndex > 0 ? founderIndex - 1 : null}
          />
        </View>
      )}
      <Animated.ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        style={styles.pager}
      >
        {model.pages.map((p, i) => {
          let picture = null;
          if (p.kind === 'founder') {
            picture =
              founder === null ? null : (
                <MedalArt id="tour-founder" drawing={{ kind: 'founder', words: founder }} size={Math.min(boxWidth, boxHeight) * 0.8} />
              );
          } else if (scene !== null) {
            // The scene draws it; a tap here plays the page again.
            picture = (
              <Pressable style={StyleSheet.absoluteFill} onPress={() => arrive(i, true)} accessible={false} />
            );
          } else {
            const art = PICTURES[p.kind];
            const fit = Math.min(boxWidth, boxHeight * art.ratio);
            picture = <Image source={art.source} style={[styles.picture, { width: fit, height: fit / art.ratio }]} />;
          }
          return (
            <View key={p.kind} style={[styles.page, { width }]} accessible accessibilityLabel={alone ? `${p.title}. ${p.line}` : `${model.position(i + 1)}. ${p.title}. ${p.line}`}>
              <View style={[styles.art, { height: boxHeight }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {picture}
              </View>
              <Text style={styles.title}>{p.title}</Text>
              <Text style={styles.line}>{p.line}</Text>
            </View>
          );
        })}
      </Animated.ScrollView>
      </View>

      <View style={[styles.actions, { paddingBottom: foot }]}>
        <Pressable
          accessibilityRole="button"
          onPress={goNext}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>{last ? model.done : model.next}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingTop: TOP,
  },
  bars: { flex: 1, flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: '#D1D1D6' },
  barOn: { backgroundColor: colors.action },
  skip: { minHeight: MIN_TAP_TARGET, justifyContent: 'center', paddingHorizontal: spacing.sm },
  skipText: { color: colors.tint, fontSize: fontSize.body, fontWeight: '600' },
  pager: { flex: 1 },
  sceneBox: { position: 'absolute', left: 0, right: 0 },
  page: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: ART_TOP,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  art: { alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  picture: { borderRadius: 18 },
  title: {
    color: colors.text,
    fontSize: fontSize.cardTitle,
    lineHeight: fontSize.cardTitle * 1.2,
    fontWeight: '800',
    textAlign: 'center',
  },
  line: {
    color: colors.text,
    fontSize: fontSize.body,
    lineHeight: fontSize.body * 1.45,
    textAlign: 'center',
  },
  actions: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  primary: {
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MIN_TAP_TARGET / 2,
    backgroundColor: colors.action,
  },
  primaryText: { color: colors.actionText, fontSize: fontSize.body, fontWeight: '700' },
  pressed: { opacity: 0.75 },
  hidden: { opacity: 0 },
});
