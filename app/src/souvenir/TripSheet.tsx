/**
 * The sheet *Dia X de Y* opens in the trip viewer (T-382): the trips, a tick on
 * the one on screen, and *Terminar viagem* under them while a trip is open.
 *
 * Both were at the foot of the passport, under everything else (T-261, T-204).
 * They are about trips, so they moved to where a trip is looked at.
 *
 * Props in, pixels out: `TripViewerScreen` reads the trips, asks for the
 * confirmation and ends the trip.
 */

import { useRef } from 'react';
import { ActivityIndicator, Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { deviceLanguage, n, t } from '../i18n';
import { shortDateRange } from '../i18n/shortDate';
import ChevronMark from '../ui/ChevronMark';
import { colors, fontSize, MIN_TAP_TARGET, radius, spacing } from '../ui/theme';
import { useBottomClearance } from '../ui/useBottomClearance';
import type { TripChoice } from './tripChoices';

/** Pulled down this far, the sheet closes; less, it goes back up. */
const PULL_TO_CLOSE = 60;

export default function TripSheet({
  trips,
  shownId,
  openingId,
  onChoose,
  onEndTrip,
  onClose,
}: {
  /** Newest first, the one on screen among them (`sheetChoices`). */
  trips: readonly TripChoice[];
  shownId: number;
  /** The trip tapped and still being read, or null. */
  openingId: number | null;
  onChoose: (tripId: number) => void;
  /** Absent while no trip is open. */
  onEndTrip: (() => void) | undefined;
  onClose: () => void;
}) {
  const foot = useBottomClearance(spacing.lg);
  // A number, not '75%': a Modal measures itself without the system bars at first,
  // so a percentage made the sheet jump taller on the first touch.
  const maxHeight = useWindowDimensions().height * 0.75;
  const language = deviceLanguage();
  const nowMs = Date.now();

  // The handle says the sheet can be pulled down, so it can be.
  const pulled = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  const pull = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, move) => move.dy > 4 && move.dy > Math.abs(move.dx),
      onPanResponderMove: (_, move) => pulled.setValue(Math.max(0, move.dy)),
      onPanResponderRelease: (_, move) => {
        if (move.dy > PULL_TO_CLOSE) close.current();
        else Animated.spring(pulled, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
      },
      onPanResponderTerminate: () => pulled.setValue(0),
    })
  ).current;

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} />
      <Animated.View
        style={[styles.sheet, { maxHeight, paddingBottom: foot, transform: [{ translateY: pulled }] }]}
        accessibilityViewIsModal
      >
        <View {...pull.panHandlers}>
          <View style={styles.handle} />
          <Text style={styles.title} accessibilityRole="header">
            {t('passport.trips')}
          </Text>
        </View>
        <ScrollView style={styles.list} bounces={false}>
          {trips.map((trip) => {
            const shown = trip.id === shownId;
            const dates = shortDateRange(trip.startedTs, trip.endedTs ?? nowMs, language);
            const detail = `${n('passport.trips.days', trip.days)} · ${n('passport.trips.stamps', trip.stamps)}`;
            return (
              <Pressable
                key={trip.id}
                accessibilityRole="button"
                accessibilityLabel={`${dates}, ${detail}`}
                accessibilityHint={shown ? undefined : t('passport.trips.a11y.open')}
                accessibilityState={{ selected: shown, busy: trip.id === openingId }}
                disabled={openingId !== null}
                onPress={() => (shown ? onClose() : onChoose(trip.id))}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.rowText}>
                  <Text style={styles.dates}>{dates}</Text>
                  <Text style={styles.detail}>{detail}</Text>
                </View>
                {trip.id === openingId ? (
                  <ActivityIndicator color={colors.tint} />
                ) : shown ? (
                  <Svg width={24} height={24} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <Path d="M4 13 L9.5 19 L20 6" stroke={colors.tint} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  </Svg>
                ) : (
                  <ChevronMark size={22} color={colors.textMuted} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
        {onEndTrip === undefined ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={onEndTrip}
            style={({ pressed }) => [styles.end, pressed && styles.pressed]}
          >
            <Text style={styles.endText}>{t('passport.endTrip')}</Text>
          </Pressable>
        )}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: spacing.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceRaised,
  },
  title: { color: colors.text, fontSize: fontSize.title, fontWeight: '700', paddingTop: spacing.md, paddingBottom: spacing.sm },
  // Shrinks before *Terminar viagem* does: many trips scroll, the button stays.
  list: { flexGrow: 0, flexShrink: 1 },
  row: {
    minHeight: MIN_TAP_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowText: { flex: 1, gap: 2 },
  dates: { color: colors.text, fontSize: fontSize.body, fontWeight: '600' },
  detail: { color: colors.textMuted, fontSize: fontSize.small },
  end: { minHeight: MIN_TAP_TARGET, alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  endText: { color: colors.bad, fontSize: fontSize.body, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
