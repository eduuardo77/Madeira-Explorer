/**
 * The passport (T-074) — the second shareable screen.
 *
 * ORGANISED BY CATEGORY, ALWAYS FIVE ROWS (D-027)
 * ----------------------------------------------
 * Viewpoints · Levadas · Villages · Beaches · Landmarks. There is deliberately
 * no "Other": a place that fits nowhere is a signal about the place, not a
 * missing row (D-027). Empty categories still render, because a passport whose
 * pages appear and disappear as you travel is not a passport — the fixed set
 * of pages to fill *is* the metaphor (CONTEXT §4.2).
 *
 * Region progress is not here. It belongs on the map screen, doing the "where
 * should I go next" job (D-027).
 *
 * A STAMP IS A DOOR BACK TO THE MAP (T-115, D-052 revised)
 * -------------------------------------------------------
 * Tapping one opens its card — the same card the map shows — with *Show on
 * map*, which draws the place's course on the map. This is the project lead's
 * instruction of 2026-08-13, and it replaced a layer of dots drawn over every
 * curated place: the map belongs to the trace (D-032), and the way to ask about
 * a place is to ask about the stamp you earned there. There is no *Directions*
 * button and there was one for a day: *we aren't a navigator*.
 *
 * A ROW SWIPES; "SEE ALL" OPENS IT (project lead, 2026-08-14)
 * ----------------------------------------------------------
 * With 80 curated places the five wrapped grids were one very long page, and
 * the hero — the number you came to see — scrolled away before the second
 * category. Each row is now a **single horizontal strip** you swipe, with the
 * next sticker deliberately half-visible at the edge so it reads as "there are
 * more" rather than as "that is all of them", and a **See all** that unwraps
 * that row into the grid this file drew before.
 *
 * ⚠ The grid did not go away, and that matters: *See all* is the only way to
 * survey a category, and D-058's point — the uncollected places are the
 * recommendations — needs a view where you can see them all at once.
 *
 * THE LEVADA ROW IS DIFFERENT IN KIND
 * -----------------------------------
 * Every other category means *you arrived somewhere*. A levada means *you
 * walked the whole thing* — both endpoints verified (D-009, D-037). It is the
 * hardest stamp to earn and the design brief says it should look like it, so
 * it carries a marker the others do not.
 *
 * PRESENTATIONAL ON PURPOSE
 * -------------------------
 * Props in, pixels out — no database, no clock. That is what lets the design
 * workbench (`App.web.tsx`) mount it against fixtures and answer T-081 —
 * *legible with 3 stamps and with 200* — in a browser, in seconds.
 */

import { memo, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import type { Category } from '../content/contentPack';
import { TILT_FIT } from '../passport/stampArt';
import { placeDesign } from './placeDesign';
import {
  drawnWindow,
  MEDAL_TILE_SIZES,
  stripStampSize,
  type StripGeometry,
} from '../passport/stripLayout';
import type { ConfirmationPrompt } from '../progress/stampConfirmation';
import type { TripProgress } from '../progress/tripProgress';
import type { StampAward } from '../storage/types';
import type { FounderWords, SetMedalWords } from '../passport/medalArt';
import MedalArt from './MedalArt';
import Padlock from './Padlock';
import StampArt from './StampArt';
import { showcase } from '../entitlement/unlockSheet';
import UnlockNudge from './UnlockNudge';
import { postmarkFor } from './postmark';
import { deviceLanguage, n, t } from '../i18n';
import { DATE_LOCALES } from '../i18n/languages';
import type { StringKey } from '../i18n/strings';
import ChevronMark from './ChevronMark';
import PassportIsland, { IslandMark, type PassportIslandData } from './PassportIsland';
import { album, colors, fontSize, MIN_TAP_TARGET, radius, spacing } from './theme';
import { growTouch } from './touchArea';

/**
 * The strip a row scrolls in, for `stripStampSize` (T-219): its visible width,
 * the content's leading padding, and the gap between stickers (the same numbers
 * as `stripContent` and its `gap`).
 *
 * ⚠ **The width is the strip's own, measured, not the window's.** The first
 * version took the window and subtracted the page padding, and the workbench
 * showed it wrong twice over: the screen sits in a fixed 390 dp frame whatever
 * the window, and on the web a vertical scrollbar takes 15 dp of that. Until
 * the strip has been laid out, the window less the page padding is the
 * estimate, and on a phone the two agree.
 */
export function stripGeometry(measuredStrip: number | null, windowWidth: number): StripGeometry {
  return {
    stripWidth: measuredStrip ?? windowWidth - 2 * spacing.md,
    leading: spacing.md,
    gap: spacing.sm,
  };
}

/**
 * A locked stamp's padlock, as a share of the cell (A9, 31 Oct 2026): the
 * proportion of the new-stamp pop-up's (56 dp on a 196 dp stamp), so a locked
 * stamp looks the same in the passport as when it was earned.
 */
export const LOCK_SHARE = 56 / 196;
/** The frost on a locked stamp, as on the pop-up, the medals and the unlock sheet. */
export const LOCKED_BLUR = 3.4;

/**
 * What each row is called, in the user's words.
 *
 * The plural display names live here rather than in the content pack because
 * they are **UI**, and the app is English-only (CONTEXT §1). Place names are
 * the opposite case — those are content, and render in Portuguese.
 */
/**
 * ⚠ A function, not a constant (T-160). A module-level object would be built
 * once at import, before the device language is known, and every user would get
 * whichever language happened to load first.
 */
/** T-191: one whole sentence per category, so the article agrees with its noun. */
const SEE_ALL_KEYS = {
  viewpoint: 'passport.a11y.seeAll.viewpoint',
  levada: 'passport.a11y.seeAll.levada',
  village: 'passport.a11y.seeAll.village',
  beach: 'passport.a11y.seeAll.beach',
  landmark: 'passport.a11y.seeAll.landmark',
} as const satisfies Record<Category, StringKey>;

const categoryLabel = (category: Category): string =>
  ({
    viewpoint: t('passport.category.viewpoint'),
    levada: t('passport.category.levada'),
    village: t('passport.category.village'),
    beach: t('passport.category.beach'),
    landmark: t('passport.category.landmark'),
  })[category];

/**
 * How many stickers a row may hold before *See all* is worth offering.
 *
 * Three fit across a 360 dp phone at the strip's sticker size, so four is the
 * first count that genuinely scrolls. Below that the strip already shows everything and the
 * button would expand a row into the identical row.
 *
 * ⚠ A constant rather than a measurement. `onLayout` would be exact and would
 * also arrive a frame late, and this project has already paid for one
 * measured-inset-arrives-late bug (the card that overlapped the passport
 * button, 2026-08-13). The cost of being wrong here is a button that opens a
 * row you could already see.
 */
const MIN_STAMPS_FOR_SEE_ALL = 4;

/**
 * What *See all* has to be pressed by, given that it is two small words.
 *
 * ⚠ **It was `spacing.sm` on every side, and that was not enough.** The word
 * renders as a **41 × 19 dp** box, so eight all round made a **57 × 35** target
 * against the 60 dp `MIN_TAP_TARGET` that D-015 chose over the platform's 44 —
 * failing in both directions, on the one control an older user needs in order
 * to see a whole category.
 *
 * ⚠ **No measurement could have caught it, and one was run.** T-113 measured
 * every control in the workbench and found nothing, because `hitSlop` is a
 * prop rather than a style: react-native-web does not render it, so the DOM
 * shows the *word*, not the target. The workbench sees 41 × 19 whatever this
 * value is. It is the same shape as T-145 — the thing under test was not the
 * thing that ships.
 *
 * The numbers are asymmetric because the room is. Measured at both 320 and
 * 390 dp: **32 dp of clear header above, 24 dp to the first sticker below,
 * 21 dp to the screen edge on the right.** These leave ~8 dp of clearance on
 * each side, so a grown target still cannot become a mis-tap for a sticker —
 * which is the failure the two bottom controls are separated to avoid, one
 * screen along.
 */
const SEE_ALL_HIT_SLOP = { top: 24, bottom: 17, left: 12, right: 12 };
/** T-325: the island mark is 96 x 54 drawn, the close button 36 round: both grown to 60 (D-015). */
const ISLAND_MARK_SLOP = { top: 3, bottom: 3, left: 0, right: 0 };
const ISLAND_CLOSE_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };


