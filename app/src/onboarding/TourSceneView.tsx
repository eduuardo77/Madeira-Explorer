/**
 * The tutorial's scene, drawn and moved (T-347). The geometry is
 * `tourScene.ts`; this puts it on screen and ties it to two kinds of time:
 *
 *   - **the pager's position** (`progress`, 0 at page 1, 2 at page 3), so the
 *     camera, the stamps' flight to the passport and the passport page follow
 *     the finger as it swipes;
 *   - **each page's own moment** after it settles (`clocks`): the roads drawing
 *     themselves, the three stamps landing one after another.
 *
 * Moves only what the native driver can (transforms and opacity), except the
 * roads' drawing, which is an SVG property and runs on the JS thread for its
 * two and a half seconds.
 */

import { useMemo } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { designFor } from '../passport/stampArt';
import type { Category } from '../content/contentPack';
import type { Postmark } from '../passport/stampArt';
import { TRACE_PAINT } from '../map/traceStyle';
import StampArt from '../ui/StampArt';
import { colors, fontSize } from '../ui/theme';
import { onScreen, type TourScene } from './tourScene';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The land, pale: the ground the roads and stamps sit on. */
const LAND = '#DCE6D6';
/** A soft halo under the roads, so they read as lit rather than drawn. */
const GLOW = '#F08A4B';
const PAPER = '#FBF6EA';
/** How far the land fades into the page at the scene's top and bottom. */
const EDGE = 28;
const PAPER_EDGE = '#E9DFC6';
const PAPER_INK = '#7D6E4E';

export type SceneStamp = { id: string; name: string; category: Category };

export type SceneClocks = {
  /** Page 1: the roads, 0 to 1. JS driver. */
  draw: Animated.Value;
  /** Page 2: each landing stamp, 0 to 1 with a spring's overshoot. Native driver. */
  drops: Animated.Value[];
  /** Page 2: the first stamp is big as it lands, then makes room (1 to 0). Native driver. */
  heroBig: Animated.Value;
};

