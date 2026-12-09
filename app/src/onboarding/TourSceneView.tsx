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
 * ⚠ EVERYTHING MOVES ON THE NATIVE DRIVER, AND NO SVG CHANGES WHILE IT DOES
 * (found on the P30, 6 Dec: "laggy and not smooth", page 1 the worst). The
 * first version drew the roads by animating 45 paths' dash offsets: every
 * frame re-rendered the whole drawing on the UI thread, 94% of frames late on
 * the emulator, median 77 ms. And react-native-svg on Android draws into a
 * bitmap, so a 2.3x camera zoom enlarged pixels. Now the drawings are static:
 *
 *   - the roads light up in five groups, each its own drawing faded in
 *     (`ROAD_GROUPS`), on a hardware layer;
 *   - the close-up is a second drawing made at the close-up's own scale,
 *     crossfaded in as the camera arrives, so page 2 is sharp;
 *   - only transforms and opacity animate.
 */

import { useMemo, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { placeDesign } from '../ui/placeDesign';
import type { Category } from '../content/contentPack';
import type { Postmark } from '../passport/stampArt';
import { TRACE_PAINT } from '../map/traceStyle';
import StampArt from '../ui/StampArt';
import { colors, fontSize } from '../ui/theme';
import { onScreen, type TourScene } from './tourScene';

/** The roads light up in this many groups, in the order the route was driven. */
const ROAD_GROUPS = 5;

/** The land, pale: the ground the roads and stamps sit on. */
const LAND = '#D9E5D1';
/** A soft halo under the roads, so they read as lit rather than drawn. */
const GLOW = '#F08A4B';
const COAST = '#B7C8AC';
const PAPER = '#FBF6EA';
/** How far the land fades into the page at the scene's top and bottom. */
const EDGE = 28;
const PAPER_EDGE = '#E9DFC6';
const PAPER_INK = '#7D6E4E';

export type SceneStamp = { id: string; name: string; category: Category };

export type SceneClocks = {
  /** Page 1: the roads lighting up, 0 to 1. Native driver. */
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

  // --- the map, moved by the cameras ----------------------------------------
  // Two drawings of it: the whole island at scale 1 (pages 1 and 3) and the
  // close-up drawn at its own scale (page 2), each moved so it sits where the
  // camera puts it, and crossfaded where the camera changes hands.
  const close = cameras[1];
  const wholeStyle = {
    opacity: at([0.35, 0.85, 1.15, 1.6], [1, 0, 0, 1]),
    transform: [
      { translateX: at([0, 1, 2], cameras.map((c) => c.tx)) },
      { translateY: at([0, 1, 2], cameras.map((c) => c.ty)) },
      { scale: at([0, 1, 2], cameras.map((c) => c.scale)) },
    ],
  };
  // The close-up drawing shows map point m where `close` would; moved by V so
  // it lands where the camera of the moment does: V scale z/z1, V translate T - (z/z1) T1.
  const closeStyle = {
    opacity: at([0.35, 0.85, 1.15, 1.6], [0, 1, 1, 0]),
    transform: [
      { translateX: at([0, 1, 2], cameras.map((c) => c.tx - (c.scale / close.scale) * close.tx)) },
      { translateY: at([0, 1, 2], cameras.map((c) => c.ty - (c.scale / close.scale) * close.ty)) },
      { scale: at([0, 1, 2], cameras.map((c) => c.scale / close.scale)) },
    ],
  };
  const closeBox = [
    W / 2 + (-W / 2 - close.tx) / close.scale,
    H / 2 + (-H / 2 - close.ty) / close.scale,
    W / close.scale,
    H / close.scale,
  ].map((v) => v.toFixed(2)).join(' ');
  const groups = useMemo(() => {
    const out: string[][] = Array.from({ length: ROAD_GROUPS }, () => []);
    for (const run of scene.runs) out[Math.min(ROAD_GROUPS - 1, Math.floor(run.from * ROAD_GROUPS))].push(run.d);
    return out.map((ds) => ds.join(' '));
  }, [scene]);
  const island = (
    <>
      {/* The coast: each municipality stroked wide under the fills, so only the outer edge shows. */}
      <G transform={`translate(${scene.islandShift} 0)`} fill={COAST} stroke={COAST} strokeWidth={2.2} strokeLinejoin="round">
        {scene.island.map((d, i) => <Path key={i} d={d} />)}
      </G>
      <G transform={`translate(${scene.islandShift} 0)`} fill={LAND} stroke={LAND} strokeWidth={0.8} strokeLinejoin="round">
        {scene.island.map((d, i) => <Path key={i} d={d} />)}
      </G>
    </>
  );
  const paint = TRACE_PAINT.light;
  const roadPaths = (d: string): ReactNode => (
    <>
      <Path d={d} fill="none" stroke={GLOW} strokeOpacity={0.35} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={d} fill="none" stroke={paint.casingColor} strokeOpacity={paint.casingOpacity} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <Path d={d} fill="none" stroke={paint.coreColor} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
  const mapOpacity = at([1.5, 2], [1, 0.45]);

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
          design={placeDesign(stamp.id, stamp.category)}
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
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: mapOpacity }]}>
        <Animated.View style={[StyleSheet.absoluteFill, wholeStyle]} renderToHardwareTextureAndroid>
          <Svg width={W} height={H}>{island}</Svg>
          {groups.map((d, k) => (
            <Animated.View
              key={k}
              renderToHardwareTextureAndroid
              style={[
                StyleSheet.absoluteFill,
                { opacity: clocks.draw.interpolate({ inputRange: [k / ROAD_GROUPS, (k + 1) / ROAD_GROUPS], outputRange: [0, 1], extrapolate: 'clamp' }) },
              ]}
            >
              <Svg width={W} height={H}>{roadPaths(d)}</Svg>
            </Animated.View>
          ))}
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, closeStyle]} renderToHardwareTextureAndroid>
          <Svg width={W} height={H} viewBox={closeBox}>
            {island}
            {roadPaths(groups.join(' '))}
          </Svg>
        </Animated.View>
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
              <StampArt placeId={`tour-wait-${stamp.id}`} design={placeDesign(stamp.id, stamp.category)} name={stamp.name} collected={false} size={scene.slotStamp} />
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