/**
 * A place in the collection, earned or not (T-070, D-058).
 *
 * ⚠ **Every curated place appears here, not only the collected ones.** The
 * project lead asked for that on 2026-08-14, and it closes a hole this app has
 * had since the map's place markers were deleted (D-052): there was no way to
 * see somewhere you had *not* been, so a user on day one had an empty passport
 * and nothing to aim at.
 *
 * CONTEXT §4.1 already said this in as many words — *the uncollected places
 * are the recommendations* — and `stampArt.ts` has drawn a muted version since
 * T-070. The passport was the only thing that never asked for them.
 */
export type PassportStamp = {
  placeId: string;
  name: string;
  category: Category;
  /** False draws the muted design (`stampArt.ts`); the cell says "not collected yet". */
  collected: boolean;
  /**
   * Earned, kept forever, and behind the unlock (T-155, D-089).
   *
   * ⚠ **A third state, and it had to be.** The cheap implementation of a free
   * tier is to draw an earned-but-unpaid stamp as *not collected*, and that is
   * the app telling the user they did not go somewhere they went. This project
   * does not do that anywhere else — T-149 refuses to ask twice about a walk
   * for the same reason — so a locked stamp keeps the muted drawing but says
   * what it is: yours, and not shown yet.
   */
  locked?: boolean;
};

/** One line of the passport's list of trips (T-261). */
export type PassportTripRow = {
  id: number;
  /** "24 de setembro a 7 de outubro de 2026". */
  dates: string;
  /** "3 dias de passeio · 3 carimbos". */
  detail: string;
};