export default function TourSceneView({
  scene,
  progress,
  clocks,
  landing,
  passport,
  waiting,
  postmark,
  passportTitle,
  passportCount,
  fadeFrom,
}: {
  scene: TourScene;
  progress: Animated.AnimatedInterpolation<number>;
  clocks: SceneClocks;
  landing: SceneStamp[];
  passport: SceneStamp[];
  waiting: SceneStamp[];
  postmark: Postmark | null;
  passportTitle: string;
  passportCount: string;
  /** The page after the scene's three (the founder page in Settings): the scene fades out towards it. Null when there is none. */
  fadeFrom: number | null;
}) {
  const { width: W, height: H, cameras } = scene;
  const at = (inputRange: number[], outputRange: number[]) =>
    progress.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

  // The whole scene, faded out towards a fourth page.
  const sceneOpacity = fadeFrom === null ? 1 : at([fadeFrom, fadeFrom + 0.6], [1, 0]);

  // --- the map layer, moved by the cameras -----------------------------------
  const mapStyle = {
    opacity: at([0, 1, 1.5, 2], [1, 1, 0.5, 0.45]),
    transform: [
      { translateX: at([0, 1, 2], cameras.map((c) => c.tx)) },
      { translateY: at([0, 1, 2], cameras.map((c) => c.ty)) },
      { scale: at([0, 1, 2], cameras.map((c) => c.scale)) },
    ],
  };
  const paint = TRACE_PAINT.light;
  const roads = useMemo(
    () =>
      scene.runs.map((run) => ({
        run,
        offset: clocks.draw.interpolate({ inputRange: [run.from, run.to], outputRange: [run.length, 0], extrapolate: 'clamp' }),
      })),
    [scene, clocks.draw]
  );

  // --- the stamps -----------------------------------------------------------
  // Drawn at the hero's size and scaled down, so the landing one is sharp.
  const BIG = Math.round(H * 0.4);
  const collected = [...landing, ...passport];
  const stampViews = collected.map((stamp, i) => {
    const isLanding = i < landing.length;
    const place = isLanding ? scene.landing[i] : scene.passport[i - landing.length];
    const restScale = i === 0 ? 0.62 : 0.5;
    const lift = (BIG * restScale) / 2;
    const [x0, y0] = onScreen(cameras[0], W, H, place.x, place.y);
    const [x1, y1] = onScreen(cameras[1], W, H, place.x, place.y);
    const slot = scene.slots[i];
    const slotScale = scene.slotStamp / BIG;
    const x = at([0, 1, 2], [x0, x1, slot.x]);
    const y = at([0, 1, 2], [y0 - lift, y1 - lift, slot.y]);
    const scaleByPage = at([0, 1, 2], [restScale, restScale, slotScale]);
    // A landing stamp shows once it has landed; the passport's other two come in on the way to page 3.
    const shown = isLanding ? clocks.drops[i] : at([1.2, 1.7], [0, 1]);
    const near = at([0.3, 0.9], [0, 1]);
    const boost =
      i === 0
        ? Animated.add(1, Animated.multiply(Animated.multiply(clocks.heroBig, 0.55), at([1, 1.5], [1, 0])))
        : 1;
    const scale = Animated.multiply(Animated.multiply(shown, scaleByPage), boost);
    return (
      <Animated.View
        key={stamp.id}
        pointerEvents="none"
        style={[
          styles.stamp,
          {
            width: BIG,
            height: BIG,
            marginLeft: -BIG / 2,
            marginTop: -BIG / 2,
            opacity: isLanding
              ? Animated.multiply(near, clocks.drops[i].interpolate({ inputRange: [0, 0.2], outputRange: [0, 1], extrapolate: 'clamp' }))
              : shown,
            transform: [
              { translateX: x },
              { translateY: y },
              { scale },
              { rotate: clocks.drops[i % clocks.drops.length].interpolate({ inputRange: [0, 1], outputRange: [isLanding ? '-14deg' : '0deg', '0deg'] }) },
            ],
          },
        ]}
      >
        <StampArt
          placeId={`tour-${stamp.id}`}
          design={designFor(stamp.id, stamp.category)}
          name={stamp.name}
          collected
          postmark={postmark}
          size={BIG}
        />
      </Animated.View>
    );
  });

  // --- the passport page ----------------------------------------------------
  const { card } = scene;
  const cardStyle = {
    left: card.x,
    top: card.y,
    width: card.width,
    height: card.height,
    opacity: at([1.25, 1.85], [0, 1]),
    transform: [{ translateY: at([1, 2], [36, 0]) }],
  };

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.scene, { width: W, height: H, opacity: sceneOpacity }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[StyleSheet.absoluteFill, mapStyle]}>
        <Svg width={W} height={H}>
          <G transform={`translate(${scene.islandShift} 0)`} fill={LAND} stroke={LAND} strokeWidth={1} strokeLinejoin="round">
            {scene.island.map((d, i) => (
              <Path key={i} d={d} />
            ))}
          </G>
          {roads.map(({ run, offset }, i) => (
            <G key={i}>
              <AnimatedPath d={run.d} fill="none" stroke={GLOW} strokeOpacity={0.35} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[run.length, run.length]} strokeDashoffset={offset} />
              <AnimatedPath d={run.d} fill="none" stroke={paint.casingColor} strokeOpacity={paint.casingOpacity} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[run.length, run.length]} strokeDashoffset={offset} />
              <AnimatedPath d={run.d} fill="none" stroke={paint.coreColor} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[run.length, run.length]} strokeDashoffset={offset} />
            </G>
          ))}
        </Svg>
      </Animated.View>

      {/* The close-up's land meets the scene's edges: fade it into the page there, not a cut. */}
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="tour-edge" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
            <Stop offset={EDGE / H} stopColor={colors.background} stopOpacity={0} />
            <Stop offset={1 - EDGE / H} stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={H} fill="url(#tour-edge)" />
      </Svg>

      <Animated.View style={[styles.card, cardStyle]}>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>{passportTitle.toUpperCase()}</Text>
          <Text style={styles.cardCount}>{passportCount}</Text>
        </View>
        {waiting.map((stamp, i) => {
          const slot = scene.slots[collected.length + i];
          if (slot === undefined) return null;
          return (
            <View
              key={stamp.id}
              style={{
                position: 'absolute',
                left: slot.x - card.x - scene.slotStamp / 2,
                top: slot.y - card.y - scene.slotStamp / 2,
              }}
            >
              <StampArt placeId={`tour-wait-${stamp.id}`} design={designFor(stamp.id, stamp.category)} name={stamp.name} collected={false} size={scene.slotStamp} />
            </View>
          );
        })}
      </Animated.View>

      {stampViews}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  stamp: { position: 'absolute', left: 0, top: 0 },
  card: {
    position: 'absolute',
    borderRadius: 20,
    backgroundColor: PAPER,
    borderWidth: 1,
    borderColor: PAPER_EDGE,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10 },
  cardTitle: { color: PAPER_INK, fontSize: fontSize.small, fontWeight: '700', letterSpacing: 1.6 },
  cardCount: { color: PAPER_INK, fontSize: fontSize.small, fontWeight: '600' },
});
