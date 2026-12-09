/**
 * The place card (T-115) — the app's only detail view.
 *
 * THERE IS NO DIRECTIONS BUTTON, AS OF 2026-08-13 (D-055)
 * -------------------------------------------------------
 * D-018 put one here and it was built, tested and shipped. The project lead
 * removed it on sight: *"delete the Directions to the levada, we arent a
 * navigator. Just have the show on map."* D-018's reasoning — never build
 * navigation — is intact and now goes one step further: we do not hand off to
 * one either.
 *
 * What is left is deliberately almost nothing: what this place is, how far it
 * is, and a way to see it on the map. No description, no opening hours, no
 * reviews, no "nearby" list.
 *
 * ⚠ **One line of "why go" since T-201**, from the content pack: the review
 * (P1-4) found a card that gave no reason to go anywhere. One line, not a
 * description — the list above still holds.
 *
 * ⚠ **No photo, because there is no photo.** The content pack has no image
 * field (`placeCard.ts` explains why that is a T-066 question, not a rendering
 * one). The layout leaves the slot at the top of the card, so adding one later
 * moves nothing.
 *
 * WHY "COLLECTED" IS A WORD
 * -------------------------
 * The map already says it in shape and weight (`placeStyle.ts`). Here it is
 * spelled out, because D-015 forbids meaning carried by appearance alone and
 * because a screen reader gets nothing from a filled circle.
 *
 * THE STAMP, BESIDE THE NAME (T-218, option B)
 * --------------------------------------------
 * Opened from the passport, the card draws the stamp you tapped beside its
 * name, and a status line under it: *Ainda por visitar*, or the day it was
 * earned. The second review (N3) found the one piece of artwork in the app
 * vanishing at the moment you asked about it; the project lead chose this
 * version on 2026-09-25, *"I want the user to look closer to the stamp"*.
 * ⚠ **Its colour follows what it sits on (2026-10-07).** A dark card was built
 * first and the project lead preferred the white one (T-218); seen next to the
 * dark trophy, they found the white sheet over the dark album "looks off", and
 * took the recommendation that the card match its ground: dark over the
 * passport (`tone="dark"`, the album's own colours), white over the map.
 * ⚠ **Since 2026-10-25 the map has its own card, `MapPlaceCard`** (N12: the
 * light sheet over the map read as a second app). This one is the passport's;
 * its `light` tone and the stampless layout are no longer shown in the app.
 *
 * Presentational: props in, pixels out, so the workbench (D-038) can mount it
 * without a map, a database or a location.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Category } from '../content/contentPack';
import { TILT_FIT } from '../passport/stampArt';
import { placeDesign } from './placeDesign';
import type { PlaceCard } from '../places/placeCard';
import StampArt from './StampArt';
import Padlock from './Padlock';
import { LOCKED_BLUR, LOCK_SHARE } from './PassportView';
import { album, colors, fontSize, MIN_TAP_TARGET, radius, reward, spacing } from './theme';
import { t } from '../i18n';

/** The stamp beside the name, in dp: big enough to read its name band. */
const CARD_STAMP_SIZE = 88;

/** The card's colours on each ground: the app's light page, or the cream album. */
const TONES = {
  light: {
    sheet: colors.surfaceRaised,
    grabber: colors.border,
    text: colors.text,
    muted: colors.textMuted,
    tint: colors.tint,
    action: colors.action,
    actionText: colors.actionText,
    /** Buying is gold, everywhere (T-307 E). */
    buy: colors.buyInk,
  },
  dark: {
    sheet: album.surface,
    grabber: album.hairline,
    text: album.text,
    muted: album.textMuted,
    tint: album.tint,
    action: album.action,
    actionText: album.actionText,
    buy: album.goldInk,
  },
} as const;

export type PlaceCardViewProps = {
  card: PlaceCard;
  /**
   * The stamp that was tapped, drawn beside the name as the passport draws it,
   * with the status line under the name. Absent on the map's card.
   */
  stamp?: {
    placeId: string;
    name: string;
    category: Category;
    collected: boolean;
    locked?: boolean;
  };
  /**
   * Show me this on the map — and, for a levada, its whole course (D-055).
   * Present on the passport's card and absent on the map's own, where it
   * would mean nothing.
   */
  onShowOnMap?: () => void;
  /**
   * Open the unlock sheet (T-156d). Present only for a locked stamp, and only
   * where something can be bought: never in a beta build.
   */
  onUnlock?: () => void;
  onClose: () => void;
  /** The ground it sits on: `dark` over the passport's album, `light` over the map. */
  tone?: keyof typeof TONES;
};