export type PassportViewProps = {
  progress: TripProgress;
  /**
   * A stamp was tapped. Absent in the workbench, where there is nowhere to go.
   */
  onSelectStamp?: (stamp: PassportStamp) => void;
  /** Awarded stamps, any order. Used for counts per row and for the dates. */
  awards: StampAward[];
  /**
   * Every curated place, with its name and whether it has been collected, so
   * the real artwork can be drawn (T-070). Falls back to nothing when the
   * caller has not resolved them — the row counts still come from `progress`,
   * so a passport with no names is a passport with no stickers rather than a
   * broken screen.
   */
  stamps?: PassportStamp[];
  /**
   * The one walk the app wants settled (T-149, D-065), or absent.
   *
   * ⚠ **Above the rows and below the hero, on purpose.** It is a question the
   * app is asking *the user*, so burying it under five category rows would
   * mean it is never seen; putting it above the hero would mean the passport
   * greets you with a chore instead of your number. It is also the only thing
   * on this screen that is ever more than one tap deep.
   */
  confirmation?: ConfirmationPrompt;
  onConfirm?: (placeId: string) => void;
  onDecline?: (placeId: string) => void;
  /**
   * Watch the trip back (T-105e, OD-12). Absent when the trip has no trace to
   * play, and in the workbench.
   *
   * ⚠ **Offered with or without a stamp (T-217).** It used to wait for the
   * first stamp, on the belief that before it there was no film; there was, and
   * the second review (N2) found a day walked without reaching a place that
   * nobody could watch.
   */
  onWatch?: () => void;
  /**
   * The trip in figures, worded by the screen (T-262, the lead's option A):
   * this trip's road lit and days, and all trips' road when it differs.
   * Absent until there is road lit, and in the workbench.
   */
  stats?: {
    trip: string;
    total: string | null;
    /** The trip's road lit, "412 km": the header's second column (T-325). */
    distance: string;
    /** "6 dias de passeio", or null before a day is counted. */
    days: string | null;
  };
  /**
   * The island beside the title, and the map it opens into (T-325). Absent in
   * the workbench and wherever the content has no outlines.
   */
  island?: PassportIslandData;
  /**
   * End the open trip by hand (T-204, D-088). Absent when no trip is open, and
   * in the workbench. The screen owns the confirmation.
   */
  onEndTrip?: () => void;
  /**
   * The trips worth listing, newest first (T-261, `tripList.ts`), already
   * worded by the screen. The section shows only with two or more: with one,
   * *Ver a tua viagem* above is the whole list.
   */
  trips?: PassportTripRow[];
  onOpenTrip?: (tripId: number) => void;
  /**
   * The locked stamps, for the reminder card under the number (D-097, R1).
   * The card shows when there is at least one, or `freeLeft` is given, and
   * `onUnlock` is given; the screen gives it only where something can be
   * bought (never a beta build).
   */
  waiting?: PassportStamp[];
  /** A medal was tapped: show its set (`MedalSetSheet`). */
  onOpenMedal?: (medal: MedalTile) => void;
  /** Free stamps still to come; absent once the passport is bought (D-105). */
  freeLeft?: number;
  onUnlock?: () => void;
  /**
   * The founder stamp, for a buyer inside the window (T-233), or absent. Its
   * own Medals section, under the places: it is not a place and is never in
   * the count or the rank (OQ-2).
   */
  founder?: FounderCard;
  /** The set medals (T-235), in the order to show them; absent or empty shows none. */
  medals?: MedalTile[];
  /** The page's name: the passport's own, or an island's (D-109). */
  title?: string;
  /**
   * Islands with a passport of their own, as cards at the foot of the page,
   * under the medals (D-109, option B, amended 2026-10-27): the island shown
   * from day one, apart from this page's count.
   */
  islands?: IslandCard[];
};

/** A card that opens an island's own passport (D-109). */
export type IslandCard = {
  id: string;
  name: string;
  /** "0 de 6 lugares", worded by the screen. */
  count: string;
  /** The island's outline as a medal, silver while unfinished. */
  emblem: SetMedalWords;
  /** The last line, worded by the screen (`islandCardLine`, N22). */
  line: string;
  /** Grey before buying; link blue once the island is included. */
  lineMuted: boolean;
  onOpen: () => void;
};

/** The founder stamp's card: what its face says, and the purchase day, written out. */
export type FounderCard = { words: FounderWords; boughtOn: string };

/** One set medal on the shelf, with its words already worked out by the screen. */
export type MedalTile = {
  id: string;
  words: SetMedalWords;
  /** The set's name: the municipality, or the category's plural. */
  name: string;
  /** "6 de 14", or the day it was completed, or that it waits for the unlock. */
  detail: string;
  /** Complete on a passport not yet unlocked (D-089): frosted, and a tap opens the sheet. */
  locked: boolean;
  /** The set's places, in content order: what a tap on the medal shows. */
  placeIds: string[];
  collected: number;
  total: number;
};

/** The founder stamp's size in its card, near a passport stamp's. */
const MEDAL_SIZE = 84;
/** A medal on the shelf: three to a row on a 360 dp phone. */
const SHELF_MEDAL_SIZE = 76;


/**
 * The Medals section (T-233, T-235): the founder stamp's card, then a shelf of
 * the set medals. Under the places, and outside their count and rank (OQ-2).
 */
