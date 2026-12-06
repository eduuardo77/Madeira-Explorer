/**
 * The first-run tutorial (T-320, D-113): three pages swiped after the welcome
 * card, the founder page alone after *Ready* (`part`), and all of it again from
 * Settings.
 *
 * What it says is `tourModel.ts`; this reads the inputs (content, the founder
 * window, the launch price) and draws the pages. Nothing here asks for a
 * permission or sells: every page has *Saltar*, and the last button only moves
 * on (D-008, D-041). The pictures come from the demo month (`app/assets/tour/`,
 * T-317): the roads are the video's own renderer, the whole island top down at
 * the trip's end with the overlay cleared (T-346, "© OpenStreetMap" added as
 * the video carries it), the passport a crop of whole stamps from *Ver tudo*.
 * No words of their own beyond place names, so one set serves every language;
 * the founder stamp is drawn, as on the unlock sheet.
 */

import { useMemo, useRef, useState } from 'react';
import {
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
import { getContentPack } from '../content/poiCatalogue';
import { FREE_STAMP_ALLOWANCE } from '../entitlement/freeTier';
import { founderWindowEndMs, founderWindowOpen, founderYear } from '../entitlement/founder';
import { deviceLanguage, t } from '../i18n';
import type { FounderWords } from '../passport/medalArt';
import { passportPlacesNow } from '../progress/islandGateStore';
import MedalArt from '../ui/MedalArt';
import { colors, fontSize, MIN_TAP_TARGET, spacing } from '../ui/theme';
import { tourModel, type TourInput, type TourPart, type TourPictureName } from './tourModel';

const PICTURES: Record<Exclude<TourPictureName, 'founder'>, { source: ImageSourcePropType; ratio: number }> = {
  roads: { source: require('../../assets/tour/roads.jpg'), ratio: 1080 / 742 },
  stamp: { source: require('../../assets/tour/stamp.jpg'), ratio: 720 / 606 },
  passport: { source: require('../../assets/tour/passport.jpg'), ratio: 810 / 800 },
};

const TOP = (StatusBar.currentHeight ?? 0) + spacing.lg;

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
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollView>(null);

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

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / width);
    if (next !== page) setPage(Math.max(0, Math.min(model.pages.length - 1, next)));
  };
  const goNext = () => {
    if (last) {
      onDone();
      return;
    }
    pager.current?.scrollTo({ x: (page + 1) * width, animated: true });
    setPage(page + 1);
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

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.pager}
      >
        {model.pages.map((p, i) => {
          let picture = null;
          if (p.kind === 'founder') {
            picture =
              founder === null ? null : (
                <MedalArt id="tour-founder" drawing={{ kind: 'founder', words: founder }} size={Math.min(boxWidth, boxHeight) * 0.8} />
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
      </ScrollView>

      <View style={styles.actions}>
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
  page: {
    flex: 1,
    justifyContent: 'center',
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
  actions: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg },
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
