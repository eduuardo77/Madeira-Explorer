/**
 * The founder stamp, opened from the medal shelf (T-382). It had a card of its
 * own at the head of the Medals section; now it is the shelf's first medal, with
 * a short date, and a tap says the whole sentence.
 */

import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { t } from '../i18n';
import MedalArt from './MedalArt';
import type { FounderCard } from './PassportView';
import { album, colors, fontSize, MIN_TAP_TARGET, radius, spacing } from './theme';

const MEDAL_SIZE = 132;

export default function FounderSheet({ founder, onClose }: { founder: FounderCard; onClose: () => void }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.stage}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={styles.panel} accessibilityViewIsModal>
          <MedalArt id="founder-open" drawing={{ kind: 'founder', words: founder.words }} size={MEDAL_SIZE} />
          <Text style={styles.name} accessibilityRole="header">
            {t('medal.founder.name')}
          </Text>
          <Text style={styles.detail}>{t('medal.founder.detail', { date: founder.boughtOn })}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <Text style={styles.closeText}>{t('common.close')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.md, backgroundColor: colors.scrim },
  panel: {
    alignItems: 'center',
    backgroundColor: album.background,
    borderRadius: radius.sheet,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: album.hairline,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  name: { color: album.text, fontSize: fontSize.title, fontWeight: '700', textAlign: 'center', marginTop: spacing.md },
  detail: { color: album.textMuted, fontSize: fontSize.body, textAlign: 'center', marginTop: spacing.xs },
  close: { minHeight: MIN_TAP_TARGET, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  closeText: { color: album.tint, fontSize: fontSize.body },
  pressed: { opacity: 0.6 },
});