function MedalsSection({
  founder,
  medals,
  onOpenMedal,
}: {
  founder: FounderCard | undefined;
  medals: MedalTile[];
  onOpenMedal: ((medal: MedalTile) => void) | undefined;
}) {
  // One swipeable row, as the stamp strips are (the lead, 2026-10-21: four
  // rows of medals took too much of the page), with the next medal cut at the
  // edge and only those on screen drawn (`drawnWindow`).
  const windowWidth = useWindowDimensions().width;
  const [ownWidth, setOwnWidth] = useState<number | null>(null);
  const geometry = stripGeometry(ownWidth, windowWidth);
  const tile = stripStampSize(geometry, MEDAL_TILE_SIZES);
  const scrollX = useRef(0);
  const [, setWindowMoved] = useState(0);
  const drawn = drawnWindow(scrollX.current, tile, geometry, medals.length);
  const follow = (x: number) => {
    scrollX.current = x;
    const next = drawnWindow(x, tile, geometry, medals.length);
    if (next?.first !== drawn?.first || next?.last !== drawn?.last) {
      setWindowMoved((count) => count + 1);
    }
  };
  return (
    <View style={styles.section}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowTitle} accessibilityRole="header">
          {t('passport.medals')}
        </Text>
      </View>
      {founder === undefined ? null : <FounderCardView founder={founder} />}
      {medals.length === 0 ? null : (
        <View style={styles.shelf}>
          <ScrollView
            horizontal
            onLayout={(event) => setOwnWidth(event.nativeEvent.layout.width)}
            onScroll={(event) => follow(event.nativeEvent.contentOffset.x)}
            scrollEventThrottle={32}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripContent}
          >
            {medals.map((medal, index) => (
              <MedalShelfTile
                key={medal.id}
                medal={medal}
                onOpen={onOpenMedal}
                width={tile}
                draws={drawn !== null && index >= drawn.first && index <= drawn.last}
              />
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function FounderCardView({ founder }: { founder: FounderCard }) {
  const name = t('medal.founder.name');
  const detail = t('medal.founder.detail', { date: founder.boughtOn });
  return (
    <View style={styles.medalCard} accessible accessibilityLabel={`${name}. ${detail}`}>
      <MedalArt id="founder" drawing={{ kind: 'founder', words: founder.words }} size={MEDAL_SIZE} />
      <View style={styles.medalWords}>
        <Text style={styles.medalName}>{name}</Text>
        <Text style={styles.medalDetail}>{detail}</Text>
      </View>
    </View>
  );
}

/**
 * One set medal: the drawing, its name, and how far it has got. A locked one
 * is frosted under the padlock, as a locked stamp is, and a tap offers the
 * unlock (D-097); every other tile is read, not pressed.
 */
function MedalShelfTile({
  medal,
  onOpen,
  width,
  draws,
}: {
  medal: MedalTile;
  /** The tile's width in the row, in dp (`stripStampSize`). */
  width: number;
  /** Off screen, the tile keeps its words and its place but not its drawing. */
  draws: boolean;
  /** Opens the set's sheet (`MedalSetSheet`); absent where there is nowhere to go. */
  onOpen: ((medal: MedalTile) => void) | undefined;
}) {
  const label = `${medal.name}. ${medal.detail}`;
  const body = (
    <>
      <View style={{ width: SHELF_MEDAL_SIZE, height: SHELF_MEDAL_SIZE }}>
        {draws ? (
          <MedalArt
            id={medal.id}
            drawing={{ kind: 'set', words: medal.words }}
            size={SHELF_MEDAL_SIZE}
            blur={medal.locked ? 3.4 : undefined}
          />
        ) : null}
        {medal.locked && draws ? (
          <View style={styles.medalLock}>
            <Padlock size={30} />
          </View>
        ) : null}
      </View>
      <Text style={styles.shelfName} numberOfLines={2}>
        {medal.name}
      </Text>
      <Text style={styles.shelfDetail}>{medal.detail}</Text>
    </>
  );
  if (onOpen === undefined) {
    return (
      <View style={[styles.shelfTile, { width }]} accessible accessibilityLabel={label}>
        {body}
      </View>
    );
  }
  // The lead, 2026-10-17: any medal, a tap shows its stamps, collected and
  // missing; a locked one's sheet offers the unlock as well (D-097).
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('passport.medal.showStamps')}
      onPress={() => onOpen(medal)}
      style={({ pressed }) => [styles.shelfTile, { width }, pressed && styles.seeAllPressed]}
    >
      {body}
    </Pressable>
  );
}

export function CategoryRow({
  initiallyExpanded = false,
  title,
  seeAllLabel,
  collected,
  total,
  stamps,
  awardedAt,
  stampSize,
  onStripWidth,
  onSelectStamp,
}: {
  /** Open as the full grid, as in a medal's sheet. */
  initiallyExpanded?: boolean;
  /** The row's heading: a category, or a medal's set. */
  title: string;
  /** What "See all" says to a screen reader. */
  seeAllLabel: string;
  collected: number;
  total: number;
  stamps: PassportStamp[];
  /** When each collected place was earned, for its postmark (option E). */
  awardedAt: ReadonlyMap<string, number>;
  /** The sticker's cell, in dp (`stripLayout.ts`). */
  stampSize: number;
  /** The strip's measured width, which `stampSize` is computed from. */
  onStripWidth: (width: number) => void;
  onSelectStamp?: (stamp: PassportStamp) => void;
}) {

  // Empty means *no places curated in this category at all* — not "none
  // collected". A category with places to aim at always shows them (D-058).
  const isEmpty = stamps.length === 0;

  // Collapsed by default, per row, and not remembered. A passport you reopen
  // looks the way it looked the first time; the hero is at the top and the five
  // categories are all on one screen.
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const canExpand = stamps.length >= MIN_STAMPS_FOR_SEE_ALL;

  // ⚠ In the strip, what you earned comes first. The collapsed row shows about
  // three and a half stickers, and with 18 landmarks in pack order the one you
  // actually collected sat half off the edge — the reward (D-046) hidden behind
  // a swipe, underneath places you have never been.
  //
  // The expanded grid deliberately keeps pack order: that view is the survey
  // D-058 asks for, and a list that reorders itself as you collect is a list
  // you cannot find anything in twice.
  const ordered = expanded
    ? stamps
    : [
        ...stamps.filter((stamp) => stamp.collected),
        ...stamps.filter((stamp) => !stamp.collected),
      ];

  // Review of 19 Oct, N2: in the strip, only the stickers on screen, the
  // peeking one and one each side are drawn (`drawnWindow`). Every cell stays,
  // with its label and its tap, so the strip scrolls and reads as before; the
  // grid, opened on purpose, draws them all.
  const windowWidth = useWindowDimensions().width;
  const [ownWidth, setOwnWidth] = useState<number | null>(null);
  const geometry = stripGeometry(ownWidth, windowWidth);
  // The scroll position in a ref, and a render only when the window moves,
  // not at every scroll event. Computed at each render, so it follows the
  // strip's measured width and the sticker size as they arrive.
  const scrollX = useRef(0);
  const [, setWindowMoved] = useState(0);
  const drawn = drawnWindow(scrollX.current, stampSize, geometry, ordered.length);
  const follow = (x: number) => {
    scrollX.current = x;
    const next = drawnWindow(x, stampSize, geometry, ordered.length);
    if (next?.first !== drawn?.first || next?.last !== drawn?.last) {
      setWindowMoved((count) => count + 1);
    }
  };

  const cells = ordered.map((stamp, index) => {
    const draws = expanded || (drawn !== null && index >= drawn.first && index <= drawn.last);
    // ⚠ A9 (31 Oct 2026, D-075 amended): locked draws the artwork in colour
    // under frost with a padlock in the middle, as the new-stamp pop-up (E3),
    // the medals and the unlock sheet already did. It drew the muted drawing
    // of a place never visited, with a 12 dp lock in a corner, and on the P30
    // the two read the same. The frost still keeps the artwork, the thing
    // being sold (D-046), from being given away.
    const locked = stamp.locked === true;

    return (
      // The cell is at least 76 dp, well over D-015's 60, which is why the
      // sticker itself is the tap target rather than a button beside it.
      <Pressable
        key={stamp.placeId}
        accessibilityRole="button"
        accessibilityLabel={
          locked
            ? t('passport.locked.a11y', { name: stamp.name })
            : stamp.collected
              ? t('passport.a11y.stampCollected', { name: stamp.name })
              : t('passport.a11y.stampUncollected', { name: stamp.name })
        }
        onPress={
          onSelectStamp === undefined ? undefined : () => onSelectStamp(stamp)
        }
        style={({ pressed }) => [
          styles.stampCell,
          { width: stampSize, height: stampSize },
          pressed && styles.stampCellPressed,
        ]}
      >
        {draws ? (
          <StampArt
            placeId={stamp.placeId}
            design={placeDesign(stamp.placeId, stamp.category)}
            name={stamp.name}
            collected={locked ? true : stamp.collected}
            blur={locked ? LOCKED_BLUR : undefined}
            postmark={
              locked || !stamp.collected ? null : postmarkFor(awardedAt.get(stamp.placeId))
            }
            // The cell's Pressable above says "locked" in the user's language; the
            // sticker itself is hidden from screen readers (StampArt).
            // Shrunk so the tilted corners stay inside the cell.
            size={Math.floor(stampSize * TILT_FIT)}
          />
        ) : null}
        {locked && draws ? (
          <View style={styles.lockOver} pointerEvents="none">
            <Padlock size={Math.round(stampSize * LOCK_SHARE)} />
          </View>
        ) : null}
      </Pressable>
    );
  });

  return (
    // iOS grouped-inset list (D-054): the section's name sits **above** the
    // card in small uppercase grey, and the card holds only content. It is the
    // single change that makes five rows read as one system rather than as
    // five boxes — and an empty category becomes a heading with nothing under
    // it, instead of a full-height slab saying "0 of 1".
    <View style={styles.section}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowTitle}>{title}</Text>
        {/* The count is text, not a bar. A progress bar at 3/40 reads as
            failure; "3 of 40" reads as a start (CONTEXT §4.1). */}
        <View style={styles.rowHeaderRight}>
          <Text style={styles.rowCount}>
            {total === 0
              ? '—'
              : t('passport.category.count', { collected, total })}
          </Text>
          {/* iOS puts this exact control here — a tinted word at the trailing
              edge of a section header — which is most of why the row reads as
              a system list rather than as an app-shaped box (D-054). */}
          {canExpand ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                expanded
                  ? t('passport.a11y.collapseRow', { category: title })
                  : seeAllLabel
              }
              onPress={() => {
                // A strip shown again starts at its beginning.
                scrollX.current = 0;
                setExpanded((open) => !open);
              }}
              // The word is small, so the tap target is grown around it
              // rather than left at the size of the text (D-015).
              hitSlop={SEE_ALL_HIT_SLOP}
              style={({ pressed }) => [styles.seeAllTouch, pressed && styles.seeAllPressed]}
            >
              <Text style={styles.seeAll}>
                {expanded ? t('passport.showLess') : t('passport.seeAll')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* An empty category is its heading and nothing else — no card, no
          reserved space. Five near-identical "no X yet" lines was measured at
          1.1 screens on day one, and read as five small failures. */}
      {isEmpty ? null : expanded ? (
        <View style={styles.stampsGrid}>{cells}</View>
      ) : (
        <View style={styles.stampsStrip}>
          <ScrollView
            horizontal
            onLayout={(event) => {
              const width = event.nativeEvent.layout.width;
              onStripWidth(width);
              setOwnWidth(width);
            }}
            onScroll={(event) => follow(event.nativeEvent.contentOffset.x)}
            scrollEventThrottle={32}
            // The bar would sit across the bottom of the stickers, and the
            // half-visible sticker at the edge already says "there is more".
            showsHorizontalScrollIndicator={false}
            // ⚠ The padding lives on the *content*, not on the strip. Put it on
            // the container and the last sticker stops short of the card edge
            // with a gap of dead space behind it, which reads as the end of the
            // row — the opposite of what the strip is for.
            contentContainerStyle={styles.stripContent}
          >
            {cells}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function PassportView({
  progress,
  awards,
  stamps,
  onSelectStamp,
  confirmation,
  onConfirm,
  onDecline,
  onWatch,
  stats,
  onEndTrip,
  trips,
  onOpenTrip,
  waiting,
  freeLeft,
  onUnlock,
  onOpenMedal,
  founder,
  medals,
  title,
  islands,
  island,
}: PassportViewProps) {
  const awardedAt = new Map(awards.map((award) => [award.place_id, award.awarded_ts]));
  const hasContent = progress.total > 0;
  // Every row's strip is the same width, so whichever reports last is right.
  // Setting the same number again does not re-render.
  const [stripWidth, setStripWidth] = useState<number | null>(null);
  const windowWidth = useWindowDimensions().width;
  const stampSize = stripStampSize(stripGeometry(stripWidth, windowWidth));
  // T-325: the island opens inside the page and always starts closed.
  const [islandOpen, setIslandOpen] = useState(false);
  // D-105: the card's places while nothing is waiting, picked anew only when
  // the passport's stamps are reloaded.
  const nudgeShowcase = useMemo(
    () => showcase(stamps ?? [], 3, Math.random).map((stamp) => ({ ...stamp, collected: true, locked: false })),
    [stamps]
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      // The header is the hero; let it scroll away rather than pin it. There
      // is only one number and the user has already read it.
    >
      {/* T-325, the lead's choice of 23 Nov (`tools/preview-passport-cover-final.mjs`):
          one left edge, the number and the trip side by side, the island as
          the page's one mark. It was centred and six lines tall, and the
          stamps started 54 px lower. */}
      <View style={styles.titleRow}>
        <Text style={styles.heading}>{title ?? t('passport.title')}</Text>
        {island === undefined || !hasContent ? null : islandOpen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('passport.islandMap.a11y.close')}
            onPress={() => setIslandOpen(false)}
            hitSlop={ISLAND_CLOSE_SLOP}
            style={({ pressed }) => [styles.islandClose, pressed && styles.seeAllPressed]}
          >
            <Svg width={14} height={9} viewBox="0 0 14 9">
              <Path d="M1 8l6-6 6 6" fill="none" stroke={album.textMuted} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('passport.islandMap.a11y.open')}
            onPress={() => setIslandOpen(true)}
            hitSlop={ISLAND_MARK_SLOP}
            style={({ pressed }) => [styles.islandMark, pressed && styles.seeAllPressed]}
          >
            <IslandMark data={island} stamps={stamps ?? []} />
            {/* Without the arrow an icon beside a title reads as decoration. */}
            <View style={styles.expandBadge}>
              <Svg width={8} height={5} viewBox="0 0 8 5">
                <Path d="M1 1l3 3 3-3" fill="none" stroke={album.text} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          </Pressable>
        )}
      </View>

      {hasContent ? (
        <>
          <View style={styles.statsRow}>
            <View style={styles.primary}>
              <Text style={styles.heroNumber}>
                {progress.collected}
                <Text style={styles.heroTotal}> / {progress.total}</Text>
              </Text>
              <Text style={styles.heroLabel}>
                {/* ⚠ T-191: the caption names what the big number counts, at zero
                    too. "0 / 80 lugares por visitar" read backwards on a
                    Portuguese phone (review P2-3). The total chooses the form. */}
                {n('passport.collected', progress.total)}
              </Text>
            </View>
            {/* ⚠ No invitation line (2026-09-25): the lead saw no purpose in it. */}
            {stats === undefined ? null : (
              <>
                <View style={styles.divider} />
                <View style={styles.secondary} accessible accessibilityLabel={stats.trip}>
                  <Text style={styles.secondaryValue}>{stats.distance}</Text>
                  <Text style={styles.secondaryLabel}>{t('passport.stats.lit')}</Text>
                  {stats.days === null ? null : <Text style={styles.secondaryLabel}>{stats.days}</Text>}
                </View>
              </>
            )}
            {onWatch === undefined ? null : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('replay.watch')}
                onPress={onWatch}
                style={({ pressed }) => [styles.play, stats === undefined && styles.playAlone, pressed && styles.seeAllPressed]}
              >
                <View style={styles.playCircle}>
                  <Svg width={13} height={15} viewBox="0 0 10 12">
                    <Path d="M1 1v10l8-5z" fill={album.actionText} />
                  </Svg>
                </View>
                <Text style={styles.playLabel}>{t('passport.watch.short')}</Text>
              </Pressable>
            )}
          </View>
          {island !== undefined && islandOpen ? (
            <PassportIsland
              data={island}
              stamps={stamps ?? []}
              awards={awards}
              width={windowWidth - 2 * spacing.md}
              onSelectStamp={onSelectStamp}
            />
          ) : (
            // Five pieces, one per category and sized to it, white for what is
            // collected: closed, the island's progress in one line.
            // ⚠ Each piece names its category under it (6 Dec check-up, the
            // lead's pick): unlabelled, nobody could tell what the five dashes
            // were. Shrinks to fit, so German's longer words stay on one line.
            <View style={styles.track} accessible={false} importantForAccessibility="no-hide-descendants">
              {progress.byCategory
                .filter((row) => row.total > 0)
                .map((row) => (
                  <View key={row.category} style={[styles.trackColumn, { flex: row.total }]}>
                    <View style={styles.trackPiece}>
                      <View style={[styles.trackFill, { width: `${(row.collected / row.total) * 100}%` }]} />
                    </View>
                    <Text style={styles.trackLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                      {categoryLabel(row.category)}
                    </Text>
                  </View>
                ))}
            </View>
          )}
        </>
      ) : (
        <Text style={styles.rowEmpty}>{t('passport.nothingCurated')}</Text>
      )}

      {onUnlock === undefined || ((waiting ?? []).length === 0 && freeLeft === undefined) ? null : (
        <UnlockNudge waiting={waiting ?? []} freeLeft={freeLeft ?? 0} showcase={nudgeShowcase} onPress={onUnlock} />
      )}

      {confirmation === undefined ? null : (
        <View style={styles.confirmation}>
          <Text style={styles.confirmQuestion}>{confirmation.question}</Text>
          {/* The evidence, in the question. The answer should be a memory
              check, not a guess about what the app wants to hear. */}
          {confirmation.detail === '' ? null : (
            <Text style={styles.confirmDetail}>{confirmation.detail}</Text>
          )}
          <View style={styles.confirmActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${confirmation.confirmLabel} — ${confirmation.question}`}
              onPress={() => onConfirm?.(confirmation.placeId)}
              style={({ pressed }) => [styles.confirmYes, pressed && styles.confirmPressed]}
            >
              <Text style={styles.confirmYesText}>{confirmation.confirmLabel}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${confirmation.declineLabel} — ${confirmation.question}`}
              onPress={() => onDecline?.(confirmation.placeId)}
              style={({ pressed }) => [styles.confirmNo, pressed && styles.confirmPressed]}
            >
              <Text style={styles.confirmNoText}>{confirmation.declineLabel}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* An island's own page may lack a category (D-109): no empty row for it. */}
      {progress.byCategory.filter((row) => row.total > 0).map((row) => (
        <CategoryRow
          key={row.category}
          title={categoryLabel(row.category)}
          seeAllLabel={t(SEE_ALL_KEYS[row.category], { total: row.total })}
          collected={row.collected}
          total={row.total}
          stamps={(stamps ?? []).filter(
            (stamp) => stamp.category === row.category
          )}
          awardedAt={awardedAt}
          stampSize={stampSize}
          onStripWidth={setStripWidth}
          onSelectStamp={onSelectStamp}
        />
      ))}

      {founder === undefined && (medals === undefined || medals.length === 0) ? null : (
        <MedalsSection founder={founder} medals={medals ?? []} onOpenMedal={onOpenMedal} />
      )}

      {/* D-109, amended 2026-10-27 (the lead): at the foot, under the medals.
          Few tourists reach Porto Santo; the card is there to show what the
          purchase also opens, not to sit between the banner and the places. */}
      {(islands ?? []).map((island) => (
        <Pressable
          key={island.id}
          accessibilityRole="button"
          accessibilityLabel={`${t('passport.island.a11y.open', { island: island.name })}, ${island.count}`}
          onPress={island.onOpen}
          style={({ pressed }) => [styles.island, pressed && styles.seeAllPressed]}
        >
          <MedalArt id={`island-${island.id}`} drawing={{ kind: 'set', words: island.emblem }} size={ISLAND_EMBLEM} />
          <View style={styles.islandText}>
            <Text style={styles.islandName}>{island.name}</Text>
            <Text style={styles.islandCount}>{island.count}</Text>
            <Text style={island.lineMuted ? styles.islandLineMuted : styles.islandIncluded}>{island.line}</Text>
          </View>
          <ChevronMark size={22} color={album.textMuted} />
        </Pressable>
      ))}

      {trips === undefined || trips.length < 2 || onOpenTrip === undefined ? null : (
        <View style={styles.section}>
          <View style={styles.rowHeader}>
            <Text style={styles.rowTitle} accessibilityRole="header">
              {t('passport.trips')}
            </Text>
            {/* T-325: every trip's road, moved here from under the number. */}
            {stats?.total == null ? null : <Text style={styles.rowCount}>{stats.total}</Text>}
          </View>
          <View style={styles.tripList}>
            {trips.map((trip, index) => (
              <Pressable
                key={trip.id}
                accessibilityRole="button"
                // Its own label: read from the children it ended in "›" (review F7).
                accessibilityLabel={`${trip.dates}, ${trip.detail}`}
                accessibilityHint={t('passport.trips.a11y.open')}
                onPress={() => onOpenTrip(trip.id)}
                style={({ pressed }) => [
                  styles.tripRow,
                  index > 0 && styles.tripRowDivided,
                  pressed && styles.seeAllPressed,
                ]}
              >
                <View style={styles.tripText}>
                  <Text style={styles.tripDates}>{trip.dates}</Text>
                  <Text style={styles.tripDetail}>{trip.detail}</Text>
                </View>
                <ChevronMark size={22} color={album.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {awards.length > 0 ? (
        <Text style={styles.footnote}>
          {/* ⚠ T-202: "Most recent:" was English on every phone, as JSX text
              beside an expression, which no check read until the gate that
              found it (i18nCoverage.test.ts). */}
          {/* 1 Dec: "Mais recente: 22/11/2026" was the app's only numeric date,
              and did not say most recent what. Now the last stamp, in words. */}
          {t('passport.lastStamp', {
            date: new Date(Math.max(...awards.map((award) => award.awarded_ts))).toLocaleDateString(
              DATE_LOCALES[deviceLanguage()],
              { day: 'numeric', month: 'long', year: 'numeric' }
            ),
          })}
        </Text>
      ) : null}

      {/* T-204: last on the page and quiet — tinted text, no fill — because it
          is the least-used control here and the only one that cannot be
          undone. The confirmation says what it does. */}
      {onEndTrip === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('passport.endTrip')}
          onPress={onEndTrip}
          style={({ pressed }) => [styles.endTrip, pressed && styles.seeAllPressed]}
        >
          <Text style={styles.endTripText}>{t('passport.endTrip')}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}


/**
 * Where the screen's navigation bar (`‹ Map`, Share) starts: below the status
 * bar, which the app draws under (edge to edge), and never higher than it sat
 * before the status bar was measured.
 */
export const PASSPORT_BAR_TOP = Math.max(spacing.xl, StatusBar.currentHeight ?? 0);

/** The island card's emblem, in dp. */
const ISLAND_EMBLEM = 56;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: album.background },
  island: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MIN_TAP_TARGET + 16,
    backgroundColor: album.surface,
    borderRadius: 16,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  islandText: { flex: 1 },
  islandName: { color: album.text, fontSize: fontSize.body, fontWeight: '700' },
  islandCount: { color: album.textMuted, fontSize: fontSize.small },
  islandIncluded: { color: album.tint, fontSize: fontSize.small },
  islandLineMuted: { color: album.textMuted, fontSize: fontSize.small },
  content: {
    padding: spacing.md,
    // Room for the navigation bar the screen draws above this (`‹ Map`).
    paddingTop: PASSPORT_BAR_TOP + MIN_TAP_TARGET + spacing.sm,
    paddingBottom: spacing.xl * 2,
    // md, not lg: with five rows the inter-row gap is the largest single
    // contributor to how far a nearly-empty passport scrolls.
    gap: spacing.md,
  },
  heading: {
    color: album.text,
    // The iOS large title. One screen, one name, said once and said big.
    fontSize: fontSize.largeTitle,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  // T-325: the header. Three levels: the number (48), the trip (17), the
  // captions (12 and 13); one left edge with the rows below.
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TAP_TARGET,
  },
  islandMark: { padding: 6, marginRight: -6, borderRadius: radius.control },
  expandBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: album.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: album.background,
  },
  islandClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: album.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm + 6 },
  primary: { paddingRight: spacing.md + 4 },
  heroNumber: {
    color: album.text,
    fontSize: fontSize.hero,
    fontWeight: '700',
    lineHeight: fontSize.hero + 4,
  },
  heroTotal: {
    color: album.textMuted,
    fontSize: fontSize.title,
    fontWeight: '600',
  },
  heroLabel: {
    color: album.textMuted,
    fontSize: fontSize.small,
    marginTop: 2,
  },
  divider: { width: StyleSheet.hairlineWidth * 2, alignSelf: 'stretch', backgroundColor: album.hairline },
  secondary: { flex: 1, paddingLeft: spacing.md },
  secondaryValue: { color: album.text, fontSize: fontSize.body, fontWeight: '600' },
  secondaryLabel: { color: album.textMuted, fontSize: fontSize.small },
  play: { alignItems: 'center', gap: 4, minWidth: MIN_TAP_TARGET },
  playAlone: { marginLeft: 'auto' },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: album.action,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  playLabel: { color: album.tint, fontSize: fontSize.small, fontWeight: '600' },
  track: { flexDirection: 'row', gap: 3, marginTop: spacing.md - 2 },
  trackColumn: { gap: 4 },
  trackPiece: { height: 4, backgroundColor: album.surface, borderRadius: 2, overflow: 'hidden' },
  // 12, one size for all five: at 14 *Monumentos* shrank alone to fit its piece.
  // Written from the scale so a change to `small` carries it along.
  trackLabel: { color: album.textMuted, fontSize: fontSize.small - 2, textAlign: 'center' },
  trackFill: { height: '100%', backgroundColor: album.text, borderRadius: 2 },
  section: {
    gap: spacing.sm,
  },
  medalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: album.surface,
    borderRadius: radius.card,
    padding: spacing.sm + 4,
  },
  medalWords: { flex: 1, gap: 2 },
  shelf: {
    backgroundColor: album.surface,
    borderRadius: radius.card,
    // Vertical only, as `stampsStrip`: a medal scrolls to the rounded edge.
    paddingVertical: spacing.sm,
    overflow: 'hidden',
  },
  shelfTile: {
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    gap: 2,
  },
  medalLock: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  shelfName: { color: album.text, fontSize: fontSize.small, fontWeight: '700', textAlign: 'center' },
  shelfDetail: { color: album.textMuted, fontSize: fontSize.small, textAlign: 'center' },
  medalName: { color: album.text, fontSize: fontSize.body, fontWeight: '700' },
  medalDetail: { color: album.textMuted, fontSize: fontSize.small },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.md,
    // N16: at large text the count and *See all* wrap under the title
    // rather than run off the edge ("Alle ansehen" at 130%, German).
    flexWrap: 'wrap',
    rowGap: spacing.xs,
    // The heading belongs to the card below it, not to the gap above it.
    paddingHorizontal: spacing.xs,
  },
  rowTitle: {
    flexShrink: 1,
    color: album.textMuted,
    fontSize: fontSize.small,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  rowHeaderRight: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.md,
  },
  rowCount: {
    color: album.textMuted,
    fontSize: fontSize.small,
    fontWeight: '600',
  },
  seeAll: {
    // Tinted, because it is the only thing in the header you can press.
    color: album.tint,
    fontSize: fontSize.small,
    fontWeight: '600',
  },
  seeAllPressed: { opacity: 0.5 },
  // N27: the views themselves 48 dp for Play's report, nothing moved.
  seeAllTouch: growTouch(19),
  // A card, like a category row, because it belongs to this screen rather than
  // floating over it — and bordered rather than filled, so it reads as a
  // question rather than as an award already won.
  confirmation: {
    backgroundColor: album.surface,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: album.tint,
    padding: spacing.md,
    gap: spacing.xs,
  },
  confirmQuestion: {
    color: album.text,
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  confirmDetail: {
    color: album.textMuted,
    fontSize: fontSize.small,
  },
  // Stacked, never side by side: two 60 dp targets sharing a phone's width is
  // how a tap target quietly becomes 40 dp at large text sizes (T-113).
  confirmActions: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  confirmYes: {
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: album.action,
  },
  confirmYesText: {
    color: album.actionText,
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  confirmNo: {
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmPressed: { opacity: 0.75 },
  confirmNoText: {
    color: album.tint,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
  rowEmpty: {
    color: album.textMuted,
    fontSize: fontSize.small,
  },
  /** Expanded: the wrapped grid, unchanged since T-074. */
  stampsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    // A paler sheet on the cream page (D-115). This is the ground
    // `contrast.test.ts` holds the stamp borders against: keep them together.
    backgroundColor: album.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: album.hairline,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  /** Collapsed: the same card, holding one scrolling row. */
  stampsStrip: {
    // The same sheet as the grid above.
    backgroundColor: album.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: album.hairline,
    borderRadius: radius.card,
    // Vertical only. The horizontal padding belongs to the content, so that a
    // sticker can scroll all the way to the rounded edge and be clipped by it.
    paddingVertical: spacing.md,
    // ⚠ Without this the row scrolls out over the card's corners. The card is
    // the frame; the strip has to be cut by it.
    overflow: 'hidden',
  },
  stripContent: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  stampCell: {
    minWidth: MIN_TAP_TARGET,
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampCellPressed: { opacity: 0.6 },
  // A9: the padlock over the middle of a locked stamp, as on the pop-up.
  lockOver: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  tripList: {
    backgroundColor: album.surface,
    borderRadius: radius.card,
  },
  tripRow: {
    minHeight: MIN_TAP_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  tripRowDivided: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: album.hairline },
  tripText: { flex: 1, gap: 2 },
  tripDates: { color: album.text, fontSize: fontSize.body, fontWeight: '600' },
  tripDetail: { color: album.textMuted, fontSize: fontSize.small },
  footnote: {
    color: album.textMuted,
    fontSize: fontSize.small,
    textAlign: 'center',
  },
  endTrip: {
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endTripText: {
    color: album.tint,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
});

/**
 * Memoised (2026-10-18): the passport stays mounted under the other screens,
 * and coming back to it changes only whether it is in front. Drawing its 81
 * stamps again for that took about 300 ms on the P30, so the page redraws only
 * when what it shows changes; `PassportScreen` keeps its props stable for it.
 */
export default memo(PassportView);