export default function PlaceCardView({
  card,
  stamp,
  onShowOnMap,
  onUnlock,
  onClose,
  tone = 'light',
}: PlaceCardViewProps) {
  const ink = TONES[tone];
  const text = { color: ink.text };
  const muted = { color: ink.muted };
  const tint = { color: ink.tint };
  return (
    // ⚠ Not `accessibilityViewIsModal`. The card is deliberately *not* modal —
    // the passport and settings stay reachable while it is open — and marking
    // it modal hides the rest of the screen from a screen reader, which would
    // make that untrue for exactly the users who can least afford it.
    <View style={[styles.card, { backgroundColor: ink.sheet }]}>
      {/* The grabber. It is not draggable and does not pretend to be — it is
          the mark that says "this is a sheet over the thing behind it", which
          is how iOS distinguishes a temporary surface from a screen. Hidden
          from screen readers, which get the same information from the fact
          that this is a group with a Close button in it. */}
      <View style={[styles.grabber, { backgroundColor: ink.grabber }]} accessibilityElementsHidden />

      {stamp === undefined ? (
        <View style={styles.heading}>
          <Text style={[styles.meta, muted]}>{card.metaLabel}</Text>
          {/* No `numberOfLines`: a long Portuguese place name must wrap rather
              than be cut, and at 2× text scaling most of them will. */}
          <Text style={[styles.name, text]}>{card.name}</Text>
        </View>
      ) : (
        <View style={styles.stampRow}>
          {/* Drawn exactly as the passport cell draws it, locked included:
              a locked stamp shows its muted art there, so it does here. The
              name and state are in the text beside it, so the sticker is
              hidden from screen readers (StampArt). */}
          {/* A locked stamp as the passport draws it since A9: its art in
              colour under frost, the padlock over it. It was drawn muted
              here, the look of a place never visited (1 Dec, the lead). */}
          <View>
            <StampArt
              placeId={stamp.placeId}
              design={placeDesign(stamp.placeId, stamp.category)}
              name={stamp.name}
              collected={stamp.locked === true ? true : stamp.collected}
              blur={stamp.locked === true ? LOCKED_BLUR : undefined}
              size={Math.floor(CARD_STAMP_SIZE * TILT_FIT)}
            />
            {stamp.locked === true ? (
              <View style={styles.lockOver} pointerEvents="none">
                <Padlock size={Math.round(CARD_STAMP_SIZE * LOCK_SHARE)} />
              </View>
            ) : null}
          </View>
          <View style={styles.heading}>
            {/* The category alone: whether it is collected is the status line's
                to say, in words, and saying it twice is noise. */}
            <Text style={[styles.meta, muted]}>{card.categoryLabel}</Text>
            <Text style={[styles.name, text]}>{card.name}</Text>
            {/* T-256 (third review, F2): the municipality with the name it
                belongs to. Below the row it sat alone under the stamp, and
                read as a caption for the artwork. */}
            {card.regionLabel === null ? null : (
              <Text style={[styles.region, text]}>{card.regionLabel}</Text>
            )}
            <Text style={[styles.status, muted]}>{card.statusLine}</Text>
          </View>
        </View>
      )}

      {/* T-201: the reason to go (review P1-4). Under the name, because it is
          about the place; above the municipality and the distance, which are
          about getting there. */}
      {card.whyLine === null ? null : <Text style={[styles.why, text]}>{card.whyLine}</Text>}

      {/* Review H: the official walk's figures as published, then on every
          levada the reminder that the app cannot know a closure. */}
      {card.walkLine === null ? null : <Text style={[styles.walk, text]}>{card.walkLine}</Text>}
      {card.trailNote === null ? null : <Text style={[styles.trailNote, muted]}>{card.trailNote}</Text>}

      {/* The municipality (T-067, D-027) — *where is this*, which is the one
          question the card could not answer.
          ⚠ **Its own line, and not appended to the line above.** Measured in
          the workbench at 390 px: the meta line has 324 px, and
          "LEVADA WALK · CÂMARA DE LOBOS · COLLECTED" needs 347 — so the worst
          realistic case wraps into two lines of tracked capitals above the
          name, and the wrapping is invisible until a levada in the longest-named
          municipality is collected. Down here it is sentence case, it is the
          geography rather than the status, and it sits next to the distance,
          which is the other answer to the same question. */}
      {stamp !== undefined || card.regionLabel === null ? null : (
        <Text style={[styles.region, text]}>{card.regionLabel}</Text>
      )}

      {card.distanceSentence === null ? null : (
        // Only when near (`placeCard.ts` rule 3), and the qualification
        // travels with the number (rule 2): on this island a straight line and
        // a drive are very different things.
        <Text style={[styles.distance, muted]}>{card.distanceSentence}</Text>
      )}

      {/* One filled button when there is somewhere to go, and a plain tinted
          way out — the iOS convention (D-054). Each row is full width, because
          controls sharing a phone's width is how a 60 dp target quietly
          becomes a 40 dp one at large text sizes. */}
      {/* ⚠ A locked stamp's card leads with the unlock (2026-12-06, the
          project lead: "fix 2"). It was gold text under a big blue *Ver no
          mapa*, the weakest control on the card for the one action that
          pays; T-157's "never pushed" was superseded by D-097. So on a locked
          card the unlock is the filled gold button (gold is buying, T-307 E)
          and *Ver no mapa* steps down to tinted text. Every other card keeps
          the blue button. One filled button per card either way. */}
      {onUnlock === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={onUnlock}
          style={({ pressed }) => [styles.directions, styles.unlockButton, pressed && styles.pressed]}
        >
          <Text style={[styles.directionsText, styles.unlockButtonText]}>{t('placeCard.unlock')}</Text>
        </Pressable>
      )}

      {onShowOnMap === undefined ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            card.hasCourse
              ? t('placeCard.a11y.showWithCourse', { name: card.name })
              : t('placeCard.a11y.show', { name: card.name })
          }
          onPress={onShowOnMap}
          style={({ pressed }) =>
            onUnlock === undefined
              ? [styles.directions, { backgroundColor: ink.action }, pressed && styles.pressed]
              : [styles.plainButton, pressed && styles.pressed]
          }
        >
          <Text
            style={
              onUnlock === undefined
                ? [styles.directionsText, { color: ink.actionText }]
                : [styles.plainButtonText, tint]
            }
          >
            {t('placeCard.showOnMap')}
          </Text>
        </Pressable>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        style={({ pressed }) => [styles.plainButton, pressed && styles.pressed]}
      >
        <Text style={[styles.plainButtonText, tint]}>{t('common.close')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    // ⚠ `surfaceRaised`, **not** `surface`, and a shadow under it. On the
    // passport the cards behind this are `surface`, so a sheet painted the
    // same colour looked like it was *inside* the Levadas card rather than
    // floating over the screen — a screenshot caught that immediately. A
    // sheet has to be a step above whatever it covers.
    backgroundColor: colors.surfaceRaised,
    // A sheet, not a card: iOS rounds these hard, and the radius is most of
    // what says "temporary surface" without drawing a single line.
    borderRadius: radius.sheet,
    // Both spellings: `elevation` is Android's, the `shadow*` family is iOS's,
    // and this component ships on both.
    elevation: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: spacing.sm,
  },
  lockOver: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  stampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heading: {
    flexShrink: 1,
    gap: spacing.xs,
  },
  pressed: { opacity: 0.75 },

  meta: {
    color: colors.textMuted,
    fontSize: fontSize.small,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  name: {
    color: colors.text,
    fontSize: fontSize.title,
    fontWeight: '800',
  },
  status: {
    color: colors.textMuted,
    fontSize: fontSize.small,
  },
  walk: {
    fontSize: fontSize.small,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  trailNote: {
    fontSize: fontSize.small,
    marginBottom: spacing.sm,
  },
  why: {
    color: colors.text,
    fontSize: fontSize.body,
    lineHeight: fontSize.body * 1.35,
    // Clear of the municipality under it, which is the same size and colour.
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  // Body weight, a step above the distance under it. The municipality is a
  // fact about the place; the distance is a qualified estimate about the
  // reader, and reads as the footnote it is.
  region: {
    color: colors.text,
    fontSize: fontSize.body,
  },
  distance: {
    color: colors.textMuted,
    fontSize: fontSize.small,
  },
  directions: {
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    backgroundColor: colors.action,
    marginTop: spacing.sm,
  },
  directionsText: {
    color: colors.actionText,
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  // The gold button the rest of the app buys with (trophy, new stamp, map).
  unlockButton: { backgroundColor: reward.goldButton },
  // Centred: in Portuguese and German the label wraps to two lines.
  unlockButtonText: { color: reward.goldButtonText, textAlign: 'center' },
  plainButton: {
    // No fill and no border: on iOS a secondary action is tinted text, and
    // the 60 dp target is held by the row's height rather than by a box drawn
    // around it (D-015 — the target is a size, not an outline).
    minHeight: MIN_TAP_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plainButtonText: {
    color: colors.tint,
    fontSize: fontSize.body,
    fontWeight: '600',
  },
});
